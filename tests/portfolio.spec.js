import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, readFile } from 'node:fs/promises';

const data = JSON.parse(await readFile(new URL('../content/case-studies/projects.json', import.meta.url)));
const nav = [
  ['Home / About Me', '/', 'Curiosity into Practice'],
  ['Education & Experience', '/experience/'],
  ['Leadership', '/leadership/'],
  ['Skills', '/skills/'],
  ['Projects', '/projects/', 'Projects & Ventures'],
  ['Academic Projects', '/academic-projects/']
];
const casePath = item => `/${item.academic ? 'academic-projects' : 'projects'}/${item.slug}/`;
const primaryNav = page => page.getByRole('navigation', { name: 'Main navigation' });
async function capture(page, path) {
  // Load the first slide of each visible gallery for the full-page capture.
  await page.locator('img:visible:not(.gallery-track figure:not(:first-child) img)').evaluateAll(images =>
    Promise.all(images.map(image => {
      image.loading = 'eager';
      return image.decode();
    })));
  await page.screenshot({ path, fullPage: true });
}

for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844], ['tablet', 768, 1024]]) {
  test(`responsive layouts and browser captures · ${name}`, async ({ page }) => {
    const failures = [];
    page.on('pageerror', error => failures.push(error.message));
    page.on('response', response => { if (response.status() >= 400) failures.push(response.url()); });
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await mkdir('artifacts/about-education-trek', { recursive: true });
    for (const [label, path, heading = label] of nav) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await capture(page, `artifacts/about-education-trek/${name}-${path.split('/')[1] || 'home'}.png`);
    }
    await page.goto('/projects/trek-for-troops/');
    await capture(page, `artifacts/about-education-trek/${name}-trek.png`);
    expect(failures).toEqual([]);
  });
}

