import Link from 'next/link'

import { cn } from '@/lib/utils'

export const LIVE_WEBINAR_PATH = '/live-webinar'

interface LiveWebinarLinkProps {
  /** `desktop` renders the blinking pill for the top nav, `mobile` a full-width button. */
  variant?: 'desktop' | 'mobile'
  onClick?: () => void
}

/** Blinking "Live Webinar" header menu; opens the registration page. */
export function LiveWebinarLink({ variant = 'desktop', onClick }: LiveWebinarLinkProps) {
  return (
    <Link
      href={LIVE_WEBINAR_PATH}
      onClick={onClick}
      className={cn(
        'live-webinar-blink inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-gradient-to-r from-red-600 to-rose-500 font-semibold text-white shadow-md transition-transform hover:scale-105 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-300',
        variant === 'desktop' ? 'px-4 py-2 text-[13px]' : 'w-full px-4 py-2.5 text-[15px]'
      )}
    >
      <span className="relative flex h-2 w-2" aria-hidden="true">
        <span className="live-webinar-dot absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
      </span>
      Live Webinar
    </Link>
  )
}
