-- Individual live webinars, created by an admin on the Webinar Registrations page.
-- Each has its own name, date/time, participant limit, meeting link and a switch
-- that hides the link from registrants. Registrations now belong to one webinar.
-- All reads/writes go through server routes using the service role (no public policy).

CREATE TABLE IF NOT EXISTS public.webinars (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(200) NOT NULL,
  starts_at TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 90 CHECK (duration_minutes > 0),
  -- NULL means no limit.
  max_participants INTEGER CHECK (max_participants IS NULL OR max_participants > 0),
  meeting_link TEXT,
  -- Off: registrants are not shown or emailed the meeting link.
  link_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  -- Reminder email with the meeting link, sent this many minutes before the start.
  reminder_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  reminder_minutes_before INTEGER NOT NULL DEFAULT 15 CHECK (reminder_minutes_before > 0),
  -- Set once the reminder emails have gone out, so they are never sent twice.
  links_sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_webinars_starts_at ON public.webinars(starts_at);

ALTER TABLE public.webinars ENABLE ROW LEVEL SECURITY;

-- Registrations belong to a webinar from now on.
ALTER TABLE public.webinar_registrations
  ADD COLUMN IF NOT EXISTS webinar_id UUID REFERENCES public.webinars(id) ON DELETE CASCADE;

-- Registrations made before this change were for the Saturday 26 Dec 2026 session.
INSERT INTO public.webinars (title, starts_at, duration_minutes, meeting_link)
SELECT 'Power CA Demo Webinar', '2026-12-26 11:00:00+05:30', 90, 'https://meet.google.com/mvi-apab-pqu'
WHERE EXISTS (SELECT 1 FROM public.webinar_registrations WHERE webinar_id IS NULL)
  AND NOT EXISTS (SELECT 1 FROM public.webinars WHERE starts_at = '2026-12-26 11:00:00+05:30');

UPDATE public.webinar_registrations
SET webinar_id = (
  SELECT id FROM public.webinars WHERE starts_at = '2026-12-26 11:00:00+05:30' ORDER BY created_at LIMIT 1
)
WHERE webinar_id IS NULL;

-- One registration per email per webinar (was: per email, ever).
ALTER TABLE public.webinar_registrations DROP CONSTRAINT IF EXISTS webinar_registrations_email_key;
CREATE UNIQUE INDEX IF NOT EXISTS ux_webinar_registrations_webinar_email
  ON public.webinar_registrations(webinar_id, email);
CREATE INDEX IF NOT EXISTS idx_webinar_registrations_webinar
  ON public.webinar_registrations(webinar_id, created_at DESC);

COMMENT ON TABLE public.webinars IS 'Live webinars created in the admin portal; visitors register for the next upcoming one';
