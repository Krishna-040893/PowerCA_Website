'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import PhoneInput, { isValidPhoneNumber } from 'react-phone-number-input'
import 'react-phone-number-input/style.css'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { ArrowRight, CheckCircle2, Loader2, Mail, ShieldCheck, Sparkles, User, X } from 'lucide-react'

const STORAGE_KEY = 'powerca_visitor_popup'
// Opens as soon as the page has loaded; the drop-in animation is the only lead-in.
const SHOW_AFTER_MS = 0
// After a visitor closes the popup without submitting, leave them alone this long.
const DISMISS_FOR_MS = 7 * 24 * 60 * 60 * 1000

// Pages where an interruption would get in the way of what the visitor came to do.
const EXCLUDED_PREFIXES = [
  '/admin', '/admin-login', '/affiliate', '/affiliate-login', '/affiliate-register',
  '/login', '/register', '/forgot-password', '/reset-password', '/account', '/account-setup',
  '/dashboard', '/checkout', '/payment-success', '/payment-failed', '/setup',
  '/book-demo', '/contact', '/email-preview', '/debug', '/test-registrations',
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
  const [errors, setErrors] = useState<{ name?: string; email?: string; phone?: string; form?: string }>({})
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  const excluded = EXCLUDED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))

  useEffect(() => {
    // `?welcome-popup` in the URL always opens it, for checking it after it was closed.
    const forced = new URLSearchParams(window.location.search).has('welcome-popup')
    if (excluded || (!forced && !shouldShow())) return
    const timer = setTimeout(() => setOpen(true), SHOW_AFTER_MS)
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
    if (!emailRegex.test(email.trim())) nextErrors.email = 'Please enter a valid email address'
    if (!phone || !isValidPhoneNumber(phone)) nextErrors.phone = 'Please enter a valid mobile number'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    try {
      const res = await fetch('/api/visitor-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), phone }),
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
    'h-12 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:border-[#155dfc] focus:bg-white focus:ring-4 focus:ring-[#155dfc]/10'
  const labelClass = 'mb-1.5 block text-[13px] font-semibold text-slate-700'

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
            className="visitor-popup-card pointer-events-auto relative max-h-[calc(100vh-2rem)] w-full max-w-[560px] overflow-y-auto rounded-3xl bg-white shadow-[0_30px_80px_-20px_rgba(15,23,42,0.45)] ring-1 ring-slate-900/5 focus:outline-none">
            {/* Header band */}
            <div className="relative overflow-hidden border-b border-slate-100 bg-gradient-to-b from-[#155dfc]/[0.06] to-white px-7 pb-6 pt-9 sm:px-10">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#155dfc] to-sky-400" />
              <DialogPrimitive.Close
                className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#155dfc]/40"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </DialogPrimitive.Close>

              <div className="relative">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#155dfc]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#155dfc]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Welcome to Power CA
                </span>
                <DialogPrimitive.Title className="mt-4 text-2xl font-bold leading-tight tracking-tight text-slate-900">
                  {done ? `Thank you, ${name.trim().split(' ')[0]}!` : 'Run your CA practice smarter'}
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="mt-2 text-sm leading-relaxed text-slate-500">
                  {done
                    ? 'We have received your details. Our team will reach out to you shortly.'
                    : 'Leave your details and our experts will show you how Power CA saves your firm 10+ hours every week.'}
                </DialogPrimitive.Description>
              </div>
            </div>

            {done ? (
              <div className="flex flex-col items-center gap-3 px-7 py-10 text-center sm:px-10">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 ring-8 ring-emerald-50/50">
                  <CheckCircle2 className="h-9 w-9 text-emerald-600" />
                </div>
                <p className="text-sm text-slate-600">Talk to you soon.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4 px-7 pb-8 pt-7 sm:px-10">
                <div>
                  <label htmlFor="visitor-name" className={labelClass}>Full Name</label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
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
                  </div>
                  {errors.name && <p className="mt-1.5 text-xs text-red-500">{errors.name}</p>}
                </div>

                <div>
                  <label htmlFor="visitor-email" className={labelClass}>Email ID</label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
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
                  </div>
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
                    className="flex [&>input]:h-12 [&>input]:w-full [&>input]:rounded-r-xl [&>input]:border [&>input]:border-slate-200 [&>input]:bg-slate-50/60 [&>input]:px-4 [&>input]:text-sm [&>input]:text-slate-900 [&>input]:outline-none [&>input]:transition-all [&>input]:focus:border-[#155dfc] [&>input]:focus:bg-white [&>input]:focus:ring-4 [&>input]:focus:ring-[#155dfc]/10 [&>.PhoneInputCountry]:m-0 [&>.PhoneInputCountry]:flex [&>.PhoneInputCountry]:items-center [&>.PhoneInputCountry]:gap-2 [&>.PhoneInputCountry]:rounded-l-xl [&>.PhoneInputCountry]:border [&>.PhoneInputCountry]:border-r-0 [&>.PhoneInputCountry]:border-slate-200 [&>.PhoneInputCountry]:bg-slate-50/60 [&>.PhoneInputCountry]:px-3.5 [&_.PhoneInputCountryIcon]:h-4 [&_.PhoneInputCountryIcon]:w-6"
                    placeholder="Enter mobile number"
                  />
                  {errors.phone && <p className="mt-1.5 text-xs text-red-500">{errors.phone}</p>}
                </div>

                {errors.form && (
                  <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{errors.form}</p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#155dfc] to-[#0f4fd8] text-sm font-semibold text-white shadow-lg shadow-[#155dfc]/25 transition-all hover:shadow-xl hover:shadow-[#155dfc]/30 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Submitting…
                    </>
                  ) : (
                    <>
                      Get in Touch
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </>
                  )}
                </button>

                <p className="flex items-center justify-center gap-1.5 text-center text-xs text-slate-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Your details are safe with us. No spam, ever.
                </p>
              </form>
            )}
          </DialogPrimitive.Content>
        </div>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
