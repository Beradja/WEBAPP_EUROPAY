import { Router } from 'express';
import { z } from 'zod';
import { query, pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { toCents, toEur } from '../utils/money.js';

const router = Router();
router.use(requireAuth);

// Same formula used in the mobile app so the limit feels consistent across platforms.
const creditLimitFor = (score) => Math.min(5000, Math.max(500, Math.round((score - 300) * 8)));

router.get('/summary', async (req, res) => {
  const u = await query('SELECT score FROM users WHERE id = $1', [req.userId]);
  const open = await query(
    `SELECT COALESCE(SUM(amount_cents),0) AS used FROM paylater_charges WHERE user_id = $1 AND status = 'open'`,
    [req.userId]
  );
  const limit = creditLimitFor(u.rows[0].score);
  const used = toEur(open.rows[0].used);
  res.json({ limit, used, available: limit - used, score: u.rows[0].score });
});

router.get('/charges', async (req, res) => {
  const rows = await query('SELECT * FROM paylater_charges WHERE user_id = $1 ORDER BY created_at DESC', [
    req.userId,
  ]);
  res.json({
    charges: rows.rows.map((c) => ({
      id: c.id,
      amount: toEur(c.amount_cents),
      desc: c.description,
      status: c.status,
      createdAt: c.created_at,
      repaidAt: c.repaid_at,
    })),
  });
});

const chargeSchema = z.object({ amount: z.number().positive().max(5000), desc: z.string().trim().min(1).max(140) });

router.post('/charge', async (req, res) => {
  const parsed = chargeSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });

  const u = await query('SELECT score FROM users WHERE id = $1', [req.userId]);
  const open = await query(
    `SELECT COALESCE(SUM(amount_cents),0) AS used FROM paylater_charges WHERE user_id = $1 AND status = 'open'`,
    [req.userId]
  );
  const limit = creditLimitFor(u.rows[0].score);
  const used = toEur(open.rows[0].used);
  if (used + parsed.data.amount > limit) return res.status(400).json({ error: 'This would exceed your Pay Later limit' });

  const result = await query(
    `INSERT INTO paylater_charges (user_id, amount_cents, description) VALUES ($1,$2,$3) RETURNING *`,
    [req.userId, toCents(parsed.data.amount), parsed.data.desc]
  );
  await query('UPDATE users SET balance_cents = balance_cents + $1 WHERE id = $2', [
    toCents(parsed.data.amount),
    req.userId,
  ]);
  await query(
    `INSERT INTO transactions (user_id, type, amount_cents, description, icon, status) VALUES ($1,'receive',$2,$3,'💳','done')`,
    [req.userId, toCents(parsed.data.amount), `Pay Later: ${parsed.data.desc}`]
  );
  res.status(201).json({ charge: result.rows[0] });
});

const repaySchema = z.object({ amount: z.number().positive().max(5000) });

router.post('/repay', async (req, res) => {
  const parsed = repaySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Enter a valid amount' });
  let remaining = toCents(parsed.data.amount);

  const u = await query('SELECT balance_cents FROM users WHERE id = $1', [req.userId]);
  if (u.rows[0].balance_cents < remaining) return res.status(400).json({ error: 'Insufficient wallet balance' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const open = await client.query(
      `SELECT * FROM paylater_charges WHERE user_id = $1 AND status = 'open' ORDER BY created_at ASC FOR UPDATE`,
      [req.userId]
    );
    for (const charge of open.rows) {
      if (remaining <= 0) break;
      if (remaining >= charge.amount_cents) {
        await client.query(`UPDATE paylater_charges SET status='repaid', repaid_at=now() WHERE id=$1`, [charge.id]);
        remaining -= charge.amount_cents;
      }
    }
    const spent = toCents(parsed.data.amount) - remaining;
    await client.query('UPDATE users SET balance_cents = balance_cents - $1 WHERE id = $2', [spent, req.userId]);
    await client.query(
      `INSERT INTO transactions (user_id, type, amount_cents, description, icon, status) VALUES ($1,'payment',$2,'Pay Later repayment','💳','done')`,
      [req.userId, spent]
    );
    await client.query('COMMIT');
    res.json({ repaid: toEur(spent) });
  } catch (e) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'Repayment failed' });
  } finally {
    client.release();
  }
});

export default router;
