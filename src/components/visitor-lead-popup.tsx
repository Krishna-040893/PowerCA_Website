'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import PhoneInput, { isValidPhoneNumber } from 'react-phone-number-input'
import 'react-phone-number-input/style.css'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import Link from 'next/link'
import { ArrowRight, CheckCircle2, ChevronDown, Info, Loader2, ShieldCheck, Sparkles, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  LEAD_ROLES,
  OTHER_ROLE,
  isDisposableEmail,
  isLeadRole,
  isValidIcaiId,
  normalizeIcaiId,
  type LeadRole,
} from '@/lib/lead-qualification'

const STORAGE_KEY = 'powerca_visitor_popup'
// Waits 20 seconds so visitors can look around the site before the popup appears.
const SHOW_AFTER_MS = 20_000
// After a visitor closes the popup without submitting, leave them alone this long.
const DISMISS_FOR_MS = 7 * 24 * 60 * 60 * 1000

// Pages where an interruption would get in the way of what the visitor came to do.
const EXCLUDED_PREFIXES = [
  '/admin', '/admin-login', '/affiliate', '/affiliate-login', '/affiliate-register',
  '/login', '/register', '/forgot-password', '/reset-password', '/account', '/account-setup',
  '/dashboard', '/checkout', '/payment-success', '/payment-failed', '/setup',
  '/book-demo', '/contact', '/live-webinar', '/email-preview', '/debug', '/test-registrations',
]

type Stored = { status: 'submitted' } | { status: 'dismissed'; at: number }

function readStored(): Stored | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Stored) : null
  } catch {
    return null
  }
}

function writeStored(value: Stored) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
  } catch {
    // Private mode / storage full: the popup may show again, which is fine.
  }
}

