-- READ-ONLY checks for the existing TRUST Supabase schema.
-- Run these in Supabase SQL Editor. They do not create, alter or delete anything.

-- 1) Tables currently present in public schema
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
ORDER BY table_name;

-- 2) Columns and data types for TRUST tables
SELECT table_name, column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN (
    'profiles','group_members','invitations','ledger_entries','savings_accounts',
    'savings_groups','savings_requests','loan_applications','loan_funding',
    'loan_repayments','audit_logs'
  )
ORDER BY table_name, ordinal_position;

-- 3) Row Level Security status
SELECT n.nspname AS schema_name, c.relname AS table_name, c.relrowsecurity AS rls_enabled,
       c.relforcerowsecurity AS rls_forced
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind = 'r'
ORDER BY c.relname;

-- 4) Existing policies
SELECT tablename, policyname, cmd, roles, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;
