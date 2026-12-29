import { Metadata } from 'next';
import HomeHero from '@/components/home/HomeHero';
import HomeQuickEligibilityBar from '@/components/ui/HomeQuickEligibilityBar';
import HomeHelpStrip from '@/components/home/HomeHelpStrip';
import HomeOfficialServices from '@/components/home/HomeOfficialServices';
import HomeServicePackage from '@/components/home/HomeServicePackage';
import HomeVisaOptions from '@/components/home/HomeVisaOptions';
import HomeProcessDetailed from '@/components/home/HomeProcessDetailed';
import HomeSupportGlobal from '@/components/home/HomeSupportGlobal';
import HomeNews from '@/components/home/HomeNews';
import HomeDisclaimer from '@/components/home/HomeDisclaimer';
import SiteFooter from '@/components/layout/SiteFooter';
import JsonLd from '@/components/seo/JsonLd';
import type { VietnamVisaTypeView } from '@/lib/vietnamVisa';
import {
  absoluteAssetUrl,
  buildPageMetadata,
  DEFAULT_OG_IMAGE,
  getPublicSiteUrl,
  SITE_NAME,
} from '@/lib/seo';
import {
  getVietnamHomePageDescription,
  getVietnamVisaOffers,
  VIETNAM_STAY_DAYS,
  VIETNAM_VISA_PRODUCTS,
} from '@/lib/vietnamPricing';
import { TRUST_ENTITY } from '@/components/seo/constants';
import EssentialEvisaResources from '@/components/ui/EssentialEvisaResources';

const siteUrl = getPublicSiteUrl();
const homeDescription = getVietnamHomePageDescription();
const homeOgImage = absoluteAssetUrl(DEFAULT_OG_IMAGE);

export const metadata: Metadata = {
  ...buildPageMetadata({
    title: 'Vietnam eVisa Application Assistance',
    description: homeDescription,
    path: '/',
  }),
  title: 'Vietnam eVisa Application Assistance',
  openGraph: {
    type: 'website',
    url: siteUrl,
    title: 'Vietnam eVisa — Apply Online',
    description: homeDescription,
    siteName: SITE_NAME,
    images: [{ url: homeOgImage, width: 1200, height: 630, alt: 'Vietnam travel' }],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@vietnam_immigration',
    creator: '@vietnam_immigration',
    title: 'Vietnam eVisa — Apply Online',
    description: homeDescription,
    images: [homeOgImage],
  },
};

const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE_NAME,
  url: siteUrl,
  description:
    'Apply for Vietnam eVisa online with guided assistance, transparent fees, and 24/7 support.',
  publisher: { '@id': `${siteUrl}/#organization` },
};

const homePricing = getVietnamVisaOffers();
const serviceSchema = {
  '@context': 'https://schema.org',
  '@type': 'Service',
  name: 'Vietnam 90-Day eVisa Application Assistance',
  serviceType: 'Vietnam eVisa preparation, document check, and urgent filing assistance',
  url: `${siteUrl}/apply`,
  provider: {
    '@id': `${siteUrl}/#organization`,
    '@type': 'Organization',
    name: TRUST_ENTITY.name,
    url: siteUrl,
  },
  areaServed: 'Worldwide',
  offers: {
    '@type': 'AggregateOffer',
    priceCurrency: homePricing.currency,
    lowPrice: homePricing.lowPrice,
    highPrice: homePricing.highPrice,
    offerCount: homePricing.offers.length,
    url: `${siteUrl}/apply`,
  },
};

export default async function Home() {
  const visaTypes: VietnamVisaTypeView[] = VIETNAM_VISA_PRODUCTS.map((visa) => ({
    id: visa.id,
    name: visa.label,
    fees: visa.govFee,
    waitTime: null,
    requiredDocuments: null,
    allowedNationalities: null,
    destinationId: 'vietnam',
    applyQuery: visa.id.replace(/^vietnam-/, '').replace(/-90-days$/, ''),
    category: visa.label.includes('Business') ? ('Business' as const) : ('Tourist' as const),
    entry: visa.label.includes('Multiple')
      ? ('Multiple Entries' as const)
      : ('Single Entry' as const),
    durationDays: VIETNAM_STAY_DAYS,
    govFee: visa.govFee,
  }));

  return (
    <>
      <JsonLd data={websiteSchema} />
      <JsonLd data={serviceSchema} />
      <main className="flex min-h-screen flex-col bg-brand-surface">
        <HomeHero />
        <HomeQuickEligibilityBar />
        <HomeHelpStrip />
        <div className="max-w-7xl mx-auto px-4 py-8 w-full">
          <EssentialEvisaResources />
        </div>
        <HomeOfficialServices />
        <HomeServicePackage />
        <HomeVisaOptions visaTypes={visaTypes} />
        <HomeProcessDetailed />
        <HomeSupportGlobal />
        <HomeNews />
        <HomeDisclaimer />
        <SiteFooter />
      </main>
    </>
  );
}
