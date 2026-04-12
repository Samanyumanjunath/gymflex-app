-- Fix gyms table for demo mode (mock auth, no real auth.users)
-- Run this in Supabase SQL Editor

-- 1. Drop ALL RLS policies on EVERY table that references gyms.owner_id
--    (gyms, availability_slots, bookings, payouts all have policies using owner_id)
DO $$
DECLARE
  pol RECORD;
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['gyms', 'availability_slots', 'bookings', 'payouts', 'users', 'passes']
  LOOP
    FOR pol IN
      SELECT policyname FROM pg_policies WHERE tablename = tbl AND schemaname = 'public'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, tbl);
    END LOOP;
  END LOOP;
END $$;

-- 2. Drop the FK constraint on owner_id
ALTER TABLE public.gyms DROP CONSTRAINT IF EXISTS gyms_owner_id_fkey;

-- 3. Change owner_id from uuid to text (stores "phone::ownerName")
ALTER TABLE public.gyms ALTER COLUMN owner_id TYPE text USING owner_id::text;

-- 4. Allow null owner_id for mock gyms
ALTER TABLE public.gyms ALTER COLUMN owner_id DROP NOT NULL;

-- 5. Allow null lat/lng (admin-onboarded gyms don't have coordinates)
ALTER TABLE public.gyms ALTER COLUMN lat DROP NOT NULL;
ALTER TABLE public.gyms ALTER COLUMN lng DROP NOT NULL;

-- 6. Create simple open demo policies on all tables
-- gyms
CREATE POLICY "gyms: anyone can read" ON public.gyms FOR SELECT USING (true);
CREATE POLICY "gyms: anyone can insert" ON public.gyms FOR INSERT WITH CHECK (true);
CREATE POLICY "gyms: anyone can update" ON public.gyms FOR UPDATE USING (true);
CREATE POLICY "gyms: anyone can delete" ON public.gyms FOR DELETE USING (true);

-- availability_slots
CREATE POLICY "slots: anyone can read" ON public.availability_slots FOR SELECT USING (true);
CREATE POLICY "slots: anyone can insert" ON public.availability_slots FOR INSERT WITH CHECK (true);
CREATE POLICY "slots: anyone can update" ON public.availability_slots FOR UPDATE USING (true);
CREATE POLICY "slots: anyone can delete" ON public.availability_slots FOR DELETE USING (true);

-- bookings
CREATE POLICY "bookings: anyone can read" ON public.bookings FOR SELECT USING (true);
CREATE POLICY "bookings: anyone can insert" ON public.bookings FOR INSERT WITH CHECK (true);
CREATE POLICY "bookings: anyone can update" ON public.bookings FOR UPDATE USING (true);

-- payouts
CREATE POLICY "payouts: anyone can read" ON public.payouts FOR SELECT USING (true);

-- passes
CREATE POLICY "passes: anyone can read" ON public.passes FOR SELECT USING (true);

-- users
CREATE POLICY "users: anyone can read" ON public.users FOR SELECT USING (true);
CREATE POLICY "users: anyone can insert" ON public.users FOR INSERT WITH CHECK (true);
CREATE POLICY "users: anyone can update" ON public.users FOR UPDATE USING (true);

-- 7. Drop the admin_onboarded_gyms table (no longer needed)
DROP TABLE IF EXISTS public.admin_onboarded_gyms CASCADE;
