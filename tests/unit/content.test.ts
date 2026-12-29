import { describe, expect, it } from 'vitest';
import { validate } from '../../src/content.ts';
import { slideYears } from '../../src/timeline.ts';
import { isYouTubeUrl } from '../../src/url.ts';
import type { ComparisonSlide, TrackSlide } from '../../src/types.ts';
import { presentation, sourceFile } from './fixtures.ts';

const { slides } = presentation;
const tracks = slides.filter((s): s is TrackSlide => s.type === 'track');
const comparisons = slides.filter((s): s is ComparisonSlide => s.type === 'comparison');

describe('narration', () => {
  it('explains every track', () => {
    for (const t of tracks) expect(t.narration.join(''), t.id).not.toBe('');
  });

  it('shows no production directions', () => {
    expect(JSON.stringify(slides)).not.toMatch(/\*\*|Visuals:|Editorial note|Editorial verification|Commercial evidence|Visual direction|\[S\d|This documentary/);
  });
});

describe('works', () => {
  const main = tracks.filter((t) => !t.comparison);
  it('has 51 main tracks, numbered by position', () => {
    expect(main).toHaveLength(51);
    expect(main.map((t) => t.trackNumber)).toEqual(main.map((_, i) => i + 1));
  });

  it('gives 16 tracks a chart result, never earlier than the original release', () => {
    const charted = main.filter((t) => t.chart);
    expect(charted).toHaveLength(16);
    for (const t of charted) {
      expect(t.track.releaseYear, t.id).toBe(t.year);
      expect(t.chart!.year, t.id).toBeGreaterThanOrEqual(t.year);
    }
  });

  it('includes the four comparison tracks', () => {
    const names = [
      ...comparisons.flatMap((c) => c.items).flatMap((i) => ('artist' in i ? [i.artist] : [])),
      ...tracks.filter((t) => t.comparison).map((t) => t.track.artist),
    ];
    expect(names).toEqual(['Parliament', 'Kraftwerk', 'Yellow Magic Orchestra', 'Phuture']);
  });

  it('links every track', () => expect(tracks.filter((t) => !t.track.youtubeUrl).map((t) => t.id)).toEqual([]));

  it('gives every track link a valid URL and a provenance note', () => {
    const links = [...tracks.map((t) => t.track), ...comparisons.flatMap((c) => c.items).flatMap((i) => ('artist' in i ? [i] : []))].filter((l) => l.youtubeUrl);
    for (const l of links) {
      expect(isYouTubeUrl(l.youtubeUrl!), l.title).toBe(true);
      expect(l.linkNote, l.title).toBeTruthy();
    }
    expect(new Set(links.map((l) => l.youtubeUrl)).size).toBe(links.length);
  });
});

describe('chronology', () => {
  const main = tracks.filter((t) => !t.comparison);
  /** Compares dates at the precision both have, so a year alone never contradicts a month. */
  const precedes = (a: string, b: string) => {
    const length = Math.min(a.length, b.length);
    return a.slice(0, length) < b.slice(0, length);
  };

  it('orders all main tracks by original release year', () => {
    const years = main.map((t) => t.track.releaseYear);
    expect(years).toEqual([...years].sort((a, b) => a - b));
    for (const t of main) expect(t.year, t.id).toBe(t.track.releaseYear);
  });

  it('orders tracks of the same year by release date where it is known', () => {
    for (const year of new Set(main.map((t) => t.year))) {
      const dated = main.filter((t) => t.year === year && t.track.releaseDate);
      dated.slice(1).forEach((t, i) => expect(precedes(t.track.releaseDate!, dated[i]!.track.releaseDate!), `${t.id} after ${dated[i]!.id}`).toBe(false));
    }
  });

  it('never goes back in time between dated slides, apart from the influences on Detroit', () => {
    const dated = slides.filter((s) => s.id !== 'influences').flatMap((s) => (slideYears(s) ? [{ id: s.id, year: slideYears(s)![0] }] : []));
    dated.slice(1).forEach((s, i) => expect(s.year, `${s.id} after ${dated[i]!.id}`).toBeGreaterThanOrEqual(dated[i]!.year));
  });

  it('gives the chapters consecutive periods that contain their slides', () => {
    const chapters = slides.filter((s) => s.type === 'chapter');
    expect(chapters).toHaveLength(6);
    chapters.slice(1).forEach((c, i) => expect(c.years[0], c.id).toBeGreaterThanOrEqual(chapters[i]!.years[1]));
    for (const c of chapters) {
      expect(c.period).toBe(c.years.join('–'));
      expect(presentation.chapters.find((x) => x.id === c.chapter)).toMatchObject({ title: c.heading, period: c.period });
      for (const s of slides.filter((x) => x.chapter === c.chapter && x.id !== 'influences')) {
        const years = slideYears(s);
        if (years) expect(years[0] >= c.years[0] && years[1] <= c.years[1], s.id).toBe(true);
      }
    }
  });
});

describe('timelines', () => {
  it('shows French House as a related genre, not as techno', () => {
    const style = presentation.styles.find((x) => x.name === 'French House')!;
    expect(style).toMatchObject({ relation: 'related', regions: 'France', slideId: 'daft-punk-around-the-world' });
    expect(slides.find((x) => x.id === 'timeline-of-styles')).toMatchObject({ styles: expect.arrayContaining([style.id]) });
  });

  it('marks the British chart peaks beside the styles of 1988–1994', () => {
    const slide = slides.find((x) => x.id === 'styles-1988-1994')!;
    expect(slide.type === 'timeline' && slide.chartPeaks).toEqual(['808-state-pacific-state', 'orbital-chime', 'moby-go', 'the-prodigy-charly']);
    expect(slide.type === 'timeline' && slide.styles).toContain('bleep');
  });
});

describe('sources', () => {
  it('publishes citations only, without research status', () => {
    expect(Object.keys(sourceFile)).toEqual(['sources']);
    expect([...new Set(sourceFile.sources.flatMap((s) => Object.keys(s)))].sort()).toEqual(['id', 'name', 'type', 'url']);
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
    ['chart results without a listed source', (d) => { (d.presentation.slides.find((s) => s.id === 'moby-go') as TrackSlide).chart!.sourceIds = ['sicko']; }, /chart source/i],
    ['impossible chart positions', (d) => { (d.presentation.slides.find((s) => s.id === 'moby-go') as TrackSlide).chart!.peak = 0; }, /chart position/i],
    ['chart results that precede the release', (d) => { (d.presentation.slides.find((s) => s.id === 'moby-go') as TrackSlide).chart!.year = 1990; }, /chart year/i],
    ['release dates outside the release year', (d) => { (d.presentation.slides.find((s) => s.id === 'moby-go') as TrackSlide).track.releaseDate = '1992-03'; }, /release date/i],
    ['milestones without a slide', (d) => { for (const s of d.presentation.slides) if (s.type === 'milestones') s.others[0]!.slideId = 'nope'; }, /unknown slide/i],
    ['chart peaks of uncharted tracks', (d) => { for (const s of d.presentation.slides) if (s.type === 'timeline') s.chartPeaks = ['lfo-lfo']; }, /no chart result/i],
    ['unknown styles', (d) => { for (const s of d.presentation.slides) if (s.type === 'timeline') s.styles = ['nope']; }, /unknown style/i],
    ['broken style references', (d) => { d.presentation.styles[0]!.slideId = 'nope'; }, /unknown track slide/i],
  ])('rejects %s', (_name, mutate, message) => {
    const data = clone();
    mutate(data);
    expect(validate(data.presentation, data.sourceFile).join('\n')).toMatch(message);
  });
});
