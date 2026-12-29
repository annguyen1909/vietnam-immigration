import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const siteUrl = 'https://vietnamemigration.com';
const pub = join(process.cwd(), 'public');
const name = readdirSync(pub).find((file) => /^[a-f0-9]{32}\.txt$/.test(file));
if (!name) {
  console.error('missing IndexNow key file in public/');
  process.exit(1);
}
const key = readFileSync(join(pub, name), 'utf8').trim();
const host = new URL(siteUrl).host;

const includeAll = process.argv.includes('--all');

const priorityPaths = [
  '/',
  '/apply',
  '/fees',
  '/processing',
  '/check-requirement',
  '/troubleshooting',
  '/faq',
  '/faq/24-hour-vietnam-evisa',
  '/blog',
  '/about',
  '/contact',
  // New high-intent 2026 Bing troubleshooting guides
  '/troubleshooting/urgent-same-day-vietnam-evisa-rush-guide',
  '/troubleshooting/single-vs-multiple-entry-port-switching',
  '/troubleshooting/evisa-status-check-airline-boarding-checklist',
  // Tier-1 paid nationality pages
  '/check-requirement/united-states',
  '/check-requirement/united-kingdom',
  '/check-requirement/india',
  '/check-requirement/australia',
  '/check-requirement/canada',
  '/check-requirement/germany',
  '/check-requirement/france',
  '/check-requirement/singapore',
  '/check-requirement/netherlands',
  '/check-requirement/new-zealand',
  '/check-requirement/ireland',
  '/check-requirement/switzerland',
  '/check-requirement/south-africa',
  '/check-requirement/japan',
  '/check-requirement/south-korea',
];

function collectSlugs(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((file) => file.endsWith('.md'))
    .map((file) => {
      const raw = readFileSync(join(dir, file), 'utf8');
      const slugMatch = raw.match(/^slug:\s*["']?([^"'\r\n]+)["']?/m);
      return slugMatch ? slugMatch[1].trim() : file.replace(/\.md$/, '');
    });
}

const blogUrls = collectSlugs(join(process.cwd(), 'src/data/news')).map(
  (slug) => `${siteUrl}/blog/${slug}`
);
const faqUrls = collectSlugs(join(process.cwd(), 'src/data/faqs')).map(
  (slug) => `${siteUrl}/faq/${slug}`
);
const troubleshootingUrls = collectSlugs(join(process.cwd(), 'src/data/troubleshooting')).map(
  (slug) => `${siteUrl}/troubleshooting/${slug}`
);

const allCountryUrls = [];
if (includeAll) {
  const countriesRaw = readFileSync(join(process.cwd(), 'src/data/countries.ts'), 'utf8');
  for (const match of countriesRaw.matchAll(/name:\s*["']([^"']+)["']/g)) {
    const countryName = match[1];
    const slug = countryName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
    if (slug) allCountryUrls.push(`${siteUrl}/check-requirement/${slug}`);
  }
}

const urlList = [
  ...new Set([
    ...priorityPaths.map((p) => (p === '/' ? siteUrl : `${siteUrl}${p}`)),
    ...troubleshootingUrls,
    ...blogUrls,
    ...faqUrls,
    ...allCountryUrls,
  ]),
];

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({
    host,
    key,
    keyLocation: `${siteUrl}/${key}.txt`,
    urlList,
  }),
});
const body = await res.text();
console.log(
  `${host} ${res.status} ${urlList.length} urls (${includeAll ? 'all' : 'priority'}) ${body}`
);
if (res.status !== 200 && res.status !== 202) process.exit(1);
