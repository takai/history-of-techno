import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';

/** Scrolls to the area around the player, because autoplay replaces the player itself once it is visible. */
const scrollToPlayer = (page: Page) => page.locator('.stage .track-access').evaluate((el) => el.scrollIntoView());

test('starts tracks only after the switch is turned on, and remembers it', async ({ page }) => {
  await page.goto('/?lang=en#lfo-lfo');
  const toggle = page.getByRole('switch', { name: 'Autoplay' });
  const player = page.locator('.stage iframe');
  await expect(toggle).toHaveAttribute('aria-checked', 'false');
  await scrollToPlayer(page);
  await expect(player).not.toHaveAttribute('src', /autoplay/);

  await toggle.click();
  await expect(player).toHaveAttribute('src', /autoplay=1/);
  await page.goto('/?lang=en#model-500-no-ufos');
  await page.reload();
  await expect(toggle).toHaveAttribute('aria-checked', 'true');
  await scrollToPlayer(page);
  await expect(player).toHaveAttribute('src', /autoplay=1/);
});

test('keeps one history entry per slide when a player starts', async ({ page }) => {
  await page.goto('/?lang=en#what-is-techno');
  await page.getByRole('switch', { name: 'Autoplay' }).click();
  await page.evaluate(() => { location.hash = 'lfo-lfo'; });
  await scrollToPlayer(page);
  await expect(page.locator('.stage iframe')).toHaveAttribute('src', /autoplay=1/);
  await page.goBack();
  await expect(page).toHaveURL(/#what-is-techno$/);
});

for (const lang of ['ja', 'en']) test(`fits the switch in the header with a full-size touch target (${lang})`, async ({ page }) => {
  await page.goto(`/?lang=${lang}#lfo-lfo`);
  const box = (await page.getByRole('switch').boundingBox())!;
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  expect(await page.locator('.topbar').evaluate((bar) => bar.scrollWidth <= bar.clientWidth)).toBe(true);
});
