-- GymFlex Database Schema v1.0
-- Run this in the Supabase SQL editor or via supabase db push

-- ─────────────────────────────────────────────
-- EXTENSIONS
-- ─────────────────────────────────────────────
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ─────────────────────────────────────────────
-- TABLE: users
-- Consumer profile (linked to auth.users)
-- ─────────────────────────────────────────────
create table if not exists public.users (
  id          uuid primary key references auth.users(id) on delete cascade,
  phone       varchar(15) unique not null,
  name        varchar(255) not null,
  city        varchar(100) not null,
  avatar_url  text,
  created_at  timestamp with time zone default now(),
  updated_at  timestamp with time zone default now()
);

-- ─────────────────────────────────────────────
-- TABLE: gyms
-- Gym listings
-- ─────────────────────────────────────────────
create table if not exists public.gyms (
  id          uuid primary key default uuid_generate_v4(),
  owner_id    uuid not null references auth.users(id) on delete cascade,
  name        varchar(255) not null,
  address     text not null,
  lat         decimal(10, 8) not null,
  lng         decimal(11, 8) not null,
  amenities   jsonb default '[]'::jsonb,
  photos      text[] default '{}',
  capacity    integer,
  status      varchar(50) default 'pending' check (status in ('active', 'inactive', 'pending')),
  rating      decimal(3, 2) default 0.00,
  created_at  timestamp with time zone default now(),
  updated_at  timestamp with time zone default now()
);

-- ─────────────────────────────────────────────
-- TABLE: availability_slots
-- Hourly slot inventory per gym
-- ─────────────────────────────────────────────
create table if not exists public.availability_slots (
  id            uuid primary key default uuid_generate_v4(),
  gym_id        uuid not null references public.gyms(id) on delete cascade,
  date          date not null,
  start_time    time not null,
  end_time      time not null,
  max_capacity  integer not null,
  booked_count  integer default 0,
  created_at    timestamp with time zone default now(),
  constraint unique_slot unique (gym_id, date, start_time, end_time)
);

-- ─────────────────────────────────────────────
-- TABLE: passes
-- Pass catalog/product definitions
-- ─────────────────────────────────────────────
create table if not exists public.passes (
  id              uuid primary key default uuid_generate_v4(),
  type            varchar(50) not null check (type in ('daily', '3day', '5visit')),
  name            varchar(255),
  price           decimal(10, 2) not null,
  commission_pct  decimal(5, 2) not null,
  validity_hours  integer not null,
  created_at      timestamp with time zone default now(),
  updated_at      timestamp with time zone default now()
);

-- ─────────────────────────────────────────────
-- TABLE: bookings
-- Core transaction record
-- ─────────────────────────────────────────────
create table if not exists public.bookings (
  id                    uuid primary key default uuid_generate_v4(),
  user_id               uuid not null references public.users(id) on delete restrict,
  gym_id                uuid not null references public.gyms(id) on delete restrict,
  pass_id               uuid not null references public.passes(id) on delete restrict,
  slot_id               uuid references public.availability_slots(id) on delete set null,
  qr_token              varchar(512) not null,
  razorpay_order_id     varchar(255) unique not null,
  razorpay_payment_id   varchar(255),
  status                varchar(50) default 'pending' check (status in ('pending', 'paid', 'used', 'cancelled', 'expired')),
  booked_at             timestamp with time zone default now(),
  used_at               timestamp with time zone,
  expires_at            timestamp with time zone,
  created_at            timestamp with time zone default now(),
  updated_at            timestamp with time zone default now()
);

create index if not exists idx_bookings_user_id on public.bookings(user_id);
create index if not exists idx_bookings_gym_id on public.bookings(gym_id);
create index if not exists idx_bookings_razorpay_order_id on public.bookings(razorpay_order_id);
create index if not exists idx_bookings_status on public.bookings(status);

-- ─────────────────────────────────────────────
-- TABLE: payouts
-- Settlement/payout tracking for gym partners
-- ─────────────────────────────────────────────
create table if not exists public.payouts (
  id                  uuid primary key default uuid_generate_v4(),
  gym_id              uuid not null references public.gyms(id) on delete restrict,
  period_start        date not null,
  period_end          date not null,
  gross_amount        decimal(12, 2) not null,
  commission          decimal(12, 2) not null,
  net_amount          decimal(12, 2) not null,
  status              varchar(50) default 'pending' check (status in ('pending', 'processed', 'failed')),
  razorpay_payout_id  varchar(255),
  created_at          timestamp with time zone default now(),
  processed_at        timestamp with time zone
);

-- ─────────────────────────────────────────────
-- UPDATED_AT TRIGGER
-- ─────────────────────────────────────────────
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger users_updated_at
  before update on public.users
  for each row execute function public.handle_updated_at();

create trigger gyms_updated_at
  before update on public.gyms
  for each row execute function public.handle_updated_at();

create trigger passes_updated_at
  before update on public.passes
  for each row execute function public.handle_updated_at();

create trigger bookings_updated_at
  before update on public.bookings
  for each row execute function public.handle_updated_at();

-- ─────────────────────────────────────────────
-- SEED: Default pass catalog
-- ─────────────────────────────────────────────
insert into public.passes (type, name, price, commission_pct, validity_hours)
values
  ('daily',  'Daily Pass',   175.00, 25.00, 24),
  ('3day',   '3-Day Pass',   475.00, 20.00, 72),
  ('5visit', '5-Visit Pass', 725.00, 20.00, 720)
on conflict do nothing;
