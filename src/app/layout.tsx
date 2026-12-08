import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import {Toaster  } from '@/components/ui/sonner'
import {SessionProvider  } from '@/components/providers/session-provider'
import {ConditionalLayoutWrapper  } from '@/components/layout/conditional-layout-wrapper'
import {GoogleAnalytics  } from '@/components/google-analytics'
import {GoogleTagManager, GoogleTagManagerNoscript  } from '@/components/google-tag-manager'
import {FacebookPixel, FacebookPixelNoscript  } from '@/components/facebook-pixel'
import { GlobalErrorBoundary } from '@/components/error-boundary'
import { MonitoringProvider } from '@/components/monitoring-provider'
import { BrowserCheck } from '@/components/browser-check'
import { VisitorLeadPopup } from '@/components/visitor-lead-popup'

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
})

// Removed force-dynamic to enable static generation and ISR
// Session handling is done client-side via SessionProvider

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: 'cover',
  themeColor: '#155dfc',
}

export const metadata: Metadata = {
  metadataBase: new URL('https://powerca.in'),
  title: 'Power CA - Practice Management Software for Chartered Accountants',
  description: 'Simplify your practice, amplify your growth. The all-in-one practice management software designed for Chartered Accountants. Save 10+ hours weekly, ensure 100% compliance.',
  keywords: 'CA practice management, chartered accountant software, tax compliance software, accounting software India, CA firm management',
  verification: {
    google: 'tN7Iw132S-eBmg1pimE4zlB6IFSZmTrI0Gl8D2GOwyg',
  },
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png' },
    ],
  },
  manifest: '/site.webmanifest',
  openGraph: {
    title: 'Power CA - Practice Management Software for CAs',
    description: 'Transform your CA practice with Power CA. Save time, ensure compliance, and grow your firm.',
    url: 'https://powerca.in',
    siteName: 'Power CA',
    type: 'website',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Power CA - Practice Management Software for Chartered Accountants',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Power CA - Practice Management Software for CAs',
    description: 'Transform your CA practice with Power CA. Save time, ensure compliance, and grow your firm.',
    images: ['/og-image.jpg'],
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // Extensions inject attributes on <html> and <body> before React hydrates
    // (data-qb-installed, and similar), so ignore attribute drift on the two
    // elements we do not control.
    <html lang="en" suppressHydrationWarning>
      <head />
      <body
        className={`${inter.variable} font-inter antialiased`}
        suppressHydrationWarning
      >
        <GlobalErrorBoundary>
          <BrowserCheck />
          <GoogleTagManager />
          <GoogleTagManagerNoscript />
          <FacebookPixel />
          <FacebookPixelNoscript />
          <GoogleAnalytics />
          <SessionProvider>
            <MonitoringProvider>
              <ConditionalLayoutWrapper>
                {children}
              </ConditionalLayoutWrapper>
              <VisitorLeadPopup />
              <Toaster />
            </MonitoringProvider>
          </SessionProvider>
        </GlobalErrorBoundary>
      </body>
    </html>
  )
}
