'use client'

import { useCallback, useEffect, useState } from 'react'
import PhoneInput, { isValidPhoneNumber } from 'react-phone-number-input'
import 'react-phone-number-input/style.css'
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Video,
} from 'lucide-react'

import { Button } from '@/components/ui/button'

// Remembers the email a visitor registered with, so next time the page goes straight
// to the joining link. The link itself is always fetched fresh from the server.
const STORAGE_KEY = 'powerca_webinar_registration'

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Mirrors `WebinarDetails` in src/lib/webinar.ts (what the API returns). */
interface WebinarDetails {
  /** The Google Meet link; null if none is configured yet. */
  link: string | null
  linkConfigured: boolean
  startsAt: string
  joinOpensAt: string
  dateLabel: string
  timeLabel: string
  joinOpensLabel: string
  title: string
}

function detailsFrom(body: Record<string, unknown>): WebinarDetails {
  return {
    link: typeof body.link === 'string' ? body.link : null,
    linkConfigured: Boolean(body.linkConfigured),
    startsAt: String(body.startsAt ?? ''),
    joinOpensAt: String(body.joinOpensAt ?? ''),
    dateLabel: String(body.dateLabel ?? ''),
    timeLabel: String(body.timeLabel ?? ''),
    joinOpensLabel: String(body.joinOpensLabel ?? ''),
    title: String(body.title ?? ''),
  }
}

type View =
  | { kind: 'checking' }
  | { kind: 'form' }
  | { kind: 'registered'; name: string; email: string; details: WebinarDetails; isNew: boolean }

type FieldErrors = {
  name?: string
  email?: string
  phone?: string
  firmName?: string
  city?: string
  form?: string
}

function readStoredEmail(): string | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { email?: unknown }
    return typeof parsed.email === 'string' ? parsed.email : null
  } catch {
    return null
  }
}

function writeStoredEmail(email: string | null) {
  try {
    if (email) localStorage.setItem(STORAGE_KEY, JSON.stringify({ email }))
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Private mode / storage full: the visitor just sees the form again next time.
  }
}

/**
 * The Live Webinar registration panel: the form for new visitors, and the joining
 * link (with a thank-you) for anyone who has registered.
 */
