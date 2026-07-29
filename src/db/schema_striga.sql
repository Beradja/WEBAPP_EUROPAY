-- Adds columns to bridge local records to their Striga counterparts.
-- Safe to run multiple times (IF NOT EXISTS guards).
-- Run with: psql -h localhost -U europay -d europay -f src/db/schema_striga.sql
-- (or it runs automatically as part of `npm run migrate`)

ALTER TABLE users ADD COLUMN IF NOT EXISTS striga_user_id TEXT UNIQUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS kyc_status TEXT NOT NULL DEFAULT 'not_started'
  CHECK (kyc_status IN ('not_started','pending','approved','rejected'));
ALTER TABLE users ADD COLUMN IF NOT EXISTS eur_account_id TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS iban TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS bic TEXT;

ALTER TABLE cards ADD COLUMN IF NOT EXISTS striga_card_id TEXT UNIQUE;

-- Mirrors Striga transaction/card webhook events locally so the app has fast history
-- without calling Striga on every page load. Source of truth is still Striga.
CREATE TABLE IF NOT EXISTS striga_webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  processed BOOLEAN NOT NULL DEFAULT FALSE,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
