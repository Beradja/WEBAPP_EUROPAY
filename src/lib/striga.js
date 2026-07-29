// EuroPay ↔ Striga API client
// HMAC signing algorithm confirmed from https://docs.striga.com/reference/js-hmac-sample-snippet
// IMPORTANT: from Striga API v1 onwards, the "/api/v1" root is NOT included in the HMAC path calculation.
import crypto from 'node:crypto';
import 'dotenv/config';

const API_BASE_URL = process.env.STRIGA_API_BASE_URL || 'https://sandbox.striga.com/api/v1';
const API_KEY = process.env.STRIGA_API_KEY;
const API_SECRET = process.env.STRIGA_API_SECRET;

export function calcSignature(method, path, body) {
  const hmac = crypto.createHmac('sha256', API_SECRET);
  const time = Date.now().toString();
  hmac.update(time);
  hmac.update(method.toUpperCase());
  hmac.update(path); // path WITHOUT the /api/v1 prefix, e.g. "/user"
  const contentHash = crypto.createHash('md5');
  contentHash.update(JSON.stringify(body ?? {}));
  hmac.update(contentHash.digest('hex'));
  return `HMAC ${time}:${hmac.digest('hex')}`;
}

/**
 * Low-level signed request to Striga. `path` must start with "/" and must NOT include "/api/v1".
 */
async function strigaRequest(method, path, body) {
  if (!API_KEY || !API_SECRET) {
    throw new Error(
      'STRIGA_API_KEY / STRIGA_API_SECRET are not set. Add them to .env once you have sandbox access.'
    );
  }
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      'api-key': API_KEY,
      authorization: calcSignature(method, path, body),
      'Content-Type': 'application/json',
    },
    body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    const message = data?.message || data?.error || `Striga API error (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.details = data;
    throw err;
  }
  return data;
}

// ---- Wrapper functions, one per Striga concept we need ----
// NOTE: exact request/response field names should be double-checked against
// https://docs.striga.com/reference when you have sandbox access — these wrappers
// cover the documented shape but Striga does version their fields over time.

export const striga = {
  // Create a Striga identity for a EuroPay user right after local signup.
  createUser: ({ firstName, lastName, email, mobile }) =>
    strigaRequest('POST', '/user', { firstName, lastName, email, mobile }),

  getUser: (userId) => strigaRequest('GET', `/user/${userId}`),

  // Kicks off the SumSub-powered KYC flow; returns a short-lived token for the frontend SDK.
  startKyc: (userId) => strigaRequest('POST', '/user/kyc/start', { userId }),

  // Once KYC is approved, Striga auto-creates a wallet with per-currency accounts for the user.
  getUserWallets: (userId) => strigaRequest('GET', `/user/${userId}/wallets`),

  // Enrich a EUR account with real deposit credentials (IBAN + BIC).
  enrichAccount: ({ userId, accountId }) =>
    strigaRequest('POST', '/wallets/account/enrich', { userId, accountId }),

  // Move funds between two accounts under the same Striga wallet/ecosystem.
  swap: ({ userId, sourceAccountId, destinationAccountId, amount, memo }) =>
    strigaRequest('POST', '/wallets/swap', { userId, sourceAccountId, destinationAccountId, amount, memo }),

  // Card issuing — check docs.striga.com/reference/plug-and-play-visa-cards first;
  // Striga recommends starting with "Hosted Cards" before full custom card management.
  createCard: ({ userId, accountId, type, threeDSecurePassword }) =>
    strigaRequest('POST', '/cards', { userId, accountId, cardType: type, threeDSecurePassword }),

  getCardsByUser: (userId) => strigaRequest('GET', `/cards/user/${userId}`),
};
