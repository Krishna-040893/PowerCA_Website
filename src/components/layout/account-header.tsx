'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useSession, signOut } from 'next-auth/react'
import { ChevronDown, Globe, LogOut } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

/**
 * App-style header for the signed-in client area (/account): logo on the left,
 * the signed-in user on the right. No marketing navigation.
 */
export function AccountHeader() {
  const { data: session } = useSession()
  const name = session?.user?.name || 'Account'
  const email = session?.user?.email || ''
  const initial = name.trim().charAt(0).toUpperCase() || 'U'
  const homeHref = session?.user?.role?.toLowerCase() === 'affiliate' ? '/affiliate/referral' : '/account'

  return (
    <header className="sticky top-0 z-[60] w-full shrink-0 border-b border-gray-200 bg-white">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href={homeHref} className="flex items-center" aria-label="Power CA account home">
          <Image
            src="/images/powerca-logo-horizontal.png"
            alt="Power CA"
            width={200}
            height={60}
            className="h-9 w-auto"
            sizes="150px"
            priority
          />
        </Link>

        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-2.5 rounded-full border border-gray-200 bg-white py-1 pl-1 pr-3 text-left shadow-[0_1px_2px_rgba(16,24,40,0.05)] transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155dfc]/30"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#155dfc] text-sm font-semibold text-white">
                {initial}
              </span>
              <span className="hidden min-w-0 sm:block">
                <span className="block max-w-[180px] truncate text-sm font-medium text-[#001525]">{name}</span>
                {email && <span className="block max-w-[180px] truncate text-xs text-gray-500">{email}</span>}
              </span>
              <ChevronDown className="h-4 w-4 text-gray-400" aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={8} className="z-[9999] w-56 rounded-xl p-1.5">
            <DropdownMenuLabel className="px-2.5 py-2">
              <p className="truncate text-sm font-medium text-[#001525]">{name}</p>
              {email && <p className="truncate text-xs font-normal text-gray-500">{email}</p>}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className="cursor-pointer gap-2.5 rounded-lg px-2.5 py-2 text-sm">
              <Link href="/">
                <Globe className="h-4 w-4 text-gray-500" />
                Visit website
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => signOut({ callbackUrl: '/' })}
              className="cursor-pointer gap-2.5 rounded-lg px-2.5 py-2 text-sm text-red-600 focus:bg-red-50 focus:text-red-600"
            >
              <LogOut className="h-4 w-4 text-red-500" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
