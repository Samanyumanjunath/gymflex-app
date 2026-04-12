-- 005_seed_gyms.sql
-- Seeds 5 real gyms into Supabase so cross-device demos work without admin onboarding.
-- Run this AFTER 002_fix_gyms_for_demo.sql (which opens RLS and changes owner_id to text).
-- amenities = jsonb, photos = text[] — cast accordingly.
-- Safe to re-run: skips gyms that already exist by name.

INSERT INTO gyms (owner_id, name, address, lat, lng, amenities, photos, capacity, status, rating)
SELECT 'seed', name, address, lat, lng,
       amenities::jsonb,
       ARRAY[photo],
       capacity, 'active', rating
FROM (VALUES
  ('Koramangala Iron Club',   '80 Feet Road, Koramangala 4th Block, Bengaluru', 12.9279, 77.6271, '["Dumbbells","Free Weights","Cardio","AC","Lockers"]',   'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&q=80&fit=crop', 50, 4.6),
  ('Indiranagar FitHouse',    '12th Main Road, Indiranagar, Bengaluru',          12.9784, 77.6408, '["Cardio","Dumbbells","AC","WiFi","Parking"]',            'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=800&q=80&fit=crop', 40, 4.4),
  ('BTM Strength Lab',        'BTM Layout 2nd Stage, Bengaluru',                 12.9165, 77.6101, '["Free Weights","Dumbbells","Cardio","Lockers","AC"]',    'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=800&q=80&fit=crop', 35, 4.5),
  ('JP Nagar FitZone',        '7th Phase, JP Nagar, Bengaluru',                  12.9102, 77.5858, '["Cardio","AC","Dumbbells","Parking"]',                   'https://images.unsplash.com/photo-1526506118085-60ce8714f8c5?w=800&q=80&fit=crop', 30, 4.2),
  ('Malleshwaram Power Gym',  '11th Cross, Malleshwaram, Bengaluru',             13.0035, 77.5700, '["Dumbbells","Free Weights","Cardio","AC","Lockers","WiFi"]', 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80&fit=crop', 60, 4.7)
) AS v(name, address, lat, lng, amenities, photo, capacity, rating)
WHERE NOT EXISTS (
  SELECT 1 FROM gyms WHERE gyms.name = v.name
);
