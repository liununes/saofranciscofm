-- Add visibility control for homepage image slides.
-- Existing rows remain visible by default.
ALTER TABLE public.slide_imagens
  ADD COLUMN IF NOT EXISTS ativo BOOLEAN NOT NULL DEFAULT true;

-- Ask PostgREST/Supabase to refresh its schema cache immediately.
NOTIFY pgrst, 'reload schema';
