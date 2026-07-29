# EuroPay Web

The desktop/web dashboard users land on after logging in or signing up — built with React + TypeScript + Vite + Tailwind v4 + React Router, talking to the real `europay-backend` API.

This is a **separate app from the mobile-style prototype** (`europay-updated.zip`). It's designed for wider screens: persistent sidebar navigation instead of a bottom tab bar, multi-column layouts, and a desktop-appropriate information density — while keeping the same brand colors, gradients, and voice.

## Pages
- `/login`, `/signup` — real auth forms wired to the backend (no more front-end-only simulation)
- `/app/home` — balance, quick actions, recent activity
- `/app/wallet` — full transaction history + top up
- `/app/send` — transfer to another EuroPay user by email
- `/app/cards` — card list, order new card, freeze/unfreeze
- `/app/chat` — conversations with contacts
- `/app/me` — profile, membership tier, settings entry points

## Setup
1. Make sure `europay-backend` is running (defaults to `http://localhost:4000`).
2. Configure `.env`:
   ```
   VITE_API_URL=http://localhost:4000
   ```
3. Install and run:
   ```bash
   npm install
   npm run dev
   ```
   Opens on `http://localhost:5173`.

## How auth works
- JWT is stored in `localStorage` under `europay_token` and attached to every request via `src/lib/api.ts`.
- `AuthContext` (`src/context/AuthContext.tsx`) loads the current user on mount if a token exists, and exposes `login`, `signup`, `logout`, `refreshUser`.
- `ProtectedRoute` redirects to `/login` if there's no authenticated user.

## Connecting the marketing landing page
The landing page delivered earlier (`europay-landing.html`) currently simulates login/signup locally. To wire it to this real app, point its "Log in" / "Get started" buttons to this app's `/login` and `/signup` routes (e.g. `https://app.europay.eu/login`) instead of opening the in-page modal — everything else (design, app-store buttons) stays the same.

## Next steps toward production
- Swap `localStorage` JWT storage for httpOnly cookies once served from the same domain as the API (more secure against XSS).
- Add refresh tokens if you want sessions longer than the JWT's 7-day expiry without re-login.
- Point `VITE_API_URL` at your deployed backend URL when you move off `localhost`.
