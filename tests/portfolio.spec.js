import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, readFile } from 'node:fs/promises';

const projectData = JSON.parse(await readFile(new URL('../content/case-studies/projects.json', import.meta.url), 'utf8'));
const viewports = [
  ['desktop', 1920, 1080],
  ['laptop', 1440, 900],
  ['tablet', 768, 1024],
  ['mobile', 390, 844]
];

for (const [name, width, height] of viewports) {
  test(`responsive layout and screenshots · ${name}`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
    });
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    await expect(page.getByRole('heading', { name: 'Iban Christensen' })).toBeVisible();
    await expect(page.locator('.hero-image')).toHaveJSProperty('complete', true);
    expect(await page.locator('.hero-image').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
    await expect(page.getByRole('heading', { name: 'Selected work.' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    expect(errors).toEqual([]);
    await mkdir('artifacts', { recursive: true });
    await page.screenshot({ path: `artifacts/${name}-full.png`, fullPage: true });
    await page.locator('.hero').screenshot({ path: `artifacts/${name}-hero.png` });
    if (name === 'laptop' || name === 'mobile') {
      await page.locator('#projects').screenshot({ path: `artifacts/${name}-projects.png`, style: '.header { visibility: hidden; }' });
      await page.goto('/projects/trek-for-troops/');
      await page.screenshot({ path: `artifacts/${name}-case-study.png`, fullPage: true });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  });
}

test('desktop filters, skills evidence, and timeline', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation').getByRole('link', { name: 'Projects' }).click();
  await expect(page).toHaveURL(/#projects$/);
  await page.getByRole('button', { name: 'Research', exact: true }).click();
  await expect(page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Argentina Energy Analysis' }) })).toBeVisible();
  await expect(page.locator('.project-card:visible')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Research', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'All projects' }).click();
  await expect(page.locator('.project-card:visible')).toHaveCount(projectData.length);
  await page.locator('#skills summary').filter({ hasText: 'Product Development and Technology' }).click();
  await expect(page.locator('#skills').getByRole('link', { name: 'BeReading' })).toBeVisible();
  await page.locator('summary').filter({ hasText: 'Accounting Clerk' }).click();
  await expect(page.getByText(/Processed expenses and invoices/)).toBeVisible();
});

test('mobile menu, skip link, Escape, and project history', async ({ page }) => {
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
  await page.getByRole('navigation').getByRole('link', { name: 'Projects' }).click();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await page.locator('.project-card').getByRole('link', { name: /BeReading/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'BeReading' })).toBeVisible();
  await page.reload();
  await expect(page).toHaveURL(/\/projects\/bereading\/$/);
  await page.goBack();
  await expect(page).toHaveURL(/#projects$/);
  await page.goForward();
  await expect(page.getByRole('heading', { level: 1, name: 'BeReading' })).toBeVisible();
});

test('direct access to every case study and internal project links', async ({ page, request }) => {
  for (const { slug, displayTitle, sourceHeading } of projectData) {
    const response = await page.goto(`/projects/${slug}/`);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: displayTitle ?? sourceHeading })).toBeVisible();
    expect(await page.title()).toContain('Iban Christensen');
    for (const href of await page.locator('a[href^="/projects/"]').evaluateAll(links => links.map(link => link.getAttribute('href')))) {
      expect((await request.get(href)).status()).toBe(200);
    }
  }
  await page.goto('/projects/trek-for-troops/');
  for (const year of [2023, 2024, 2025, 2026]) {
    await expect(page.locator('.case-rides').getByText(new RegExp(String(year)))).toBeVisible();
  }
});

test('reading and navigation work with JavaScript disabled', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  try {
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.getByRole('navigation').getByRole('link', { name: 'Projects' })).toBeVisible();
    await expect(page.locator('.project-card')).toHaveCount(projectData.length);
    await page.locator('.project-card').first().getByRole('link').click();
    await expect(page.getByRole('heading', { name: 'Trek for Troops', exact: true })).toBeVisible();
  } finally {
    await context.close();
  }
});

test('reduced motion, privacy defaults, and available controls', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.hero-inner')).not.toHaveCSS('animation-name', 'arrive');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  await expect(page.locator('a[download], a[href^="mailto:"]')).toHaveCount(0);
  await page.locator('.metric').first().scrollIntoViewIfNeeded();
  await expect(page.locator('[data-count]').first()).toHaveText('$55,000+');
});

test('automated accessibility scan · homepage and case study', async ({ page }) => {
  for (const path of ['/', '/projects/trek-for-troops/']) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(scan.violations).toEqual([]);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Menu' }).click();
  const mobileScan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(mobileScan.violations).toEqual([]);

});

test('visible metrics finish at their original values after animation', async ({ page }) => {
  await page.goto('/');
  const metric = page.locator('[data-count]').first();
  await metric.scrollIntoViewIfNeeded();
  await expect(metric).toHaveText('$55,000+');
  await expect(page.getByText('Trek for Troops · collective fundraising')).toBeVisible();
});

test('unknown routes return the custom 404 page', async ({ page }) => {
  const response = await page.goto('/projects/unknown-project/');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Page unavailable' })).toBeVisible();
  await page.getByRole('link', { name: 'Return home' }).click();
  await expect(page.getByRole('heading', { name: 'Iban Christensen' })).toBeVisible();
});
