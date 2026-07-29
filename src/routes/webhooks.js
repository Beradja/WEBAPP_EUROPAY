import { Router } from 'express';
import crypto from 'node:crypto';
import { query } from '../db/pool.js';

const router = Router();

// Striga signs webhooks so you can verify the payload actually came from them.
// Confirm the exact header name + signing scheme in docs.striga.com/reference/webhooks
// once you have sandbox access — this checks a generic HMAC-SHA256 over the raw body,
// which is the most common pattern and a safe starting point to adapt.
function isValidWebhookSignature(rawBody, signatureHeader) {
  const secret = process.env.STRIGA_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signatureHeader));
  } catch {
    return false;
  }
}

router.post('/striga', async (req, res) => {
  const signature = req.headers['x-striga-signature'];
  const rawBody = JSON.stringify(req.body);

  if (process.env.STRIGA_WEBHOOK_SECRET && !isValidWebhookSignature(rawBody, signature)) {
    return res.status(401).json({ error: 'Invalid webhook signature' });
  }

  const { eventType } = req.body || {};

  // Always store the raw event first — never lose data even if our handling logic below has a bug.
  await query('INSERT INTO striga_webhook_events (event_type, payload) VALUES ($1, $2)', [
    eventType || 'unknown',
    req.body,
  ]);

  switch (eventType) {
    case 'kyc.approved':
      // TODO: look up user by strigaUserId in payload, set kyc_status='approved',
      // call striga.getUserWallets() + striga.enrichAccount() to store eur_account_id/iban/bic.
      break;
    case 'kyc.rejected':
      // TODO: set kyc_status='rejected', notify the user to retry.
      break;
    case 'transaction.completed':
      // TODO: mirror the transaction into the local `transactions` table for fast history views.
      break;
    case 'card.transaction':
      // TODO: same idea for card spend events.
      break;
    default:
      // Unknown event type — it's already saved above for later inspection.
      break;
  }

  res.json({ received: true });
});

export default router;