function shouldShow(): boolean {
  const stored = readStored()
  if (!stored) return true
  if (stored.status === 'submitted') return false
  return Date.now() - stored.at > DISMISS_FOR_MS
}

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function VisitorLeadPopup() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState<LeadRole | typeof OTHER_ROLE | ''>('')
  const [icaiId, setIcaiId] = useState('')
  const [errors, setErrors] = useState<{
    name?: string
    role?: string
    icaiId?: string
    email?: string
    phone?: string
    form?: string
  }>({})
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  const excluded = EXCLUDED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))

  useEffect(() => {
    // `?welcome-popup` in the URL always opens it, for checking it after it was closed.
    const forced = new URLSearchParams(window.location.search).has('welcome-popup')
    if (excluded || (!forced && !shouldShow())) return
    const timer = setTimeout(() => setOpen(true), forced ? 0 : SHOW_AFTER_MS)
    return () => clearTimeout(timer)
  }, [excluded])

  const handleOpenChange = (next: boolean) => {
    if (!next && !done) writeStored({ status: 'dismissed', at: Date.now() })
    setOpen(next)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const nextErrors: typeof errors = {}
    if (!name.trim()) nextErrors.name = 'Please enter your name'
    if (!isLeadRole(role)) {
      nextErrors.role = 'Please choose Practising CA, CA Firm or CA Student'
    } else if (!isValidIcaiId(role, icaiId)) {
      nextErrors.icaiId = `Please enter a valid ${LEAD_ROLES[role].idLabel}`
    }
    if (!emailRegex.test(email.trim())) nextErrors.email = 'Please enter a valid email address'
    else if (isDisposableEmail(email)) nextErrors.email = 'Please use your regular email address, not a temporary one'
    if (!phone || !isValidPhoneNumber(phone)) nextErrors.phone = 'Please enter a valid mobile number'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    try {
      const res = await fetch('/api/visitor-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone,
          role,
          icaiId: normalizeIcaiId(icaiId),
        }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        setErrors({ form: body?.error?.message || body?.message || 'Something went wrong. Please try again.' })
        return
      }
      writeStored({ status: 'submitted' })
      setDone(true)
      setTimeout(() => setOpen(false), 2_500)
    } catch {
      setErrors({ form: 'Could not reach the server. Please check your connection and try again.' })
    } finally {
      setSubmitting(false)
    }
  }

  if (excluded) return null

  const fieldClass =
    'h-11 w-full rounded-xl border border-transparent bg-gray-100 px-4 text-sm text-[#001525] placeholder:text-gray-400 outline-none transition-all focus:border-[#155dfc] focus:bg-white focus:ring-4 focus:ring-[#155dfc]/10'
  const labelClass = 'mb-1.5 block text-sm font-medium text-[#001525]'

  return (
    <DialogPrimitive.Root open={open} onOpenChange={handleOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="visitor-popup-overlay fixed inset-0 z-[100] bg-slate-900/40 backdrop-blur-[2px]" />
        <div className="pointer-events-none fixed inset-0 z-[100] flex items-center justify-center p-4">
          <DialogPrimitive.Content
            onOpenAutoFocus={(e) => {
              e.preventDefault()
              document.getElementById('visitor-name')?.focus({ preventScroll: true })
            }}
            className="visitor-popup-card pointer-events-auto relative max-h-[calc(100vh-2rem)] w-full max-w-[440px] overflow-y-auto rounded-[24px] bg-white p-6 shadow-[0_24px_64px_-16px_rgba(15,23,42,0.35)] ring-1 ring-gray-200/70 focus:outline-none sm:p-7">
            <DialogPrimitive.Close
              className="absolute right-5 top-5 rounded-full p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#155dfc]/40"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </DialogPrimitive.Close>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#155dfc]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#155dfc]">
              <Sparkles className="h-3.5 w-3.5" />
              Welcome to Power CA
            </span>
            <DialogPrimitive.Title className="mt-3 pr-8 text-lg font-semibold text-[#001525]">
              {done ? `Thank you, ${name.trim().split(' ')[0]}!` : 'Run your CA practice smarter'}
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="mt-1 text-sm leading-6 text-gray-500">
              {done
                ? 'We have received your details. Our team will reach out to you shortly.'
                : 'Leave your details and our experts will show you how Power CA saves your firm 10+ hours every week.'}
            </DialogPrimitive.Description>

            {done ? (
              <div className="flex flex-col items-center gap-3 pb-2 pt-8 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 ring-8 ring-emerald-50/50">
                  <CheckCircle2 className="h-8 w-8 text-emerald-600" />
                </div>
                <p className="text-sm text-gray-600">Talk to you soon.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
                <div>
                  <label htmlFor="visitor-name" className={labelClass}>Full Name</label>
                  <input
                    id="visitor-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    className={fieldClass}
                    placeholder="Enter your name"
                    maxLength={150}
                    aria-invalid={!!errors.name}
                  />
                  {errors.name && <p className="mt-1.5 text-xs text-red-500">{errors.name}</p>}
                </div>

                <div>
                  <label htmlFor="visitor-role" className={labelClass}>I am a</label>
                  <div className="relative">
                    <select
                      id="visitor-role"
                      value={role}
                      onChange={(e) => {
                        setRole(e.target.value as typeof role)
                        setIcaiId('')
                        setErrors((prev) => ({ ...prev, role: undefined, icaiId: undefined }))
                      }}
                      className={cn(fieldClass, 'cursor-pointer appearance-none pr-10', !role && 'text-gray-400')}
                      aria-invalid={!!errors.role}
                    >
                      <option value="" disabled>Select one</option>
                      {(Object.keys(LEAD_ROLES) as LeadRole[]).map((key) => (
                        <option key={key} value={key} className="text-[#001525]">
                          {LEAD_ROLES[key].label}
                        </option>
                      ))}
                      <option value={OTHER_ROLE} className="text-[#001525]">Other</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  </div>
                  {errors.role && <p className="mt-1.5 text-xs text-red-500">{errors.role}</p>}
                </div>

                {role === OTHER_ROLE && (
                  <div className="flex gap-2.5 rounded-xl bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800 ring-1 ring-amber-100">
                    <Info className="mt-1 h-4 w-4 shrink-0" />
                    <p>
                      Power CA is built for Chartered Accountants and CA students. For any other enquiry,
                      please{' '}
                      <Link
                        href="/contact"
                        onClick={() => handleOpenChange(false)}
                        className="font-medium underline underline-offset-2"
                      >
                        contact us
                      </Link>
                      .
                    </p>
                  </div>
                )}

                {isLeadRole(role) && (
                  <div>
                    <label htmlFor="visitor-icai-id" className={labelClass}>{LEAD_ROLES[role].idLabel}</label>
                    <input
                      id="visitor-icai-id"
                      value={icaiId}
                      onChange={(e) => setIcaiId(e.target.value.toUpperCase())}
                      className={`${fieldClass} uppercase`}
                      maxLength={14}
                      autoComplete="off"
                      inputMode={role === 'practising-ca' ? 'numeric' : 'text'}
                      aria-invalid={!!errors.icaiId}
                      aria-describedby="visitor-icai-id-hint"
                    />
                    {errors.icaiId ? (
                      <p className="mt-1.5 text-xs text-red-500">{errors.icaiId}</p>
                    ) : (
                      <p id="visitor-icai-id-hint" className="mt-1.5 flex items-center gap-1.5 text-xs text-gray-500">
                        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#155dfc]" />
                        {LEAD_ROLES[role].idHint}
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label htmlFor="visitor-email" className={labelClass}>Email ID</label>
                  <input
                    id="visitor-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    className={fieldClass}
                    placeholder="you@yourfirm.com"
                    maxLength={255}
                    aria-invalid={!!errors.email}
                  />
                  {errors.email && <p className="mt-1.5 text-xs text-red-500">{errors.email}</p>}
                </div>

                <div>
                  <label htmlFor="visitor-phone" className={labelClass}>Mobile Number</label>
                  <PhoneInput
                    id="visitor-phone"
                    international
                    defaultCountry="IN"
                    value={phone}
                    onChange={(value) => setPhone(value || '')}
                    autoComplete="tel"
                    className="flex [&>input]:h-11 [&>input]:w-full [&>input]:rounded-r-xl [&>input]:border [&>input]:border-transparent [&>input]:bg-gray-100 [&>input]:px-4 [&>input]:text-sm [&>input]:text-[#001525] [&>input]:outline-none [&>input]:transition-all [&>input]:focus:border-[#155dfc] [&>input]:focus:bg-white [&>input]:focus:ring-4 [&>input]:focus:ring-[#155dfc]/10 [&>.PhoneInputCountry]:m-0 [&>.PhoneInputCountry]:flex [&>.PhoneInputCountry]:items-center [&>.PhoneInputCountry]:gap-2 [&>.PhoneInputCountry]:rounded-l-xl [&>.PhoneInputCountry]:border-r [&>.PhoneInputCountry]:border-gray-200 [&>.PhoneInputCountry]:bg-gray-100 [&>.PhoneInputCountry]:px-3.5 [&_.PhoneInputCountryIcon]:h-4 [&_.PhoneInputCountryIcon]:w-6"
                    placeholder="Enter mobile number"
                  />
                  {errors.phone && <p className="mt-1.5 text-xs text-red-500">{errors.phone}</p>}
                </div>

                {errors.form && (
                  <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{errors.form}</p>
                )}

                <div className="flex flex-col-reverse items-start gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                  <p className="flex items-center gap-1.5 text-xs text-gray-500">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    Your details are safe with us. No spam, ever.
                  </p>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={submitting || role === OTHER_ROLE}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#155dfc] px-6 py-5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(16,24,40,0.06),0_10px_24px_-10px_rgba(21,93,252,0.55)] hover:bg-[#155dfc] hover:text-white hover:shadow-[0_1px_2px_rgba(16,24,40,0.08),0_16px_32px_-10px_rgba(21,93,252,0.65)]"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="animate-spin" />
                        Submitting…
                      </>
                    ) : (
                      <>
                        Get in Touch
                        <ArrowRight />
                      </>
                    )}
                  </Button>
                </div>
              </form>
            )}
          </DialogPrimitive.Content>
        </div>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
