-- Rao Transport Services: add editable homepage hero image support.
-- Run this once in Supabase SQL Editor. Safe to run more than once.
ALTER TABLE public.site_settings
ADD COLUMN IF NOT EXISTS hero_image_url text;

GRANT SELECT ON TABLE public.site_settings TO anon, authenticated;
GRANT INSERT, UPDATE ON TABLE public.site_settings TO authenticated;
