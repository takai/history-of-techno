import { describe, expect, it } from 'vitest';
import { displayedSentence, parseScript, splitSentences } from '../../tools/script-parser.ts';
import { buildMapping } from '../../tools/mapping.ts';
import { validate } from '../../src/content.ts';
import { isYouTubeUrl } from '../../src/url.ts';
import type { ComparisonSlide, TrackSlide } from '../../src/types.ts';
import { mapping, presentation, script, sourceFile } from './fixtures.ts';

const { slides } = presentation;
const tracks = slides.filter((s): s is TrackSlide => s.type === 'track');
const comparisons = slides.filter((s): s is ComparisonSlide => s.type === 'comparison');
const narrationOf = (s: (typeof slides)[number]) => ('narration' in s ? s.narration.join(' ') : '');

describe('source script coverage', () => {
  const sections = parseScript(script);

  it('finds the opening, closing and all 23 numbered sections', () => {
    expect(sections).toHaveLength(25);
    expect(sections.every((s) => s.paragraphs.length > 0)).toBe(true);
  });

  for (const section of parseScript(script)) {
    it(`shows every sentence of ${section.id} on a slide mapped to that section`, () => {
      const mapped = slides.filter((s) => 'scriptRefs' in s && s.scriptRefs.includes(section.id));
      const text = mapped.map(narrationOf).join(' ');
      const missing = section.paragraphs.flatMap(splitSentences).map(displayedSentence).filter((x) => !text.includes(x));
      expect(missing).toEqual([]);
    });
  }

  it('does not add narration that is absent from the script', () => {
    const known = new Set(sections.flatMap((s) => s.paragraphs).flatMap(splitSentences).map(displayedSentence));
    const added = slides.flatMap((s) => ('narration' in s ? s.narration : [])).flatMap(splitSentences).filter((x) => !known.has(x));
    expect(added).toEqual([]);
  });

  it('has an up-to-date mapping document (run `npm run mapping`)', () => {
    expect(mapping).toBe(buildMapping(script, presentation));
  });

  it('shows no production directions', () => {
    expect(JSON.stringify(slides)).not.toMatch(/\*\*|Visuals:|Editorial note|This documentary/);
  });
});

describe('works', () => {
  it('matches the 36 main tracks in the script, in order', () => {
    const expected = [...script.matchAll(/^\*\*Track (\d+) \| (\d{4}) — (.+)\*\*$/gm)].map((m) => `${Number(m[1])} ${m[2]} ${m[3]}`);
    const actual = tracks.filter((t) => !t.comparison).map((t) => `${t.trackNumber} ${t.year} ${t.track.artist} — ${t.track.title}`);
    expect(expected).toHaveLength(36);
    expect(actual).toEqual(expected);
  });

  it('includes the four comparison tracks', () => {
    const names = [
      ...comparisons.flatMap((c) => c.items).flatMap((i) => ('artist' in i ? [i.artist] : [])),
      ...tracks.filter((t) => t.comparison).map((t) => t.track.artist),
    ];
    expect(names).toEqual(['Parliament', 'Kraftwerk', 'Yellow Magic Orchestra', 'Phuture']);
  });

  it('states why a track has no link', () => {
    for (const t of tracks.filter((x) => !x.track.youtubeUrl)) expect(t.unverified.length, t.id).toBeGreaterThan(0);
  });

  it('gives every track link a valid URL and a provenance note', () => {
    const links = [...tracks.map((t) => t.track), ...comparisons.flatMap((c) => c.items).flatMap((i) => ('artist' in i ? [i] : []))].filter((l) => l.youtubeUrl);
    for (const l of links) {
      expect(isYouTubeUrl(l.youtubeUrl!), l.title).toBe(true);
      expect(l.linkNote, l.title).toBeTruthy();
    }
    expect(new Set(links.map((l) => l.youtubeUrl)).size).toBe(links.length);
  });
});

describe('sources', () => {
  it('carries every URL listed in the script', () => {
    const urls = new Set(sourceFile.sources.map((s) => s.url));
    const listed = [...script.matchAll(/\]\((https?:\/\/[^)]+)\)/g)].map((m) => m[1]!);
    expect(listed.filter((u) => !urls.has(u))).toEqual([]);
  });

  it('lists every source on a references slide', () => {
    const shown = slides.flatMap((s) => (s.type === 'references' ? s.groups.flatMap((g) => g.sourceIds) : []));
    expect([...shown].sort()).toEqual(sourceFile.sources.map((s) => s.id).sort());
  });
});

describe('validate', () => {
  const clone = () => structuredClone({ presentation, sourceFile });
  it('accepts the shipped data', () => expect(validate(presentation, sourceFile)).toEqual([]));

  it.each<[string, (d: ReturnType<typeof clone>) => void, RegExp]>([
    ['duplicate slide ids', (d) => { d.presentation.slides[1]!.id = d.presentation.slides[0]!.id; }, /duplicate slide id/i],
    ['unknown chapters', (d) => { d.presentation.slides[1]!.chapter = 42; }, /unknown chapter/i],
    ['unknown sources', (d) => { (d.presentation.slides[1] as { sourceIds: string[] }).sourceIds = ['nope']; }, /unknown source/i],
    ['unsafe source URLs', (d) => { d.sourceFile.sources.find((s) => s.url)!.url = 'javascript:alert(1)'; }, /URL/],
    ['non-YouTube track links', (d) => { (d.presentation.slides.find((s) => s.type === 'track') as TrackSlide).track.youtubeUrl = 'https://example.com/'; }, /track link/i],
    ['unsafe artwork', (d) => { (d.presentation.slides.find((s) => s.type === 'track') as TrackSlide).track.artwork = 'data:image/svg+xml,x'; }, /artwork/i],
    ['unknown places', (d) => { (d.presentation.slides.find((s) => s.type === 'track') as TrackSlide).location.placeId = 'atlantis'; }, /unknown place/i],
    ['unknown figure places', (d) => { const s = d.presentation.slides.find((x) => x.type === 'chapter')!; if (s.type === 'chapter' && s.figure.kind === 'map') s.figure.places = ['atlantis']; }, /unknown place/i],
    ['broken comparison references', (d) => { (d.presentation.slides.find((s) => s.type === 'comparison') as ComparisonSlide).items = [{ slideId: 'nope', role: '', characteristic: '' }]; }, /unknown track slide/i],
    ['unknown styles', (d) => { for (const s of d.presentation.slides) if (s.type === 'timeline') s.styles = ['nope']; }, /unknown style/i],
    ['broken style references', (d) => { d.presentation.styles[0]!.slideId = 'nope'; }, /unknown track slide/i],
  ])('rejects %s', (_name, mutate, message) => {
    const data = clone();
    mutate(data);
    expect(validate(data.presentation, data.sourceFile).join('\n')).toMatch(message);
  });
});
