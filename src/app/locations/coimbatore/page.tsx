import { Metadata } from 'next'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { FeatureIcon, featureCardClass } from '@/components/ui/feature-card'
import { Breadcrumb } from '@/components/ui/breadcrumb'
import { CheckCircle2, TrendingUp, Shield, Factory, Shirt, Home } from 'lucide-react'
import { PageHero } from '@/components/layout/page-hero'

export const metadata: Metadata = {
  title: 'CA Software in Coimbatore - Power CA for Tamil Nadu Chartered Accountants',
  description: 'Power CA - Professional practice management software for Chartered Accountants in Coimbatore. Specialized for textile, manufacturing, and engineering industries. Tamil language support. Book demo today.',
  keywords: 'CA software Coimbatore, chartered accountant software Coimbatore, CA practice management Coimbatore, GST software Coimbatore, tax software Coimbatore, textile industry accounting',
  openGraph: {
    title: 'Power CA - CA Practice Management Software in Coimbatore',
    description: 'Transform your Coimbatore CA practice with Power CA. Built for textile and manufacturing sector compliance.',
    images: ['/og-image.jpg'],
    locale: 'en_IN',
  },
  alternates: {
    canonical: 'https://powerca.in/locations/coimbatore',
  },
}

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'LocalBusiness',
  name: 'Power CA Coimbatore',
  description: 'Practice management software for Chartered Accountants in Coimbatore',
  url: 'https://powerca.in/locations/coimbatore',
  areaServed: {
    '@type': 'City',
    name: 'Coimbatore',
  },
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Coimbatore',
    addressRegion: 'Tamil Nadu',
    addressCountry: 'IN',
  },
}

