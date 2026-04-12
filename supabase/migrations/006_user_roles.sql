-- 006_user_roles.sql
-- Adds role column to users table so admins can be flagged from Supabase dashboard.
-- Also opens RLS on users table for demo mode (allow all reads/writes).

-- Add role column (default 'user', admin sets to 'admin' via Supabase Table Editor)
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'user'
    CHECK (role IN ('admin', 'partner', 'user'));

-- Open RLS on users for demo (same pattern as gyms table)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users_open" ON public.users;
CREATE POLICY "users_open" ON public.users
  FOR ALL USING (true) WITH CHECK (true);
