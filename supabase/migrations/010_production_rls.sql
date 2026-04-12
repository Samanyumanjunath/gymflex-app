-- 010_production_rls.sql
-- Replaces open demo policies (from 002, 004, 006) with production-grade RLS.
-- Run this AFTER all other migrations on the production Supabase project.
-- Safe to re-run: uses DROP IF EXISTS before creating.

-- ─────────────────────────────────────────────
-- 1. DROP ALL OPEN DEMO POLICIES
-- ─────────────────────────────────────────────
DO $$
DECLARE
  pol RECORD;
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['gyms', 'gym_bookings', 'users', 'availability_slots', 'bookings', 'payouts', 'passes']
  LOOP
    FOR pol IN
      SELECT policyname FROM pg_policies WHERE tablename = tbl AND schemaname = 'public'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, tbl);
    END LOOP;
  END LOOP;
END $$;

-- ─────────────────────────────────────────────
-- 2. SECURITY DEFINER HELPERS
-- These bypass RLS on the users table internally to avoid recursive checks.
-- ─────────────────────────────────────────────

-- Returns true if the currently logged-in user has admin role
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Returns the phone of the currently logged-in user (e.g. '+917012345678')
CREATE OR REPLACE FUNCTION public.current_user_phone()
RETURNS text AS $$
  SELECT phone FROM public.users WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ─────────────────────────────────────────────
-- 3. USERS TABLE POLICIES
-- ─────────────────────────────────────────────
-- Users read their own profile only; admin reads all users
CREATE POLICY "users: read" ON public.users
  FOR SELECT USING (auth.uid() = id OR is_admin());

-- User can insert their own profile row (happens at OTP signup)
CREATE POLICY "users: insert own" ON public.users
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Users update their own profile; admin can update any user
CREATE POLICY "users: update" ON public.users
  FOR UPDATE USING (auth.uid() = id OR is_admin());

-- ─────────────────────────────────────────────
-- 4. GYMS TABLE POLICIES
-- owner_id is stored as text "phone::ownerName" (not a UUID)
-- ─────────────────────────────────────────────

-- Anyone (incl. unauthenticated) can browse active gyms; admin sees all
CREATE POLICY "gyms: read" ON public.gyms
  FOR SELECT USING (status = 'active' OR is_admin());

-- Only admin can onboard (insert) new gyms
CREATE POLICY "gyms: admin insert" ON public.gyms
  FOR INSERT WITH CHECK (is_admin());

-- Admin can update any gym; partner can update their own gym
CREATE POLICY "gyms: update" ON public.gyms
  FOR UPDATE USING (
    is_admin()
    OR split_part(owner_id, '::', 1) = current_user_phone()
  );

-- Only admin can remove a gym listing
CREATE POLICY "gyms: admin delete" ON public.gyms
  FOR DELETE USING (is_admin());

-- ─────────────────────────────────────────────
-- 5. GYM_BOOKINGS TABLE POLICIES
-- user_phone links to the consumer; gym_id links to the gym
-- ─────────────────────────────────────────────

-- Consumer sees own bookings; partner sees their gym's bookings; admin sees all
CREATE POLICY "gym_bookings: read" ON public.gym_bookings
  FOR SELECT USING (
    is_admin()
    OR user_phone = current_user_phone()
    OR EXISTS (
      SELECT 1 FROM public.gyms g
      WHERE g.id = gym_bookings.gym_id
        AND split_part(g.owner_id, '::', 1) = current_user_phone()
    )
  );

-- Authenticated consumers can book (their phone must match their profile)
CREATE POLICY "gym_bookings: consumer insert" ON public.gym_bookings
  FOR INSERT WITH CHECK (
    user_phone = current_user_phone()
    OR is_admin()
  );

-- Partners can mark bookings as 'used' for their gym; admin can update any
CREATE POLICY "gym_bookings: update" ON public.gym_bookings
  FOR UPDATE USING (
    is_admin()
    OR EXISTS (
      SELECT 1 FROM public.gyms g
      WHERE g.id = gym_bookings.gym_id
        AND split_part(g.owner_id, '::', 1) = current_user_phone()
    )
  );

-- ─────────────────────────────────────────────
-- 6. PASSES TABLE
-- ─────────────────────────────────────────────
-- Pass catalog is public-readable (needed to show prices before auth)
CREATE POLICY "passes: public read" ON public.passes
  FOR SELECT USING (true);

-- ─────────────────────────────────────────────
-- 7. AVAILABILITY_SLOTS TABLE
-- ─────────────────────────────────────────────
-- Anyone can view slot availability
CREATE POLICY "slots: public read" ON public.availability_slots
  FOR SELECT USING (true);

-- Partner manages slots for their own gym; admin manages all
CREATE POLICY "slots: partner manage" ON public.availability_slots
  FOR ALL USING (
    is_admin()
    OR EXISTS (
      SELECT 1 FROM public.gyms g
      WHERE g.id = availability_slots.gym_id
        AND split_part(g.owner_id, '::', 1) = current_user_phone()
    )
  );

-- ─────────────────────────────────────────────
-- 8. PAYOUTS TABLE
-- ─────────────────────────────────────────────
-- Partners see their own gym's payouts; admin sees all
CREATE POLICY "payouts: read" ON public.payouts
  FOR SELECT USING (
    is_admin()
    OR EXISTS (
      SELECT 1 FROM public.gyms g
      WHERE g.id = payouts.gym_id
        AND split_part(g.owner_id, '::', 1) = current_user_phone()
    )
  );

-- ─────────────────────────────────────────────
-- 9. BOOKINGS TABLE (original table from 001, not gym_bookings)
-- May not be in active use but lock it down anyway
-- ─────────────────────────────────────────────
CREATE POLICY "bookings: read own" ON public.bookings
  FOR SELECT USING (auth.uid() = user_id OR is_admin());
