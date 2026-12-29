import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_LOCALE, LOCALES, MESSAGES, initialLocale, localeUrl, localize } from '../../src/i18n.ts';
import { startPresentation } from '../../src/language.ts';
import { validate } from '../../src/content.ts';
import { renderSlide } from '../../src/render.ts';
import type { Slide } from '../../src/types.ts';
import { contents, japanese, presentation, sourceFile } from './fixtures.ts';

const ja = contents.ja.presentation;
const JAPANESE = /[\u3040-\u30ff\u4e00-\u9fff]/;
const text = (slide: Slide) => renderSlide(slide, contents.ja).textContent!;

describe('choosing the language', () => {
  it('defaults to Japanese', () => {
    expect(DEFAULT_LOCALE).toBe('ja');
    expect(initialLocale('', null)).toBe('ja');
  });
  it('prefers the address, then the saved choice, and ignores unknown values', () => {
    expect(initialLocale('?lang=en', 'ja')).toBe('en');
    expect(initialLocale('?lang=ja', 'en')).toBe('ja');
    expect(initialLocale('', 'en')).toBe('en');
    expect(initialLocale('?lang=xx', 'constructor')).toBe('ja');
  });
  it('writes only English to the address and keeps the slide and other parameters', () => {
    expect(localeUrl('http://localhost/a/?x=1#lfo-lfo', 'en')).toBe('http://localhost/a/?x=1&lang=en#lfo-lfo');
    expect(localeUrl('http://localhost/a/?x=1&lang=en#lfo-lfo', 'ja')).toBe('http://localhost/a/?x=1#lfo-lfo');
  });
});

describe('localize', () => {
  it('changes text only, never structure, numbers or missing entries', () => {
    const base = { ...contents.en, presentation: structuredClone(presentation) };
    const result = localize(base, { slides: { 'lfo-lfo': { heading: '見出し', year: 1800, track: null, extra: 'x' }, nowhere: { heading: 'x' } } }, 'ja');
    const before = presentation.slides.find((s) => s.id === 'lfo-lfo')!;
    // Shared terms are absent here too, so every other string falls back to English.
    expect(result.presentation.slides.find((s) => s.id === 'lfo-lfo')).toEqual({ ...before, heading: '見出し' });
    expect(result.presentation.slides).toHaveLength(presentation.slides.length);
    expect(base.presentation).toEqual(presentation);
  });
});

describe('Japanese translation', () => {
  it('leaves the content valid', () => expect(validate(ja, sourceFile)).toEqual([]));

  it('refers only to existing entries', () => {
    const ids = { chapters: presentation.chapters.map((c) => String(c.id)), styles: presentation.styles.map((s) => s.id), slides: presentation.slides.map((s) => s.id) };
    for (const [group, known] of Object.entries(ids)) expect(Object.keys(japanese[group as keyof typeof ids]!).filter((id) => !known.includes(id))).toEqual([]);
  });

  it('covers every text, entry by entry', () => {
    // Text that is identical in both languages by design: identifiers, names, and data formatted elsewhere.
    const shared = new Set(['id', 'type', 'kind', 'slideId', 'sourceIds', 'styles', 'chartPeaks', 'places', 'connections', 'placeId', 'youtubeUrl', 'artwork', 'releaseDate', 'genre', 'artist', 'title', 'label', 'example', 'relation', 'url', 'name']);
    const viaTerms = new Set(['regions', 'location', 'country']);
    const missing: string[] = [];
    const walk = (base: unknown, patch: any, path: string) => {
      if (typeof base === 'string') { if (typeof patch !== 'string' || !patch) missing.push(path); }
      else if (Array.isArray(base)) {
        if (Array.isArray(patch) && patch.length !== base.length) missing.push(`${path}: ${patch.length} of ${base.length} entries`);
        base.forEach((v, i) => walk(v, patch?.[i], `${path}[${i}]`));
      } else if (base && typeof base === 'object') {
        // The reverse direction catches misspelt keys.
        for (const key of Object.keys(patch ?? {})) if (!(key in base)) missing.push(`${path}: unexpected "${key}"`);
        for (const [k, v] of Object.entries(base)) if (!shared.has(k) && !viaTerms.has(k)) walk(v, patch?.[k], `${path}.${k}`);
      }
    };
    for (const slide of presentation.slides) walk(slide, japanese.slides![slide.id], slide.id);
    // Award kinds and fact labels share a key with identifiers, so they are checked by script instead.
    for (const slide of ja.slides) if (slide.type === 'milestones') for (const o of slide.others) expect(o.kind).toMatch(JAPANESE);
    for (const style of ja.styles) expect(style.period + style.regions).toMatch(JAPANESE);
    for (const chapter of ja.chapters) expect(chapter.label && chapter.title).toMatch(JAPANESE);
    expect(missing).toEqual([]);
  });

  it('links "Firecracker" to a different upload in each language and shares every other link', () => {
    const links = (slides: Slide[]) => slides.flatMap((s) => {
      if (s.type === 'track') return [[s.track.title, s.track.youtubeUrl]];
      return s.type === 'comparison' ? s.items.flatMap((i) => ('artist' in i ? [[i.title, i.youtubeUrl]] : [])) : [];
    });
    const english = links(presentation.slides);
    const differing = links(ja.slides).flatMap(([title, url], i) => (url === english[i]![1] ? [] : [[title, english[i]![1], url]]));
    expect(differing).toEqual([['Firecracker', 'https://www.youtube.com/watch?v=5d0_mM_nRhs', 'https://www.youtube.com/watch?v=yeV_YYcck8k']]);
    const player = renderSlide(ja.slides.find((s) => s.id === 'influences')!, contents.ja).querySelector('iframe[src$="/yeV_YYcck8k"]');
    expect(player).not.toBeNull();
  });

  it('has a Japanese term for every place and chart', () => {
    const used = new Set(presentation.slides.flatMap((s) => [
      ...(s.type === 'chapter' ? s.regions : []),
      ...(s.type === 'track' ? [s.location.city, s.location.country, s.chart?.country, s.chart?.name] : []),
    ]).concat(Object.values(presentation.places).map((p) => p.name)));
    expect([...used].filter((term) => term && !Object.hasOwn(japanese.terms!, term))).toEqual([]);
  });

  it('is written in Japanese and keeps the years and titles of each paragraph', () => {
    const years = (t: string) => [...new Set(t.match(/\b(?:19|20)\d\d|(?:19|20)\d\d/g) ?? [])].sort();
    const titles = (t: string) => [...t.matchAll(/“([^”]+)”|"([^"]+)"|\*([^*]+)\*/g)].map((m) => (m[1] ?? m[2] ?? m[3])!.replace(/[,.]$/, ''));
    const problems: string[] = [];
    presentation.slides.forEach((en, i) => {
      const other = ja.slides[i]!;
      if (!('narration' in en) || !('narration' in other)) return;
      en.narration.forEach((p, n) => {
        const q = other.narration[n]!;
        if (!JAPANESE.test(q)) problems.push(`${en.id}[${n}]: not Japanese`);
        if (years(p).join() !== years(q).join()) problems.push(`${en.id}[${n}]: years ${years(p)} / ${years(q)}`);
        for (const title of titles(p)) if (!q.includes(title)) problems.push(`${en.id}[${n}]: "${title}" is missing`);
      });
    });
    expect(problems).toEqual([]);
  });

  it('has a message for every English message', () => expect(Object.keys(MESSAGES.ja).sort()).toEqual(Object.keys(MESSAGES.en).sort()));

  it('formats dates, places, charts and controls in Japanese', () => {
    const slide = (id: string) => ja.slides.find((s) => s.id === id)!;
    expect(text(slide('moby-go'))).toContain('Instinct、1991年3月。英国盤はOuter Rhythm');
    expect(text(slide('moby-go'))).toContain('アメリカ・ニューヨーク');
    expect(renderSlide(slide('u96-das-boot'), contents.ja).querySelector('.chart')!.textContent).toBe('チャート成績：ドイツ、全国シングルチャート、1992年、最高1位、1位を13週維持。');
    expect(text(slide('lfo-lfo'))).toContain('YouTubeで曲を開く');
    expect(text(slide('commercial-milestones'))).toContain('全国シングルチャート（ドイツ）');
    const fallback = renderSlide(slide('chapter-1'), { ...contents.ja, geo: null });
    expect(fallback.querySelector('.map-fallback')!.textContent).toBe('デトロイト、ベルヴィル、シカゴ');
  });

  it('starts each link name with its visible text', () => {
    for (const slide of ja.slides) for (const link of renderSlide(slide, contents.ja).querySelectorAll('a[aria-label]'))
      expect(link.getAttribute('aria-label')!.startsWith(link.textContent!)).toBe(true);
  });
});

