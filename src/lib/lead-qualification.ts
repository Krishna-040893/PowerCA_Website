/**
 * Who the welcome popup accepts, and how each kind of visitor proves it.
 * Shared by the popup (instant feedback) and the API route (the real check).
 *
 * The ICAI numbers are checked for format only: ICAI has no public lookup API,
 * so the sales team confirms genuine members on icai.org when following up.
 */

export const LEAD_ROLES = {
  'practising-ca': {
    label: 'Practising CA',
    idLabel: 'ICAI Membership Number',
    idPlaceholder: 'e.g. 212345',
    idHint: '6-digit number on your ICAI membership certificate',
    pattern: /^\d{6}$/,
  },
  'ca-firm': {
    label: 'CA Firm',
    idLabel: 'Firm Registration Number (FRN)',
    idPlaceholder: 'e.g. 012345S',
    idHint: '6 digits followed by the region letter (N, S, E, W or C)',
    pattern: /^\d{6}[NSEWC]$/,
  },
  'ca-student': {
    label: 'CA Student',
    idLabel: 'ICAI Student Registration Number',
    idPlaceholder: 'e.g. SRO0123456',
    idHint: 'Region code (NRO, SRO, ERO, WRO or CRO) followed by 7 digits',
    pattern: /^(NRO|SRO|ERO|WRO|CRO)\d{7}$/,
  },
} as const

export type LeadRole = keyof typeof LEAD_ROLES

/** Choosing this in the popup stops the form: the offer is for CAs and CA students only. */
export const OTHER_ROLE = 'other'

export function isLeadRole(value: unknown): value is LeadRole {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(LEAD_ROLES, value)
}

/** Uppercases and strips spaces/dashes so "sro 012-3456" and "SRO0123456" match. */
export function normalizeIcaiId(value: string): string {
  return value.toUpperCase().replace(/[\s-]/g, '')
}

export function isValidIcaiId(role: LeadRole, value: string): boolean {
  return LEAD_ROLES[role].pattern.test(normalizeIcaiId(value))
}

// Throwaway inbox providers: anyone signing up with these is not a real lead.
const DISPOSABLE_EMAIL_DOMAINS = new Set([
  '10minutemail.com', '10minutemail.net', '20minutemail.com', 'anonaddy.me', 'burnermail.io',
  'discard.email', 'dispostable.com', 'emailondeck.com', 'fakeinbox.com', 'fakemail.net',
  'getairmail.com', 'getnada.com', 'guerrillamail.biz', 'guerrillamail.com', 'guerrillamail.de',
  'guerrillamail.info', 'guerrillamail.net', 'guerrillamail.org', 'guerrillamailblock.com',
  'harakirimail.com', 'inboxkitten.com', 'jetable.org', 'mail.tm', 'mailcatch.com',
  'maildrop.cc', 'mailinator.com', 'mailinator.net', 'mailinator2.com', 'mailnesia.com',
  'mailpoof.com', 'mintemail.com', 'moakt.com', 'mohmal.com', 'mytemp.email', 'nada.email',
  'sharklasers.com', 'spam4.me', 'spamgourmet.com', 'temp-mail.io', 'temp-mail.org',
  'tempail.com', 'tempinbox.com', 'tempmail.com', 'tempmail.dev', 'tempmail.net',
  'tempmailo.com', 'tempr.email', 'throwawaymail.com', 'trashmail.com', 'trashmail.de',
  'trashmail.net', 'yopmail.com', 'yopmail.fr', 'yopmail.net',
])

export function isDisposableEmail(email: string): boolean {
  const domain = email.trim().toLowerCase().split('@')[1]
  return !!domain && DISPOSABLE_EMAIL_DOMAINS.has(domain)
}
