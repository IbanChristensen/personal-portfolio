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

for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844], ['tablet', 768, 1024]]) {
  test(`responsive layouts and browser captures · ${name}`, async ({ page }) => {
    const failures = [];
    page.on('pageerror', error => failures.push(error.message));
    page.on('response', response => { if (response.status() >= 400) failures.push(response.url()); });
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await mkdir('artifacts/phase-2', { recursive: true });
    for (const [label, path, heading = label] of nav) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      if (name !== 'tablet') await page.screenshot({ path: `artifacts/phase-2/${name}-${path.split('/')[1] || 'home'}.png`, fullPage: true });
    }
    await page.goto('/academic-projects/phillips-66/');
    if (name !== 'tablet') await page.screenshot({ path: `artifacts/phase-2/${name}-case-study.png`, fullPage: true });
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
  expect(sections).toEqual(['How I think & work.', 'What I’m learning.', 'Looking ahead.']);
  await page.goto('/experience/');
  const headings = await page.locator('main h2').allTextContents();
  expect(headings).toEqual(['Education', 'Professional experience']);
  await expect(page.getByText(/Perform daily and monthly bank reconciliations/)).toBeVisible();
  await expect(page.getByText(/Supported daily accounting operations/)).toBeVisible();
  await expect(page.getByText(/Global Energy Management \(GEM\) Track/)).toBeVisible();
  await expect(page.getByText(/GPA/)).toHaveCount(0);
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
    await expect(page.locator('footer a[download], footer a[href^="mailto:"]')).toHaveCount(0);
  }
  for (const [, path] of nav) {
    await page.goto(path);
    await expect(page.getByRole('contentinfo')).toContainText('Iban Christensen');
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
  for (const path of [...nav.map(([, path]) => path), '/academic-projects/phillips-66/']) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(scan.violations, path).toEqual([]);
  }
});
