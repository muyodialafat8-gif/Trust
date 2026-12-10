# TRUST — Simple website build

This package contains three files:
- `index.html` — responsive TRUST website, member login and read-only member workspace.
- `config.js` — Supabase public browser configuration.
- `README.md` — setup and safety notes.

## Before deploying
1. The Supabase project URL and public publishable key are already filled in `config.js`.
2. Upload all three files to the root of the existing GitHub repository, replacing the old `index.html` and `config.js`, then commit.
3. Wait for Vercel to deploy, then open the website.
4. Never add a `service_role` key, secret key, database password, MTN secret or Airtel secret to browser files or GitHub.

## What this build does
- Premium navy-and-gold responsive TRUST landing page.
- Supabase email/password sign-up and sign-in.
- Looks up the signed-in member's `profiles` record.
- Attempts read-only member views of savings accounts, group memberships and loan applications.
- Does not invent balances or perform money movement.

## Important limitations
This is a safe website foundation, not a production-ready financial system. The existing database schema and RLS expressions have not been fully verified from the available screenshots. Read queries are best-effort and will show a message if a column or policy differs.

No deposits, withdrawals, loan funding, repayments, profit distribution, or Super Admin privilege changes are enabled. Those require reviewed database migrations/RLS and server-side functions. MTN MoMo and Airtel Money require merchant onboarding, credentials stored as server-side secrets, provider callbacks, reconciliation and live verification. Keep real-money operations disabled until those steps are complete.

## Existing Supabase project
`https://fljcqrusnqtchqfhxmhm.supabase.co`
