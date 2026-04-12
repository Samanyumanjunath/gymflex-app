-- 007_add_slot_enabled.sql
-- Adds an `enabled` boolean column to availability_slots so partners can toggle slots on/off.
-- Safe to re-run: uses IF NOT EXISTS / DO block.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name   = 'availability_slots'
      AND column_name  = 'enabled'
  ) THEN
    ALTER TABLE public.availability_slots
      ADD COLUMN enabled boolean NOT NULL DEFAULT true;
  END IF;
END $$;
