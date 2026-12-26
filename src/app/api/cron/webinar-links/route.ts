import { NextRequest, NextResponse } from 'next/server'

import { logger } from '@/lib/logger'
import { getServiceClient, visibleMeetingLink, webinarTimes, WEBINAR_COLUMNS, type WebinarRow } from '@/lib/webinar'
import { sendWebinarLinkEmails } from '@/lib/webinar-emails'
import { isWebinarEnabled } from '@/lib/webinar-settings'

/**
 * Vercel cron (see vercel.json): emails the joining link to everyone registered for a
 * webinar whose reminder time has arrived (the webinar's own setting, e.g. 30 minutes
 * before the start) and which hasn't ended. Each webinar is marked once its emails go out, so nobody is emailed twice.
 * People who register after joining opens get the link at registration time instead.
 *
 * Skipped when the live webinar is switched off, and for any webinar whose meeting
 * link is switched off.
 */
export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret || request.headers.get('authorization') !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!(await isWebinarEnabled())) {
    return NextResponse.json({ skipped: true, reason: 'The live webinar is switched off in the admin portal' })
  }

  const supabase = getServiceClient()
  if (!supabase) {
    return NextResponse.json({ error: 'Database configuration missing' }, { status: 500 })
  }

  const now = Date.now()
  const { data, error } = await supabase
    .from('webinars')
    .select(WEBINAR_COLUMNS)
    .is('links_sent_at', null)
    .eq('reminder_enabled', true)
    .gte('starts_at', new Date(now - 24 * 60 * 60_000).toISOString())
    // Reminders can be set up to 7 days ahead.
    .lte('starts_at', new Date(now + 7 * 24 * 60 * 60_000).toISOString())
  if (error) {
    logger.error('Webinar link cron: failed to load webinars', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const open = ((data || []) as WebinarRow[]).filter((w) => {
    const { reminderMs, endMs } = webinarTimes(w)
    return now >= reminderMs && now < endMs && visibleMeetingLink(w)
  })
  if (open.length === 0) {
    return NextResponse.json({ skipped: true, reason: 'No webinar reminder is due right now' })
  }

  const results = []
  for (const webinar of open) {
    const { reminderMs } = webinarTimes(webinar)
    // Only people who registered before the reminder time; later ones got the link already.
    const { data: registrants, error: regError } = await supabase
      .from('webinar_registrations')
      .select('name, email')
      .eq('webinar_id', webinar.id)
      .lte('created_at', new Date(reminderMs).toISOString())
    if (regError) {
      logger.error('Webinar link cron: failed to load registrations', regError)
      continue
    }

    const result = await sendWebinarLinkEmails(webinar, registrants || [])
    await supabase.from('webinars').update({ links_sent_at: new Date().toISOString() }).eq('id', webinar.id)
    logger.info('Webinar link emails sent', { webinarId: webinar.id, ...result })
    results.push({ webinarId: webinar.id, registrations: registrants?.length || 0, ...result })
  }

  return NextResponse.json({ success: true, results })
}
