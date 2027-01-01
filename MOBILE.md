# FinTrack AI — Mobile App & Web/Mobile Data Sync

The mobile app lives in `mobile/` and is built with **Expo + React Native (TypeScript)**.

## How sync works

Both apps share a **single source of truth** — the existing Supabase project:

```
Web (Next.js)  ──► Supabase Auth + Postgres (RLS: auth.uid() = user_id) ◄── Mobile (Expo)
       │                          │                                            │
       └──────────────── all CRUD via Next.js /api/* ──────────────────────────┘
                                  │
                    Supabase Realtime postgres_changes
                    (instant push to both platforms)
```

- **Same accounts:** Sign in with the same email/password on web and mobile. Supabase Auth issues a session with the same `user.id`.
- **Same data:** All mobile reads/writes go through the web backend's `/api/*` routes using `Authorization: Bearer <supabase access token>`, so validation and business logic (including transfers and FinBuddy AI) are identical on both platforms.
- **Per-user isolation:** `supabase/auth_migration.sql` enforces `auth.uid() = user_id` via RLS, so each user only sees their own records on both web and mobile.
- **Instant sync:** `mobile/src/lib/realtime.ts` subscribes to `postgres_changes` for the four tables filtered by `user_id`. Any insert/update/delete on web triggers a refresh on mobile (and vice versa). Pull-to-refresh is also available on every screen.
- **AI chatbot on mobile:** `mobile/src/screens/ChatScreen.tsx` calls `/api/chat` on the Next.js backend, keeping `OPENROUTER_API_KEY` strictly server-side.

## Setup

1. **Web backend env** (root `.env`) — already configured. Additionally set the allowed mobile origin for CORS:
   ```
   MOBILE_APP_ORIGIN=http://localhost:8081,https://your-web-app.vercel.app
   ```
   If omitted, the middleware in `src/middleware.ts` allows all origins (fine for development).

2. **Supabase Realtime** (optional but recommended): run `supabase/realtime_migration.sql` in the Supabase SQL Editor. This adds `transactions`, `accounts`, `loans`, `transfers` to the `supabase_realtime` publication with `REPLICA IDENTITY FULL` so `DELETE` events also match the `user_id` filter.

3. **Mobile env** — copy `mobile/.env.example` to `mobile/.env` and fill in:
   ```
   EXPO_PUBLIC_SUPABASE_URL=<same as NEXT_PUBLIC_SUPABASE_URL>
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<same as NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY>
   EXPO_PUBLIC_API_URL=<deployed web app URL, e.g. https://fintrack-ai.vercel.app>
   ```
   For local development on a physical phone, use your computer's LAN IP (`http://192.168.x.x:3000`) instead of `localhost`.
   Only publishable (public) keys go in `EXPO_PUBLIC_*` variables. Never put `OPENROUTER_API_KEY` or `CONNECTION_STRING` in the mobile app.

4. **Install & run**:
   ```bash
   cd mobile
   npm install
   npm start            # Expo Go / dev server
   npm run android      # Android emulator/device
   npm run ios          # iOS simulator/device (macOS)
   ```

5. **Build an Android APK (EAS cloud)**:
   ```bash
   cd mobile
   npx eas-cli login
   # EXPO_PUBLIC_* variables are stored as EAS project env vars (preview profile)
   npx eas-cli build --platform android --profile preview
   ```
   `eas.json` defines the `preview` profile as `buildType: apk`, so Expo prints a downloadable `.apk` URL when finished. Set those same `EXPO_PUBLIC_*` variables in EAS (`eas env:set --environment production ...`) before building a store bundle.

## Features in the mobile app

- Email/password sign in & sign up (same Supabase Auth users as web)
- Bottom tabs: Home (Dashboard), Activity (Transactions), Accounts, Loans, AI Chat
- Month selector, income/expense totals, "What you have" summary, recent transactions
- Full transaction CRUD with category chips and validation
- Bank/cash/wallet accounts + transfers between accounts
- Lent/borrowed money records with settle/reopen and delete
- FinBuddy AI chat (OpenRouter via the web backend) that can also record data
- Pull-to-refresh + Supabase Realtime live updates

## Testing web ↔ mobile sync

1. Sign in with the same account in the web app and the mobile app.
2. Add a transaction on mobile → it appears on web immediately (via Realtime).
3. Add an account or mark a loan settled on web → it appears on mobile immediately.
4. Ask FinBuddy on mobile to "Spent 500 on food" → confirm it shows up on web.
