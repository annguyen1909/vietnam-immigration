import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { countries } from '@/data/countries';
import { countryNameToSlug } from '@/lib/countrySlug';
import { getPublicSiteUrl, isIndexableCountrySlug } from '@/lib/seo';

export interface BingSitemapEntry {
  url: string;
  lastModified?: Date;
  changeFrequency: 'daily' | 'weekly' | 'monthly';
  priority: number;
}

const STABLE_CONTENT_DATE = new Date('2026-06-01T00:00:00Z');
const RELEASE_UPDATED_DATE = new Date('2026-12-26T00:00:00Z');

function clampLastModified(raw: unknown): Date | undefined {
  if (!raw) return undefined;
  const parsed = new Date(raw as string | number | Date);
  if (!Number.isFinite(parsed.getTime())) return undefined;
  const now = new Date();
  return parsed.getTime() > now.getTime() ? now : parsed;
}

function collectMarkdownDirectory(
  baseUrl: string,
  directory: string,
  urlPrefix: string,
  options: {
    changeFrequency: BingSitemapEntry['changeFrequency'];
    defaultPriority: number;
    slugFromData?: boolean;
    skipIfNoindex?: boolean;
  }
): BingSitemapEntry[] {
  const dirPath = path.join(process.cwd(), directory);
  if (!fs.existsSync(dirPath)) return [];

  const entries: BingSitemapEntry[] = [];
  for (const filename of fs.readdirSync(dirPath)) {
    if (!filename.endsWith('.md')) continue;
    const filePath = path.join(dirPath, filename);
    const stats = fs.statSync(filePath);
    const { data } = matter(fs.readFileSync(filePath, 'utf8'));
    if (options.skipIfNoindex && data.index === false) continue;

    const slug =
      (options.slugFromData && typeof data.slug === 'string' ? data.slug : null) ||
      filename.replace(/\.md$/, '');
    const lastModified =
      clampLastModified(data.dateModified || data.updated || data.date) ?? stats.mtime;
    const priority = typeof data.priority === 'number' ? data.priority : options.defaultPriority;

    entries.push({
      url: `${baseUrl}${urlPrefix}/${slug}`,
      lastModified,
      changeFrequency: options.changeFrequency,
      priority,
    });
  }
  return entries;
}

export function getBingSitemapEntries(): BingSitemapEntry[] {
  const baseUrl = getPublicSiteUrl();

  const staticPages: BingSitemapEntry[] = [
    { url: baseUrl, lastModified: RELEASE_UPDATED_DATE, changeFrequency: 'daily', priority: 1.0 },
    {
      url: `${baseUrl}/apply`,
      lastModified: RELEASE_UPDATED_DATE,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/fees`,
      lastModified: RELEASE_UPDATED_DATE,
      changeFrequency: 'monthly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/faq`,
      lastModified: RELEASE_UPDATED_DATE,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/blog`,
      lastModified: RELEASE_UPDATED_DATE,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/check-requirement`,
      lastModified: RELEASE_UPDATED_DATE,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/troubleshooting`,
      lastModified: RELEASE_UPDATED_DATE,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/processing`,
      lastModified: STABLE_CONTENT_DATE,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: STABLE_CONTENT_DATE,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: STABLE_CONTENT_DATE,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
  ];

  const blogPosts = collectMarkdownDirectory(baseUrl, 'src/data/news', '/blog', {
    changeFrequency: 'weekly',
    defaultPriority: 0.75,
  });

  const faqPages = collectMarkdownDirectory(baseUrl, 'src/data/faqs', '/faq', {
    changeFrequency: 'monthly',
    defaultPriority: 0.7,
    slugFromData: true,
  });

  const troubleshootingPages = collectMarkdownDirectory(
    baseUrl,
    'src/data/troubleshooting',
    '/troubleshooting',
    {
      changeFrequency: 'weekly',
      defaultPriority: 0.9,
      slugFromData: true,
      skipIfNoindex: true,
    }
  );

  const countrySlugs = [
    ...new Set(countries.map((c) => countryNameToSlug(c.name)).filter((s) => s && s !== 'default')),
  ].sort();

  const countryPages: BingSitemapEntry[] = countrySlugs.map((slug) => ({
    url: `${baseUrl}/check-requirement/${slug}`,
    lastModified: RELEASE_UPDATED_DATE,
    changeFrequency: 'monthly',
    priority: isIndexableCountrySlug(slug) ? 0.85 : 0.65,
  }));

  const seen = new Set<string>();
  const deduped: BingSitemapEntry[] = [];
  for (const entry of [
    ...staticPages,
    ...blogPosts,
    ...faqPages,
    ...troubleshootingPages,
    ...countryPages,
  ]) {
    if (seen.has(entry.url)) continue;
    seen.add(entry.url);
    deduped.push(entry);
  }
  return deduped;
}
