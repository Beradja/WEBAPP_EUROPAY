import { Router } from 'express';
import { query } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

// Static for now — in production this would come from a partner-managed offers table,
// never a third-party ad network.
const OFFERS = [
  { id: 'o1', brand: 'Sephora', icon: '💄', pct: 10, desc: '10% back on beauty purchases' },
  { id: 'o2', brand: 'Decathlon', icon: '⚽', pct: 8, desc: '8% back on sportswear this week' },
  { id: 'o3', brand: 'FlixBus', icon: '🚌', pct: 15, desc: '15% back on intercity bus travel' },
  { id: 'o4', brand: 'MediaMarkt', icon: '🔌', pct: 5, desc: '5% back on electronics' },
  { id: 'o5', brand: 'Deliveroo', icon: '🛵', pct: 12, desc: '12% back on your next 3 orders' },
];

router.get('/', async (req, res) => {
  const claimed = await query('SELECT offer_id FROM claimed_offers WHERE user_id = $1', [req.userId]);
  const claimedIds = new Set(claimed.rows.map((r) => r.offer_id));
  res.json({ offers: OFFERS.map((o) => ({ ...o, claimed: claimedIds.has(o.id) })) });
});

router.post('/:id/claim', async (req, res) => {
  const offer = OFFERS.find((o) => o.id === req.params.id);
  if (!offer) return res.status(404).json({ error: 'Offer not found' });

  try {
    await query('INSERT INTO claimed_offers (user_id, offer_id) VALUES ($1,$2)', [req.userId, offer.id]);
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'Already claimed' });
    throw e;
  }
  await query('UPDATE users SET points = points + 20 WHERE id = $1', [req.userId]);
  res.status(201).json({ ok: true, pointsAwarded: 20 });
});

export default router;
