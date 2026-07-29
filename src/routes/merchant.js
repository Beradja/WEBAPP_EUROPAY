import { Router } from 'express';
import { z } from 'zod';
import { query, pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { toCents, toEur } from '../utils/money.js';

const router = Router();
router.use(requireAuth);

const serialize = (c) => ({
  id: c.id,
  amount: toEur(c.amount_cents),
  note: c.note,
  status: c.status,
  createdAt: c.created_at,
});

const createSchema = z.object({ amount: z.number().positive().max(50000), note: z.string().max(140).optional() });

router.post('/charge', async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Enter a valid amount' });
  const { amount, note } = parsed.data;

  const result = await query(
    `INSERT INTO merchant_charges (user_id, amount_cents, note) VALUES ($1,$2,$3) RETURNING *`,
    [req.userId, toCents(amount), note || null]
  );
  res.status(201).json({ charge: serialize(result.rows[0]) });
});

router.get('/charge/:id', async (req, res) => {
  const result = await query('SELECT * FROM merchant_charges WHERE id = $1 AND user_id = $2', [
    req.params.id,
    req.userId,
  ]);
  if (!result.rows.length) return res.status(404).json({ error: 'Charge not found' });
  res.json({ charge: serialize(result.rows[0]) });
});

// Demo-only: simulates a customer completing payment on this charge. A real merchant
// integration would flip this via a payment-network webhook, not a client-called endpoint.
router.post('/charge/:id/simulate-complete', async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const chargeRes = await client.query(
      'SELECT * FROM merchant_charges WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [req.params.id, req.userId]
    );
    const charge = chargeRes.rows[0];
    if (!charge) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Charge not found' });
    }
    if (charge.status !== 'pending') {
      await client.query('ROLLBACK');
      return res.json({ charge: serialize(charge) });
    }
    await client.query('UPDATE users SET balance_cents = balance_cents + $1 WHERE id = $2', [
      charge.amount_cents,
      req.userId,
    ]);
    await client.query(
      `INSERT INTO transactions (user_id, type, amount_cents, description, icon, status)
       VALUES ($1,'receive',$2,$3,'🏪','done')`,
      [req.userId, charge.amount_cents, charge.note || 'Merchant payment received']
    );
    const updated = await client.query(
      `UPDATE merchant_charges SET status='completed', completed_at=now() WHERE id=$1 RETURNING *`,
      [charge.id]
    );
    await client.query('COMMIT');
    res.json({ charge: serialize(updated.rows[0]) });
  } catch (e) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'Could not complete charge' });
  } finally {
    client.release();
  }
});

export default router;
