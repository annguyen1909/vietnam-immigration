'use client';

import { useEffect, useState } from 'react';
import Script from 'next/script';
import {
  COOKIE_CHOICE_CHANGED_EVENT,
  COOKIE_CHOICE_STORAGE_KEY,
  getFirstTouchAttribution,
  isAnalyticsAllowed,
  parseCookieChoice,
} from '@/lib/conversionTracking';

const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
const CLARITY_PROJECT_ID = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID;
const BING_UET_TAG_ID = process.env.NEXT_PUBLIC_BING_UET_TAG_ID;

function readExplicitConsent(): { analytics: boolean; ads: boolean } {
  try {
    const choice = parseCookieChoice(window.localStorage.getItem(COOKIE_CHOICE_STORAGE_KEY));
    return {
      analytics: choice.decided && choice.analytics,
      ads: choice.decided && choice.marketing,
    };
  } catch {
    return { analytics: false, ads: false };
  }
}

function clarityConsentPayload(analyticsAllowed: boolean, adsAllowed: boolean) {
  return {
    ad_Storage: adsAllowed ? 'granted' : 'denied',
    analytics_Storage: analyticsAllowed ? 'granted' : 'denied',
  };
}

export default function GoogleAnalytics() {
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);
  const [clarityEnabled, setClarityEnabled] = useState(false);
  const [marketingEnabled, setMarketingEnabled] = useState(false);

  useEffect(() => {
    const syncConsent = () => {
      const allowed = isAnalyticsAllowed();
      setAnalyticsEnabled(allowed);

      const explicit = readExplicitConsent();
      setClarityEnabled(explicit.analytics);
      setMarketingEnabled(explicit.ads);

      const win = window as unknown as {
        clarity?: (...args: unknown[]) => void;
        uetq?: Array<unknown>;
      };

      if (typeof win.clarity === 'function') {
        win.clarity('consentv2', clarityConsentPayload(explicit.analytics, explicit.ads));
        if (explicit.analytics) {
          const attribution = getFirstTouchAttribution();
          win.clarity('set', 'landing_source', attribution.landing_source);
          win.clarity('set', 'landing_page', attribution.landing_page);
        }
      }

      if (Array.isArray(win.uetq)) {
        win.uetq.push('consent', 'update', {
          ad_storage: explicit.ads ? 'granted' : 'denied',
        });
      }

      if (GA_MEASUREMENT_ID) {
        (window as unknown as Record<string, unknown>)[`ga-disable-${GA_MEASUREMENT_ID}`] =
          !allowed;
      }
    };

    syncConsent();

    const handleStorage = (event: StorageEvent) => {
      if (!event.key || event.key === COOKIE_CHOICE_STORAGE_KEY) {
        syncConsent();
      }
    };

    window.addEventListener(COOKIE_CHOICE_CHANGED_EVENT, syncConsent);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(COOKIE_CHOICE_CHANGED_EVENT, syncConsent);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  if (!analyticsEnabled) {
    return null;
  }

  const attribution = getFirstTouchAttribution();

  return (
    <>
      {GA_MEASUREMENT_ID && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
            strategy="afterInteractive"
          />
          <Script id="google-analytics" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${GA_MEASUREMENT_ID}', {
                page_title: document.title,
                page_location: window.location.href,
              });
            `}
          </Script>
        </>
      )}

      {CLARITY_PROJECT_ID && clarityEnabled && (
        <Script id="microsoft-clarity" strategy="lazyOnload">
          {`
            (function(c,l,a,r,i,t,y){
              c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
              t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
              y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
            })(window, document, "clarity", "script", ${JSON.stringify(CLARITY_PROJECT_ID)});
            window.clarity("consentv2", ${JSON.stringify(clarityConsentPayload(true, marketingEnabled))});
            window.clarity("set", "landing_source", ${JSON.stringify(attribution.landing_source)});
            window.clarity("set", "landing_page", ${JSON.stringify(attribution.landing_page)});
          `}
        </Script>
      )}

      {BING_UET_TAG_ID && marketingEnabled && (
        <Script id="microsoft-uet" strategy="afterInteractive">
          {`
            window.uetq = window.uetq || [];
            window.uetq.push('consent', 'default', { ad_storage: 'granted' });
            (function(w,d,t,r,u){
              var f,n,i;
              w[u]=w[u]||[],f=function(){
                var o={ti:${JSON.stringify(BING_UET_TAG_ID)},enableAutoSpaTracking:true};
                o.q=w[u],w[u]=new UET(o),w[u].push("pageLoad");
              },
              n=d.createElement(t),n.src=r,n.async=1,
              n.onload=n.onreadystatechange=function(){
                var s=this.readyState;
                s&&s!=="loaded"&&s!=="complete"||(f(),n.onload=n.onreadystatechange=null);
              },
              i=d.getElementsByTagName(t)[0],i.parentNode.insertBefore(n,i);
            })(window,document,"script","//bat.bing.com/bat.js","uetq");
          `}
        </Script>
      )}
    </>
  );
}
