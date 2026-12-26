import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

import { logger } from '@/lib/logger'
import { getWebinarMeetingLink, getWebinarSchedule } from '@/lib/webinar'
import { sendWebinarLinkEmails } from '@/lib/webinar-emails'
import { isWebinarEnabled } from '@/lib/webinar-settings'

/**
 * Vercel cron (see vercel.json): every Saturday at 10:45 IST, emails the Google Meet
 * link to everyone who registered for this Saturday's session, i.e. since the last
 * session ended and before joining opened. People who register after joining opens
 * get the link at registration time instead, so nobody is emailed twice.
 *
 * It only sends while joining is open, so a run at the wrong time (or a manual call
 * on another day) does nothing.
 */
export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret || request.headers.get('authorization') !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!(await isWebinarEnabled())) {
    return NextResponse.json({ skipped: true, reason: 'The live webinar is switched off in the admin portal' })
  }

  const now = new Date()
  const schedule = getWebinarSchedule(now)
  if (!schedule.isOpen || now.getTime() >= schedule.endMs) {
    return NextResponse.json({ skipped: true, reason: 'Joining is not open right now' })
  }
  if (!getWebinarMeetingLink()) {
    logger.error('Webinar link cron: WEBINAR_MEETING_LINK is not set')
    return NextResponse.json({ error: 'WEBINAR_MEETING_LINK is not set' }, { status: 500 })
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !supabaseServiceKey) {
    return NextResponse.json({ error: 'Database configuration missing' }, { status: 500 })
  }
  const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data, error } = await supabase
    .from('webinar_registrations')
    .select('name, email')
    .gt('created_at', new Date(schedule.previousEndMs).toISOString())
    .lte('created_at', new Date(schedule.joinOpensMs).toISOString())

  if (error) {
    logger.error('Webinar link cron: failed to load registrations', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const result = await sendWebinarLinkEmails(data || [])
  logger.info('Webinar link emails sent', { ...result, registrations: data?.length || 0 })
  return NextResponse.json({ success: true, registrations: data?.length || 0, ...result })
}
