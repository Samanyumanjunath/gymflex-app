-- 013_seed_demo_gyms.sql
-- Adds realistic demo gyms for Bengaluru and Mysore.
-- Run AFTER 012_production_schema.sql (requires city, contact_phone, open_time, close_time columns).
-- Safe to re-run: skips gyms that already exist by name.

INSERT INTO gyms (
  owner_id, name, address, city, lat, lng,
  amenities, photos, capacity, status, rating,
  contact_phone, open_time, close_time
)
SELECT
  'seed', name, address, city, lat, lng,
  amenities::jsonb, photos, capacity, 'active', rating,
  contact_phone, open_time::time, close_time::time
FROM (VALUES

  -- ── BENGALURU ────────────────────────────────────────────────────────────
  (
    'HSR FitHub',
    '27th Main Road, Sector 2, HSR Layout, Bengaluru',
    'Bengaluru', 12.9116, 77.6370,
    '["Dumbbells","Free Weights","Cardio","AC","Lockers","WiFi"]',
    ARRAY[
      'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&q=80&fit=crop',
      'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=800&q=80&fit=crop',
      'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=800&q=80&fit=crop'
    ],
    45, 4.5, '+918041234501', '05:30', '22:00'
  ),
  (
    'Whitefield Iron Arena',
    'ITPL Main Road, Whitefield, Bengaluru',
    'Bengaluru', 12.9698, 77.7499,
    '["Dumbbells","Cardio","AC","Parking","Lockers","Personal Training"]',
    ARRAY[
      'https://images.unsplash.com/photo-1526506118085-60ce8714f8c5?w=800&q=80&fit=crop',
      'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80&fit=crop'
    ],
    60, 4.3, '+918041234502', '06:00', '22:00'
  ),
  (
    'Jayanagar Power Gym',
    '11th Block, 41st Cross, Jayanagar, Bengaluru',
    'Bengaluru', 12.9299, 77.5857,
    '["Free Weights","Dumbbells","Cardio","AC","Steam Room"]',
    ARRAY[
      'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800&q=80&fit=crop',
      'https://images.unsplash.com/photo-1574680096145-d05b474e2155?w=800&q=80&fit=crop',
      'https://images.unsplash.com/photo-1600965962361-9035dbfd1c50?w=800&q=80&fit=crop'
    ],
    40, 4.6, '+918041234503', '06:00', '21:30'
  ),
  (
    'Yelahanka Elite Fitness',
    'New Town, Yelahanka, Bengaluru',
    'Bengaluru', 13.1007, 77.5963,
    '["Dumbbells","Cardio","AC","Parking","WiFi"]',
    ARRAY[
      'https://images.unsplash.com/photo-1605296867304-46d5465a13f1?w=800&q=80&fit=crop',
      'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=800&q=80&fit=crop'
    ],
    35, 4.1, '+918041234504', '06:00', '22:00'
  ),

  -- ── MYSORE ───────────────────────────────────────────────────────────────
  (
    'Mysore Muscle Factory',
    '15th Cross, Lakshmipuram, Mysore',
    'Mysore', 12.3052, 76.6552,
    '["Dumbbells","Free Weights","Cardio","AC","Lockers"]',
    ARRAY[
      'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=800&q=80&fit=crop',
      'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&q=80&fit=crop',
      'https://images.unsplash.com/photo-1526506118085-60ce8714f8c5?w=800&q=80&fit=crop'
    ],
    50, 4.4, '+918212345601', '05:30', '21:00'
  ),
  (
    'Vijayanagar FitClub',
    '3rd Stage, Vijayanagar, Mysore',
    'Mysore', 12.3240, 76.6230,
    '["Dumbbells","Cardio","Free Weights","AC","Parking","Personal Training"]',
    ARRAY[
      'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80&fit=crop',
      'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=800&q=80&fit=crop'
    ],
    40, 4.2, '+918212345602', '06:00', '22:00'
  ),
  (
    'Saraswathipuram Strength Studio',
    '8th Cross, Saraswathipuram, Mysore',
    'Mysore', 12.3315, 76.6447,
    '["Free Weights","Dumbbells","AC","Steam Room","Lockers","WiFi"]',
    ARRAY[
      'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800&q=80&fit=crop',
      'https://images.unsplash.com/photo-1605296867304-46d5465a13f1?w=800&q=80&fit=crop',
      'https://images.unsplash.com/photo-1574680096145-d05b474e2155?w=800&q=80&fit=crop'
    ],
    30, 4.7, '+918212345603', '06:00', '21:00'
  )

) AS v(name, address, city, lat, lng, amenities, photos, capacity, rating, contact_phone, open_time, close_time)
WHERE NOT EXISTS (
  SELECT 1 FROM gyms WHERE gyms.name = v.name
);
