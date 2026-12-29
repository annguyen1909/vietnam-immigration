'use client';

import { track } from '@vercel/analytics';

export type ConversionEventName =
  | 'cta_apply_click'
  | 'cta_check_requirement_click'
  | 'home_eligibility_check'
  | 'country_quick_estimator_apply'
  | 'apply_form_viewed'
  | 'apply_form_started'
  | 'apply_step1_completed'
  | 'apply_step2_completed'
  | 'apply_step3_viewed'
  | 'apply_payment_initiated'
  | 'apply_payment_failed'
  | 'apply_payment_completed';

export interface CookieChoiceState {
  decided: boolean;
  analytics: boolean;
  marketing: boolean;
  timestamp?: string;
}

export const COOKIE_CHOICE_STORAGE_KEY = 'cookieChoice';
export const COOKIE_CHOICE_CHANGED_EVENT = 'cookie-choice-changed';
const PAID_TRACKED_PREFIX = 'vn_evisa_paid_tracked_';

const inMemoryTrackedPaidApps = new Set<string>();

export function parseCookieChoice(raw: string | null | undefined): CookieChoiceState {
  if (!raw) {
    return {
      decided: false,
      analytics: true,
      marketing: false,
    };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<CookieChoiceState>;
    return {
      decided: true,
      analytics: typeof parsed.analytics === 'boolean' ? parsed.analytics : false,
      marketing: typeof parsed.marketing === 'boolean' ? parsed.marketing : false,
      timestamp: typeof parsed.timestamp === 'string' ? parsed.timestamp : undefined,
    };
  } catch {
    return {
      decided: false,
      analytics: false,
      marketing: false,
    };
  }
}

export function isAnalyticsAllowed(rawCookieChoice?: string | null): boolean {
  if (typeof rawCookieChoice !== 'undefined') {
    return parseCookieChoice(rawCookieChoice).analytics;
  }
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(COOKIE_CHOICE_STORAGE_KEY);
    return parseCookieChoice(raw).analytics;
  } catch {
    return false;
  }
}

export function clearAnalyticsCookies(): void {
  if (typeof document === 'undefined') return;
  document.cookie = 'land=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
  document.cookie =
    'land_page=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
}

export function sanitizeLandingPathname(pathname: string): string {
  const clean = (pathname || '/').split('?')[0].split('#')[0].trim();
  if (!clean.startsWith('/')) return '/';
  return clean.slice(0, 100);
}

export function detectLandingSource(params: {
  search: string;
  referrer: string;
  currentHostname: string;
}): string {
  const urlParams = new URLSearchParams(params.search || '');
  const utmSource = (urlParams.get('utm_source') || '').toLowerCase();

  if (
    urlParams.get('msclkid') ||
    utmSource === 'bing' ||
    utmSource === 'bing_organic' ||
    utmSource === 'bing_ads' ||
    utmSource === 'microsoft' ||
    utmSource === 'msn' ||
    utmSource === 'copilot'
  ) {
    return 'bing';
  }
  if (urlParams.get('gclid') || utmSource === 'google') {
    return 'google';
  }
  if (params.referrer) {
    try {
      const host = new URL(params.referrer).hostname.toLowerCase();
      if (
        host === 'bing.com' ||
        host.endsWith('.bing.com') ||
        host === 'copilot.microsoft.com' ||
        host === 'msn.com' ||
        host.endsWith('.msn.com')
      ) {
        return 'bing';
      }
      if (host.split('.').includes('google')) return 'google';
      if (host && host !== (params.currentHostname || '').toLowerCase()) return 'other';
    } catch {
      return 'other';
    }
  }
  return 'direct';
}

function getCookieValue(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export function syncLandingCookiesWithConsent(params: {
  land: string;
  landPage: string;
  rawCookieChoice?: string | null;
}): void {
  if (!isAnalyticsAllowed(params.rawCookieChoice)) {
    clearAnalyticsCookies();
    return;
  }

  if (typeof document !== 'undefined') {
    if (!getCookieValue('land')) {
      document.cookie = `land=${encodeURIComponent(params.land)}; Path=/; Max-Age=7776000; SameSite=Lax`;
    }
    if (!getCookieValue('land_page')) {
      const cleanPage = sanitizeLandingPathname(params.landPage);
      document.cookie = `land_page=${encodeURIComponent(cleanPage)}; Path=/; Max-Age=7776000; SameSite=Lax`;
    }
  }
}

export function saveCookieChoice(choice: {
  analytics: boolean;
  marketing: boolean;
}): CookieChoiceState {
  const state: CookieChoiceState = {
    decided: true,
    analytics: Boolean(choice.analytics),
    marketing: Boolean(choice.marketing),
    timestamp: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        COOKIE_CHOICE_STORAGE_KEY,
        JSON.stringify({
          analytics: state.analytics,
          marketing: state.marketing,
          timestamp: state.timestamp,
        })
      );
    } catch {
      // Ignore storage errors in restricted browsing modes
    }

    if (!state.analytics) {
      clearAnalyticsCookies();
    }

    const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
    if (gaId) {
      (window as unknown as Record<string, unknown>)[`ga-disable-${gaId}`] = !state.analytics;
    }

    window.dispatchEvent(new CustomEvent(COOKIE_CHOICE_CHANGED_EVENT, { detail: state }));
  }

  return state;
}

