-- GymFlex Row Level Security Policies
-- Apply AFTER running 001_schema.sql

-- ─────────────────────────────────────────────
-- Enable RLS on all tables
-- ─────────────────────────────────────────────
alter table public.users enable row level security;
alter table public.gyms enable row level security;
alter table public.availability_slots enable row level security;
alter table public.passes enable row level security;
alter table public.bookings enable row level security;
alter table public.payouts enable row level security;

-- ─────────────────────────────────────────────
-- users table policies
-- ─────────────────────────────────────────────
-- Users can only read/update their own record
create policy "users: read own" on public.users
  for select using (auth.uid() = id);

create policy "users: insert own" on public.users
  for insert with check (auth.uid() = id);

create policy "users: update own" on public.users
  for update using (auth.uid() = id);

-- ─────────────────────────────────────────────
-- gyms table policies
-- ─────────────────────────────────────────────
-- Anyone can read active gyms
create policy "gyms: public read active" on public.gyms
  for select using (status = 'active');

-- Gym owners can read their own gym regardless of status
create policy "gyms: owner read own" on public.gyms
  for select using (auth.uid() = owner_id);

-- Gym owners can insert (create their gym)
create policy "gyms: owner insert" on public.gyms
  for insert with check (auth.uid() = owner_id);

-- Gym owners can update their own gym
create policy "gyms: owner update" on public.gyms
  for update using (auth.uid() = owner_id);

-- ─────────────────────────────────────────────
-- availability_slots table policies
-- ─────────────────────────────────────────────
-- Anyone can read slots (filtered by gym)
create policy "slots: public read" on public.availability_slots
  for select using (true);

-- Gym owners can manage their own slots
create policy "slots: owner insert" on public.availability_slots
  for insert with check (
    exists (
      select 1 from public.gyms
      where id = gym_id and owner_id = auth.uid()
    )
  );

create policy "slots: owner update" on public.availability_slots
  for update using (
    exists (
      select 1 from public.gyms
      where id = gym_id and owner_id = auth.uid()
    )
  );

create policy "slots: owner delete" on public.availability_slots
  for delete using (
    exists (
      select 1 from public.gyms
      where id = gym_id and owner_id = auth.uid()
    )
  );

-- ─────────────────────────────────────────────
-- passes table policies
-- ─────────────────────────────────────────────
-- Anyone can read passes
create policy "passes: public read" on public.passes
  for select using (true);

-- ─────────────────────────────────────────────
-- bookings table policies
-- ─────────────────────────────────────────────
-- Users see only their own bookings
create policy "bookings: user read own" on public.bookings
  for select using (auth.uid() = user_id);

-- Gym owners see bookings for their gyms
create policy "bookings: gym owner read" on public.bookings
  for select using (
    exists (
      select 1 from public.gyms
      where id = gym_id and owner_id = auth.uid()
    )
  );

-- Bookings can only be created by Edge Functions (service role)
-- No insert policy for authenticated users — only service role can insert

-- ─────────────────────────────────────────────
-- payouts table policies
-- ─────────────────────────────────────────────
-- Gym owners see their own payouts
create policy "payouts: gym owner read" on public.payouts
  for select using (
    exists (
      select 1 from public.gyms
      where id = gym_id and owner_id = auth.uid()
    )
  );
