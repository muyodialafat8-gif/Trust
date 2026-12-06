# TRUST complete website package

Keep the file names and folders exactly as shown:

```text
Trust/
├── index.html
├── config.js
├── config.example.js
├── README.md
├── LAUNCH-CHECKLIST.txt
├── assets/
│   ├── app.js
│   └── styles.css
└── supabase/
    └── READ_ONLY_DIAGNOSTICS.sql
```

Upload the five root files to the repository root. Upload `app.js` and `styles.css` inside `assets/`. Upload the SQL file inside `supabase/`. Add your Supabase anon/public or publishable key to `config.js`. Never expose a service_role key, database password or admin password.

This is a responsive preview foundation with Supabase email/password authentication and a profile lookup. It is NOT a production financial platform: no real deposits, withdrawals, balance calculations, loan funding/repayment, MTN MoMo/Airtel Money integration or production Super Admin console are enabled. Complete secure backend authorization, RLS review and payment testing before handling real funds.
