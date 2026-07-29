// EuroPay ↔ Codego API client
// Endpoints and response shapes below are confirmed from api.codegotech.com/individual-api-docs.html
// This covers the Individual BaaS API's auth + KYC flow only — account/card/transfer endpoints
// require logging into your Codego dashboard for the full reference (apidoc.codegotech.com),
// which isn't public. Extend this file once you have that access.
import 'dotenv/config';

const BASE_URL = process.env.CODEGO_API_BASE_URL || 'https://connect1-sandbox.codegotech.com/api/individualbassapi';
const CLIENT_KEY = process.env.CODEGO_CLIENT_KEY; // goes in "Authorization: Basic <client key>"
const WHITELABEL_ID = process.env.CODEGO_WHITELABEL_ID;

async function codegoRequest(path, body) {
  if (!CLIENT_KEY || !WHITELABEL_ID) {
    throw new Error(
      'CODEGO_CLIENT_KEY / CODEGO_WHITELABEL_ID are not set. Add them to .env once Codego approves your sandbox request.'
    );
  }
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Basic ${CLIENT_KEY}`,
    },
    body: JSON.stringify({ whitelabel_id: WHITELABEL_ID, ...body }),
  });
  const data = await res.json();
  // Codego's API uses status:1/0 in the body rather than HTTP status codes for business errors —
  // keep both checks so real network/HTTP failures are still caught.
  if (!res.ok || data?.status === 0) {
    const err = new Error(data?.message || `Codego API error (${res.status})`);
    err.status = res.status;
    err.details = data;
    throw err;
  }
  return data;
}

// KYC status codes confirmed from docs: 1=link sent, 2=verified, 3=rejected, 4=partially rejected
export const KYC_STATUS = {
  LINK_SENT: 1,
  VERIFIED: 2,
  REJECTED: 3,
  PARTIALLY_REJECTED: 4,
};

export const codego = {
  // Step 1 of login — email + password. Returns is_live (0 = needs OTP verification).
  login: (email, password) => codegoRequest('/login', { email, password }),

  // Step 2 — completes login with the OTP the user received.
  verifyLogin: (email, otp) => codegoRequest('/verifyLogin', { email, otp }),

  checkKycStatus: (userId) => codegoRequest('/checkKycStatus', { user_id: userId }),

  // Re-sends the KYC verification link if the user didn't receive/complete it.
  sendKycLink: (userId) => codegoRequest('/sendkyclink', { user_id: userId }),

  notify: (userId, webToken) => codegoRequest('/notification', { user_id: userId, web_token: webToken }),
};
