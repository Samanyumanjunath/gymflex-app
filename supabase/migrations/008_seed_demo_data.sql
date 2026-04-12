-- 008_seed_demo_data.sql
-- Creates a "Demo Gym" owned by phone 9876543210 and seeds 12 sample bookings.
-- Phone 9876543210 + OTP 123456 → auto-routed to Partner Dashboard with populated data.
-- Safe to re-run: wrapped in DO block, skips if Demo Gym already exists.
--
-- QR token format matches bookings.ts generateQrToken:
--   btoa(JSON.stringify({ bookingId, gymId, expiresAt, v: 1 }))
-- In Postgres: replace(encode(convert_to(json_text, 'UTF8'), 'base64'), E'\n', '')
-- (Postgres base64 inserts newlines every 76 chars; JS atob() requires them stripped)

DO $$
DECLARE
  v_gym_id uuid;
BEGIN
  -- Skip if Demo Gym already exists
  IF EXISTS (SELECT 1 FROM gyms WHERE name = 'Demo Gym') THEN
    RAISE NOTICE 'Demo Gym already exists — skipping seed.';
    RETURN;
  END IF;

  -- Insert Demo Gym with partner phone 9876543210
  INSERT INTO gyms (owner_id, name, address, lat, lng, amenities, photos, capacity, status, rating)
  VALUES (
    '9876543210::Demo Partner',
    'Demo Gym',
    'MG Road, Brigade Road Junction, Bengaluru',
    12.9716,
    77.5946,
    '["Dumbbells","Free Weights","Cardio","AC","Lockers","WiFi"]'::jsonb,
    ARRAY['https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&q=80&fit=crop'],
    50,
    'active',
    4.8
  )
  RETURNING id INTO v_gym_id;

  -- Insert 12 sample bookings spread across last 7 days
  -- Statuses: 5 paid/active, 4 used, 3 expired
  INSERT INTO gym_bookings (id, gym_id, user_name, user_phone, pass_name, pass_type, amount, qr_token, status, booked_at, expires_at, used_at)
  VALUES
    -- TODAY (2 bookings)
    (
      'demo-b-001', v_gym_id,
      'Rahul Sharma', '+919845012345',
      'Daily Pass', 'daily', 175.00,
      replace(encode(convert_to(
        '{"bookingId":"demo-b-001","gymId":"' || v_gym_id || '","expiresAt":"' || (now() + interval '22 hours')::text || '","v":1}',
        'UTF8'), 'base64'), E'\n', ''),
      'paid',
      now() - interval '2 hours',
      now() + interval '22 hours',
      null
    ),
    (
      'demo-b-002', v_gym_id,
      'Priya Patel', '+919900123456',
      '3-Day Pass', '3day', 475.00,
      replace(encode(convert_to(
        '{"bookingId":"demo-b-002","gymId":"' || v_gym_id || '","expiresAt":"' || (now() + interval '68 hours')::text || '","v":1}',
        'UTF8'), 'base64'), E'\n', ''),
      'paid',
      now() - interval '4 hours',
      now() + interval '68 hours',
      null
    ),

    -- YESTERDAY (2 bookings)
    (
      'demo-b-003', v_gym_id,
      'Arjun Mehta', '+919742098765',
      'Daily Pass', 'daily', 175.00,
      replace(encode(convert_to(
        '{"bookingId":"demo-b-003","gymId":"' || v_gym_id || '","expiresAt":"' || (now() - interval '1 hour')::text || '","v":1}',
        'UTF8'), 'base64'), E'\n', ''),
      'used',
      now() - interval '26 hours',
      now() - interval '2 hours',
      now() - interval '22 hours'
    ),
    (
      'demo-b-004', v_gym_id,
      'Sneha Reddy', '+918867054321',
      '5-Visit Pass', '5visit', 725.00,
      replace(encode(convert_to(
        '{"bookingId":"demo-b-004","gymId":"' || v_gym_id || '","expiresAt":"' || (now() + interval '694 hours')::text || '","v":1}',
        'UTF8'), 'base64'), E'\n', ''),
      'paid',
      now() - interval '28 hours',
      now() + interval '692 hours',
      null
    ),

    -- 2 DAYS AGO (2 bookings)
    (
      'demo-b-005', v_gym_id,
      'Kiran Nair', '+919632587410',
      'Daily Pass', 'daily', 175.00,
      replace(encode(convert_to(
        '{"bookingId":"demo-b-005","gymId":"' || v_gym_id || '","expiresAt":"' || (now() - interval '24 hours')::text || '","v":1}',
        'UTF8'), 'base64'), E'\n', ''),
      'expired',
      now() - interval '52 hours',
      now() - interval '28 hours',
      null
    ),
    (
      'demo-b-006', v_gym_id,
      'Ananya Singh', '+917896541230',
      '3-Day Pass', '3day', 475.00,
      replace(encode(convert_to(
        '{"bookingId":"demo-b-006","gymId":"' || v_gym_id || '","expiresAt":"' || (now() + interval '20 hours')::text || '","v":1}',
        'UTF8'), 'base64'), E'\n', ''),
      'paid',
      now() - interval '52 hours',
      now() + interval '20 hours',
      null
    ),

    -- 3 DAYS AGO (2 bookings)
    (
      'demo-b-007', v_gym_id,
      'Vikram Joshi', '+919123456780',
      'Daily Pass', 'daily', 175.00,
      replace(encode(convert_to(
        '{"bookingId":"demo-b-007","gymId":"' || v_gym_id || '","expiresAt":"' || (now() - interval '48 hours')::text || '","v":1}',
        'UTF8'), 'base64'), E'\n', ''),
      'used',
      now() - interval '76 hours',
      now() - interval '52 hours',
      now() - interval '72 hours'
    ),
    (
      'demo-b-008', v_gym_id,
      'Meera Kumar', '+918765432190',
      '5-Visit Pass', '5visit', 725.00,
      replace(encode(convert_to(
        '{"bookingId":"demo-b-008","gymId":"' || v_gym_id || '","expiresAt":"' || (now() + interval '644 hours')::text || '","v":1}',
        'UTF8'), 'base64'), E'\n', ''),
      'paid',
      now() - interval '76 hours',
      now() + interval '644 hours',
      null
    ),

    -- 5 DAYS AGO (2 bookings)
    (
      'demo-b-009', v_gym_id,
      'Suresh Pillai', '+917654321098',
      'Daily Pass', 'daily', 175.00,
      replace(encode(convert_to(
        '{"bookingId":"demo-b-009","gymId":"' || v_gym_id || '","expiresAt":"' || (now() - interval '96 hours')::text || '","v":1}',
        'UTF8'), 'base64'), E'\n', ''),
      'expired',
      now() - interval '120 hours',
      now() - interval '96 hours',
      null
    ),
    (
      'demo-b-010', v_gym_id,
      'Divya Krishnan', '+919087654321',
      '3-Day Pass', '3day', 475.00,
      replace(encode(convert_to(
        '{"bookingId":"demo-b-010","gymId":"' || v_gym_id || '","expiresAt":"' || (now() - interval '48 hours')::text || '","v":1}',
        'UTF8'), 'base64'), E'\n', ''),
      'used',
      now() - interval '120 hours',
      now() - interval '48 hours',
      now() - interval '115 hours'
    ),

    -- 6 DAYS AGO (2 bookings)
    (
      'demo-b-011', v_gym_id,
      'Rohit Agarwal', '+918901234567',
      'Daily Pass', 'daily', 175.00,
      replace(encode(convert_to(
        '{"bookingId":"demo-b-011","gymId":"' || v_gym_id || '","expiresAt":"' || (now() - interval '120 hours')::text || '","v":1}',
        'UTF8'), 'base64'), E'\n', ''),
      'expired',
      now() - interval '144 hours',
      now() - interval '120 hours',
      null
    ),
    (
      'demo-b-012', v_gym_id,
      'Pooja Sharma', '+919765432108',
      '5-Visit Pass', '5visit', 725.00,
      replace(encode(convert_to(
        '{"bookingId":"demo-b-012","gymId":"' || v_gym_id || '","expiresAt":"' || (now() + interval '576 hours')::text || '","v":1}',
        'UTF8'), 'base64'), E'\n', ''),
      'paid',
      now() - interval '144 hours',
      now() + interval '576 hours',
      null
    );

  RAISE NOTICE 'Demo Gym seeded successfully with ID: %', v_gym_id;
  RAISE NOTICE '12 sample bookings inserted. Total revenue: ~5450 INR across 7 days.';
  RAISE NOTICE 'Partner login: phone 9876543210 + OTP 123456';

END $$;