export function LiveWebinarRegistration() {
  const [view, setView] = useState<View>({ kind: 'checking' })

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [firmName, setFirmName] = useState('')
  const [city, setCity] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitting, setSubmitting] = useState(false)

  // A visitor who registered before (in this browser) skips the form.
  useEffect(() => {
    const storedEmail = readStoredEmail()
    if (!storedEmail) {
      setView({ kind: 'form' })
      return
    }

    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch('/api/webinar-registration/lookup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: storedEmail }),
        })
        if (cancelled) return
        if (res.ok) {
          const body = await res.json()
          if (cancelled) return
          setView({
            kind: 'registered',
            name: body.name ?? '',
            email: storedEmail,
            details: detailsFrom(body),
            isNew: false,
          })
          return
        }
        // The registration no longer exists: forget it and ask again.
        if (res.status === 404) writeStoredEmail(null)
      } catch {
        // Network trouble: fall back to the form; registering again still returns the link.
      }
      if (cancelled) return
      setEmail(storedEmail)
      setView({ kind: 'form' })
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const next: FieldErrors = {}
    if (!name.trim()) next.name = 'Please enter your name'
    if (!emailRegex.test(email.trim())) next.email = 'Please enter a valid email address'
    if (!phone || !isValidPhoneNumber(phone)) next.phone = 'Please enter a valid phone number'
    if (!firmName.trim()) next.firmName = 'Please enter your firm name'
    if (!city.trim()) next.city = 'Please enter your city'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setSubmitting(true)
    try {
      const res = await fetch('/api/webinar-registration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone,
          firmName: firmName.trim(),
          city: city.trim(),
        }),
      })
      const body = await res.json().catch(() => null)
      if (!res.ok) {
        setErrors({ form: body?.error?.message || body?.message || 'Something went wrong. Please try again.' })
        return
      }
      writeStoredEmail(email.trim().toLowerCase())
      setView({
        kind: 'registered',
        name: name.trim(),
        email: email.trim().toLowerCase(),
        details: detailsFrom(body),
        isNew: !body.alreadyRegistered,
      })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch {
      setErrors({ form: 'Could not reach the server. Please check your connection and try again.' })
    } finally {
      setSubmitting(false)
    }
  }

  // Fetch the schedule again (e.g. when the join button unlocks) to receive the link.
  const refreshDetails = useCallback(async () => {
    const storedEmail = readStoredEmail()
    if (!storedEmail) return
    try {
      const res = await fetch('/api/webinar-registration/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: storedEmail }),
      })
      if (!res.ok) return
      const body = await res.json()
      setView((current) =>
        current.kind === 'registered' ? { ...current, details: detailsFrom(body) } : current
      )
    } catch {
      // Try again on the next tick of the countdown.
    }
  }, [])

  const registerAnother = () => {
    writeStoredEmail(null)
    setName('')
    setEmail('')
    setPhone('')
    setFirmName('')
    setCity('')
    setErrors({})
    setView({ kind: 'form' })
  }

  if (view.kind === 'checking') {
    return (
      <div className="flex min-h-[320px] items-center justify-center gap-2 text-sm text-gray-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading…
      </div>
    )
  }

  if (view.kind === 'registered') {
    const firstName = view.name.trim().split(' ')[0]
    return (
      <div>
        {view.isNew && (
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 ring-8 ring-emerald-50/50">
            <CheckCircle2 className="h-8 w-8 text-emerald-600" />
          </div>
        )}
        <h2 className="text-xl font-semibold text-[#001525] sm:text-2xl">
          {view.isNew
            ? `Thank you${firstName ? `, ${firstName}` : ''}! You're registered.`
            : `Welcome back${firstName ? `, ${firstName}` : ''}!`}
        </h2>
        <p className="mt-2 text-sm leading-6 text-gray-500">
          {view.isNew
            ? `Thank you for registering for ${view.details.title || 'the Power CA live webinar'}. Join us using the link below on ${view.details.dateLabel}.`
            : `You are already registered for ${view.details.title || 'the Power CA live webinar'}. Join using the link below on ${view.details.dateLabel}.`}
        </p>

        <WebinarLinkCard details={view.details} email={view.email} onJoinOpen={refreshDetails} />

        <p className="mt-6 text-xs text-gray-500">
          Not you?{' '}
          <button
            type="button"
            onClick={registerAnother}
            className="font-medium text-[#155dfc] underline-offset-2 hover:underline"
          >
            Register with a different email
          </button>
        </p>
      </div>
    )
  }

  const fieldClass =
    'h-11 w-full rounded-xl border border-transparent bg-gray-100 px-4 text-sm text-[#001525] placeholder:text-gray-400 outline-none transition-all focus:border-[#155dfc] focus:bg-white focus:ring-4 focus:ring-[#155dfc]/10'
  const labelClass = 'mb-1.5 block text-sm font-medium text-[#001525]'

  return (
    <div>
      <h2 className="text-xl font-semibold text-[#001525] sm:text-2xl">Register for the Live Webinar</h2>
      <p className="mt-2 text-sm leading-6 text-gray-500">
        Fill in your details to get the joining link for the session.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <div>
          <label htmlFor="webinar-name" className={labelClass}>Full Name</label>
          <input
            id="webinar-name"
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

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="webinar-email" className={labelClass}>Email ID</label>
            <input
              id="webinar-email"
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
            <label htmlFor="webinar-phone" className={labelClass}>Phone Number</label>
            <PhoneInput
              id="webinar-phone"
              international
              defaultCountry="IN"
              value={phone}
              onChange={(value) => setPhone(value || '')}
              autoComplete="tel"
              className="flex [&>input]:h-11 [&>input]:w-full [&>input]:min-w-0 [&>input]:rounded-r-xl [&>input]:border [&>input]:border-transparent [&>input]:bg-gray-100 [&>input]:px-4 [&>input]:text-sm [&>input]:text-[#001525] [&>input]:outline-none [&>input]:transition-all [&>input]:focus:border-[#155dfc] [&>input]:focus:bg-white [&>input]:focus:ring-4 [&>input]:focus:ring-[#155dfc]/10 [&>.PhoneInputCountry]:m-0 [&>.PhoneInputCountry]:flex [&>.PhoneInputCountry]:items-center [&>.PhoneInputCountry]:gap-2 [&>.PhoneInputCountry]:rounded-l-xl [&>.PhoneInputCountry]:border-r [&>.PhoneInputCountry]:border-gray-200 [&>.PhoneInputCountry]:bg-gray-100 [&>.PhoneInputCountry]:px-3.5 [&_.PhoneInputCountryIcon]:h-4 [&_.PhoneInputCountryIcon]:w-6"
              placeholder="Enter phone number"
            />
            {errors.phone && <p className="mt-1.5 text-xs text-red-500">{errors.phone}</p>}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="webinar-firm" className={labelClass}>Firm Name</label>
            <input
              id="webinar-firm"
              value={firmName}
              onChange={(e) => setFirmName(e.target.value)}
              autoComplete="organization"
              className={fieldClass}
              placeholder="Your firm's name"
              maxLength={200}
              aria-invalid={!!errors.firmName}
            />
            {errors.firmName && <p className="mt-1.5 text-xs text-red-500">{errors.firmName}</p>}
          </div>
          <div>
            <label htmlFor="webinar-city" className={labelClass}>City</label>
            <input
              id="webinar-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              autoComplete="address-level2"
              className={fieldClass}
              placeholder="Your city"
              maxLength={100}
              aria-invalid={!!errors.city}
            />
            {errors.city && <p className="mt-1.5 text-xs text-red-500">{errors.city}</p>}
          </div>
        </div>

        {errors.form && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{errors.form}</p>
        )}

        <div className="flex flex-col-reverse items-start gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-1.5 text-xs text-gray-500">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            Your details are safe with us.
          </p>
          <Button
            type="submit"
            size="sm"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#155dfc] px-6 py-5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(16,24,40,0.06),0_10px_24px_-10px_rgba(21,93,252,0.55)] hover:bg-[#155dfc] hover:text-white hover:shadow-[0_1px_2px_rgba(16,24,40,0.08),0_16px_32px_-10px_rgba(21,93,252,0.65)] sm:w-auto"
          >
            {submitting ? (
              <>
                <Loader2 className="animate-spin" />
                Registering…
              </>
            ) : (
              <>
                Register Now
                <ArrowRight />
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  )
}

