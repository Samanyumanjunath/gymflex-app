-- Lightweight bookings table for demo (no real auth.users FK, no Razorpay)
-- Run this in Supabase SQL Editor

CREATE TABLE IF NOT EXISTS public.gym_bookings (
  id          text PRIMARY KEY,
  gym_id      uuid NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  user_name   text NOT NULL DEFAULT 'Guest',
  user_phone  text NOT NULL DEFAULT '',
  pass_name   text NOT NULL,
  pass_type   text NOT NULL,
  amount      decimal(10,2) NOT NULL,
  qr_token    text NOT NULL,
  status      text NOT NULL DEFAULT 'paid'
                CHECK (status IN ('paid', 'used', 'expired')),
  booked_at   timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz,
  used_at     timestamptz
);

-- Enable RLS
ALTER TABLE public.gym_bookings ENABLE ROW LEVEL SECURITY;

-- Open demo policies
CREATE POLICY "gym_bookings: anyone can read"   ON public.gym_bookings FOR SELECT USING (true);
CREATE POLICY "gym_bookings: anyone can insert" ON public.gym_bookings FOR INSERT WITH CHECK (true);
CREATE POLICY "gym_bookings: anyone can update" ON public.gym_bookings FOR UPDATE USING (true);

-- Grant to anon and authenticated roles
GRANT SELECT, INSERT, UPDATE ON public.gym_bookings TO anon, authenticated;
