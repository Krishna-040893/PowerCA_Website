/**
 * Server-side schedule and joining link for the weekly Saturday live webinar.
 *
 * The Google Meet link is the same every week and is read from the environment, so
 * it can be changed without a deploy. The API hands it only to registered visitors;
 * a reminder email goes out JOIN_OPENS_EARLY_MINUTES before the start.
 *
 * Env:
 *   WEBINAR_MEETING_LINK       Google Meet link (defaults to the standing weekly link)
 *   WEBINAR_START_TIME         Saturday start in IST, 24-hour "HH:MM" (default 11:00)
 *   WEBINAR_DURATION_MINUTES   how long the link stays available after the start (default 90)
 */

const IST_OFFSET_MS = (5 * 60 + 30) * 60_000
const MINUTE_MS = 60_000
const WEEK_MS = 7 * 24 * 60 * MINUTE_MS

/** The join button unlocks this many minutes before the session starts. */
export const JOIN_OPENS_EARLY_MINUTES = 15

const DEFAULT_START = { hours: 11, minutes: 0 }
const DEFAULT_DURATION_MINUTES = 90
/** The standing weekly Google Meet link, used when WEBINAR_MEETING_LINK is not set. */
const DEFAULT_MEETING_LINK = 'https://meet.google.com/mvi-apab-pqu'

export interface WebinarDetails {
  /** The Google Meet joining link. */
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

function parseStartTime(raw: string | undefined): { hours: number; minutes: number } {
  const match = raw?.trim().match(/^(\d{1,2}):(\d{2})$/)
  if (!match) return DEFAULT_START
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (hours > 23 || minutes > 59) return DEFAULT_START
  return { hours, minutes }
}

function parseDuration(raw: string | undefined): number {
  const value = Number(raw)
  return Number.isFinite(value) && value > 0 ? value : DEFAULT_DURATION_MINUTES
}

/**
 * Start time (UTC ms) of the next Saturday session that has not finished yet:
 * this Saturday's session until it ends, then next Saturday's.
 */
export function nextSessionStart(now: Date, durationMinutes: number, start = DEFAULT_START): number {
  const ist = new Date(now.getTime() + IST_OFFSET_MS)
  const daysUntilSaturday = (6 - ist.getUTCDay() + 7) % 7
  let startMs =
    Date.UTC(
      ist.getUTCFullYear(),
      ist.getUTCMonth(),
      ist.getUTCDate() + daysUntilSaturday,
      start.hours,
      start.minutes
    ) - IST_OFFSET_MS
  if (now.getTime() >= startMs + durationMinutes * MINUTE_MS) startMs += WEEK_MS
  return startMs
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

export interface WebinarSchedule {
  /** The upcoming (or in-progress) session, as UTC ms. */
  startMs: number
  joinOpensMs: number
  endMs: number
  /** When the previous Saturday's session ended. */
  previousEndMs: number
  /** Whether joining is open right now (join time until the session ends). */
  isOpen: boolean
}

export function getWebinarSchedule(now: Date = new Date()): WebinarSchedule {
  const durationMinutes = parseDuration(process.env.WEBINAR_DURATION_MINUTES)
  const start = parseStartTime(process.env.WEBINAR_START_TIME)
  const startMs = nextSessionStart(now, durationMinutes, start)
  const joinOpensMs = startMs - JOIN_OPENS_EARLY_MINUTES * MINUTE_MS
  const endMs = startMs + durationMinutes * MINUTE_MS
  return {
    startMs,
    joinOpensMs,
    endMs,
    previousEndMs: endMs - WEEK_MS,
    isOpen: now.getTime() >= joinOpensMs,
  }
}

export function getWebinarMeetingLink(): string | null {
  return process.env.WEBINAR_MEETING_LINK?.trim() || DEFAULT_MEETING_LINK
}

/** Public URL of the registration page, for emails. */
export function getWebinarPageUrl(): string {
  const base = (process.env.NEXT_PUBLIC_APP_URL || 'https://powerca.in').replace(/\/+$/, '')
  return `${base}/live-webinar`
}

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
export function getWebinarInviteWhen(now: Date = new Date()): string {
  const { startMs, endMs } = getWebinarSchedule(now)
  return `${inviteDateFormat.format(startMs)} · ${inviteTime(startMs)} – ${inviteTime(endMs)}`
}

export function getWebinarDetails(now: Date = new Date()): WebinarDetails {
  const configuredLink = getWebinarMeetingLink()
  const { startMs, joinOpensMs } = getWebinarSchedule(now)

  return {
    // Registered visitors get the link straight away (it is in their email too).
    link: configuredLink,
    linkConfigured: Boolean(configuredLink),
    startsAt: new Date(startMs).toISOString(),
    joinOpensAt: new Date(joinOpensMs).toISOString(),
    dateLabel: dateFormat.format(startMs),
    timeLabel: `${timeFormat.format(startMs)} IST`,
    joinOpensLabel: `${timeFormat.format(joinOpensMs)} IST`,
  }
}
