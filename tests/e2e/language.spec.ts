import { expect, test } from './fixtures.ts';

test('opens in Japanese whatever the browser language is', async ({ browser }) => {
  const page = await (await browser.newContext({ locale: 'en-US' })).newPage();
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  await expect(page.locator('h1')).toHaveText('テクノの世界史');
  await expect(page).toHaveTitle('テクノの世界史');
  await page.close();
});

test('switches the language on the current slide and remembers it', async ({ page }) => {
  await page.goto('/#mercury-prize-1997');
  await expect(page.locator('.kicker')).toHaveText('英国・ブリストル');
  await page.getByRole('button', { name: 'English（英語で表示）' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('.kicker')).toHaveText('Bristol, United Kingdom');
  await expect(page).toHaveURL(/\?lang=en#mercury-prize-1997$/);

  await page.goto('/#closing');
  await expect(page.locator('h1')).toHaveText('Historical summary');
  await page.getByRole('button', { name: '日本語' }).press('Enter');
  await expect(page.locator('h1')).toHaveText('テクノの歴史のまとめ');
  await expect(page.getByRole('button', { name: /^English/ })).toBeFocused();
  await page.reload();
  await expect(page.locator('h1')).toHaveText('テクノの歴史のまとめ');
});

test('keeps the browser history across a switch', async ({ page }) => {
  await page.goto('/#what-is-techno');
  await expect(page.locator('h1')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await page.getByRole('button', { name: /^English/ }).click();
  await page.goBack();
  await expect(page).toHaveURL(/#what-is-techno$/);
  await expect(page.locator('h1')).toHaveText('Definition and scope');
});

test('gives the switcher a full-size touch target', async ({ page }) => {
  await page.goto('/');
  const box = (await page.locator('.language').boundingBox())!;
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  await expect(page.locator('.language svg')).toBeVisible();
});

test('explains a failed load in the chosen language', async ({ page }) => {
  await page.route('**/ja.json', (route) => route.abort());
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('読み込めませんでした');
});
