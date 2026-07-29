import { Router } from 'express';
import { z } from 'zod';
import { query, pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { toCents, toEur } from '../utils/money.js';

const router = Router();
router.use(requireAuth);

const serialize = (l, me) => ({
  id: l.id,
  amount: toEur(l.amount_cents),
  price: toEur(l.price_cents),
  currency: l.currency,
  paymentMethod: l.payment_method,
  status: l.status,
  isMine: l.seller_id === me,
  createdAt: l.created_at,
});

router.get('/listings', async (req, res) => {
  const rows = await query(
    `SELECT l.*, u.full_name AS seller_name FROM p2p_listings l JOIN users u ON u.id = l.seller_id
     WHERE l.status = 'open' ORDER BY l.created_at DESC LIMIT 50`
  );
  res.json({ listings: rows.rows.map((l) => ({ ...serialize(l, req.userId), sellerName: l.seller_name })) });
});

router.get('/my-listings', async (req, res) => {
  const rows = await query('SELECT * FROM p2p_listings WHERE seller_id = $1 ORDER BY created_at DESC', [
    req.userId,
  ]);
  res.json({ listings: rows.rows.map((l) => serialize(l, req.userId)) });
});

const createSchema = z.object({
  amount: z.number().positive().max(50000),
  price: z.number().positive().max(50000),
  paymentMethod: z.string().trim().min(1).max(30).default('SEPA'),
});

router.post('/listings', async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  const { amount, price, paymentMethod } = parsed.data;

  const u = await query('SELECT balance_cents FROM users WHERE id = $1', [req.userId]);
  if (u.rows[0].balance_cents < toCents(amount)) return res.status(400).json({ error: 'Insufficient balance to list' });

  const result = await query(
    `INSERT INTO p2p_listings (seller_id, amount_cents, price_cents, payment_method) VALUES ($1,$2,$3,$4) RETURNING *`,
    [req.userId, toCents(amount), toCents(price), paymentMethod]
  );
  await query('UPDATE users SET balance_cents = balance_cents - $1 WHERE id = $2', [toCents(amount), req.userId]);
  res.status(201).json({ listing: serialize(result.rows[0], req.userId) });
});

router.post('/listings/:id/cancel', async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const l = await client.query(
      `SELECT * FROM p2p_listings WHERE id = $1 AND seller_id = $2 AND status = 'open' FOR UPDATE`,
      [req.params.id, req.userId]
    );
    if (!l.rows.length) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Listing not found or already filled' });
    }
    await client.query(`UPDATE p2p_listings SET status='cancelled' WHERE id=$1`, [req.params.id]);
    await client.query('UPDATE users SET balance_cents = balance_cents + $1 WHERE id = $2', [
      l.rows[0].amount_cents,
      req.userId,
    ]);
    await client.query('COMMIT');
    res.json({ ok: true });
  } catch (e) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'Could not cancel listing' });
  } finally {
    client.release();
  }
});

router.post('/listings/:id/buy', async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const l = await client.query(`SELECT * FROM p2p_listings WHERE id = $1 AND status = 'open' FOR UPDATE`, [
      req.params.id,
    ]);
    const listing = l.rows[0];
    if (!listing) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Listing not found or already filled' });
    }
    if (listing.seller_id === req.userId) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: "You can't buy your own listing" });
    }
    const buyer = await client.query('SELECT balance_cents FROM users WHERE id = $1 FOR UPDATE', [req.userId]);
    if (buyer.rows[0].balance_cents < listing.price_cents) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Insufficient balance' });
    }
    await client.query('UPDATE users SET balance_cents = balance_cents - $1 WHERE id = $2', [
      listing.price_cents,
      req.userId,
    ]);
    await client.query('UPDATE users SET balance_cents = balance_cents + $1 WHERE id = $2', [
      listing.price_cents,
      listing.seller_id,
    ]);
    await client.query('UPDATE users SET balance_cents = balance_cents + $1 WHERE id = $2', [
      listing.amount_cents,
      req.userId,
    ]);
    await client.query(`UPDATE p2p_listings SET status='filled', buyer_id=$1, filled_at=now() WHERE id=$2`, [
      req.userId,
      listing.id,
    ]);
    await client.query(
      `INSERT INTO transactions (user_id, type, amount_cents, description, icon, status) VALUES ($1,'receive',$2,'P2P trade completed','🌍','done')`,
      [req.userId, listing.amount_cents]
    );
    await client.query(
      `INSERT INTO transactions (user_id, type, amount_cents, description, icon, status) VALUES ($1,'receive',$2,'P2P sale completed','🌍','done')`,
      [listing.seller_id, listing.price_cents]
    );
    await client.query('COMMIT');
    res.json({ ok: true });
  } catch (e) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'Trade failed' });
  } finally {
    client.release();
  }
});

export default router;
