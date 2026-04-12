-- 012_production_schema.sql
-- Production-ready schema: PostGIS, gym enhancements, reviews table, seed data cleanup.
-- Run AFTER all previous migrations.

-- ─────────────────────────────────────────────
-- 1. POSTGIS — enables ST_Distance, ST_MakePoint for location queries
-- ─────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS postgis;

-- ─────────────────────────────────────────────
-- 2. GYMS — add missing production columns
-- ─────────────────────────────────────────────
ALTER TABLE gyms ADD COLUMN IF NOT EXISTS city varchar(100);
ALTER TABLE gyms ADD COLUMN IF NOT EXISTS contact_phone varchar(15);
ALTER TABLE gyms ADD COLUMN IF NOT EXISTS open_time time DEFAULT '06:00';
ALTER TABLE gyms ADD COLUMN IF NOT EXISTS close_time time DEFAULT '22:00';

-- ─────────────────────────────────────────────
-- 3. INDEXES — spatial + city for fast filtering
-- ─────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_gyms_location
  ON gyms USING gist (ST_SetSRID(ST_MakePoint(lng, lat), 4326));

CREATE INDEX IF NOT EXISTS idx_gyms_city ON gyms(city);
CREATE INDEX IF NOT EXISTS idx_gyms_status ON gyms(status);

-- ─────────────────────────────────────────────
-- 4. REVIEWS TABLE (future-ready, no UI yet)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.reviews (
  id         uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  gym_id     uuid NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  rating     smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment    text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, gym_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_gym_id ON reviews(gym_id);

-- ─────────────────────────────────────────────
-- 5. HELPER FUNCTION — distance in km between two points
-- Used by the app to sort gyms by proximity
-- ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION gyms_within_radius(
  user_lat double precision,
  user_lng double precision,
  radius_km double precision DEFAULT 50
)
RETURNS TABLE (
  id uuid,
  owner_id text,
  name varchar,
  address text,
  lat decimal,
  lng decimal,
  amenities jsonb,
  photos text[],
  capacity integer,
  status varchar,
  rating decimal,
  city varchar,
  contact_phone varchar,
  open_time time,
  close_time time,
  created_at timestamptz,
  updated_at timestamptz,
  distance_km double precision
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    g.id, g.owner_id, g.name, g.address, g.lat, g.lng,
    g.amenities, g.photos, g.capacity, g.status, g.rating,
    g.city, g.contact_phone, g.open_time, g.close_time,
    g.created_at, g.updated_at,
    ST_DistanceSphere(
      ST_MakePoint(g.lng, g.lat),
      ST_MakePoint(user_lng, user_lat)
    ) / 1000.0 AS distance_km
  FROM gyms g
  WHERE g.status = 'active'
    AND g.lat != 0 AND g.lng != 0
    AND ST_DistanceSphere(
      ST_MakePoint(g.lng, g.lat),
      ST_MakePoint(user_lng, user_lat)
    ) / 1000.0 <= radius_km
  ORDER BY distance_km ASC;
END;
$$ LANGUAGE plpgsql STABLE;

-- ─────────────────────────────────────────────
-- 6. CLEAN UP SEEDED / DEMO DATA
-- Only affects rows created by seed migrations
-- ─────────────────────────────────────────────
DELETE FROM gym_bookings WHERE id LIKE 'demo-%';
DELETE FROM gyms WHERE owner_id = 'seed';
DELETE FROM gyms WHERE name = 'Demo Gym';
