-- Storage RLS policies for gym-photos bucket
-- Run this in Supabase SQL Editor AFTER creating the gym-photos bucket in Dashboard → Storage
--
-- The bucket being "public" only allows public READS.
-- These policies allow authenticated users to INSERT (upload) and UPDATE files.

CREATE POLICY "gym-photos: allow uploads"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'gym-photos');

CREATE POLICY "gym-photos: allow updates"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'gym-photos');

CREATE POLICY "gym-photos: public read"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'gym-photos');
