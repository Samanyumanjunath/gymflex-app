-- Grant table-level permissions to anon and authenticated roles
-- Without these, RLS policies alone won't allow access through the API

GRANT SELECT, INSERT, UPDATE, DELETE ON public.gyms TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.availability_slots TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bookings TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payouts TO anon, authenticated;
GRANT SELECT ON public.passes TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.users TO anon, authenticated;

-- Also grant usage on sequences (needed for auto-generated IDs)
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
