/* eslint-disable @typescript-eslint/no-var-requires */
/**
 * Patches @next/font/dist/google/loader.js so that:
 * 1. Font URLs returned by Google Fonts without a trailing .woff2 extension
 *    (e.g. dynamic kit URLs on US East build servers) default safely to 'woff2'
 *    instead of crashing on `/\.(woff|woff2|eot|ttf|otf)$/.exec(url)[1]`.
 * 2. Repeated `Inter` / Google Font imports across multiple pages don't evict
 *    in-flight `cssCache` / `fontCache` entries during concurrent webpack builds.
 */
const fs = require('fs');
const path = require('path');

const loaderPath = path.join(
  process.cwd(),
  'node_modules/next/dist/compiled/@next/font/dist/google/loader.js'
);

if (fs.existsSync(loaderPath)) {
  let content = fs.readFileSync(loaderPath, 'utf8');
  let patched = false;

  const targetExt = 'const ext = /\\.(woff|woff2|eot|ttf|otf)$/.exec(googleFontFileUrl)[1];';
  const replacementExt =
    "const ext = (/\\.(woff|woff2|eot|ttf|otf)/.exec(googleFontFileUrl) || [null, 'woff2'])[1];";

  if (content.includes(targetExt)) {
    content = content.replace(targetExt, replacementExt);
    patched = true;
  }

  const targetCssDelete = 'cssCache.delete(url);';
  if (content.includes(targetCssDelete)) {
    content = content.replace(targetCssDelete, '/* keep cssCache across pages */');
    patched = true;
  }

  const targetFontDelete = 'fontCache.delete(googleFontFileUrl);';
  if (content.includes(targetFontDelete)) {
    content = content.replace(targetFontDelete, '/* keep fontCache across pages */');
    patched = true;
  }

  if (patched) {
    fs.writeFileSync(loaderPath, content, 'utf8');
    console.log('✔ Patched @next/font google loader.js');
  }
}
