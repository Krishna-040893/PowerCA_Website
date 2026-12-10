import Link from 'next/link'
import { ArrowUpRight, type LucideIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

/**
 * The site-wide card style (first used on the home page "Important Power CA Modules").
 * White card with large rounded corners and a soft shadow; on hover it lifts with a
 * glow, and its FeatureIcon fills and glows. Blue everywhere except the home page modules.
 *
 * Accent colours. Blue is the default for every card; the other tones are only for
 * the home page module cards. Full class strings so Tailwind keeps them.
 */
const tones = {
  blue: {
    card: 'hover:shadow-[0_2px_6px_rgba(16,24,40,0.06),0_24px_48px_-16px_rgba(21,93,252,0.35)]',
    arrow: 'group-hover:bg-[#155dfc] group-hover:ring-[#155dfc]',
    halo: 'ring-[rgba(21,93,252,0.25)] shadow-[0_0_0_4px_rgba(21,93,252,0.06),0_6px_18px_-4px_rgba(21,93,252,0.40)] group-hover:ring-[rgba(21,93,252,0.40)] group-hover:shadow-[0_0_0_6px_rgba(21,93,252,0.12),0_10px_28px_-4px_rgba(21,93,252,0.65)]',
    circle: 'bg-blue-50 group-hover:bg-[#155dfc]',
    /** The hover look, shown at rest (home page module cards). */
    active: { arrow: 'rotate-45 text-white bg-[#155dfc] ring-[#155dfc]', halo: 'ring-[rgba(21,93,252,0.15)] shadow-[0_4px_12px_-4px_rgba(21,93,252,0.35)] group-hover:ring-[rgba(21,93,252,0.15)] group-hover:shadow-[0_4px_12px_-4px_rgba(21,93,252,0.35)]', circle: 'bg-[#155dfc]' },
    icon: 'text-[#155dfc]',
    mask: 'bg-[#155dfc]',
  },
  amber: {
    card: 'hover:shadow-[0_2px_6px_rgba(16,24,40,0.06),0_24px_48px_-16px_rgba(245,158,11,0.35)]',
    arrow: 'group-hover:bg-amber-500 group-hover:ring-amber-500',
    halo: 'ring-[rgba(245,158,11,0.25)] shadow-[0_0_0_4px_rgba(245,158,11,0.06),0_6px_18px_-4px_rgba(245,158,11,0.40)] group-hover:ring-[rgba(245,158,11,0.40)] group-hover:shadow-[0_0_0_6px_rgba(245,158,11,0.12),0_10px_28px_-4px_rgba(245,158,11,0.65)]',
    circle: 'bg-amber-50 group-hover:bg-amber-500',
    /** The hover look, shown at rest (home page module cards). */
    active: { arrow: 'rotate-45 text-white bg-amber-500 ring-amber-500', halo: 'ring-[rgba(245,158,11,0.15)] shadow-[0_4px_12px_-4px_rgba(245,158,11,0.35)] group-hover:ring-[rgba(245,158,11,0.15)] group-hover:shadow-[0_4px_12px_-4px_rgba(245,158,11,0.35)]', circle: 'bg-amber-500' },
    icon: 'text-amber-500',
    mask: 'bg-amber-500',
  },
  violet: {
    card: 'hover:shadow-[0_2px_6px_rgba(16,24,40,0.06),0_24px_48px_-16px_rgba(124,58,237,0.35)]',
    arrow: 'group-hover:bg-violet-600 group-hover:ring-violet-600',
    halo: 'ring-[rgba(124,58,237,0.25)] shadow-[0_0_0_4px_rgba(124,58,237,0.06),0_6px_18px_-4px_rgba(124,58,237,0.40)] group-hover:ring-[rgba(124,58,237,0.40)] group-hover:shadow-[0_0_0_6px_rgba(124,58,237,0.12),0_10px_28px_-4px_rgba(124,58,237,0.65)]',
    circle: 'bg-violet-50 group-hover:bg-violet-600',
    /** The hover look, shown at rest (home page module cards). */
    active: { arrow: 'rotate-45 text-white bg-violet-600 ring-violet-600', halo: 'ring-[rgba(124,58,237,0.15)] shadow-[0_4px_12px_-4px_rgba(124,58,237,0.35)] group-hover:ring-[rgba(124,58,237,0.15)] group-hover:shadow-[0_4px_12px_-4px_rgba(124,58,237,0.35)]', circle: 'bg-violet-600' },
    icon: 'text-violet-600',
    mask: 'bg-violet-600',
  },
  emerald: {
    card: 'hover:shadow-[0_2px_6px_rgba(16,24,40,0.06),0_24px_48px_-16px_rgba(5,150,105,0.35)]',
    arrow: 'group-hover:bg-emerald-600 group-hover:ring-emerald-600',
    halo: 'ring-[rgba(5,150,105,0.25)] shadow-[0_0_0_4px_rgba(5,150,105,0.06),0_6px_18px_-4px_rgba(5,150,105,0.40)] group-hover:ring-[rgba(5,150,105,0.40)] group-hover:shadow-[0_0_0_6px_rgba(5,150,105,0.12),0_10px_28px_-4px_rgba(5,150,105,0.65)]',
    circle: 'bg-emerald-50 group-hover:bg-emerald-600',
    /** The hover look, shown at rest (home page module cards). */
    active: { arrow: 'rotate-45 text-white bg-emerald-600 ring-emerald-600', halo: 'ring-[rgba(5,150,105,0.15)] shadow-[0_4px_12px_-4px_rgba(5,150,105,0.35)] group-hover:ring-[rgba(5,150,105,0.15)] group-hover:shadow-[0_4px_12px_-4px_rgba(5,150,105,0.35)]', circle: 'bg-emerald-600' },
    icon: 'text-emerald-600',
    mask: 'bg-emerald-600',
  },
  indigo: {
    card: 'hover:shadow-[0_2px_6px_rgba(16,24,40,0.06),0_24px_48px_-16px_rgba(79,70,229,0.35)]',
    arrow: 'group-hover:bg-indigo-600 group-hover:ring-indigo-600',
    halo: 'ring-[rgba(79,70,229,0.25)] shadow-[0_0_0_4px_rgba(79,70,229,0.06),0_6px_18px_-4px_rgba(79,70,229,0.40)] group-hover:ring-[rgba(79,70,229,0.40)] group-hover:shadow-[0_0_0_6px_rgba(79,70,229,0.12),0_10px_28px_-4px_rgba(79,70,229,0.65)]',
    circle: 'bg-indigo-50 group-hover:bg-indigo-600',
    /** The hover look, shown at rest (home page module cards). */
    active: { arrow: 'rotate-45 text-white bg-indigo-600 ring-indigo-600', halo: 'ring-[rgba(79,70,229,0.15)] shadow-[0_4px_12px_-4px_rgba(79,70,229,0.35)] group-hover:ring-[rgba(79,70,229,0.15)] group-hover:shadow-[0_4px_12px_-4px_rgba(79,70,229,0.35)]', circle: 'bg-indigo-600' },
    icon: 'text-indigo-600',
    mask: 'bg-indigo-600',
  },
  rose: {
    card: 'hover:shadow-[0_2px_6px_rgba(16,24,40,0.06),0_24px_48px_-16px_rgba(244,63,94,0.35)]',
    arrow: 'group-hover:bg-rose-500 group-hover:ring-rose-500',
    halo: 'ring-[rgba(244,63,94,0.25)] shadow-[0_0_0_4px_rgba(244,63,94,0.06),0_6px_18px_-4px_rgba(244,63,94,0.40)] group-hover:ring-[rgba(244,63,94,0.40)] group-hover:shadow-[0_0_0_6px_rgba(244,63,94,0.12),0_10px_28px_-4px_rgba(244,63,94,0.65)]',
    circle: 'bg-rose-50 group-hover:bg-rose-500',
    /** The hover look, shown at rest (home page module cards). */
    active: { arrow: 'rotate-45 text-white bg-rose-500 ring-rose-500', halo: 'ring-[rgba(244,63,94,0.15)] shadow-[0_4px_12px_-4px_rgba(244,63,94,0.35)] group-hover:ring-[rgba(244,63,94,0.15)] group-hover:shadow-[0_4px_12px_-4px_rgba(244,63,94,0.35)]', circle: 'bg-rose-500' },
    icon: 'text-rose-500',
    mask: 'bg-rose-500',
  },
} as const

export type FeatureTone = keyof typeof tones

export const featureCardClass =
  'group relative h-full rounded-[28px] border-0 bg-white p-6 sm:p-7 ring-1 ring-gray-100 shadow-[0_2px_6px_rgba(16,24,40,0.04),0_18px_40px_-14px_rgba(16,24,40,0.16)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_2px_6px_rgba(16,24,40,0.06),0_24px_48px_-16px_rgba(21,93,252,0.35)]'

// An active card already shows its hover look, so hovering only deepens the shadow: no lift.
const activeCardClass = 'hover:translate-y-0'

interface FeatureCardProps {
  /** When set, the whole card is a link and shows the corner arrow. */
  href?: string
  id?: string
  ariaLabel?: string
  /** Accent colour; blue unless a page asks for another. */
  tone?: FeatureTone
  /** Show the hover look (filled icon, glow, filled arrow) all the time. */
  active?: boolean
  className?: string
  children: React.ReactNode
}

export function FeatureCard({ href, id, ariaLabel, tone = 'blue', active = false, className, children }: FeatureCardProps) {
  if (!href) {
    return <div id={id} className={cn(featureCardClass, tones[tone].card, active && activeCardClass, className)}>{children}</div>
  }

  return (
    <Link
      href={href}
      id={id}
      aria-label={ariaLabel}
      className={cn(
        featureCardClass,
        tones[tone].card,
        active && activeCardClass,
        'block focus:outline-none focus-visible:ring-2 focus-visible:ring-[#155dfc]',
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'absolute right-6 top-6 sm:right-7 sm:top-7 flex h-9 w-9 items-center justify-center rounded-full bg-white text-gray-400 ring-1 ring-gray-200 transition-all duration-300 group-hover:rotate-45 group-hover:text-white',
          tones[tone].arrow,
          active && tones[tone].active.arrow
        )}
      >
        <ArrowUpRight className="h-4 w-4" />
      </span>
      {children}
    </Link>
  )
}

interface FeatureIconProps {
  /** A lucide icon component. */
  icon?: LucideIcon
  /** Or a single-colour SVG; it is used as a mask so it takes the brand colour. */
  src?: string
  /** Accessible name for `src` icons; omit for decorative icons. */
  alt?: string
  tone?: FeatureTone
  /** Show the hover look (filled circle, white icon, strong glow) all the time. */
  active?: boolean
  className?: string
}

/**
 * Icon in a ringed circle with a soft glow and a light sweep (the pricing page shimmer)
 * at rest; when its card is hovered the circle fills, the icon turns white and the glow grows.
 */
export function FeatureIcon({ icon: Icon, src, alt, tone = 'blue', active = false, className }: FeatureIconProps) {
  return (
    <div
      className={cn(
        'mb-6 flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white ring-1 transition-all duration-300 group-hover:scale-105',
        tones[tone].halo,
        active && tones[tone].active.halo,
        // Already showing the hover look, so hover only deepens the card's shadow.
        active && 'group-hover:scale-100',
        className
      )}
    >
      <div className={cn('relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-full transition-colors duration-300', tones[tone].circle, active && tones[tone].active.circle)}>
        <span aria-hidden="true" className={`pointer-events-none absolute inset-y-0 w-[40%] animate-shimmer bg-gradient-to-r from-transparent to-transparent group-hover:via-white/30 ${active ? 'via-white/30' : 'via-white/80'}`} />
        {Icon ? (
          <Icon aria-hidden="true" className={cn('relative h-6 w-6 transition-colors duration-300 group-hover:text-white', active ? 'text-white' : tones[tone].icon)} />
        ) : src ? (
          <span
            role={alt ? 'img' : undefined}
            aria-label={alt}
            aria-hidden={alt ? undefined : true}
            className={cn('relative h-6 w-6 transition-colors duration-300 group-hover:bg-white', active ? 'bg-white' : tones[tone].mask)}
            style={{
              WebkitMaskImage: `url(${src})`,
              maskImage: `url(${src})`,
              WebkitMaskSize: 'contain',
              maskSize: 'contain',
              WebkitMaskRepeat: 'no-repeat',
              maskRepeat: 'no-repeat',
              WebkitMaskPosition: 'center',
              maskPosition: 'center',
            }}
          />
        ) : null}
      </div>
    </div>
  )
}

/** Title and description styles shared by every feature card. */
export const featureCardTitleClass = 'mb-2 text-lg sm:text-xl font-semibold leading-snug text-[#001525] font-inter'
export const featureCardTextClass = 'text-sm leading-6 text-gray-500 font-inter'
