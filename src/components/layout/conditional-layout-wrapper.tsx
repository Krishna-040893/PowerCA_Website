'use client'

import {usePathname  } from 'next/navigation'
import {Header  } from '@/components/layout/header'
import {Footer  } from '@/components/layout/footer'
import { AccountHeader } from '@/components/layout/account-header'

interface ConditionalLayoutWrapperProps {
  children: React.ReactNode
}

export function ConditionalLayoutWrapper({ children }: ConditionalLayoutWrapperProps) {
  const pathname = usePathname()

  // Routes that should exclude header and footer
  const excludeHeaderFooter = ['/login', '/register', '/register/student', '/forgot-password', '/reset-password', '/admin-login', '/admin', '/affiliate-login', '/affiliate-register']
  const shouldExcludeLayout = excludeHeaderFooter.includes(pathname) || pathname.startsWith('/admin/')

  if (shouldExcludeLayout) {
    return <div className="min-h-screen">{children}</div>
  }

  // Pages that should not have min-h-screen on main (to avoid extra space before footer)
  const noMinHeightPages = ['/affiliate/referral', '/download-error', '/book-demo', '/payment-success']
  const shouldSkipMinHeight = noMinHeightPages.some(page => pathname.startsWith(page))

  // The signed-in client area is app-style: its own slim header, no marketing menus or footer
  const signedInAreas = ['/account', '/affiliate/profile', '/affiliate/referral', '/affiliate/dashboard', '/affiliate/referral-dashboard']
  const isAccountArea = signedInAreas.some(page => pathname.startsWith(page))

  if (isAccountArea) {
    // Fixed full-screen frame: the header never moves and only the area below it
    // scrolls (pages with a sidebar scroll just their content column).
    return (
      <div className="flex h-dvh flex-col overflow-hidden">
        <AccountHeader />
        <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
      </div>
    )
  }

  return (
    <>
      <Header />
      <main className={shouldSkipMinHeight ? '' : 'min-h-screen'}>
        {children}
      </main>
      <Footer />
    </>
  )
}