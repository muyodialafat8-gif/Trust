# TRUST compact website package

Contains four files: `index.html` (responsive website and basic Supabase auth), `config.js` (public Supabase config), `sw.js` (static-shell cache), and this README.

## Upload
Upload all four files to the root of the existing GitHub repository `muyodialafat8-gif/Trust`, replacing matching files. Commit the changes. Vercel should redeploy if connected to this repository.

## Network support
This build avoids remote font downloads and large frameworks. It caches the static website shell after a successful visit. Authentication and live data still need internet. This improves repeat loading on slow links but cannot guarantee reachability if a mobile operator blocks or cannot route to Vercel. A network-level connection refusal may require changing hosting provider; website code alone cannot guarantee a fix.

## Important: not a completed financial platform
This build provides the public landing page, responsive navigation, basic Supabase email/password authentication, and a best-effort profile lookup only. It does not yet implement invite enforcement, savings deposits/withdrawals, group ledger operations, loans, loan repayment, the 30%/70% profit split, Super Admin actions, MTN MoMo, Airtel Money, payment reconciliation, or a complete Row Level Security audit. Do not move real money through this build.

Before financial features go live, verify the exact database schema and every RLS policy; implement server-side authorization, role management, audit logs, payment callbacks and reconciliation; configure provider credentials as server-side secrets; and complete security/end-to-end testing.

`config.js` contains only the public Supabase publishable key. Never place Supabase service_role keys, database passwords, MTN secrets or Airtel secrets in browser files or GitHub.
