import { expect, test } from './fixtures.ts';
import { readFileSync } from 'node:fs';

const { slides } = JSON.parse(readFileSync('public/data/slides.json', 'utf8')) as { slides: { id: string }[] };
const total = slides.length;
const lastId = slides[total - 1]!.id;

test('moves with buttons and respects both ends', async ({ page }) => {
  await page.goto('/?lang=en');
  await expect(page.locator('.count')).toHaveText(`1 / ${total}`);
  await expect(page.getByRole('button', { name: 'Previous' })).toBeDisabled();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page).toHaveURL(/#what-is-techno$/);
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.locator('.position')).toContainText('Chapter 1');
  await page.getByRole('button', { name: 'Previous' }).click();
  await expect(page).toHaveURL(/#what-is-techno$/);
  await page.goto(`/?lang=en#${lastId}`);
  await expect(page.getByRole('button', { name: 'Next' })).toBeDisabled();
});

test('supports every documented key', async ({ page }) => {
  await page.goto('/?lang=en');
  await expect(page.locator('h1')).toBeVisible();
  for (const [key, position] of [['ArrowRight', 2], ['PageDown', 3], ['ArrowLeft', 2], ['PageUp', 1], ['ArrowLeft', 1], ['End', total], ['ArrowRight', total], ['Home', 1]] as const) {
    await page.keyboard.press(key);
    await expect(page.locator('.count')).toHaveText(`${position} / ${total}`);
  }
});

test('leaves keys alone while a link has focus and shows the focus', async ({ page }) => {
  await page.goto('/?lang=en#lfo-lfo');
  const link = page.locator('a.track-link');
  await page.keyboard.press('Tab');
  await link.focus();
  expect(await link.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('solid');
  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(/#lfo-lfo$/);
});

test('restores deep links on reload, follows history, and sends unknown hashes to the title', async ({ page }) => {
  await page.goto('/?lang=en#basic-channel-phylyps-trak');
  await page.reload();
  await expect(page.locator('h1')).toContainText('Phylyps Trak');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('h1')).toContainText('Spastik');
  await page.goBack();
  await expect(page.locator('h1')).toContainText('Phylyps Trak');
  await page.goto('/?lang=en#does-not-exist');
  await expect(page.locator('.count')).toHaveText(`1 / ${total}`);
});

test('jumps from the contents and the historical timeline', async ({ page }) => {
  await page.goto('/?lang=en');
  await page.getByRole('button', { name: 'Contents' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Goldie, Inner City Life' }).click();
  await expect(page.locator('.position')).toContainText('Chapter 4');
  await page.getByRole('button', { name: /^2000s/ }).click();
  await expect(page).toHaveURL(/#trance-and-house-in-the-charts-2000$/);
});

test('keeps the original deep links and opens the added examples', async ({ page }) => {
  for (const [id, heading] of [['joey-beltram-energy-flash', 'Energy Flash'], ['zombie-nation-kernkraft-400', 'Kernkraft 400'], ['commercial-milestones', 'Commercial milestones']] as const) {
    await page.goto(`/?lang=en#${id}`);
    await expect(page.locator('h1')).toContainText(heading);
  }
  await page.getByRole('link', { name: 'Windowlicker' }).click();
  await expect(page).toHaveURL(/#aphex-twin-windowlicker$/);
});

test('toggles full screen', async ({ page, isMobile }, info) => {
  test.skip(isMobile || info.project.name === 'mobile', 'The control is hidden on small screens.');
  await page.goto('/?lang=en');
  await page.getByRole('button', { name: 'Full screen' }).click();
  await expect(page.getByRole('button', { name: 'Exit full screen' })).toBeVisible();
});

test('swipes between slides on touch screens', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'Touch only.');
  await page.goto('/?lang=en#lfo-lfo');
  const cdp = await page.context().newCDPSession(page);
  const swipe = async (points: [number, number][]) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: points[0]![0], y: points[0]![1] }] });
    for (const [x, y] of points.slice(1)) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  await expect(page.locator('h1')).toBeVisible();
  await swipe([[320, 400], [200, 402], [90, 405]]);
  await expect(page).toHaveURL(/#joey-beltram-energy-flash$/);
  await swipe([[200, 600], [203, 450], [205, 250]]);
  await expect(page).toHaveURL(/#joey-beltram-energy-flash$/);
});

test('unloads the player when leaving a slide', async ({ page }) => {
  await page.goto('/?lang=en#lfo-lfo');
  await expect(page.locator('iframe')).toHaveCount(1);
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('iframe')).toHaveAttribute('title', /Energy Flash/);
  await page.goto('/?lang=en#digital-production');
  await expect(page.locator('h1')).toContainText('Digital production');
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('stays readable when the map data is missing', async ({ page }) => {
  await page.route('**/geo.json', (route) => route.abort());
  await page.goto('/?lang=en#chapter-1');
  await expect(page.locator('.map-fallback')).toContainText('Belleville');
});

test('explains a failed load', async ({ page }) => {
  await page.route('**/slides.json', (route) => route.abort());
  await page.goto('/?lang=en');
  await expect(page.getByRole('alert')).toContainText('could not be loaded');
});
