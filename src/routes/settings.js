import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const u = await query('SELECT settings FROM users WHERE id = $1', [req.userId]);
  res.json({ settings: u.rows[0].settings });
});

const patchSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']).optional(),
  biometric: z.boolean().optional(),
  notifications: z.boolean().optional(),
  language: z.string().min(2).max(5).optional(),
  currency: z.string().length(3).optional(),
});

router.patch('/', async (req, res) => {
  const parsed = patchSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid settings payload' });

  const result = await query(
    `UPDATE users SET settings = settings || $1::jsonb WHERE id = $2 RETURNING settings`,
    [JSON.stringify(parsed.data), req.userId]
  );
  res.json({ settings: result.rows[0].settings });
});

export default router;
