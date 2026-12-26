import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

import { logger } from '@/lib/logger'
import { withRateLimit, RateLimits } from '@/lib/middleware'
import { createErrorResponse, isServiceConfigured, ErrorType } from '@/lib/error-handler'
import { sanitizeRequired } from '@/lib/sanitize'
import { getWebinarDetails } from '@/lib/webinar'
import { sendWebinarRegistrationEmail } from '@/lib/webinar-emails'
import { isWebinarEnabled, WEBINAR_CLOSED_MESSAGE } from '@/lib/webinar-settings'

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// E.164-ish: optional +, 10 to 15 digits once spaces/dashes are removed.
const phoneRegex = /^\+?\d{10,15}$/

/**
 * Registers a visitor for the Saturday live webinar and returns the joining link.
 * Registering again with the same email is not an error: the visitor simply gets
 * the link back, and their earlier details are kept as they were.
 */
async function handleWebinarRegistration(request: NextRequest) {
  if (!(await isWebinarEnabled())) {
    return createErrorResponse(ErrorType.VALIDATION, WEBINAR_CLOSED_MESSAGE, { statusCode: 403 })
  }

  let data: Record<string, unknown>
  try {
    const body = await request.json()
    if (typeof body !== 'object' || body === null) throw new Error('not an object')
    data = body as Record<string, unknown>
  } catch {
    return createErrorResponse(ErrorType.VALIDATION, 'Invalid request payload', { statusCode: 400 })
  }

  const name = sanitizeRequired(data.name).trim().slice(0, 150)
  const email = sanitizeRequired(data.email).trim().toLowerCase().slice(0, 255)
  const phone = sanitizeRequired(data.phone).replace(/[\s()-]/g, '')
  const firmName = sanitizeRequired(data.firmName).trim().slice(0, 200)
  const city = sanitizeRequired(data.city).trim().slice(0, 100)

  if (!name || !email || !phone || !firmName || !city) {
    return createErrorResponse(
      ErrorType.VALIDATION,
      'Name, email, phone, firm name and city are all required',
      { statusCode: 400 }
    )
  }
  if (!emailRegex.test(email)) {
    return createErrorResponse(ErrorType.VALIDATION, 'Invalid email address', { statusCode: 400 })
  }
  if (!phoneRegex.test(phone)) {
    return createErrorResponse(ErrorType.VALIDATION, 'Invalid phone number', { statusCode: 400 })
  }

  if (!isServiceConfigured('NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY')) {
    return createErrorResponse(
      ErrorType.EXTERNAL_SERVICE,
      'Registration is not available right now. Please try again later.',
      { statusCode: 503 }
    )
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string,
    process.env.SUPABASE_SERVICE_ROLE_KEY as string
  )

  const { error } = await supabase
    .from('webinar_registrations')
    .insert([{ name, email, phone, firm_name: firmName, city }])

  // 23505 = unique violation: this email is already registered.
  const alreadyRegistered = error?.code === '23505'
  if (error && !alreadyRegistered) {
    logger.error('Failed to save webinar registration', error)
    return createErrorResponse(
      ErrorType.DATABASE,
      'Could not save your registration. Please try again.',
      { statusCode: 500 }
    )
  }

  // Confirmation (or, once joining is open, the link) to the registered email.
  // Only for new registrations; a mail failure must not fail the registration.
  if (!alreadyRegistered) await sendWebinarRegistrationEmail({ name, email })

  logger.info('Webinar registration', { alreadyRegistered })
  return NextResponse.json({ success: true, alreadyRegistered, ...getWebinarDetails() })
}

export const POST = withRateLimit(handleWebinarRegistration, RateLimits.AUTH)
