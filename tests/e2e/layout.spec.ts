import { expect, test } from './fixtures.ts';

for (const lang of ['ja', 'en']) test(`every slide fits its viewport without clipping, overflow or overlapping text (${lang})`, async ({ page }) => {
  await page.goto(`/?lang=${lang}`);
  await expect(page.locator('h1')).toBeVisible();
  const problems = await page.evaluate(async () => {
    const found: string[] = [];
    const next = document.querySelector<HTMLButtonElement>('.buttons .next')!;
    const stage = document.querySelector<HTMLElement>('.stage')!;
    const more = document.querySelector<HTMLElement>('.more')!;
    const lineCount = (el: Element) => { const range = document.createRange(); range.selectNodeContents(el); return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size; };
    for (const control of document.querySelectorAll('.topbar .name, .topbar .count, .topbar .chapter-label, .controls button:not([hidden])')) if (lineCount(control) > 1) found.push(`"${control.textContent}" wraps`);
    for (;;) {
      const id = location.hash || '#title';
      await new Promise((done) => requestAnimationFrame(done));
      if (document.documentElement.scrollWidth > innerWidth || stage.scrollWidth > stage.clientWidth) found.push(`${id}: horizontal overflow`);

      if (stage.clientWidth < innerWidth - 20) found.push(`${id}: the slide area is only ${stage.clientWidth}px wide`);

      const texts: { el: Element; r: DOMRect }[] = [];
      const walker = document.createTreeWalker(document.querySelector('#app')!, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const el = node.parentElement!;
        if (!node.textContent!.trim() || getComputedStyle(el).display === 'none' || el.closest('.visually-hidden, dialog:not([open])')) continue;
        const inFrame = !stage.contains(el);
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const r of range.getClientRects()) {
          if (r.width < 1) continue;
          if (r.left < -0.5 || r.right > innerWidth + 0.5) found.push(`${id}: text outside the screen "${node.textContent!.slice(0, 40)}"`);
          if (parseFloat(getComputedStyle(el).fontSize) < 12 && !el.closest('svg')) found.push(`${id}: text under 12px "${node.textContent!.slice(0, 40)}"`);
          if (!inFrame) texts.push({ el, r });
        }
      }
      for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
        const a = texts[i]!, b = texts[j]!;
        if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
        const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
        const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
        // Line boxes extend past the glyphs, so only an overlap of a third of the text height counts.
        if (w > 2 && h > Math.min(a.r.height, b.r.height) / 3) found.push(`${id}: "${a.el.textContent!.slice(0, 30)}" overlaps "${b.el.textContent!.slice(0, 30)}"`);
      }
      for (const label of stage.querySelectorAll('svg text')) {
        const r = label.getBoundingClientRect(), box = label.closest('svg')!.getBoundingClientRect();
        if (r.left < box.left || r.right > box.right || r.top < box.top || r.bottom > box.bottom) found.push(`${id}: map label "${label.textContent}" is cut off`);
        for (const marker of label.closest('svg')!.querySelectorAll('circle')) {
          const m = marker.getBoundingClientRect(), x = (m.left + m.right) / 2, y = (m.top + m.bottom) / 2;
          if (x > r.left && x < r.right && y > r.top && y < r.bottom) found.push(`${id}: map label "${label.textContent}" covers a marker`);
        }
      }
      for (const player of stage.querySelectorAll('iframe')) {
        // YouTube requires players of at least 200 by 200 pixels.
        if (player.clientWidth < 200 || player.clientHeight < 200) found.push(`${id}: the player is only ${player.clientWidth}x${player.clientHeight}px`);
      }
      const overflows = stage.scrollHeight - stage.clientHeight >= 24;
      if (overflows === more.hidden) found.push(`${id}: "Continue reading" is ${more.hidden ? 'missing' : 'shown needlessly'}`);
      if (next.disabled) break;
      next.click();
    }
    return found;
  });
  expect(problems).toEqual([]);
});

test('long text can be read to the end with "Continue reading"', async ({ page }) => {
  await page.goto('/?lang=en#goldie-inner-city-life');
  const more = page.getByRole('button', { name: 'Continue reading' });
  await expect(page.locator('h1')).toBeVisible();
  for (let i = 0; i < 12 && (await more.isVisible()); i++) {
    await more.click();
    await page.waitForTimeout(500);
  }
  await expect(more).toBeHidden();
  const inView = async (selector: string) => page.locator(selector).last().evaluate((el) => {
    const stage = document.querySelector('.stage')!.getBoundingClientRect();
    return el.getBoundingClientRect().bottom <= stage.bottom;
  });
  expect(await inView('.sources li')).toBe(true);
});

test('does not animate scrolling when reduced motion is requested', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?lang=en#references-chapters-2-3');
  await page.goto('/?lang=en#timeline-of-styles');
  await expect(page.locator('h1')).toHaveText('Timeline of style formation');
  const moved = await page.evaluate(() => {
    document.querySelector<HTMLElement>('.more')!.click();
    return document.querySelector('.stage')!.scrollTop;
  });
  expect(moved).toBeGreaterThan(100);
});

test('offers "Continue reading" when content grows after it is shown', async ({ page }) => {
  await page.goto('/?lang=en#what-is-techno');
  await expect(page.locator('h1')).toBeVisible();
  await page.evaluate(() => { document.querySelector<HTMLElement>('.slide')!.style.paddingBottom = '2000px'; });
  await expect(page.getByRole('button', { name: 'Continue reading' })).toBeVisible();
});

test('comfortable line length and text size', async ({ page }) => {
  await page.goto('/?lang=en#goldie-inner-city-life');
  const { size, width } = await page.locator('.narration p').first().evaluate((el) => ({ size: parseFloat(getComputedStyle(el).fontSize), width: el.clientWidth }));
  expect(size).toBeGreaterThanOrEqual(16);
  expect(width / size).toBeLessThan(42);
});
