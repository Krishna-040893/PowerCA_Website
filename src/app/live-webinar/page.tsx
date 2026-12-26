import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, CalendarDays, CalendarOff, CheckCircle2, MonitorPlay } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { LiveWebinarRegistration } from '@/components/webinar/live-webinar-registration'
import { getCurrentWebinar, getServiceClient, getWebinarDetails, type WebinarDetails } from '@/lib/webinar'
import { isWebinarEnabled } from '@/lib/webinar-settings'

// Reads the admin on/off switch on every visit, so turning it off takes effect at once.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Live Webinar - Power CA',
  description:
    'Register for the free Power CA live webinar held every Saturday. See the practice management software for Chartered Accountants in action and get your questions answered live.',
  alternates: { canonical: '/live-webinar' },
  openGraph: {
    title: 'Power CA Live Webinar - Every Saturday',
    description: 'Register free and get the joining link for Saturday’s live session.',
    url: '/live-webinar',
  },
}

const HIGHLIGHTS = [
  'See Power CA in action, live',
  'Learn how to run your CA practice smarter',
  'Get your questions answered by our experts',
]

/**
 * Standalone landing page for the weekly webinar, linked from the header menu and
 * printed on posters, so it must work as a direct entry point.
 */
export default async function LiveWebinarPage() {
  // The next webinar the admin has scheduled, if the live webinar is switched on.
  let current: WebinarDetails | null = null
  if (await isWebinarEnabled()) {
    const supabase = getServiceClient()
    const webinar = supabase ? await getCurrentWebinar(supabase).catch(() => null) : null
    current = webinar ? getWebinarDetails(webinar) : null
  }
  const enabled = current !== null

  return (
    <div className="relative">
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/images/login-bg.png')" }}
      />

      <div className="container relative z-10 mx-auto px-4 py-7 sm:px-6 sm:py-10 md:py-12 lg:px-8 lg:py-[60px]">
        <div className="mx-auto mb-4 max-w-6xl">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-white/90 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </div>

        <div className="mx-auto max-w-6xl">
          <div className="grid overflow-hidden rounded-3xl bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04),0_24px_64px_-32px_rgba(16,24,40,0.30)] lg:grid-cols-[380px_1fr]">
            <aside className="border-b border-gray-100 p-6 text-center sm:p-8 lg:border-b-0 lg:border-r lg:p-10 lg:text-left">
              <Image
                src="/images/powerca-logo-horizontal.png"
                alt="Power CA"
                width={200}
                height={60}
                className="mx-auto h-10 w-auto lg:mx-0"
              />

              <span className="mt-7 inline-flex items-center gap-2 rounded-full bg-red-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-red-600">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="live-webinar-dot absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-red-600" />
                </span>
                Live Webinar
              </span>

              <h1 className="mt-4 font-inter text-[30px] font-normal leading-[1.2] tracking-tight text-[#001525] sm:text-[34px]">
                {current ? (
                  <span className="font-semibold">{current.title}</span>
                ) : (
                  <>
                    Join Our Free
                    <span className="mt-1 block font-semibold">Live Webinar</span>
                  </>
                )}
              </h1>

              <p className="mx-auto mt-3 max-w-sm font-inter text-sm leading-relaxed text-gray-500 lg:mx-0">
                Discover how Power CA helps Chartered Accountants manage clients, compliance, documents and
                billing in one place.
              </p>

              <div className="mt-7 flex flex-wrap justify-center gap-3 lg:flex-col lg:items-start lg:gap-3.5">
                <span className="inline-flex items-center gap-2 text-sm text-gray-500">
                  <CalendarDays className="h-4 w-4 shrink-0 text-gray-400" />
                  <span className="font-medium text-[#001525]">
                    {current ? `${current.dateLabel}, ${current.timeLabel}` : 'Dates announced soon'}
                  </span>
                </span>
                <span className="inline-flex items-center gap-2 text-sm text-gray-500">
                  <MonitorPlay className="h-4 w-4 shrink-0 text-gray-400" />
                  Online · Free to attend
                </span>
              </div>

              <ul className="mx-auto mt-7 max-w-sm space-y-3 border-t border-gray-100 pt-7 text-left lg:mx-0">
                {HIGHLIGHTS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-gray-600">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    {item}
                  </li>
                ))}
              </ul>
            </aside>

            <section className="p-6 sm:p-8 lg:p-10">
              {enabled ? (
                <LiveWebinarRegistration />
              ) : (
                <div className="flex h-full flex-col items-center justify-center py-10 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gray-100">
                    <CalendarOff className="h-7 w-7 text-gray-500" />
                  </div>
                  <h2 className="mt-5 text-xl font-semibold text-[#001525]">No live webinar right now</h2>
                  <p className="mt-2 max-w-md text-sm leading-relaxed text-gray-500">
                    Registrations for our live webinar are closed at the moment. Please check back soon, or
                    book a personal demo and our team will walk you through Power CA.
                  </p>
                  <Button
                    asChild
                    size="sm"
                    className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-[#155dfc] px-6 py-5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(16,24,40,0.06),0_10px_24px_-10px_rgba(21,93,252,0.55)] hover:bg-[#155dfc] hover:text-white hover:shadow-[0_1px_2px_rgba(16,24,40,0.08),0_16px_32px_-10px_rgba(21,93,252,0.65)]"
                  >
                    <Link href="/book-demo">
                      Book Demo
                      <ArrowRight />
                    </Link>
                  </Button>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
