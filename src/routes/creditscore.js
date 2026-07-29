import { Router } from 'express';
import { query } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const band = (score) => (score >= 750 ? 'Excellent' : score >= 650 ? 'Good' : score >= 550 ? 'Fair' : 'Needs work');

router.get('/', async (req, res) => {
  const u = await query('SELECT score, created_at FROM users WHERE id = $1', [req.userId]);
  const txCount = await query('SELECT count(*) FROM transactions WHERE user_id = $1', [req.userId]);
  const { score } = u.rows[0];
  res.json({
    score,
    band: band(score),
    max: 850,
    factors: [
      { label: 'Payment history', impact: 'positive', desc: 'On-time repayments on Pay Later' },
      { label: 'Account age', impact: score > 700 ? 'positive' : 'neutral', desc: 'Longer history builds trust' },
      { label: 'Transaction activity', impact: Number(txCount.rows[0].count) > 5 ? 'positive' : 'neutral', desc: `${txCount.rows[0].count} transactions on record` },
    ],
  });
});

export default router;
