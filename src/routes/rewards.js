import { Router } from 'express';
import { query } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const CATALOG = [
  { id: 'r1', label: '€5 wallet credit', cost: 500, icon: '💶' },
  { id: 'r2', label: 'Free physical card', cost: 1200, icon: '💳' },
  { id: 'r3', label: '1 month Save APY boost', cost: 800, icon: '📈' },
  { id: 'r4', label: 'Priority support badge', cost: 300, icon: '⭐' },
];

const LEVELS = [
  { name: 'Bronze', min: 0 },
  { name: 'Silver', min: 2000 },
  { name: 'Gold', min: 6000 },
  { name: 'Platinum', min: 12000 },
];

router.get('/', async (req, res) => {
  const u = await query('SELECT points, level FROM users WHERE id = $1', [req.userId]);
  const { points, level } = u.rows[0];
  const idx = LEVELS.findIndex((l) => l.name === level);
  const next = LEVELS[idx + 1];
  res.json({ points, level, catalog: CATALOG, nextLevel: next ? { name: next.name, pointsNeeded: next.min - points } : null });
});

router.post('/redeem/:id', async (req, res) => {
  const item = CATALOG.find((c) => c.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Reward not found' });

  const u = await query('SELECT points FROM users WHERE id = $1', [req.userId]);
  if (u.rows[0].points < item.cost) return res.status(400).json({ error: 'Not enough points' });

  await query('UPDATE users SET points = points - $1 WHERE id = $2', [item.cost, req.userId]);
  if (item.id === 'r1') {
    await query('UPDATE users SET balance_cents = balance_cents + 500 WHERE id = $1', [req.userId]);
    await query(
      `INSERT INTO transactions (user_id, type, amount_cents, description, icon, status) VALUES ($1,'receive',500,'Reward redeemed: €5 credit','🎁','done')`,
      [req.userId]
    );
  }
  res.json({ ok: true, redeemed: item.label });
});

export default router;
