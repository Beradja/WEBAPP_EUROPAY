import { Router } from 'express';
import { z } from 'zod';
import { query, pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { toCents, toEur } from '../utils/money.js';

const router = Router();
router.use(requireAuth);

const genCode = () => Math.random().toString(36).slice(2, 8).toUpperCase();

const sendSchema = z.object({
  amount: z.number().positive().max(5000),
  slots: z.number().int().min(1).max(50),
  message: z.string().max(140).optional(),
});

router.post('/send', async (req, res) => {
  const parsed = sendSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  const { amount, slots, message } = parsed.data;

  const u = await query('SELECT balance_cents FROM users WHERE id = $1', [req.userId]);
  const cents = toCents(amount);
  if (u.rows[0].balance_cents < cents) return res.status(400).json({ error: 'Insufficient balance' });

  const code = genCode();
  const result = await query(
    `INSERT INTO red_packets (sender_id, total_cents, slots, message, code) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [req.userId, cents, slots, message || null, code]
  );
  await query('UPDATE users SET balance_cents = balance_cents - $1 WHERE id = $2', [cents, req.userId]);
  await query(
    `INSERT INTO transactions (user_id, type, amount_cents, description, icon, status) VALUES ($1,'payment',$2,'Red Packet sent','🧧','done')`,
    [req.userId, cents]
  );
  res.status(201).json({ packet: { ...result.rows[0], amount: toEur(cents) } });
});

router.get('/mine', async (req, res) => {
  const rows = await query('SELECT * FROM red_packets WHERE sender_id = $1 ORDER BY created_at DESC', [
    req.userId,
  ]);
  res.json({
    packets: rows.rows.map((p) => ({
      id: p.id,
      code: p.code,
      total: toEur(p.total_cents),
      slots: p.slots,
      slotsClaimed: p.slots_claimed,
      message: p.message,
      createdAt: p.created_at,
    })),
  });
});

const claimSchema = z.object({ code: z.string().trim().min(1) });

router.post('/claim', async (req, res) => {
  const parsed = claimSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Enter a valid code' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const p = await client.query('SELECT * FROM red_packets WHERE code = $1 FOR UPDATE', [
      parsed.data.code.toUpperCase(),
    ]);
    const packet = p.rows[0];
    if (!packet) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Invalid or expired code' });
    }
    if (packet.slots_claimed >= packet.slots) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'This red packet has already been fully claimed' });
    }
    const already = await client.query('SELECT id FROM red_packet_claims WHERE packet_id=$1 AND user_id=$2', [
      packet.id,
      req.userId,
    ]);
    if (already.rows.length) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: "You've already claimed this red packet" });
    }
    // Lucky-draw style random split within remaining budget, same spirit as the mobile app.
    const remainingSlots = packet.slots - packet.slots_claimed;
    const remainingCents = packet.total_cents - Math.round((packet.total_cents / packet.slots) * packet.slots_claimed);
    const share = remainingSlots === 1 ? remainingCents : Math.max(1, Math.round((remainingCents / remainingSlots) * (0.5 + Math.random())));

    await client.query('INSERT INTO red_packet_claims (packet_id, user_id, amount_cents) VALUES ($1,$2,$3)', [
      packet.id,
      req.userId,
      share,
    ]);
    await client.query('UPDATE red_packets SET slots_claimed = slots_claimed + 1 WHERE id = $1', [packet.id]);
    await client.query('UPDATE users SET balance_cents = balance_cents + $1 WHERE id = $2', [share, req.userId]);
    await client.query(
      `INSERT INTO transactions (user_id, type, amount_cents, description, icon, status) VALUES ($1,'receive',$2,'Red Packet claimed','🧧','done')`,
      [req.userId, share]
    );
    await client.query('COMMIT');
    res.status(201).json({ amount: toEur(share) });
  } catch (e) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'Claim failed' });
  } finally {
    client.release();
  }
});

export default router;
