import { readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const root = resolve('dist');
const verification = 'googlead6076aacc289f42.html';
const site = JSON.parse(readFileSync('content/site.json', 'utf8'));
const resume = site.resume?.href?.match(/^\/media\/documents\/[\w.-]+\.pdf$/i)?.[0].slice(1);
const paths = readdirSync(root, { recursive: true, withFileTypes: true });
const files = paths.filter(entry => !entry.isDirectory()).map(entry => {
  assert.ok(entry.isFile(), 'Release must not contain links or special files.');
  return resolve(entry.parentPath, entry.name).slice(root.length + 1);
});
const source = resolve('.site');
const pages = new Set(readdirSync(source, { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile() && entry.name.endsWith('.html'))
  .map(entry => resolve(entry.parentPath, entry.name).slice(source.length + 1)));
const allowed = name => pages.has(name) || name === verification ||
  /^(?:404\.html|robots\.txt|sitemap\.xml|\.nojekyll|favicon\.png)$/.test(name) ||
  /^assets\/[\w-]+\.(?:css|js)$/.test(name) ||
  /^fonts\/[\w-]+(?:\.woff2|-OFL\.txt)$/.test(name) ||
  /^media\/(?!documents\/)(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:webp|avif|png|jpe?g|mp4|webm|vtt)$/.test(name) ||
  /^media\/(?:[a-z0-9_-]+\/)*\.gitkeep$/.test(name) ||
  name === resume;

const errors = files.filter(name => !allowed(name));
assert.equal(errors.length, 0, `Unapproved release files: ${errors.join(', ')}`);
assert.ok(files.includes('index.html') && files.includes('404.html') && files.includes('sitemap.xml'));

assert.ok(files.includes(verification), 'Missing Google verification file in release.');
const verificationSource = readFileSync(resolve('public', verification));
assert.match(verificationSource.toString('utf8'), /^google-site-verification: googlead6076aacc289f42\.html(?:\r?\n)?$/);
assert.deepEqual(readFileSync(resolve(root, verification)), verificationSource, 'Google verification bytes changed during build.');

const homepage = readFileSync(resolve(root, 'index.html'), 'utf8');
const favicon = homepage.match(/href="([^"]*\/favicon\.png)"/)?.[1];
assert.ok(favicon, 'Cannot determine the built base path.');
const base = favicon.slice(0, -'favicon.png'.length);
const found = new Set(files);
const referenced = new Set();
for (const name of files.filter(file => pages.has(file))) {
  const html = readFileSync(resolve(root, name), 'utf8');
  assert.ok(html.includes('Content-Security-Policy'), `Missing CSP in ${name}`);
  for (const match of html.matchAll(/\b(href|src|poster|srcset)=["']([^"']+)["']/g)) {
    const urls = match[1] === 'srcset' ? match[2].split(',').map(item => item.trim().split(/\s+/)[0]) : [match[2]];
    for (const url of urls) {
      if (!url.startsWith('/') || url.startsWith('//')) continue;
      const pathname = new URL(url.replaceAll('&amp;', '&'), 'https://check.invalid').pathname;
      assert.ok(pathname.startsWith(base), `URL outside the release base in ${name}`);
      const target = pathname.slice(base.length);
      referenced.add(target);
      assert.ok(found.has(target) || found.has(target + 'index.html'), `Broken local reference from ${name} to ${target}`);
    }
  }
}
for (const name of files.filter(file => /^(?:media|assets)\//.test(file) && !file.endsWith('/.gitkeep'))) {
  assert.ok(referenced.has(name), `Unreferenced release asset: ${name}`);
}
for (const name of files.filter(file => file.endsWith('.webp'))) {
  const data = readFileSync(resolve(root, name));
  assert.ok(data.subarray(0, 4).toString() === 'RIFF' && data.subarray(8, 12).toString() === 'WEBP', `Invalid WebP: ${name}`);
  for (let offset = 12; offset + 8 <= data.length;) {
    const kind = data.toString('ascii', offset, offset + 4);
    assert.ok(kind !== 'EXIF' && kind !== 'XMP ', `Metadata in public image: ${name}`);
    const length = data.readUInt32LE(offset + 4);
    offset += 8 + length + (length % 2);
  }
}
assert.ok(statSync(resolve(root, 'index.html')).size > 0);
console.log(`Checked ${files.length} release files, image metadata and local HTML references.`);
