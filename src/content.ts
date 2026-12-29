import type { Figure, GeoData, Presentation, Source, SourceFile } from './types.ts';
import { isHttpUrl, isImageUrl, isYouTubeUrl } from './url.ts';

export interface Content { presentation: Presentation; sources: Source[]; geo: GeoData | null }

/** Returns a description of every broken reference or unsafe URL in the content files. */
export function validate(presentation: Presentation, sourceFile: SourceFile): string[] {
  const errors: string[] = [];
  const { slides, styles, places, chapters } = presentation;
  const chapterIds = new Set(chapters.map((c) => c.id));
  const sourceIds = new Set(sourceFile.sources.map((s) => s.id));
  const styleIds = new Set(styles.map((s) => s.id));
  const trackIds = new Set(slides.filter((s) => s.type === 'track').map((s) => s.id));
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
    } else if (slide.type === 'comparison') {
      for (const item of slide.items) {
        if ('slideId' in item) checkTrack(slide.id, item.slideId);
        else checkLink(slide.id, item.youtubeUrl);
      }
    } else if (slide.type === 'timeline') {
      slide.styles.forEach((id) => check(styleIds.has(id), `${slide.id}: unknown style "${id}"`));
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

export async function loadPresentation(fetcher: Fetcher = (url) => fetch(url)): Promise<Content> {
  const [presentation, sourceFile, geo] = await Promise.all([
    fetchJson<Presentation>(fetcher, 'slides.json'),
    fetchJson<SourceFile>(fetcher, 'sources.json'),
    // Maps are supplementary: the presentation must work without them.
    fetchJson<GeoData>(fetcher, 'geo.json').catch(() => null),
  ]);
  const errors = validate(presentation, sourceFile);
  if (errors.length > 0) throw new Error(`The presentation data is invalid: ${errors.join('; ')}`);
  return { presentation, sources: sourceFile.sources, geo };
}
