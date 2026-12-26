/**
 * Checks the webinar form sent from the admin portal. Shared by the create and
 * edit routes so both apply the same rules.
 */

export interface WebinarInput {
  title: string
  starts_at: string
  duration_minutes: number
  max_participants: number | null
  meeting_link: string | null
  link_enabled: boolean
  reminder_enabled: boolean
  reminder_minutes_before: number
}

type Result = { ok: true; value: Partial<WebinarInput> } | { ok: false; error: string }

/** `partial` allows leaving fields out (for edits and the link switch). */
export function parseWebinarInput(body: unknown, partial: boolean): Result {
  if (typeof body !== 'object' || body === null) return { ok: false, error: 'Invalid request' }
  const b = body as Record<string, unknown>
  const value: Partial<WebinarInput> = {}
  const has = (k: string) => b[k] !== undefined

  if (has('title') || !partial) {
    const title = typeof b.title === 'string' ? b.title.trim() : ''
    if (!title) return { ok: false, error: 'Please enter the webinar name' }
    value.title = title.slice(0, 200)
  }

  if (has('startsAt') || !partial) {
    const ms = typeof b.startsAt === 'string' ? Date.parse(b.startsAt) : NaN
    if (!Number.isFinite(ms)) return { ok: false, error: 'Please choose a valid date and time' }
    value.starts_at = new Date(ms).toISOString()
  }

  if (has('durationMinutes') || !partial) {
    const d = Number(b.durationMinutes ?? 90)
    if (!Number.isInteger(d) || d < 5 || d > 600) {
      return { ok: false, error: 'Duration must be between 5 and 600 minutes' }
    }
    value.duration_minutes = d
  }

  if (has('maxParticipants') || !partial) {
    const raw = b.maxParticipants
    if (raw === null || raw === '' || raw === undefined) {
      value.max_participants = null
    } else {
      const n = Number(raw)
      if (!Number.isInteger(n) || n < 1 || n > 100_000) {
        return { ok: false, error: 'Max participants must be a whole number above 0, or left empty for no limit' }
      }
      value.max_participants = n
    }
  }

  if (has('meetingLink') || !partial) {
    const link = typeof b.meetingLink === 'string' ? b.meetingLink.trim() : ''
    if (link && !/^https:\/\/\S+$/i.test(link)) {
      return { ok: false, error: 'The meeting link must start with https://' }
    }
    value.meeting_link = link || null
  }

  if (has('linkEnabled')) {
    if (typeof b.linkEnabled !== 'boolean') return { ok: false, error: 'Invalid link setting' }
    value.link_enabled = b.linkEnabled
  } else if (!partial) {
    value.link_enabled = true
  }

  if (has('reminderEnabled')) {
    if (typeof b.reminderEnabled !== 'boolean') return { ok: false, error: 'Invalid reminder setting' }
    value.reminder_enabled = b.reminderEnabled
  } else if (!partial) {
    value.reminder_enabled = true
  }

  if (has('reminderMinutesBefore') || !partial) {
    const m = Number(b.reminderMinutesBefore ?? 15)
    if (!Number.isInteger(m) || m < 5 || m > 7 * 24 * 60) {
      return { ok: false, error: 'The reminder must be between 5 minutes and 7 days before the start' }
    }
    value.reminder_minutes_before = m
  }

  if (partial && Object.keys(value).length === 0) return { ok: false, error: 'Nothing to update' }
  return { ok: true, value }
}
