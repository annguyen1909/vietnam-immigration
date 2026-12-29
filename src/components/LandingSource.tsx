'use client';

import { useEffect } from 'react';
import {
  COOKIE_CHOICE_CHANGED_EVENT,
  detectLandingSource,
  syncLandingCookiesWithConsent,
} from '@/lib/conversionTracking';

export default function LandingSource() {
  useEffect(() => {
    const sync = () => {
      const land = detectLandingSource({
        search: window.location.search,
        referrer: document.referrer,
        currentHostname: window.location.hostname,
      });
      syncLandingCookiesWithConsent({
        land,
        landPage: window.location.pathname,
      });
    };

    sync();
    window.addEventListener(COOKIE_CHOICE_CHANGED_EVENT, sync);
    return () => {
      window.removeEventListener(COOKIE_CHOICE_CHANGED_EVENT, sync);
    };
  }, []);

  return null;
}
