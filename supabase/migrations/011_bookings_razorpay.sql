-- 011_bookings_razorpay.sql
-- Adds Razorpay payment columns to gym_bookings.
-- Run on BOTH demo and prod projects.

ALTER TABLE public.gym_bookings
  ADD COLUMN IF NOT EXISTS razorpay_order_id   text,
  ADD COLUMN IF NOT EXISTS razorpay_payment_id  text;

-- Index for payment lookup (useful for webhook idempotency checks)
CREATE INDEX IF NOT EXISTS idx_gym_bookings_razorpay_order
  ON public.gym_bookings (razorpay_order_id)
  WHERE razorpay_order_id IS NOT NULL;
