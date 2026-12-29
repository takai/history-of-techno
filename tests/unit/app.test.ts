import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.ts';
import { loadPresentation } from '../../src/content.ts';
import { renderSlide, type RenderContext } from '../../src/render.ts';
import type { Slide } from '../../src/types.ts';
import { contents, geoFixture, japanese, presentation, sourceFile } from './fixtures.ts';

const { slides } = presentation;
const ctx: RenderContext = contents.en;
const byId = (id: string) => slides.find((s) => s.id === id)!;
const render = (slide: Slide) => renderSlide(slide, ctx);
const plain = (text: string) => text.replaceAll('*', '');

describe('renderSlide', () => {
  it.each(slides.map((s) => [s.id, s] as const))('renders %s with its heading and full narration', (_id, slide) => {
    const text = render(slide).textContent!;
    expect(render(slide).querySelectorAll('h1')).toHaveLength(1);
    if ('narration' in slide) for (const p of slide.narration) expect(text).toContain(plain(p));
  });

  it('opens track pages in a new tab with safe attributes', () => {
    const link = render(byId('lfo-lfo')).querySelector<HTMLAnchorElement>('a.track-link')!;
    expect(link.target).toBe('_blank');
    expect(link.rel).toBe('noopener noreferrer');
  });

  it('starts each link name with its visible text', () => {
    for (const slide of slides) for (const link of render(slide).querySelectorAll('a[aria-label]'))
      expect(link.getAttribute('aria-label')!.startsWith(link.textContent!)).toBe(true);
  });

  it('embeds a player for every linked track, next to its YouTube link', () => {
    const count = slides.reduce((sum, slide) => {
      const el = render(slide);
      const players = [...el.querySelectorAll('iframe')];
      expect(players).toHaveLength(el.querySelectorAll('a.track-link').length);
      for (const player of players) {
        expect(player.getAttribute('src')).toMatch(/^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}$/);
        expect(player.getAttribute('allow')).not.toContain('autoplay');
        expect(player.title).toContain(' by ');
        // YouTube refuses to play embeds that send no referrer.
        expect(player.getAttribute('referrerpolicy')).toBe('strict-origin-when-cross-origin');
      }
      return sum + players.length;
    }, 0);
    const links = slides.flatMap((s): (string | null)[] => {
      if (s.type === 'track') return [s.track.youtubeUrl];
      return s.type === 'comparison' ? s.items.flatMap((i) => ('artist' in i ? [i.youtubeUrl] : [])) : [];
    });
    expect(count).toBe(links.filter(Boolean).length);
  });

  it('shows a map and no link control for a track without a link', () => {
    const slide = structuredClone(byId('robert-hood-one-touch'));
    if (slide.type === 'track') slide.track.youtubeUrl = null;
    const el = render(slide);
    expect(el.querySelector('.track-link, iframe')).toBeNull();
    expect(el.querySelector('.sleeve')).not.toBeNull();
    expect(el.textContent).toContain('Minimal Nation');
  });

  it('never turns content into markup', () => {
    const slide = structuredClone(byId('digital-production'));
    if (slide.type === 'history') slide.narration = ['<img src=x onerror=alert(1)>'];
    const el = render(slide);
    expect(el.querySelector('img')).toBeNull();
    expect(el.textContent).toContain('<img src=x');
  });

  it('shows artwork when supplied and falls back when it fails', () => {
    const slide = structuredClone(byId('lfo-lfo'));
    if (slide.type === 'track') slide.track.artwork = 'assets/images/lfo.jpg';
    const el = render(slide);
    el.querySelector('img')!.dispatchEvent(new Event('error'));
    expect(el.querySelector('img')).toBeNull();
    expect(el.querySelector('.sleeve')).not.toBeNull();
  });

  it('shows the chart result apart from the release year, and only where there is one', () => {
    const el = render(byId('daft-punk-da-funk'));
    expect(el.querySelector('.year')!.textContent).toBe('1995');
    expect(el.querySelector('.chart')!.textContent).toBe('Chart result: No. 7, Official Singles Chart, United Kingdom, 1997. Listed as Da Funk / Musique.');
    expect(render(byId('u96-das-boot')).querySelector('.chart')!.textContent).toContain('1992, 13 weeks at No. 1');
    expect(render(byId('paul-and-fritz-kalkbrenner-sky-and-sand')).querySelector('.chart')!.textContent).toContain('No. 29, National singles chart, Germany, 2011, 129 weeks on the chart');
    expect(render(byId('lfo-lfo')).querySelector('.chart')).toBeNull();
  });

  it('shows the release month where it is known', () => {
    expect(render(byId('moby-go')).querySelector('.label')!.textContent).toContain('Instinct, March 1991');
    expect(render(byId('model-500-no-ufos')).querySelector('.label')!.textContent).toContain('Metroplex, 1985');
  });

  it('separates chart results by national chart and from awards and sales', () => {
    const el = render(byId('commercial-milestones'));
    const charted = slides.filter((s) => s.type === 'track' && s.chart);
    const tables = [...el.querySelectorAll('table')];
    expect(tables.map((t) => t.caption!.textContent)).toEqual(['Official Singles Chart, United Kingdom', 'National singles chart, Germany']);
    expect(el.querySelectorAll('tbody tr')).toHaveLength(charted.length);
    expect(tables[0]!.querySelector('tbody tr')!.textContent).toContain('Big Fun');
    expect(tables[1]!.textContent).toContain('2011Sky and Sand');
    expect(tables.map((t) => t.textContent).join()).not.toMatch(/Mercury|million/);
    expect(el.textContent).toContain('Mercury Music Prize');
    expect(el.textContent).toContain('two million copies');
    const names = [...el.querySelectorAll('.notes dl a')].map((a) => a.getAttribute('aria-label'));
    expect(names).toEqual(['Go to slide: The Mercury Music Prize for Drum and Bass', 'Go to slide: Around the World by Daft Punk']);
  });

  it('marks chart peaks on the timeline without presenting them as styles', () => {
    const el = render(byId('styles-1988-1994'));
    expect(el.querySelectorAll('.peak')).toHaveLength(4);
    expect(el.textContent).toContain('not style formation');
    expect(el.querySelector('a[href="#moby-go"]')).not.toBeNull();
    expect(render(byId('timeline-of-styles')).querySelector('.peak')).toBeNull();
  });

  it('works without map data', () => {
    const el = renderSlide(byId('chapter-1'), { ...ctx, geo: null });
    expect(el.textContent).toContain('Belleville');
  });

  it.each(['ja', 'en'] as const)('shows no research status or editorial notes (%s)', (locale) => {
    const annotations = /unverified|not (yet )?(been )?(verified|checked|confirmed)|unconfirmed|needs verification|could not be (verified|checked|confirmed)|source script|no longer available|should (not )?be (treated|described|presented|understood|classified|distinguished)|(is|are) (not )?presented as|this presentation covers|説明しない|として扱わない|位置づけない|すべき|本作では|区別して説明|未確認|未検証|要確認|確認でき|確認候補|元の台本|閲覧できない/i;
    for (const slide of contents[locale].presentation.slides) expect(renderSlide(slide, contents[locale]).textContent, slide.id).not.toMatch(annotations);
  });

  it.each(['ja', 'en'] as const)('describes genres without taxonomic disclaimers (%s)', (locale) => {
    const disclaimers = /in the narrow sense|not identical to|(two|related|overlapping|themselves) (are|is|but|,)?.{0,12}distinct|not completely separate|not all of their work|related development, rather|not exclusive to techno|狭義|別のジャンルである|別の流れである|別個の|同じものではない|完全に分離|テクノに属するわけではない/i;
    for (const slide of contents[locale].presentation.slides) expect(renderSlide(slide, contents[locale]).textContent, slide.id).not.toMatch(disclaimers);
  });

  it('cites a page that is no longer online without a link', () => {
    const el = render(byId('references-chapters-5-6'));
    expect(el.textContent).toContain('Launch of Melodic House');
  });
});

