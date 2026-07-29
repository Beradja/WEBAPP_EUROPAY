import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { toEur } from '../utils/money.js';

const router = Router();
router.use(requireAuth);

const serialize = (a) => ({
  id: a.id,
  bank: a.bank_name,
  icon: a.icon,
  last4: a.last4,
  balance: toEur(a.balance_cents),
});

router.get('/', async (req, res) => {
  const rows = await query('SELECT * FROM linked_accounts WHERE user_id = $1 ORDER BY created_at ASC', [
    req.userId,
  ]);
  res.json({ accounts: rows.rows.map(serialize) });
});

const connectSchema = z.object({
  bank: z.string().trim().min(1).max(60),
  icon: z.string().trim().min(1).max(8).default('🏦'),
});

router.post('/', async (req, res) => {
  const parsed = connectSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Choose a bank to connect' });
  const { bank, icon } = parsed.data;

  // Demo only: real integration would redirect through the bank's PSD2 consent flow
  // (e.g. via Tink, Nordigen/GoCardless, or Striga's own aggregation product) and never
  // fabricate a balance like this.
  const last4 = String(Math.floor(1000 + Math.random() * 9000));
  const balanceCents = Math.floor(Math.random() * 500000);

  try {
    const result = await query(
      `INSERT INTO linked_accounts (user_id, bank_name, icon, last4, balance_cents)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [req.userId, bank, icon, last4, balanceCents]
    );
    res.status(201).json({ account: serialize(result.rows[0]) });
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'That bank is already connected' });
    throw e;
  }
});

router.delete('/:id', async (req, res) => {
  const result = await query('DELETE FROM linked_accounts WHERE id = $1 AND user_id = $2 RETURNING id', [
    req.params.id,
    req.userId,
  ]);
  if (!result.rows.length) return res.status(404).json({ error: 'Account not found' });
  res.json({ ok: true });
});

export default router;
