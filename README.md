# TRUST Website Package — Version 2

Brand: **TRUST**  
Slogan: **Your money. Your future. Our TRUST.**  
Currency: UGX  
Design: premium navy and gold, responsive desktop and mobile layout.

## Included

- `index.html` — TRUST landing page and member workspace.
- `assets/styles.css` — responsive navy-and-gold styling and mobile navigation.
- `assets/app.js` — Supabase Auth, profile lookup, member dashboard, savings/group/loan reads, savings request and loan application submission.
- `config.js` — this project's Supabase URL and browser-safe public anon key.
- `config.example.js` — configuration template.
- `supabase/READ_ONLY_DIAGNOSTICS.sql` — read-only schema/RLS/policy inspection queries.

## Reference numbers

After Supabase successfully inserts a savings request or loan application, the site creates a readable reference from that row's UUID:

- `TRS-SAV-XXXXXXXXXX` for savings requests
- `TRS-LOAN-XXXXXXXXXX` for loan applications

The reference is a tracking label, not a payment-provider receipt or confirmation that money moved. The actual row UUID remains the database record identity. No existing database columns are repurposed to store a fake payment reference.

## Supabase connection

`config.js` points to the existing TRUST project. It contains only the public anon key, which is intended for browser use. Never put a Supabase `service_role` key, database password, MTN secret, or Airtel secret in this folder or in GitHub browser files.

## Important limitations — read before launch

This is a connected website frontend and request workflow, **not a production-ready real-money banking/lending system**.

Enabled in this build:
- Email/password Supabase Auth.
- Profile lookup for the signed-in user.
- Read attempts for the user's savings accounts, group memberships, savings requests and loan applications.
- Submit a pending savings request to `savings_requests`.
- Submit a pending loan application to `loan_applications`.
- Display tracking references after a successful insert.

Not enabled:
- MTN MoMo or Airtel Money API collections/disbursements.
- Actual deposits, withdrawals, balance adjustments or wallet transfers.
- Approving/funding loans, repayments or profit distribution.
- Super Admin money controls.
- Any change to the existing database schema or RLS policies.

These restrictions are intentional. The screenshots previously supplied show the table names and some columns, but do not establish that every RLS policy, signup trigger, foreign key, enum default, or server-side permission is correct. Inserts may be rejected by the current database policies; that is safer than bypassing them. Do not weaken RLS just to make the page work.

## Before real-money launch

1. Confirm the profile creation/signup trigger and invite-only membership workflow.
2. Ensure users cannot assign themselves `admin` or `super_admin` in their profile.
3. Enforce the sole owner's Super Admin authority on the server (for example, verified JWT claims/secure database authorization), not by trusting the browser role or hiding a menu.
4. Build Supabase Edge Functions for every privileged financial action. Validate caller identity and authorization inside every function.
5. Integrate MTN MoMo and Airtel Money using provider sandbox credentials first; verify callback signatures and use idempotency keys.
6. Use an append-only ledger. Correct errors with reversing/adjustment entries, never by silently editing/deleting posted financial records.
7. Write audit logs server-side for every privileged action. Require MFA/re-authentication and confirmations for withdrawals and sensitive changes.
8. Test RLS as anonymous, ordinary member, admin and Super Admin before enabling production operations.

## Upload to GitHub / Vercel

1. Extract this ZIP on your phone or computer.
2. Upload the **contents** of the extracted `TRUST-v2` folder into the root of the intended GitHub repository. Do not upload only the ZIP file.
3. Keep `index.html` at the repository root and preserve the `assets` and `supabase` folders.
4. Check that `config.js` is present. Do not expose any secret credentials.
5. Let Vercel create a Preview Deployment first. Test sign-in and read access before promoting it to Production.
6. Do not delete the currently working deployment until the preview has been tested.

If the database rejects a request insert, share the exact error message. Do not run random policy-changing SQL; first inspect `READ_ONLY_DIAGNOSTICS.sql` results.