describe('createApp', () => {
  let root: HTMLElement;
  const press = (key: string, target: EventTarget = document.body) => target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  const position = () => root.querySelector('.position')!.textContent;
  const button = (name: string) => [...root.querySelectorAll('button')].find((b) => b.textContent!.trim() === name)!;

  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
    root = document.querySelector('#app')!;
    window.location.hash = '';
    return createApp(root, ctx);
  });

  it('starts on the title with Previous disabled', () => {
    expect(position()).toContain(`1 / ${slides.length}`);
    expect(button('Previous').disabled).toBe(true);
  });
  it('moves with buttons and keys, and stops at the ends', () => {
    button('Start').click();
    expect(window.location.hash).toBe('#what-is-techno');
    press('ArrowRight');
    expect(position()).toContain('Chapter 1');
    press('End');
    expect(position()).toContain(`${slides.length} / ${slides.length}`);
    expect(button('Next').disabled).toBe(true);
    press('ArrowRight');
    expect(position()).toContain(`${slides.length} / ${slides.length}`);
    press('Home');
    expect(position()).toContain(`1 / ${slides.length}`);
  });
  it('keeps focus on a usable button at both ends', () => {
    press('End');
    button('Previous').focus();
    press('Home');
    expect(document.activeElement).toBe(button('Next'));
    press('End');
    expect(document.activeElement).toBe(button('Previous'));
  });
  it('announces the slide heading with the position', () => {
    press('ArrowRight');
    expect(position()).toContain('Definition and scope');
  });
  it('ignores modified keys', () => {
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', altKey: true, bubbles: true }));
    expect(position()).toContain(`1 / ${slides.length}`);
  });
  it('jumps from the timeline and the contents', () => {
    [...root.querySelectorAll<HTMLButtonElement>('.decade')].find((b) => b.textContent!.includes('2010'))!.click();
    expect(window.location.hash).toBe('#blawan-bohla');
    button('Contents').click();
    const dialog = root.querySelector('dialog')!;
    expect(dialog.open).toBe(true);
    expect(dialog.querySelectorAll('li button')).toHaveLength(slides.length);
    [...dialog.querySelectorAll<HTMLButtonElement>('li button')][3]!.click();
    expect(dialog.open).toBe(false);
    expect(window.location.hash).toBe(`#${slides[3]!.id}`);
  });
});

