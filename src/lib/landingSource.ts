import type { NextRequest } from 'next/server';

const ALLOWED = new Set(['bing', 'google', 'direct', 'other']);

export function landingSourceFromRequest(request: NextRequest): string {
  const cookie = request.cookies.get('land')?.value;
  if (cookie && ALLOWED.has(cookie)) return cookie;

  const urlParams = request.nextUrl?.searchParams;
  const utmSource = (urlParams?.get('utm_source') || '').toLowerCase();
  if (
    urlParams?.get('msclkid') ||
    utmSource === 'bing' ||
    utmSource === 'bing_organic' ||
    utmSource === 'bing_ads' ||
    utmSource === 'microsoft' ||
    utmSource === 'msn' ||
    utmSource === 'copilot'
  ) {
    return 'bing';
  }
  if (urlParams?.get('gclid') || utmSource === 'google') {
    return 'google';
  }

  const referrer = request.headers.get('referer');
  if (!referrer) return 'direct';
  try {
    const host = new URL(referrer).hostname.toLowerCase();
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
    return 'other';
  } catch {
    return 'other';
  }
}