test('primary navigation, next links, history and refresh', async ({ page }) => {
  await page.goto('/');
  for (const [i, [label, path, heading = label]] of nav.entries()) {
    await primaryNav(page).getByRole('link', { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(primaryNav(page).getByRole('link', { name: label, exact: true })).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    const [nextLabel, nextPath] = nav[(i + 1) % nav.length];
    await page.getByRole('link', { name: `Next Section ${nextLabel}` }).click();
    await expect(page).toHaveURL(new RegExp(`${nextPath}$`));
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await page.goForward();
    await expect(page).toHaveURL(new RegExp(`${nextPath}$`));
  }
});

test('short About page and visible professional progression', async ({ page }) => {
  await page.goto('/');
  const sections = await page.locator('main h2').allTextContents();
  expect(sections).toEqual(['About me.', 'How I think & work.', 'What I’m learning.', 'Beyond the classroom.', 'Looking ahead.']);
  const bio = page.locator('#about .prose p').first();
  expect(await bio.evaluate(element => parseFloat(getComputedStyle(element).fontSize))).toBeLessThan(20);
  await expect(page.locator('.hero-portrait img')).toBeVisible();
  await page.goto('/experience/');
  const headings = await page.locator('main h2').allTextContents();
  expect(headings).toEqual(['Education', 'Professional experience']);
  await expect(page.getByText(/Perform daily and monthly bank reconciliations/)).toBeVisible();
  await expect(page.getByText(/supporting daily accounts payable operations/)).toBeVisible();
  await expect(page.locator('.gem-summary')).toContainText('a specialized finance curriculum');
  await expect(page.getByRole('link', { name: 'Explore the GEM Track at UH Bauer' })).toHaveAttribute('href', 'https://www.bauer.uh.edu/departments/finance/undergraduate-certificates/global-energy/');
  const courses = await page.locator('.course-grid li').evaluateAll(items => items.map(item => item.firstChild.textContent.trim()));
  expect(courses).toHaveLength(24);
  expect(new Set(courses).size).toBe(courses.length);
  await expect(page.locator('.course-priority')).toHaveCount(2);
  for (const link of await page.locator('.course-evidence').all()) {
    expect(await link.getAttribute('href')).toMatch(/^\/academic-projects\//);
  }
  await expect(page.getByText('GPA: 3.55')).toBeVisible();
});

test('leadership and skills link directly to evidence', async ({ page, request }) => {
  await page.goto('/leadership/');
  await expect(page.getByText(/re-elect/i)).toHaveCount(0);
  await expect(page.locator('[data-count]')).toHaveCount(0);
  await page.getByRole('link', { name: 'Explore Trek for Troops' }).click();
  await expect(page.getByRole('heading', { name: 'Trek for Troops rides' })).toBeVisible();
  await page.goto('/skills/');
  const links = await page.locator('main .evidence-links a').evaluateAll(anchors => anchors.map(a => a.getAttribute('href')));
  expect(links.length).toBeGreaterThanOrEqual(8);
  for (const link of links) expect((await request.get(link)).status()).toBe(200);
  await page.getByRole('link', { name: 'BeReading' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'BeReading' })).toBeVisible();
});

test('both project indexes open every case study; cases load directly and share the footer', async ({ page }) => {
  for (const item of data) {
    const href = casePath(item);
    const group = item.academic ? 'Academic Projects' : 'Projects';
    const heading = item.displayTitle ?? item.sourceHeading;
    await page.goto(item.academic ? '/academic-projects/' : '/projects/');
    await page.locator(`.project-card a[href="${href}"]`).click();
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await expect(primaryNav(page).getByRole('link', { name: group, exact: true })).toHaveAttribute('aria-current', 'page');
    expect((await page.goto(href)).status()).toBe(200);
    await expect(page.getByRole('contentinfo')).toContainText('Iban Christensen');
    await expect(page.getByRole('contentinfo').getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', 'https://www.linkedin.com/in/ibanchristensen');
    await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Email', exact: true })).toHaveAttribute('href', 'mailto:ibanchristensen23@gmail.com');
    await expect(page.locator('footer a[download]')).toHaveCount(0);
  }
  for (const [, path] of nav) {
    await page.goto(path);
    const footer = page.getByRole('contentinfo');
    await expect(footer).toContainText('Iban Christensen');
    await expect(footer.getByRole('heading', {name: "Let's Connect."})).toBeVisible();
    await expect(footer).toContainText('Houston, Texas');
    await expect(footer.getByRole('link', {name: 'GitHub', exact: true})).toHaveCount(0);
    await expect(footer.getByRole('link', {name: 'Email', exact: true})).toHaveAttribute('href', 'mailto:ibanchristensen23@gmail.com');
    await expect(footer.locator('a[download]')).toHaveCount(0);
    await expect(page.getByRole('contentinfo').getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', 'https://www.linkedin.com/in/ibanchristensen');
  }
});

test('project filters distinguish project categories', async ({ page }) => {
  await page.goto('/projects/');
  await page.getByRole('button', { name: 'Technology' }).click();
  await expect(page.locator('.project-card:visible')).toHaveCount(2);
  await page.getByRole('button', { name: 'All projects' }).click();
  await expect(page.locator('.project-card:visible')).toHaveCount(4);
});

test('legacy project URLs resolve and the removed project returns 404', async ({ page }) => {
  for (const [old, replacement] of [
    ['resale', '/projects/secondhand-market-analytics/'],
    ['creative-media', '/projects/digital-storytelling/'],
    ['argentina-energy', '/academic-projects/argentina-energy/']
  ]) {
    await page.goto(`/projects/${old}/`);
    await expect(page).toHaveURL(new RegExp(`${replacement}$`));
  }
  expect((await page.goto('/projects/nfc-productivity/')).status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Page unavailable' })).toBeVisible();
});

test('mobile menu, skip link, Escape, and keyboard focus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
  const menu = page.getByRole('button', { name: 'Menu' });
  await menu.focus();
  await page.keyboard.press('Enter');
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await menu.click();
  await primaryNav(page).getByRole('link', { name: 'Education & Experience' }).click();
  await expect(page).toHaveURL(/\/experience\/$/);
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
});

test('navigation without JavaScript and reduced motion', async ({ browser, page }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  try {
    const plain = await context.newPage();
    await plain.goto('/');
    await primaryNav(plain).getByRole('link', { name: 'Academic Projects' }).click();
    await expect(plain.locator('.project-card')).toHaveCount(4);
  } finally {
    await context.close();
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.hero-inner')).not.toHaveCSS('animation-name', 'arrive');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
});

test('automated accessibility on all main pages and a case study', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const path of [...nav.map(([, path]) => path), '/projects/trek-for-troops/']) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(scan.violations, path).toEqual([]);
  }
});

test('all published manifest photos have unique working image URLs and captions', async ({ request }) => {
  const galleries = JSON.parse(await readFile(new URL('../content/galleries.json', import.meta.url), 'utf8'));
  const assets = Object.values(galleries).flat();
  expect(assets).toHaveLength(36);
  expect(new Set(assets.map(asset => asset.src)).size).toBe(assets.length);
  for (const asset of assets) {
    const response = await request.get(asset.src);
    expect(response.ok(), asset.src).toBeTruthy();
    expect(response.headers()['content-type']).toContain('image/webp');
    expect(asset.alt).toBeTruthy();
    expect(asset.caption).toBeTruthy();
  }
});

test('Trek years switch independent galleries and show the corrected photo assignments', async ({ page }) => {
  await page.goto('/projects/trek-for-troops/');
  await expect(page.getByText('First three rides · 2023–2025')).toBeVisible();
  for (const [year, place, photos] of [[2023, 'Baylor University', 3], [2024, 'Texas Christian University', 2], [2025, 'Oklahoma State University', 7], [2026, 'Texas State University', 7]]) {
    const button = page.getByRole('button', { name: String(year), exact: true });
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('heading', { name: place })).toBeVisible();
    await expect(page.locator('[data-ride]:visible')).toHaveCount(1);
    await expect(page.locator('[data-ride]:visible img')).toHaveCount(photos);
    if (photos > 1) {
      const visible = page.locator('[data-ride]:visible');
      await visible.getByRole('button', { name: 'Next photo' }).click();
      await expect(visible.locator('output')).toHaveText(`2 / ${photos}`);
    }
  }
  const gallery = year => page.locator(`[data-ride="${year}"]`);
  const files = year => gallery(year).locator('img').evaluateAll(images => images.map(img => img.src.split('/').at(-1)));
  expect(await files(2023)).toEqual(['baylor-stadium-arrival.webp', 'roadside-team.webp', 'nighttime-team.webp']);
  expect(await files(2026)).toEqual(['01-open-road.webp', '02-roadside-team.webp', '03-three-riders.webp', '04-rider-and-support-vehicle.webp', '05-rider-front-view.webp', '06-chapter-group.webp', '07-team-on-road.webp']);
  await expect(gallery(2023)).toContainText('Where It All Began');
  await expect(gallery(2024)).toContainText('Building a Tradition');
  await expect(page.getByRole('heading', { name: 'Skills behind the rides' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Trek for Troops photo archive' })).toHaveCount(0);
});

test('gallery buttons, arrow keys, full-screen viewing, Escape and focus restore', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/leadership/');
  const awards = page.getByRole('region', { name: 'Archegos Award for Chapter Excellence photos' });
  await expect(awards.locator('output')).toHaveText('1 / 3');
  await awards.getByRole('button', { name: 'Next photo' }).click();
  await expect(awards.locator('output')).toHaveText('2 / 3');
  await awards.getByRole('button', { name: 'Previous photo' }).click();
  await expect(awards.locator('output')).toHaveText('1 / 3');
  await awards.locator('.gallery-track').focus();
  await page.keyboard.press('ArrowRight');
  await expect(awards.locator('output')).toHaveText('2 / 3');
  const opener = awards.locator('.gallery-image').nth(1);
  await opener.click();
  const viewer = page.getByRole('dialog', { name: 'Full-screen photo viewer' });
  await expect(viewer).toBeVisible();
  await expect(viewer.getByRole('button', { name: 'Close photo' })).toBeFocused();
  await expect(viewer.locator('img')).toHaveCSS('object-fit', 'contain');
  expect((await new AxeBuilder({page}).include('.photo-viewer').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);
  await page.keyboard.press('ArrowRight');
  await expect(viewer.locator('img')).toHaveAttribute('src', /chapter-awards-group/);
  await page.keyboard.press('Escape');
  await expect(viewer).toBeHidden();
  await expect(opener).toBeFocused();
  const president = page.getByRole('region', { name: 'Chapter President photos' });
  await expect(president.getByRole('button')).toHaveCount(0);
  await president.locator('.gallery-image').click();
  await expect(viewer.locator('img')).toHaveAttribute('src', /chapter-leadership-group/);
  await expect(viewer.getByRole('button', { name: 'Next photo' })).toHaveCount(0);
});

test('mobile touch swipe changes slides without overflowing the page', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  try {
    const page = await context.newPage();
    await page.goto('/');
    const gallery = page.getByRole('region', { name: 'Backpacking photos' });
    const track = gallery.locator('.gallery-track');
    await track.scrollIntoViewIfNeeded();
    const box = await track.boundingBox();
    const client = await context.newCDPSession(page);
    const y = Math.round(box.y + box.height / 2);
    const x = Math.round(box.x + box.width - 25);
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= 6; i++) {
      await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - i * 43, y }] });
    }
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(gallery.locator('output')).not.toHaveText('1 / 3');
    const portrait = gallery.locator('img').first();
    const frame = gallery.locator('.gallery-image').first();
    await expect(portrait).toHaveCSS('object-fit', 'contain');
    expect((await portrait.boundingBox()).height).toBeCloseTo((await frame.boundingBox()).height, 0);

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  } finally {
    await context.close();
  }
});

