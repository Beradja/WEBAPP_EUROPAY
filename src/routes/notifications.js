import { Router } from 'express';
import { query } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const rows = await query('SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50', [
    req.userId,
  ]);
  res.json({
    notifications: rows.rows.map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      icon: n.icon,
      read: n.read,
      createdAt: n.created_at,
    })),
  });
});

router.patch('/:id/read', async (req, res) => {
  const result = await query('UPDATE notifications SET read = TRUE WHERE id = $1 AND user_id = $2 RETURNING id', [
    req.params.id,
    req.userId,
  ]);
  if (!result.rows.length) return res.status(404).json({ error: 'Notification not found' });
  res.json({ ok: true });
});

router.patch('/read-all', async (req, res) => {
  await query('UPDATE notifications SET read = TRUE WHERE user_id = $1', [req.userId]);
  res.json({ ok: true });
});

export default router;
