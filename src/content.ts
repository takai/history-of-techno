import { localize, type Locale, type Translation } from './i18n.ts';
import type { Figure, GeoData, Presentation, Source, SourceFile } from './types.ts';
import { isHttpUrl, isImageUrl, isYouTubeUrl } from './url.ts';

export interface Content { locale: Locale; presentation: Presentation; sources: Source[]; geo: GeoData | null }

/** Returns a description of every broken reference or unsafe URL in the content files. */
export function validate(presentation: Presentation, sourceFile: SourceFile): string[] {
  const errors: string[] = [];
  const { slides, styles, places, chapters } = presentation;
  const chapterIds = new Set(chapters.map((c) => c.id));
  const sourceIds = new Set(sourceFile.sources.map((s) => s.id));
  const styleIds = new Set(styles.map((s) => s.id));
  const tracks = slides.filter((s) => s.type === 'track');
  const trackIds = new Set(tracks.map((s) => s.id));
  const chartedIds = new Set(tracks.filter((s) => s.chart).map((s) => s.id));
  const seen = new Set<string>();

  const check = (ok: boolean, message: string) => { if (!ok) errors.push(message); };
  const checkSources = (owner: string, ids: string[]) => ids.forEach((id) => check(sourceIds.has(id), `${owner}: unknown source "${id}"`));
  const checkPlace = (owner: string, id: string) => check(id in places, `${owner}: unknown place "${id}"`);
  const checkTrack = (owner: string, id: string) => check(trackIds.has(id), `${owner}: unknown track slide "${id}"`);
  const checkLink = (owner: string, url: string | null) => check(url === null || isYouTubeUrl(url), `${owner}: invalid track link "${url}"`);
  const checkFigure = (owner: string, figure?: Figure) => {
    if (figure?.kind === 'map') [...figure.places, ...figure.connections.flat()].forEach((id) => checkPlace(owner, id));
  };

  for (const source of sourceFile.sources) check(source.url === null || isHttpUrl(source.url), `source ${source.id}: invalid URL "${source.url}"`);
  for (const style of styles) checkTrack(`style ${style.id}`, style.slideId);

  for (const slide of slides) {
    check(!seen.has(slide.id), `duplicate slide id "${slide.id}"`);
    seen.add(slide.id);
    check(chapterIds.has(slide.chapter), `${slide.id}: unknown chapter ${slide.chapter}`);
    if ('sourceIds' in slide) checkSources(slide.id, slide.sourceIds);
    if ('figure' in slide) checkFigure(slide.id, slide.figure);
    if (slide.type === 'track') {
      checkPlace(slide.id, slide.location.placeId);
      checkLink(slide.id, slide.track.youtubeUrl);
      check(slide.track.artwork === null || isImageUrl(slide.track.artwork), `${slide.id}: invalid artwork URL "${slide.track.artwork}"`);
      const date = slide.track.releaseDate;
      check(date === undefined || (/^\d{4}-(0[1-9]|1[0-2])(-\d{2})?$/.test(date) && Number(date.slice(0, 4)) === slide.track.releaseYear), `${slide.id}: invalid release date "${date}"`);
      if (slide.chart) {
        check(Number.isInteger(slide.chart.peak) && slide.chart.peak > 0, `${slide.id}: invalid chart position ${slide.chart.peak}`);
        check((slide.chart.year ?? slide.year) >= slide.year, `${slide.id}: the chart year precedes the release`);
        slide.chart.sourceIds.forEach((id) => check(slide.sourceIds.includes(id), `${slide.id}: chart source "${id}" is not listed on the slide`));
      }
    } else if (slide.type === 'comparison') {
      for (const item of slide.items) {
        if ('slideId' in item) checkTrack(slide.id, item.slideId);
        else checkLink(slide.id, item.youtubeUrl);
      }
    } else if (slide.type === 'timeline') {
      slide.styles.forEach((id) => check(styleIds.has(id), `${slide.id}: unknown style "${id}"`));
      slide.chartPeaks?.forEach((id) => check(chartedIds.has(id), `${slide.id}: no chart result for "${id}"`));
    } else if (slide.type === 'milestones') {
      slide.others.forEach((item) => check(slides.some((s) => s.id === item.slideId), `${slide.id}: unknown slide "${item.slideId}"`));
    } else if (slide.type === 'references') {
      slide.groups.forEach((group) => checkSources(slide.id, group.sourceIds));
    }
  }
  return errors;
}

type Fetcher = (url: string) => Promise<Response>;

async function fetchJson<T>(fetcher: Fetcher, name: string): Promise<T> {
  const response = await fetcher(`./data/${name}`);
  if (!response.ok) throw new Error(`Could not load ${name} (HTTP ${response.status}).`);
  return (await response.json()) as T;
}

export async function loadPresentation(fetcher: Fetcher = (url) => fetch(url)): Promise<Record<Locale, Content>> {
  const [presentation, sourceFile, japanese, geo] = await Promise.all([
    fetchJson<Presentation>(fetcher, 'slides.json'),
    fetchJson<SourceFile>(fetcher, 'sources.json'),
    fetchJson<Translation>(fetcher, 'ja.json'),
    // Maps are supplementary: the presentation must work without them.
    fetchJson<GeoData>(fetcher, 'geo.json').catch(() => null),
  ]);
  const en: Content = { locale: 'en', presentation, sources: sourceFile.sources, geo };
  const errors = validate(presentation, sourceFile);
  if (errors.length > 0) throw new Error(`The presentation data is invalid: ${errors.join('; ')}`);
  const ja = localize(en, japanese, 'ja');
  const translationErrors = validate(ja.presentation, { ...sourceFile, sources: ja.sources });
  if (translationErrors.length > 0) throw new Error(`The Japanese translation is invalid: ${translationErrors.join('; ')}`);
  return { ja, en };
}
