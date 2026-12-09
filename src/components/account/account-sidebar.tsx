'use client'

import Link from 'next/link'
import type { LucideIcon } from 'lucide-react'
import { AlertCircle, LogOut } from 'lucide-react'
import { signOut } from 'next-auth/react'
import { TabsList, TabsTrigger } from '@/components/ui/tabs'

/**
 * Sidebar for the signed-in areas (client /account and the affiliate pages).
 *
 * An item is either a tab of the page's <Tabs> (give `tab`) or a link to
 * another page (give `href`, and `active` when it is the current page). Both
 * render identically. When any item uses `tab`, the sidebar must be inside the
 * page's <Tabs>.
 */
export interface AccountSidebarItem {
  label: string
  icon: LucideIcon
  tab?: string
  href?: string
  active?: boolean
  badge?: number
}

interface AccountSidebarProps {
  sectionLabel: string
  items: AccountSidebarItem[]
}

const itemClass =
  'group relative flex h-auto flex-1 lg:flex-none shrink-0 items-center justify-center lg:justify-start gap-3 rounded-lg border-0 px-3 py-2.5 text-[15px] font-normal text-gray-700 shadow-none transition-colors hover:bg-gray-50 hover:text-[#001525] data-[state=active]:bg-[#155dfc]/[0.08] data-[state=active]:font-semibold data-[state=active]:text-[#155dfc] data-[state=active]:shadow-none'

const sectionLabelClass = 'px-3 pb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-400'

function ItemContent({ item }: { item: AccountSidebarItem }) {
  const Icon = item.icon
  return (
    <>
      {/* Accent bar on the sidebar's left edge for the active item */}
      <span
        aria-hidden="true"
        className="absolute -left-4 top-1/2 hidden h-7 w-1 -translate-y-1/2 rounded-r-full bg-[#155dfc] opacity-0 transition-opacity group-data-[state=active]:opacity-100 lg:block"
      />
      <Icon
        className="h-5 w-5 shrink-0 text-gray-500 group-hover:text-[#001525] group-data-[state=active]:text-[#155dfc]"
        strokeWidth={1.75}
      />
      {item.label}
      {!!item.badge && item.badge > 0 && (
        <span className="ml-auto hidden min-w-[22px] items-center justify-center rounded-full bg-amber-300 px-1.5 text-xs font-semibold leading-5 text-amber-950 lg:inline-flex">
          {item.badge}
        </span>
      )}
    </>
  )
}

export function AccountSidebar({ sectionLabel, items }: AccountSidebarProps) {
  const usesTabs = items.some((item) => item.tab)
  const listClass =
    'flex h-auto w-full flex-row lg:flex-col items-stretch justify-start gap-1 overflow-x-auto lg:overflow-visible rounded-none bg-transparent p-0'

  const renderItem = (item: AccountSidebarItem) =>
    item.tab ? (
      <TabsTrigger key={item.label} value={item.tab} className={itemClass}>
        <ItemContent item={item} />
      </TabsTrigger>
    ) : (
      <Link
        key={item.label}
        href={item.href ?? '#'}
        data-state={item.active ? 'active' : 'inactive'}
        aria-current={item.active ? 'page' : undefined}
        className={itemClass}
      >
        <ItemContent item={item} />
      </Link>
    )

  return (
    <aside className="border-b border-gray-200 bg-white lg:h-full lg:overflow-y-auto lg:border-b-0 lg:border-r">
      <div className="flex h-full flex-col px-3 py-3 lg:px-4 lg:py-6">
        <p className={`hidden lg:block ${sectionLabelClass}`}>{sectionLabel}</p>
        {usesTabs ? (
          <TabsList className={listClass}>{items.map(renderItem)}</TabsList>
        ) : (
          <nav className={listClass}>{items.map(renderItem)}</nav>
        )}

        <div className="mt-auto hidden lg:flex flex-col gap-1 pt-6">
          <p className={sectionLabelClass}>Support</p>
          <Link
            href="/contact"
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-normal text-gray-700 transition-colors hover:bg-gray-50 hover:text-[#001525]"
          >
            <AlertCircle className="h-5 w-5 shrink-0 text-gray-500" strokeWidth={1.75} />
            Help &amp; Support
          </Link>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: '/' })}
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[15px] font-normal text-gray-700 transition-colors hover:bg-red-50 hover:text-red-600"
          >
            <LogOut className="h-5 w-5 shrink-0 text-gray-500" strokeWidth={1.75} />
            Sign out
          </button>
        </div>
      </div>
    </aside>
  )
}
