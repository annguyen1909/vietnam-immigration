import { getBingSitemapEntries } from '@/lib/bingSitemap';

export const dynamic = 'force-static';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function GET() {
  const entries = getBingSitemapEntries();
  const body = entries
    .map(({ url, lastModified, changeFrequency, priority }) => {
      const parts = [`<loc>${escapeXml(url)}</loc>`];
      if (lastModified) {
        parts.push(`<lastmod>${lastModified.toISOString()}</lastmod>`);
      }
      parts.push(`<changefreq>${changeFrequency}</changefreq>`);
      parts.push(`<priority>${priority.toFixed(1)}</priority>`);
      return `  <url>${parts.join('')}</url>`;
    })
    .join('\n');

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } }
  );
}