export default function CoimbatorePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="min-h-screen bg-white bg-dot-pattern">
        {/* Breadcrumb */}
        <div className="container mx-auto px-6 lg:px-8 pt-4">
          <Breadcrumb
            items={[
              { label: 'Locations', href: '/locations' },
              { label: 'Tamil Nadu', href: '/locations/tamil-nadu' },
              { label: 'Coimbatore', current: true }
            ]}
          />
        </div>

        {/* Hero Section */}
        <PageHero
          backgroundImage="/images/pricing-hero-bg.jpg"
          badge={{ label: 'Power CA in Coimbatore' }}
          title={<>CA Software for <span className="text-blue-600">Coimbatore's</span> Manchester of South India</>}
          description={<>Power CA - Designed for Chartered Accountants serving Coimbatore's textile, manufacturing, and engineering industries. Complete Tamil language support included.</>}
        >
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Link href="/book-demo">
                    <Button size="lg" className="bg-blue-600 hover:bg-blue-700">
                      Book Coimbatore Demo (கோயம்புத்தூர்)
                    </Button>
                  </Link>
                  <Link href="/pricing">
                    <Button size="lg" variant="outline">
                      View Pricing
                    </Button>
                  </Link>
                </div>

                {/* Trust Badges */}
                <div className="flex flex-wrap justify-center gap-6 mt-12">
                  <div className="flex items-center gap-2">
                    <Shirt className="h-5 w-5 text-blue-600" />
                    <span className="text-gray-700 font-semibold">Textile Industry Ready</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Factory className="h-5 w-5 text-green-600" />
                    <span className="text-gray-700 font-semibold">Manufacturing Focus</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Shield className="h-5 w-5 text-purple-600" />
                    <span className="text-gray-700 font-semibold">Tamil Support</span>
                  </div>
                </div>
        </PageHero>

        {/* Local Features Section */}
        <section className="py-16 bg-white bg-dot-pattern">
          <div className="container mx-auto px-6 lg:px-8">
            <h2 className="text-2xl sm:text-4xl lg:text-[40px] font-normal tracking-tight leading-[1.15] text-[#001525] text-center mb-12">
              Tailored for Coimbatore's <span className="font-semibold">Business Landscape</span>
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              <Card className={featureCardClass}>
                <h3 className="text-xl font-semibold mb-3 text-[#001525]">Textile Industry Specialization</h3>
                <p className="text-gray-600 mb-4">
                  Complete features for Coimbatore's textile mills, garment exporters, and yarn manufacturers
                </p>
                <ul className="space-y-2">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Textile GST codes & HSN</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Export documentation</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Job work compliance</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <span className="text-sm">RoSCTL scheme support</span>
                  </li>
                </ul>
              </Card>

              <Card className={featureCardClass}>
                <h3 className="text-xl font-semibold mb-3 text-[#001525]">Engineering & Pump Industry</h3>
                <p className="text-gray-600 mb-4">
                  Specialized modules for Coimbatore's pump, motor, and foundry industries
                </p>
                <ul className="space-y-2">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Engineering GST rates</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Capital goods tracking</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <span className="text-sm">MSME compliance</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Foundry sector billing</span>
                  </li>
                </ul>
              </Card>

              <Card className={featureCardClass}>
                <h3 className="text-xl font-semibold mb-3 text-[#001525]">Tamil Language Interface</h3>
                <p className="text-gray-600 mb-4">
                  Complete Tamil language support for seamless adoption across your team
                </p>
                <ul className="space-y-2">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Tamil UI (தமிழ்)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Tamil invoice templates</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Tamil support team</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Local training sessions</span>
                  </li>
                </ul>
              </Card>
            </div>
          </div>
        </section>

        {/* Industry Focus Section */}
        <section className="py-16 bg-white bg-dot-pattern">
          <div className="container mx-auto px-6 lg:px-8">
            <h2 className="text-2xl sm:text-4xl lg:text-[40px] font-normal tracking-tight leading-[1.15] text-[#001525] text-center mb-12">
              Serving Coimbatore's <span className="font-semibold">Key Industries</span>
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className={`${featureCardClass} text-center`}>
                <FeatureIcon icon={Shirt} className="mx-auto" />
                <h3 className="font-semibold mb-2">Textile Mills</h3>
                <p className="text-sm text-gray-600">
                  Spinning mills, weaving units, and garment exporters
                </p>
              </Card>

              <Card className={`${featureCardClass} text-center`}>
                <FeatureIcon icon={Factory} className="mx-auto" />
                <h3 className="font-semibold mb-2">Manufacturing</h3>
                <p className="text-sm text-gray-600">
                  Pumps, motors, wet grinders, and machinery
                </p>
              </Card>

              <Card className={`${featureCardClass} text-center`}>
                <FeatureIcon icon={Home} className="mx-auto" />
                <h3 className="font-semibold mb-2">Real Estate</h3>
                <p className="text-sm text-gray-600">
                  Builders, developers, and property management
                </p>
              </Card>

              <Card className={`${featureCardClass} text-center`}>
                <FeatureIcon icon={TrendingUp} className="mx-auto" />
                <h3 className="font-semibold mb-2">IT & Services</h3>
                <p className="text-sm text-gray-600">
                  IT parks, service sector, and startups
                </p>
              </Card>
            </div>
          </div>
        </section>

        {/* Benefits Section */}
        <section className="py-16 bg-white bg-dot-pattern">
          <div className="container mx-auto px-6 lg:px-8">
            <h2 className="text-2xl sm:text-4xl lg:text-[40px] font-normal tracking-tight leading-[1.15] text-[#001525] text-center mb-12">
              Why Coimbatore CAs Choose <span className="font-semibold">Power CA</span>
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              <Card className={featureCardClass}>
                <div className="mb-4">
                  <div className="text-yellow-400 text-xl">★★★★★</div>
                </div>
                <p className="text-gray-700 mb-4 italic">
                  "Perfect for managing textile industry clients with complex GST requirements and export documentation."
                </p>
                <div>
                  <p className="font-semibold">Textile Excellence</p>
                  <p className="text-sm text-gray-600">Ideal for RS Puram & Peelamedu CAs</p>
                </div>
              </Card>

              <Card className={featureCardClass}>
                <div className="mb-4">
                  <div className="text-yellow-400 text-xl">★★★★★</div>
                </div>
                <p className="text-gray-700 mb-4 italic">
                  "Tamil language support ensures our entire team can use the software effectively."
                </p>
                <div>
                  <p className="font-semibold">Local Language</p>
                  <p className="text-sm text-gray-600">Perfect for Gandhipuram & Saibaba Colony</p>
                </div>
              </Card>

              <Card className={featureCardClass}>
                <div className="mb-4">
                  <div className="text-yellow-400 text-xl">★★★★★</div>
                </div>
                <p className="text-gray-700 mb-4 italic">
                  "Excellent features for pump and motor manufacturing industry compliance."
                </p>
                <div>
                  <p className="font-semibold">Manufacturing Ready</p>
                  <p className="text-sm text-gray-600">Supporting SIDCO & Industrial Areas</p>
                </div>
              </Card>
            </div>
          </div>
        </section>

        {/* Local Areas Coverage */}
        <section className="py-16 bg-white bg-dot-pattern">
          <div className="container mx-auto px-6 lg:px-8">
            <h2 className="text-2xl sm:text-4xl lg:text-[40px] font-normal tracking-tight leading-[1.15] text-[#001525] text-center mb-12">
              Serving All Areas <span className="font-semibold">of Coimbatore</span>
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {[
                'RS Puram',
                'Peelamedu',
                'Gandhipuram',
                'Saibaba Colony',
                'Race Course',
                'Avinashi Road',
                'Singanallur',
                'Saravanampatti',
                'Ganapathy',
                'Vadavalli',
                'Thudiyalur',
                'Kuniyamuthur',
              ].map((area) => (
                <div key={area} className="bg-white p-3 rounded-lg text-center shadow-sm">
                  <p className="text-sm font-medium text-gray-700">{area}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="mx-3 sm:mx-4 md:mx-6 mb-10 sm:mb-14 rounded-2xl border border-blue-100 bg-gradient-to-b from-[#EAF2FE] to-[#F6F9FE] py-12 sm:py-16">
          <div className="container mx-auto px-6 lg:px-8 text-center">
            <h2 className="text-2xl sm:text-4xl lg:text-[40px] font-normal tracking-tight leading-[1.15] text-[#001525] mb-4">
              Transform Your Coimbatore CA <span className="font-semibold">Practice Today</span>
            </h2>
            <p className="text-[15px] sm:text-[17px] leading-relaxed text-gray-500 mb-8 max-w-2xl mx-auto">
              Join progressive CAs in Coimbatore using Power CA for modern practice management
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/book-demo">
                <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white">
                  Schedule Coimbatore Demo
                </Button>
              </Link>
              <Link href="/contact">
                <Button size="lg" variant="outline" className="bg-white text-[#001525] border-gray-200 hover:bg-gray-50">
                  Call Coimbatore Team
                </Button>
              </Link>
            </div>
            <p className="text-sm text-blue-100 mt-4">
              தமிழில் ஆதரவு கிடைக்கும் (Support available in Tamil)
            </p>
          </div>
        </section>
      </div>
    </>
  )
}