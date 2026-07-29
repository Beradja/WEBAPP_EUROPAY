import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { toCents, toEur } from '../utils/money.js';

const router = Router();
router.use(requireAuth);

const PLANS = [
  { id: 'travel', name: 'Travel Protection', premium: 4.99, coverage: 'Trip cancellation, delays & lost baggage up to €2,000' },
  { id: 'purchase', name: 'Purchase Protection', premium: 2.99, coverage: 'Theft & accidental damage on purchases for 90 days' },
  { id: 'phone', name: 'Phone Insurance', premium: 6.99, coverage: 'Screen damage, theft & liquid damage coverage' },
  { id: 'health', name: 'Health Top-up', premium: 9.99, coverage: 'Extra outpatient & dental coverage across the EU' },
];

router.get('/plans', (req, res) => res.json({ plans: PLANS }));

router.get('/policies', async (req, res) => {
  const rows = await query('SELECT * FROM insurance_policies WHERE user_id = $1 ORDER BY created_at DESC', [
    req.userId,
  ]);
  res.json({
    policies: rows.rows.map((p) => ({
      id: p.id,
      plan: p.plan,
      premium: toEur(p.premium_cents),
      coverage: p.coverage_desc,
      status: p.status,
      createdAt: p.created_at,
    })),
  });
});

const buySchema = z.object({ planId: z.string() });

router.post('/purchase', async (req, res) => {
  const parsed = buySchema.safeParse(req.body);
  const plan = PLANS.find((p) => p.id === parsed.data?.planId);
  if (!parsed.success || !plan) return res.status(400).json({ error: 'Choose a valid plan' });

  const u = await query('SELECT balance_cents FROM users WHERE id = $1', [req.userId]);
  const premiumCents = toCents(plan.premium);
  if (u.rows[0].balance_cents < premiumCents) return res.status(400).json({ error: 'Insufficient balance' });

  const result = await query(
    `INSERT INTO insurance_policies (user_id, plan, premium_cents, coverage_desc) VALUES ($1,$2,$3,$4) RETURNING *`,
    [req.userId, plan.name, premiumCents, plan.coverage]
  );
  await query('UPDATE users SET balance_cents = balance_cents - $1 WHERE id = $2', [premiumCents, req.userId]);
  await query(
    `INSERT INTO transactions (user_id, type, amount_cents, description, icon, status) VALUES ($1,'payment',$2,$3,'🛡️','done')`,
    [req.userId, premiumCents, `${plan.name} — monthly premium`]
  );
  res.status(201).json({ policy: result.rows[0] });
});

router.post('/policies/:id/cancel', async (req, res) => {
  const result = await query(
    `UPDATE insurance_policies SET status='cancelled' WHERE id=$1 AND user_id=$2 RETURNING id`,
    [req.params.id, req.userId]
  );
  if (!result.rows.length) return res.status(404).json({ error: 'Policy not found' });
  res.json({ ok: true });
});

export default router;