export function getFirstTouchAttribution(): {
  landing_source: string;
  landing_page: string;
} {
  if (!isAnalyticsAllowed()) {
    return {
      landing_source: 'direct',
      landing_page: '/',
    };
  }
  return {
    landing_source: getCookieValue('land') || 'direct',
    landing_page: getCookieValue('land_page') || '/',
  };
}

/**
 * Privacy-safe conversion tracker for Vercel Analytics, GA4, Microsoft Clarity, and Bing UET.
 * Never pass PII (names, emails, passport numbers, phones) into `props`.
 */
export function trackConversionEvent(
  eventName: ConversionEventName,
  props: Record<string, string | number | boolean> = {}
): boolean {
  if (typeof window === 'undefined') return false;

  if (!isAnalyticsAllowed()) {
    clearAnalyticsCookies();
    return false;
  }

  try {
    const attribution = getFirstTouchAttribution();
    const payload: Record<string, string | number | boolean> = {
      ...attribution,
      current_page: window.location.pathname,
      ...props,
    };

    track(eventName, payload);

    const win = window as Window & {
      gtag?: (command: string, action: string, params?: Record<string, unknown>) => void;
      clarity?: (...args: unknown[]) => void;
      uetq?: Array<unknown>;
    };

    if (typeof win.gtag === 'function') {
      win.gtag('event', eventName, payload);
    }

    if (typeof win.clarity === 'function') {
      win.clarity('set', 'landing_source', attribution.landing_source);
      win.clarity('set', 'landing_page', attribution.landing_page);
      win.clarity('event', eventName);
    }

    if (Array.isArray(win.uetq)) {
      const orderTotal =
        typeof props.order_total === 'number' && Number.isFinite(props.order_total)
          ? props.order_total
          : undefined;
      if (eventName === 'apply_payment_completed') {
        win.uetq.push('event', 'purchase', {
          event_category: 'checkout',
          event_label: attribution.landing_page,
          ...(typeof orderTotal === 'number' ? { revenue_value: orderTotal, currency: 'USD' } : {}),
        });
      } else if (eventName === 'apply_step3_viewed') {
        win.uetq.push('event', 'begin_checkout', {
          event_category: 'checkout',
          event_label: attribution.landing_page,
          ...(typeof orderTotal === 'number' ? { revenue_value: orderTotal, currency: 'USD' } : {}),
        });
      } else if (eventName === 'apply_step1_completed') {
        win.uetq.push('event', 'submit_lead_form', {
          event_category: 'funnel',
          event_label: attribution.landing_page,
        });
      }
    }

    return true;
  } catch {
    return false;
  }
}

export function trackPaymentCompletedOnce(params: {
  applicationId?: string | null;
  isFreshPaymentTransition: boolean;
  passengerCount?: number;
  orderTotal?: number;
  urgency?: string;
}): boolean {
  const { applicationId, isFreshPaymentTransition } = params;
  if (!isFreshPaymentTransition || !applicationId?.trim() || !isAnalyticsAllowed()) {
    return false;
  }

  const normalizedId = applicationId.trim();
  if (inMemoryTrackedPaidApps.has(normalizedId)) return false;

  const storageKey = `${PAID_TRACKED_PREFIX}${normalizedId}`;
  try {
    if (typeof window !== 'undefined') {
      if (window.localStorage.getItem(storageKey) === '1') {
        inMemoryTrackedPaidApps.add(normalizedId);
        return false;
      }
      window.localStorage.setItem(storageKey, '1');
    }
  } catch {
    // Fallback to in-memory set if storage is unavailable
  }

  inMemoryTrackedPaidApps.add(normalizedId);

  return trackConversionEvent('apply_payment_completed', {
    passenger_count: params.passengerCount || 1,
    ...(typeof params.orderTotal === 'number' && Number.isFinite(params.orderTotal)
      ? { order_total: Math.round(params.orderTotal * 100) / 100 }
      : {}),
    ...(params.urgency ? { urgency: params.urgency } : {}),
  });
}