test('education and each case study show the intended credited imagery', async ({ page }) => {
  await page.goto('/experience/');
  await expect(page.locator('.education-photo img')).toHaveAttribute('alt', /Cullen Building/);
  await expect(page.locator('.education-photo figcaption')).toContainText('Brian Reading');
  for (const item of data) {
    await page.goto(casePath(item));
    const photo = page.locator('.case-cover img');
    expect(await photo.evaluate(async img => { await img.decode(); return img.naturalWidth; })).toBeGreaterThan(0);
    if (item.hero?.source) await expect(page.locator('.case-cover figcaption')).toContainText(item.hero.license);
  }
});

test('bounded visitor URL values remain inert on static routes', async ({ page }) => {
  const label = 'phase4-synthetic-東京';
  for (const suffix of ['?q=', `?q=${encodeURIComponent('<sample> ' + label)}#${label}`, '?q=' + 'x'.repeat(2048), '?q=%ZZ']) {
    const response = await page.goto('/' + suffix);
    expect(response.status()).toBe(200);
    await expect(page.locator('body')).not.toContainText(label);
    await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute('content', /connect-src 'none'/);
  }
  for (const route of ['/missing-phase4/', '/projects/%E6%9D%B1%E4%BA%AC/']) {
    expect((await page.goto(route)).status()).toBe(404);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  }
});

test('homepage Person schema points to the LinkedIn profile', async ({ page }) => {
  await page.goto('/');
  const person = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
  expect(person['@type']).toBe('Person');
  expect(person.sameAs).toEqual(['https://www.linkedin.com/in/ibanchristensen']);
});
