import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { toCents, toEur } from '../utils/money.js';

const router = Router();
router.use(requireAuth);

const CATEGORIES = {
  recharge: { icon: '📱', label: 'Mobile Recharge' },
  transport: { icon: '🚇', label: 'Transport' },
  food: { icon: '🍽️', label: 'Food Delivery' },
  hotels: { icon: '🏨', label: 'Hotels' },
  flights: { icon: '✈️', label: 'Flights' },
  health: { icon: '🏥', label: 'Health' },
  ride: { icon: '🚗', label: 'Ride' },
  shopping: { icon: '🛍️', label: 'Shopping' },
};

router.get('/categories', (req, res) => res.json({ categories: CATEGORIES }));

router.get('/history/:category', async (req, res) => {
  if (!CATEGORIES[req.params.category]) return res.status(404).json({ error: 'Unknown category' });
  const rows = await query(
    'SELECT * FROM lifestyle_purchases WHERE user_id = $1 AND category = $2 ORDER BY created_at DESC LIMIT 30',
    [req.userId, req.params.category]
  );
  res.json({ purchases: rows.rows.map((p) => ({ id: p.id, amount: toEur(p.amount_cents), desc: p.description, date: p.created_at })) });
});

const purchaseSchema = z.object({
  category: z.enum(['recharge', 'transport', 'food', 'hotels', 'flights', 'health', 'ride', 'shopping']),
  amount: z.number().positive().max(20000),
  desc: z.string().trim().min(1).max(140),
});

router.post('/purchase', async (req, res) => {
  const parsed = purchaseSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  const { category, amount, desc } = parsed.data;
  const cents = toCents(amount);

  const u = await query('SELECT balance_cents FROM users WHERE id = $1', [req.userId]);
  if (u.rows[0].balance_cents < cents) return res.status(400).json({ error: 'Insufficient balance' });

  const meta = CATEGORIES[category];
  await query('UPDATE users SET balance_cents = balance_cents - $1 WHERE id = $2', [cents, req.userId]);
  await query('INSERT INTO lifestyle_purchases (user_id, category, amount_cents, description) VALUES ($1,$2,$3,$4)', [
    req.userId,
    category,
    cents,
    desc,
  ]);
  const tx = await query(
    `INSERT INTO transactions (user_id, type, amount_cents, description, icon, status) VALUES ($1,'payment',$2,$3,$4,'done') RETURNING *`,
    [req.userId, cents, desc, meta.icon]
  );
  await query('UPDATE users SET points = points + $1 WHERE id = $2', [Math.max(1, Math.floor(amount / 10)), req.userId]);
  res.status(201).json({ transaction: tx.rows[0] });
});

export default router;
