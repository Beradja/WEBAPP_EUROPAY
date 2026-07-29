import { Router } from 'express';
import { z } from 'zod';
import { query, pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { toCents, toEur } from '../utils/money.js';

const router = Router();
router.use(requireAuth);

const APY = 3.2; // annual percentage yield shown to the user

router.get('/summary', async (req, res) => {
  const u = await query('SELECT balance_cents, save_balance_cents FROM users WHERE id = $1', [req.userId]);
  const saveBalance = toEur(u.rows[0].save_balance_cents);
  res.json({
    saveBalance,
    walletBalance: toEur(u.rows[0].balance_cents),
    apy: APY,
    dailyYield: Math.round(((saveBalance * (APY / 100)) / 365) * 100) / 100,
  });
});

const amountSchema = z.object({ amount: z.number().positive().max(100000) });

router.post('/deposit', async (req, res) => {
  const parsed = amountSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Enter a valid amount' });
  const cents = toCents(parsed.data.amount);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const u = await client.query('SELECT balance_cents FROM users WHERE id = $1 FOR UPDATE', [req.userId]);
    if (u.rows[0].balance_cents < cents) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Insufficient wallet balance' });
    }
    await client.query(
      'UPDATE users SET balance_cents = balance_cents - $1, save_balance_cents = save_balance_cents + $1 WHERE id = $2',
      [cents, req.userId]
    );
    await client.query(
      `INSERT INTO transactions (user_id, type, amount_cents, description, icon, status)
       VALUES ($1,'payment',$2,'Transfer to Save','🐷','done')`,
      [req.userId, cents]
    );
    await client.query('COMMIT');
    res.status(201).json({ ok: true });
  } catch (e) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'Deposit failed' });
  } finally {
    client.release();
  }
});

router.post('/withdraw', async (req, res) => {
  const parsed = amountSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Enter a valid amount' });
  const cents = toCents(parsed.data.amount);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const u = await client.query('SELECT save_balance_cents FROM users WHERE id = $1 FOR UPDATE', [req.userId]);
    if (u.rows[0].save_balance_cents < cents) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Insufficient Save balance' });
    }
    await client.query(
      'UPDATE users SET balance_cents = balance_cents + $1, save_balance_cents = save_balance_cents - $1 WHERE id = $2',
      [cents, req.userId]
    );
    await client.query(
      `INSERT INTO transactions (user_id, type, amount_cents, description, icon, status)
       VALUES ($1,'receive',$2,'Withdraw from Save','🐷','done')`,
      [req.userId, cents]
    );
    await client.query('COMMIT');
    res.status(201).json({ ok: true });
  } catch (e) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'Withdrawal failed' });
  } finally {
    client.release();
  }
});

export default router;
