import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Live webinars, created by an admin on the Webinar Registrations page (table
 * `webinars`, migration 067). Visitors on /live-webinar register for the next one
 * that has not finished yet.
 *
 * Registered visitors are shown the meeting link straight away (it is in their
 * email too), unless the admin has switched that webinar's link off.
 */

const MINUTE_MS = 60_000

/** The join button unlocks this many minutes before the session starts. */
export const JOIN_OPENS_EARLY_MINUTES = 15

export interface WebinarRow {
  id: string
  title: string
  starts_at: string
  duration_minutes: number
  max_participants: number | null
  meeting_link: string | null
  link_enabled: boolean
  reminder_enabled: boolean
  reminder_minutes_before: number
  links_sent_at: string | null
  created_at: string
}

export const WEBINAR_COLUMNS =
  'id, title, starts_at, duration_minutes, max_participants, meeting_link, link_enabled, reminder_enabled, reminder_minutes_before, links_sent_at, created_at'

/** What the public API returns about a webinar. */
export interface WebinarDetails {
  title: string
  /** The meeting link; null when none is set or the admin switched it off. */
  link: string | null
  /** Whether a joining link is available. */
  linkConfigured: boolean
  /** ISO time the session starts. */
  startsAt: string
  /** ISO time the join button unlocks. */
  joinOpensAt: string
  /** e.g. "Saturday, 26 December 2026" */
  dateLabel: string
  /** e.g. "11:00 AM IST" */
  timeLabel: string
  /** e.g. "10:45 AM IST" */
  joinOpensLabel: string
}

export function getServiceClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

export function webinarTimes(
  webinar: Pick<WebinarRow, 'starts_at' | 'duration_minutes'> & Partial<Pick<WebinarRow, 'reminder_minutes_before'>>
) {
  const startMs = Date.parse(webinar.starts_at)
  return {
    startMs,
    joinOpensMs: startMs - JOIN_OPENS_EARLY_MINUTES * MINUTE_MS,
    /** When the reminder email goes out. */
    reminderMs: startMs - (webinar.reminder_minutes_before || JOIN_OPENS_EARLY_MINUTES) * MINUTE_MS,
    endMs: startMs + webinar.duration_minutes * MINUTE_MS,
  }
}

/** e.g. "15 minutes", "1 hour", "1 day" */
export function reminderLeadLabel(minutes: number): string {
  if (minutes % 1440 === 0) return minutes === 1440 ? '1 day' : ` days`
  if (minutes % 60 === 0) return minutes === 60 ? '1 hour' : ` hours`
  return ` minutes`
}

/** The meeting link registrants may see, or null when it is missing or switched off. */
export function visibleMeetingLink(webinar: Pick<WebinarRow, 'meeting_link' | 'link_enabled'>): string | null {
  return webinar.link_enabled ? webinar.meeting_link?.trim() || null : null
}

/**
 * The next webinar that has not finished yet (the one in progress, or the soonest
 * upcoming). Returns null when none is scheduled.
 */
export async function getCurrentWebinar(
  supabase: SupabaseClient,
  now: Date = new Date()
): Promise<WebinarRow | null> {
  // Anything that started within the last day may still be running; filter exactly below.
  const since = new Date(now.getTime() - 24 * 60 * MINUTE_MS).toISOString()
  const { data, error } = await supabase
    .from('webinars')
    .select(WEBINAR_COLUMNS)
    .gte('starts_at', since)
    .order('starts_at', { ascending: true })
    .limit(20)
  if (error) throw error
  return ((data || []) as WebinarRow[]).find((w) => webinarTimes(w).endMs > now.getTime()) ?? null
}

/** How many people have registered for a webinar. */
export async function countRegistrations(supabase: SupabaseClient, webinarId: string): Promise<number> {
  const { count, error } = await supabase
    .from('webinar_registrations')
    .select('id', { count: 'exact', head: true })
    .eq('webinar_id', webinarId)
  if (error) throw error
  return count || 0
}

const dateFormat = new Intl.DateTimeFormat('en-IN', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Asia/Kolkata',
})
const timeFormat = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
  timeZone: 'Asia/Kolkata',
})
const inviteDateFormat = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  timeZone: 'Asia/Kolkata',
})

/** "11:00am" style, as in a Google Calendar invite. */
function inviteTime(ms: number): string {
  return timeFormat.format(ms).replace(' AM', 'am').replace(' PM', 'pm')
}

/** e.g. "Saturday, December 26 · 11:00am – 12:30pm", matching the calendar invite. */
export function getWebinarInviteWhen(webinar: WebinarRow): string {
  const { startMs, endMs } = webinarTimes(webinar)
  return `${inviteDateFormat.format(startMs)} · ${inviteTime(startMs)} – ${inviteTime(endMs)}`
}

export function getWebinarDetails(webinar: WebinarRow): WebinarDetails {
  const { startMs, joinOpensMs } = webinarTimes(webinar)
  const link = visibleMeetingLink(webinar)
  return {
    title: webinar.title,
    link,
    linkConfigured: Boolean(link),
    startsAt: new Date(startMs).toISOString(),
    joinOpensAt: new Date(joinOpensMs).toISOString(),
    dateLabel: dateFormat.format(startMs),
    timeLabel: `${timeFormat.format(startMs)} IST`,
    joinOpensLabel: `${timeFormat.format(joinOpensMs)} IST`,
  }
}

/** Public URL of the registration page, for emails. */
export function getWebinarPageUrl(): string {
  const base = (process.env.NEXT_PUBLIC_APP_URL || 'https://powerca.in').replace(/\/+$/, '')
  return `${base}/live-webinar`
}
