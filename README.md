# TRUST consolidated package

Contains a responsive navy/gold Vercel frontend, username/password invite-only auth Edge Function, authenticated savings/loan/admin API, and an isolated Supabase schema migration.

## Package contents
- Root: `index.html`, `config.js`, `sw.js` for Vercel.
- `supabase/migrations/001_trust_core.sql`: creates new `trust_*` tables and disables direct anon/authenticated table access. Existing tables are not modified.
- `supabase/functions/trust-auth`: username + password signup/login, full name and invitation code. Uses a private synthetic email identity internally; no email/phone shown to members.
- `supabase/functions/trust-api`: member dashboard, savings requests, loan applications, invite creation and server-side role changes/reviews.

## Deployment required — not a one-click completed launch
1. Back up Supabase. Run the migration in SQL Editor.
2. Deploy both functions using Supabase CLI: `supabase functions deploy trust-auth` and `supabase functions deploy trust-api`.
3. Ensure the functions have `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` as server-side secrets. Never place the service role key in `config.js`, HTML or GitHub.
4. Set function gateway JWT verification appropriately: `trust-auth` accepts unauthenticated requests but validates username/password itself; `trust-api` requires a user JWT.
5. Bootstrap the first Super Admin through a private, one-time operator procedure. The public API intentionally cannot create the first Super Admin. Do not assign the role from browser code.
6. Upload only root files (`index.html`, `config.js`, `sw.js`) to the Vercel-connected repository root. Backend folders must be deployed to Supabase, not Vercel.

## Important limitations
- This build records savings requests and loan applications; it does not transfer money or automatically settle withdrawals, repayments or loan disbursements.
- The agreed 30% manager / 70% contributors split is not yet calculated or distributed by the backend.
- MTN MoMo and Airtel Money are not live; merchant credentials, provider approval, callback verification and reconciliation must be added server-side.
- Group administration, loan funding workflow, repayment verification, full audit review, rate limiting and end-to-end security testing remain before real-money launch.
- Existing `profiles` and other legacy tables are untouched. Existing email-based accounts are not automatically converted to usernames.
- Do not use for real funds until the backend is deployed, first Super Admin bootstrapped and security reviewed.
