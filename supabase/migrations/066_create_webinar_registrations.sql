-- Registrations for the weekly Saturday live webinar (header "Live Webinar" menu).
-- One row per email: a visitor who registers again just gets the joining link back.
-- All reads/writes go through server routes using the service role, so no public
-- RLS policy is granted (registrant contact details stay private).

CREATE TABLE IF NOT EXISTS public.webinar_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(150) NOT NULL,
  -- Stored lower-cased by the API so the unique constraint is case-insensitive.
  email VARCHAR(255) NOT NULL UNIQUE,
  phone VARCHAR(20) NOT NULL,
  firm_name VARCHAR(200) NOT NULL,
  city VARCHAR(100) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_webinar_registrations_created_at
  ON public.webinar_registrations(created_at DESC);

ALTER TABLE public.webinar_registrations ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE public.webinar_registrations IS 'Sign-ups for the Saturday live webinar; each registrant is shown the standard joining link';
