import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

import { logger } from '@/lib/logger'
import { withRateLimit, RateLimits } from '@/lib/middleware'
import { createErrorResponse, isServiceConfigured, ErrorType } from '@/lib/error-handler'
import { sanitizeRequired } from '@/lib/sanitize'
import { getCurrentWebinar, getWebinarDetails, type WebinarRow } from '@/lib/webinar'
import { isWebinarEnabled, WEBINAR_CLOSED_MESSAGE } from '@/lib/webinar-settings'

/**
 * Returns the webinar joining link to a visitor who has already registered, so the
 * "Live Webinar" menu can skip the form for them. POST keeps the email out of URLs
 * and server logs.
 */
async function handleWebinarLookup(request: NextRequest) {
  // Switched off in the admin portal: don't hand out the joining link.
  if (!(await isWebinarEnabled())) {
    return createErrorResponse(ErrorType.VALIDATION, WEBINAR_CLOSED_MESSAGE, { statusCode: 403 })
  }

  let email = ''
  try {
    const body = (await request.json()) as { email?: unknown } | null
    email = sanitizeRequired(body?.email).trim().toLowerCase().slice(0, 255)
  } catch {
    // fall through to the validation error below
  }
  if (!email) {
    return createErrorResponse(ErrorType.VALIDATION, 'Email is required', { statusCode: 400 })
  }

  if (!isServiceConfigured('NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY')) {
    return createErrorResponse(ErrorType.EXTERNAL_SERVICE, 'Service unavailable', { statusCode: 503 })
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string,
    process.env.SUPABASE_SERVICE_ROLE_KEY as string
  )
  let webinar: WebinarRow | null
  try {
    webinar = await getCurrentWebinar(supabase)
  } catch (err) {
    logger.error('Failed to load the current webinar', err)
    return createErrorResponse(ErrorType.DATABASE, 'Could not check your registration', { statusCode: 500 })
  }
  // No webinar scheduled: an earlier registration doesn't count for the next one.
  if (!webinar) {
    return createErrorResponse(ErrorType.NOT_FOUND, 'Not registered', { statusCode: 404 })
  }

  const { data, error } = await supabase
    .from('webinar_registrations')
    .select('name')
    .eq('webinar_id', webinar.id)
    .eq('email', email)
    .maybeSingle()

  if (error) {
    logger.error('Failed to look up webinar registration', error)
    return createErrorResponse(ErrorType.DATABASE, 'Could not check your registration', { statusCode: 500 })
  }
  if (!data) {
    return createErrorResponse(ErrorType.NOT_FOUND, 'Not registered', { statusCode: 404 })
  }

  return NextResponse.json({ success: true, name: data.name, ...getWebinarDetails(webinar) })
}

export const POST = withRateLimit(handleWebinarLookup, RateLimits.STANDARD)
