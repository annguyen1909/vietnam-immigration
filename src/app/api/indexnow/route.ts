import { NextResponse } from 'next/server';
import { getBingSitemapEntries } from '@/lib/bingSitemap';

export const dynamic = 'force-dynamic';

const INDEXNOW_KEY = '8a007c04708248508dea02528bbf0ec0';

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authorized = secret
    ? request.headers.get('authorization') === `Bearer ${secret}`
    : request.headers.get('user-agent')?.startsWith('vercel-cron') === true;
  if (!authorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const entries = getBingSitemapEntries();
  if (entries.length < 20) {
    console.error(`[indexnow] sitemap returned only ${entries.length} URLs`);
    return NextResponse.json(
      { error: 'sitemap_too_small', count: entries.length },
      { status: 500 }
    );
  }

  const { host, origin } = new URL(entries[0].url);
  const urlList = [
    ...new Set(entries.map((entry) => entry.url).filter((url) => new URL(url).host === host)),
  ];

  let response: Response;
  try {
    response = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host,
        key: INDEXNOW_KEY,
        keyLocation: `${origin}/${INDEXNOW_KEY}.txt`,
        urlList,
      }),
      signal: AbortSignal.timeout(15_000),
    });
  } catch (error) {
    console.error('[indexnow] request failed', error);
    return NextResponse.json({ error: 'indexnow_request_failed' }, { status: 502 });
  }

  const body = (await response.text()).slice(0, 500);
  (response.status === 200 ? console.log : console.warn)(
    `[indexnow] status=${response.status} submitted=${urlList.length} body=${body}`
  );
  return NextResponse.json(
    { status: response.status, submitted: urlList.length, body },
    { status: response.ok ? 200 : 502 }
  );
}
