import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { randomUUID } from 'node:crypto'

import { logger } from '@/lib/logger'
import { withRateLimit, RateLimits } from '@/lib/middleware'
import { createErrorResponse, isServiceConfigured, ErrorType } from '@/lib/error-handler'
import { sanitizeRequired } from '@/lib/sanitize'
import { forwardEnquiryToCrm } from '@/lib/crm'
import { sendVisitorLeadEmail } from '@/lib/send-emails'
import {
  LEAD_ROLES,
  isDisposableEmail,
  isLeadRole,
  isValidIcaiId,
  normalizeIcaiId,
} from '@/lib/lead-qualification'

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// E.164-ish: optional +, 10 to 15 digits once spaces/dashes are removed.
const phoneRegex = /^\+?\d{10,15}$/

const POPUP_MESSAGE = 'Shared their details through the website welcome popup.'

/**
 * Saves a first-time visitor's name, email and mobile from the welcome popup.
 * Stored in `contacts` alongside contact-form enquiries and forwarded to the
 * CRM the same way, so sales sees it in the usual call queue.
 */
async function handleVisitorLead(request: NextRequest) {
  let data: Record<string, unknown>
  try {
    const body = await request.json()
    if (typeof body !== 'object' || body === null) throw new Error('not an object')
    data = body as Record<string, unknown>
  } catch {
    return createErrorResponse(ErrorType.VALIDATION, 'Invalid request payload', { statusCode: 400 })
  }

  const name = sanitizeRequired(data.name).slice(0, 150)
  const email = sanitizeRequired(data.email).slice(0, 255)
  const phone = sanitizeRequired(data.phone).replace(/[\s()-]/g, '')

  if (!name || !email || !phone) {
    return createErrorResponse(
      ErrorType.VALIDATION,
      'Name, email and mobile number are required',
      { statusCode: 400 }
    )
  }
  if (!emailRegex.test(email)) {
    return createErrorResponse(ErrorType.VALIDATION, 'Invalid email address', { statusCode: 400 })
  }
  if (!phoneRegex.test(phone)) {
    return createErrorResponse(ErrorType.VALIDATION, 'Invalid mobile number', { statusCode: 400 })
  }
  if (isDisposableEmail(email)) {
    return createErrorResponse(
      ErrorType.VALIDATION,
      'Please use your regular email address, not a temporary one',
      { statusCode: 400 }
    )
  }

  // Only CAs, CA firms and CA students are accepted, each with a well-formed ICAI number.
  const role = data.role
  if (!isLeadRole(role)) {
    return createErrorResponse(
      ErrorType.VALIDATION,
      'This is for Chartered Accountants and CA students only',
      { statusCode: 400 }
    )
  }
  const roleInfo = LEAD_ROLES[role]
  const icaiId = normalizeIcaiId(sanitizeRequired(data.icaiId))
  if (!isValidIcaiId(role, icaiId)) {
    return createErrorResponse(
      ErrorType.VALIDATION,
      `Please enter a valid ${roleInfo.idLabel}`,
      { statusCode: 400 }
    )
  }
  const message = `${POPUP_MESSAGE} Role: ${roleInfo.label}. ${roleInfo.idLabel}: ${icaiId}.`

  let contactId: string | undefined
  if (isServiceConfigured('NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY')) {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL as string,
      process.env.SUPABASE_SERVICE_ROLE_KEY as string
    )
    const { data: row, error } = await supabase
      .from('contacts')
      .insert([{ name, email, phone, message, status: 'new' }])
      .select('id')
      .single()

    if (error) {
      logger.error('Failed to save visitor lead', error)
      return createErrorResponse(
        ErrorType.DATABASE,
        'Could not save your details. Please try again.',
        { statusCode: 500 }
      )
    }
    contactId = row?.id
  }

  const pageUrl = request.headers.get('referer') ?? undefined

  forwardEnquiryToCrm({
    externalId: contactId ? `contacts:${contactId}` : `visitor-popup:${randomUUID()}`,
    type: 'contact',
    name,
    email,
    phone,
    message,
    pageUrl,
  })

  // Email the team; a mail failure must not fail the visitor's submission.
  await sendVisitorLeadEmail({
    name,
    email,
    phone,
    role: roleInfo.label,
    idLabel: roleInfo.idLabel,
    icaiId,
    pageUrl,
  })

  logger.info('Visitor lead captured', { contactId })
  return NextResponse.json({ success: true })
}

export const POST = withRateLimit(handleVisitorLead, RateLimits.STRICT)