/** "2d 4h 10m" when more than a day away, else "01:24:05". */
function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const days = Math.floor(totalSeconds / 86_400)
  const hours = Math.floor((totalSeconds % 86_400) / 3_600)
  const minutes = Math.floor((totalSeconds % 3_600) / 60)
  const seconds = totalSeconds % 60
  if (days > 0) return `${days}d ${hours}h ${minutes}m`
  return [hours, minutes, seconds].map((n) => String(n).padStart(2, '0')).join(':')
}

// While joining should be open but the link has not arrived (e.g. this device's
// clock runs a little fast), ask the server again this often.
const RETRY_LINK_EVERY_S = 20

function WebinarLinkCard({
  details,
  email,
  onJoinOpen,
}: {
  details: WebinarDetails
  email: string
  onJoinOpen: () => void
}) {
  const [copied, setCopied] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  const joinOpensAt = Date.parse(details.joinOpensAt)
  const waiting = !details.link && Number.isFinite(joinOpensAt) && now < joinOpensAt
  const shouldHaveLink = !details.link && details.linkConfigured && !waiting

  // Tick every second while counting down, or while waiting for the link to arrive.
  useEffect(() => {
    if (details.link) return
    const timer = setInterval(() => setNow(Date.now()), 1_000)
    return () => clearInterval(timer)
  }, [details.link])

  // The moment joining opens, fetch the link; keep retrying until it arrives.
  const secondsSinceOpen = Math.floor((now - joinOpensAt) / 1000)
  useEffect(() => {
    if (shouldHaveLink && secondsSinceOpen % RETRY_LINK_EVERY_S === 0) onJoinOpen()
  }, [shouldHaveLink, secondsSinceOpen, onJoinOpen])

  const copy = async () => {
    if (!details.link) return
    try {
      await navigator.clipboard.writeText(details.link)
      setCopied(true)
      setTimeout(() => setCopied(false), 2_000)
    } catch {
      // Clipboard blocked: the link is still visible to copy by hand.
    }
  }

  return (
    <div className="mt-6 rounded-2xl bg-gray-50 p-5 ring-1 ring-gray-200/70">
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#001525]">
        <span className="inline-flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-[#155dfc]" />
          {details.dateLabel}
        </span>
        <span className="inline-flex items-center gap-2">
          <Clock className="h-4 w-4 text-[#155dfc]" />
          {details.timeLabel}
        </span>
      </div>

      {details.link ? (
        <>
          <p className="mt-4 break-all rounded-lg bg-white px-3 py-2.5 text-sm text-gray-600 ring-1 ring-gray-200">
            {details.link}
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Button
              asChild
              size="sm"
              className="flex-1 rounded-full bg-[#155dfc] py-5 text-sm font-medium text-white hover:bg-[#155dfc]/90 hover:text-white"
            >
              <a href={details.link} target="_blank" rel="noopener noreferrer">
                <Video />
                Join Webinar
              </a>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={copy}
              className="rounded-full py-5 text-sm font-medium"
            >
              {copied ? <Check className="text-emerald-600" /> : <Copy />}
              {copied ? 'Copied' : 'Copy link'}
            </Button>
          </div>
        </>
      ) : (
        <>
          <div className="mt-4 flex items-center gap-2.5 rounded-lg bg-white px-3 py-2.5 text-sm text-gray-500 ring-1 ring-gray-200">
            <Lock className="h-4 w-4 shrink-0 text-gray-400" />
            {waiting
              ? `The meeting link will be enabled at ${details.joinOpensLabel}, 15 minutes before the session.`
              : details.linkConfigured
                ? 'Getting your joining link…'
                : 'The joining link will be shared here shortly. Please check back in a few minutes.'}
          </div>
          <div className="mt-4 flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
            <Button
              type="button"
              size="sm"
              disabled
              aria-disabled="true"
              className="flex-1 cursor-not-allowed rounded-full bg-gray-300 py-5 text-sm font-medium text-white disabled:opacity-100"
            >
              <Lock />
              Join Webinar
            </Button>
            {waiting && (
              <span className="text-center text-xs text-gray-500 sm:text-right" aria-live="off">
                Opens in{' '}
                <span className="font-semibold tabular-nums text-[#001525]">
                  {formatCountdown(joinOpensAt - now)}
                </span>
              </span>
            )}
          </div>
        </>
      )}

      {/* With a link set, the registration email already carried it (plus a reminder
          at join time). Without one, it will only go out at join time. */}
      {email && (waiting || details.linkConfigured) && (
        <p className="mt-4 flex items-start gap-2 border-t border-gray-200 pt-4 text-sm text-gray-600">
          <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#155dfc]" />
          <span>
            {details.linkConfigured ? (
              <>
                The meeting link has also been sent to your registered email,{' '}
                <span className="font-medium text-[#001525] break-all">{email}</span>
                {waiting || now < joinOpensAt
                  ? `. We'll send a reminder at ${details.joinOpensLabel} on ${details.dateLabel}.`
                  : '.'}
              </>
            ) : (
              <>
                The meeting link will also be sent to your registered email,{' '}
                <span className="font-medium text-[#001525] break-all">{email}</span>, at {details.joinOpensLabel} on
                {details.dateLabel}.
              </>
            )}
          </span>
        </p>
      )}
    </div>
  )
}
