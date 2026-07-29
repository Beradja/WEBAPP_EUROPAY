import { Router } from 'express';
import { query } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const u = await query('SELECT referral_code FROM users WHERE id = $1', [req.userId]);
  const referred = await query('SELECT full_name, created_at FROM users WHERE referred_by = $1', [
    u.rows[0].referral_code,
  ]);
  res.json({
    code: u.rows[0].referral_code,
    referredCount: referred.rows.length,
    referred: referred.rows.map((r) => ({ name: r.full_name, joinedAt: r.created_at })),
    rewardPerReferral: { referrer: 10, referee: 5 },
  });
});

export default router;