describe('language switcher', () => {
  let root: HTMLElement;
  let stop: () => void;
  const switcher = () => root.querySelector<HTMLButtonElement>('.language')!;
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState(null, '', '/');
    document.head.innerHTML = '<meta name="description" content="">';
    document.body.innerHTML = '<div id="app"></div>';
    root = document.querySelector('#app')!;
    stop = startPresentation(root, contents);
  });
  afterEach(() => { stop(); vi.restoreAllMocks(); });

  it('starts in Japanese', () => {
    expect(document.documentElement.lang).toBe('ja');
    expect(document.title).toBe('テクノの世界史');
    expect(root.querySelector('h1')!.textContent).toBe('テクノの世界史');
    expect(document.querySelector('meta[name="description"]')!.getAttribute('content')).toMatch(JAPANESE);
  });

  it('offers the other language by name, next to the translation icon', () => {
    expect(switcher().querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
    expect(switcher().textContent).toBe('English');
    expect(switcher().getAttribute('aria-label')).toMatch(/^English/);
    expect(switcher().querySelector('span')!.lang).toBe('en');
  });

  it('switches both ways on the same slide, keeping focus and remembering the choice', () => {
    window.location.hash = '#mercury-prize-1997';
    window.dispatchEvent(new Event('hashchange'));
    switcher().focus();
    switcher().click();
    expect(document.documentElement.lang).toBe('en');
    expect(window.location.hash).toBe('#mercury-prize-1997');
    expect(window.location.search).toBe('?lang=en');
    expect(localStorage.getItem('lang')).toBe('en');
    expect(root.querySelector('.narration')!.textContent).toContain('the Bristol group');
    expect(document.activeElement).toBe(switcher());
    expect(switcher().textContent).toBe('日本語');
    switcher().click();
    expect(root.querySelector('.narration')!.textContent).toContain('ブリストルのグループ');
    expect(window.location.search).toBe('');
    expect(localStorage.getItem('lang')).toBe('ja');
  });

  it('handles each key once after switching', () => {
    switcher().click();
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    expect(root.querySelector('.count')!.textContent).toBe(`2 / ${ja.slides.length}`);
  });

  it('works when the browser blocks storage', () => {
    stop();
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    stop = startPresentation(root, contents);
    switcher().click();
    expect(document.documentElement.lang).toBe('en');
  });
});

it('supports exactly Japanese and English', () => expect(LOCALES).toEqual(['ja', 'en']));