describe('loadPresentation', () => {
  const respond = (body: unknown, ok = true) => ({ ok, status: ok ? 200 : 404, json: async () => body }) as Response;
  const fetcher = (files: Record<string, Response>) => vi.fn(async (url: string) => files[url.split('/').pop()!]!);
  const good = { 'slides.json': respond(presentation), 'sources.json': respond(sourceFile), 'geo.json': respond(geoFixture), 'ja.json': respond(japanese) };

  it('returns validated content', async () => {
    const loaded = await loadPresentation(fetcher(good));
    expect(loaded.en.presentation.slides).toHaveLength(slides.length);
    expect(loaded.ja.presentation.slides[0]!.heading).toBe('テクノの世界史');
  });
  it('continues without the map file', async () => {
    expect((await loadPresentation(fetcher({ ...good, 'geo.json': respond(null, false) }))).ja.geo).toBeNull();
  });
  it('fails clearly on missing or invalid content', async () => {
    await expect(loadPresentation(fetcher({ ...good, 'slides.json': respond(null, false) }))).rejects.toThrow(/slides\.json/);
    const bad = structuredClone(presentation);
    bad.slides[1]!.chapter = 42;
    await expect(loadPresentation(fetcher({ ...good, 'slides.json': respond(bad) }))).rejects.toThrow(/unknown chapter/i);
    await expect(loadPresentation(fetcher({ ...good, 'ja.json': respond(null, false) }))).rejects.toThrow(/ja\.json/);
    const unsafe = { slides: { 'lfo-lfo': { track: { youtubeUrl: 'javascript:alert(1)' } } } };
    await expect(loadPresentation(fetcher({ ...good, 'ja.json': respond(unsafe) }))).rejects.toThrow(/invalid track link/);
  });
});
