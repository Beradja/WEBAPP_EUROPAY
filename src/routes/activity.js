import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const EMOJI_BY_DESC = [
  [/dinner|restaurant|food/i, '🍕'],
  [/coffee/i, '☕'],
  [/gift|birthday/i, '🎁'],
  [/movie|cinema|ticket/i, '🎬'],
  [/rent/i, '🏠'],
];
const pickEmoji = (desc) => EMOJI_BY_DESC.find(([re]) => re.test(desc))?.[1] || '💸';

// Privacy-safe by design: amounts are intentionally never selected/returned here.
router.get('/feed', async (req, res) => {
  const rows = await query(
    `SELECT t.id, t.type, t.description, t.created_at, u.full_name AS counterparty_name
     FROM transactions t
     LEFT JOIN users u ON u.id = t.counterparty_user_id
     WHERE t.user_id = $1 AND t.type IN ('transfer_in','transfer_out')
     ORDER BY t.created_at DESC LIMIT 30`,
    [req.userId]
  );
  const me = await query('SELECT full_name FROM users WHERE id = $1', [req.userId]);
  const myName = me.rows[0]?.full_name || 'You';

  const reactions = await query(
    `SELECT transaction_id, emoji FROM activity_reactions WHERE user_id = $1 AND transaction_id = ANY($2)`,
    [req.userId, rows.rows.map((r) => r.id)]
  );
  const reactionMap = Object.fromEntries(reactions.rows.map((r) => [r.transaction_id, r.emoji]));

  res.json({
    feed: rows.rows.map((r) => ({
      id: r.id,
      a: r.type === 'transfer_out' ? 'You' : r.counterparty_name || 'Someone',
      b: r.type === 'transfer_out' ? r.counterparty_name || 'Someone' : 'You',
      emoji: pickEmoji(r.description),
      note: r.description,
      time: r.created_at,
      myReaction: reactionMap[r.id] || null,
    })),
  });
});

const reactSchema = z.object({ emoji: z.string().min(1).max(8) });

router.post('/:txId/react', async (req, res) => {
  const parsed = reactSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid reaction' });

  const owns = await query(
    `SELECT id FROM transactions WHERE id = $1 AND (user_id = $2 OR counterparty_user_id = $2)`,
    [req.params.txId, req.userId]
  );
  if (!owns.rows.length) return res.status(404).json({ error: 'Transaction not found' });

  const existing = await query(
    'SELECT emoji FROM activity_reactions WHERE transaction_id = $1 AND user_id = $2',
    [req.params.txId, req.userId]
  );

  if (existing.rows[0]?.emoji === parsed.data.emoji) {
    await query('DELETE FROM activity_reactions WHERE transaction_id = $1 AND user_id = $2', [
      req.params.txId,
      req.userId,
    ]);
    return res.json({ myReaction: null });
  }

  await query(
    `INSERT INTO activity_reactions (transaction_id, user_id, emoji) VALUES ($1,$2,$3)
     ON CONFLICT (transaction_id, user_id) DO UPDATE SET emoji = EXCLUDED.emoji`,
    [req.params.txId, req.userId, parsed.data.emoji]
  );
  res.json({ myReaction: parsed.data.emoji });
});

export default router;
