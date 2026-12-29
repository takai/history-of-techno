import type { Content } from './content.ts';
import { h, inline } from './dom.ts';
import { renderMap } from './map.ts';
import { embedUrl } from './url.ts';
import type {
  ChapterSlide, ChartResult, ComparisonSlide, ComparisonWork, Figure, HistorySlide, MilestonesSlide, ReferencesSlide, Slide, Style, TimelineSlide, TitleSlide, Track, TrackLink, TrackSlide,
} from './types.ts';

export type RenderContext = Content;

const RELATION_LABEL: Record<Style['relation'], string | null> = {
  techno: null,
  related: 'Related genre',
  divergent: 'Related, divergent genre',
  intersection: 'Intersection of genres',
};

const paragraphs = (texts: readonly string[]) => texts.map((text) => h('p', {}, ...inline(text)));
const narration = (texts: readonly string[]) => h('div', { class: 'narration' }, ...paragraphs(texts));
const kicker = (text: string) => h('p', { class: 'kicker' }, text);

function spread(className: string, aside: Node[], main: Node[]): HTMLElement {
  return h('article', { class: `slide spread ${className}` }, h('div', { class: 'aside' }, ...aside), h('div', { class: 'main' }, ...main));
}

function trackLink({ youtubeUrl, linkNote }: TrackLink, name: string): HTMLElement {
  const control = youtubeUrl
    ? h('a', { class: 'track-link', href: youtubeUrl, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `Open track on YouTube: ${name} (new tab)` }, 'Open track on YouTube')
    : h('button', { class: 'track-link', type: 'button', disabled: true }, 'Track link unverified');
  const player = youtubeUrl && h('iframe', {
    class: 'player', src: embedUrl(youtubeUrl), title: `YouTube player: ${name}`,
    allow: 'encrypted-media; fullscreen; picture-in-picture', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin',
  });
  return h('div', { class: 'track-access' }, player, control, youtubeUrl && linkNote && h('p', { class: 'note' }, linkNote));
}

function notes(heading: string, texts: readonly string[], className = ''): HTMLElement | null {
  if (texts.length === 0) return null;
  return h('section', { class: `notes ${className}` }, h('h2', {}, heading), ...paragraphs(texts));
}

function sourceEntry(id: string, { sources }: RenderContext, detailed = false): HTMLElement {
  const source = sources.find((entry) => entry.id === id)!;
  const linked = source.url && source.linkCheck !== 'not-found';
  const remarks = [
    source.status === 'candidate' && (detailed ? 'Candidate for further verification: relevant pages not yet checked.' : 'Not yet checked'),
    source.linkCheck === 'not-found' && 'Page no longer available.',
    detailed && source.linkCheck === 'blocked' && 'The link could not be checked automatically.',
    detailed && source.note,
  ].filter(Boolean).join(' ');
  return h('li', {},
    linked ? h('a', { href: source.url!, target: '_blank', rel: 'noopener noreferrer' }, source.name) : h('span', {}, source.name),
    remarks && h('span', { class: 'note' }, ` ${detailed ? remarks : `(${remarks.replace(/\.$/, '')})`}`));
}

function sourceList(ids: readonly string[], context: RenderContext): HTMLElement {
  return h('section', { class: 'notes sources' }, h('h2', {}, 'Sources'), h('ul', {}, ...ids.map((id) => sourceEntry(id, context))));
}

function renderFigure(figure: Figure | undefined, { presentation, geo }: RenderContext): Node[] {
  if (!figure) return [];
  if (figure.kind === 'map') return [renderMap(figure, presentation.places, geo)];
  return [h('dl', { class: 'facts' }, ...figure.items.map((item) =>
    h('div', {}, h('dt', {}, item.label), h('dd', {}, item.value, item.note && h('span', { class: 'note' }, item.note)))))];
}

function titleSlide(slide: TitleSlide): HTMLElement {
  return h('article', { class: 'slide title-slide' },
    h('h1', {}, slide.heading), h('p', { class: 'subtitle' }, slide.subtitle), h('p', { class: 'period' }, slide.period),
    h('button', { type: 'button', class: 'start', 'data-action': 'next' }, 'Start'));
}

function chapterSlide(slide: ChapterSlide, context: RenderContext): HTMLElement {
  const label = context.presentation.chapters.find((chapter) => chapter.id === slide.chapter)!.label;
  return h('article', { class: 'slide chapter-slide' },
    h('div', { class: 'chapter-text' }, kicker(label), h('p', { class: 'chapter-period' }, slide.period), h('h1', {}, slide.heading), h('p', { class: 'regions' }, slide.regions.join(', '))),
    ...renderFigure(slide.figure, context));
}

function historySlide(slide: HistorySlide, context: RenderContext): HTMLElement {
  return spread('history-slide',
    [...(slide.place ? [kicker(slide.place)] : []), h('h1', {}, slide.heading), ...renderFigure(slide.figure, context)],
    [narration(slide.narration), sourceList(slide.sourceIds, context)]);
}

/** Neutral stand-in for record artwork: the release year and a locator map of the scene. */
function sleeve(slide: TrackSlide, { presentation, geo }: RenderContext): HTMLElement {
  return h('div', { class: 'sleeve' },
    renderMap({ kind: 'map', places: [slide.location.placeId], connections: [] }, presentation.places, geo, { locator: true }));
}

/** Artwork if supplied. Otherwise the player serves as the visual, or a map if there is no player. */
function trackVisual(slide: TrackSlide, context: RenderContext): HTMLElement | null {
  if (!slide.track.artwork) return slide.track.youtubeUrl ? null : sleeve(slide, context);
  const image = h('img', { class: 'artwork', src: slide.track.artwork, alt: `Artwork for ${slide.track.title} by ${slide.track.artist}` });
  image.addEventListener('error', () => image.replaceWith(sleeve(slide, context)));
  return image;
}

type ChartedSlide = TrackSlide & { chart: ChartResult };
const isCharted = (slide: Slide): slide is ChartedSlide => slide.type === 'track' && slide.chart !== undefined;
const weeks = ({ weeksOnChart, weeksAtNumberOne }: ChartResult) =>
  [weeksAtNumberOne && `${weeksAtNumberOne} weeks at No. 1`, weeksOnChart && `${weeksOnChart} weeks on the chart`].filter(Boolean).join(', ');

function chartLine(chart: ChartResult): HTMLElement {
  const result = [`No. ${chart.peak}`, chart.name, chart.country, chart.year, weeks(chart)].filter(Boolean).join(', ');
  return h('p', { class: 'chart note' }, [`Chart result: ${result}.`, chart.note].filter(Boolean).join(' '));
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const released = ({ releaseDate, releaseYear }: Track) => [releaseDate && MONTHS[Number(releaseDate.slice(5, 7)) - 1], releaseYear].filter(Boolean).join(' ');

function trackSlide(slide: TrackSlide, context: RenderContext): HTMLElement {
  const { track, location } = slide;
  const place = [location.city, location.country].filter(Boolean).join(', ');
  const label = [`${track.label}, ${released(track)}`, track.labelNote].filter(Boolean).join('. ');
  return spread('track-slide',
    [trackVisual(slide, context), trackLink(track, `${track.title} by ${track.artist}`)].filter((x) => x !== null),
    [
      h('header', { class: 'track-header' },
        h('p', { class: 'release' }, h('span', { class: 'year' }, String(slide.year)), h('span', { class: 'place-name' }, place)),
        h('h1', {}, h('span', { class: 'artist' }, track.artist), ' ', h('span', { class: 'track-title' }, track.title)),
        h('p', { class: 'label' }, label, track.edition && h('span', { class: 'note' }, track.edition)),
        h('p', { class: 'genre' }, slide.comparison && 'Comparison track: ', slide.heading),
        slide.chart && chartLine(slide.chart)),
      narration(slide.narration),
      ...[notes('Listen for', slide.listeningNotes), notes('Unverified', slide.unverified, 'unverified')].filter((x) => x !== null),
      sourceList(slide.sourceIds, context),
    ]);
}

function comparisonCard(item: ComparisonSlide['items'][number], context: RenderContext): HTMLElement {
  let work: Pick<ComparisonWork, 'artist' | 'title' | 'year'> & Partial<TrackLink>;
  let action: HTMLElement;
  if ('slideId' in item) {
    const target = context.presentation.slides.find((s): s is TrackSlide => s.id === item.slideId && s.type === 'track')!;
    work = { artist: target.track.artist, title: target.track.title, year: target.year };
    action = h('a', { class: 'slide-link', href: `#${target.id}`, 'aria-label': `Go to track slide: ${work.title} by ${work.artist}` }, 'Go to track slide');
  } else {
    work = item;
    action = trackLink(item, `${item.title} by ${item.artist}`);
  }
  return h('li', {},
    h('p', { class: 'release' }, h('span', { class: 'year' }, String(work.year))),
    h('h2', {}, h('span', { class: 'artist' }, work.artist), ' ', h('span', { class: 'track-title' }, work.title)),
    h('p', { class: 'genre' }, item.role), h('p', { class: 'characteristic' }, item.characteristic), action);
}

function comparisonSlide(slide: ComparisonSlide, context: RenderContext): HTMLElement {
  return h('article', { class: 'slide comparison-slide' },
    kicker('Comparison'), h('h1', {}, slide.heading),
    h('ul', { class: 'cards' }, ...slide.items.map((item) => comparisonCard(item, context))),
    narration(slide.narration), sourceList(slide.sourceIds, context));
}

function timelineSlide(slide: TimelineSlide, context: RenderContext): HTMLElement {
  const styles = slide.styles.map((id) => context.presentation.styles.find((style) => style.id === id)!);
  const peaks = (slide.chartPeaks ?? []).map((id) => context.presentation.slides.find((s) => s.id === id)!).filter(isCharted);
  const peakYears = peaks.flatMap(({ chart }) => chart.year ?? []);
  const start = Math.floor(Math.min(...styles.map((s) => s.from), ...peakYears) / 5) * 5;
  const end = Math.ceil(Math.max(...styles.map((s) => s.to), ...peakYears) / 5) * 5;
  const percent = (year: number) => ((year - start) / (end - start)) * 100;
  const step = end - start > 15 ? 10 : 5;
  const ticks: number[] = [];
  for (let year = Math.ceil(start / step) * step; year < end; year += step) ticks.push(year);
  const bar = (style: Style) => h('span', { class: `bar ${style.relation}`, style: `left:${percent(style.from)}%;width:${percent(style.to) - percent(style.from)}%` });

  const table = h('table', { class: 'styles' },
    h('thead', {}, h('tr', {},
      h('th', { scope: 'col' }, 'Style'), h('th', { scope: 'col' }, 'Period'),
      h('th', { scope: 'col', class: 'axis', 'aria-label': 'Period on a time axis' }, h('span', { class: 'track' }, ...ticks.map((year) => h('span', { class: 'tick', style: `left:${percent(year)}%` }, String(year))))),
      h('th', { scope: 'col' }, 'Main regions'), h('th', { scope: 'col' }, 'Example'))),
    h('tbody', {}, ...styles.map((style) => {
      const relation = RELATION_LABEL[style.relation];
      return h('tr', {},
        h('th', { scope: 'row' }, style.name, relation && h('span', { class: 'note' }, relation)),
        h('td', { class: 'period' }, style.period), h('td', { class: 'axis', 'aria-hidden': 'true' }, h('span', { class: 'track' }, bar(style))),
        h('td', { class: 'regions' }, style.regions), h('td', { class: 'example' }, h('a', { href: `#${style.slideId}` }, style.example)));
    })),
    peaks.length > 0 && h('tbody', { class: 'peaks' },
      h('tr', {}, h('th', { scope: 'rowgroup', colspan: 5 }, 'National chart peaks', h('span', { class: 'note' }, 'Commercial results, not style formation'))),
      ...peaks.map(({ id, chart, location, track }) => h('tr', {},
        h('th', { scope: 'row' }, track.artist),
        h('td', { class: 'period' }, [`No. ${chart.peak}`, chart.year].filter(Boolean).join(', '), h('span', { class: 'note' }, `${chart.name}, ${chart.country}`)),
        h('td', { class: 'axis', 'aria-hidden': 'true' }, h('span', { class: 'track' }, chart.year !== undefined && h('span', { class: 'peak', style: `left:${percent(chart.year)}%` }))),
        h('td', { class: 'regions' }, location.city ?? location.country),
        h('td', { class: 'example' }, h('a', { href: `#${id}` }, track.title))))));
  return h('article', { class: `slide timeline-slide${slide.figure ? ' with-figure' : ''}` },
    h('h1', {}, slide.heading),
    h('p', { class: 'caption' }, 'Years indicate approximate periods in which recognizable bodies of work emerged, not exact dates of invention. The order of the rows does not indicate descent.'),
    ...renderFigure(slide.figure, context), table, sourceList(slide.sourceIds, context));
}

function milestonesSlide(slide: MilestonesSlide, context: RenderContext): HTMLElement {
  const charts = new Map<string, ChartedSlide[]>();
  for (const entry of context.presentation.slides.filter(isCharted)) {
    const name = `${entry.chart.name}, ${entry.chart.country}`;
    charts.set(name, [...(charts.get(name) ?? []), entry]);
  }
  const table = ([name, entries]: [string, ChartedSlide[]]) => h('table', { class: 'milestones' },
    h('caption', {}, name),
    h('thead', {}, h('tr', {}, ...['Peak year', 'Work', 'First released', 'Peak'].map((label) => h('th', { scope: 'col' }, label)))),
    h('tbody', {}, ...entries.sort((a, b) => (a.chart.year ?? Infinity) - (b.chart.year ?? Infinity)).map(({ id, chart, track, heading }) => h('tr', {},
      h('td', {}, chart.year ? String(chart.year) : 'Year not confirmed'),
      h('th', { scope: 'row' }, h('a', { href: `#${id}`, 'aria-label': `${track.title} by ${track.artist}` }, track.title), h('span', { class: 'note' }, `${track.artist}. ${heading}`)),
      h('td', {}, String(track.releaseYear)),
      h('td', {}, `No. ${chart.peak}`, weeks(chart) && h('span', { class: 'note' }, weeks(chart)))))));
  const slideName = (id: string) => {
    const target = context.presentation.slides.find((s) => s.id === id)!;
    return target.type === 'track' ? `${target.track.title} by ${target.track.artist}` : target.heading;
  };
  const [first, ...rest] = [...charts].map(table);
  return h('article', { class: 'slide milestones-slide' },
    h('h1', {}, slide.heading),
    h('p', { class: 'caption' }, 'A chart position shows commercial reach in one country at one time. Positions in different countries, years, or charts do not share a scale, and they do not measure musical influence. Many of these works belong to genres related to techno.'),
    h('div', { class: 'milestone-groups' }, h('div', {}, first), h('div', {}, ...rest,
      h('section', { class: 'notes' }, h('h2', {}, 'Awards and album sales'), h('p', { class: 'note' }, 'These are not chart results.'),
        h('dl', {}, ...slide.others.map((item) => h('div', {}, h('dt', {}, `${item.kind}, ${item.year}`),
          h('dd', {}, ...inline(item.text), ' ', h('a', { href: `#${item.slideId}`, 'aria-label': `Go to slide: ${slideName(item.slideId)}` }, 'Go to slide')))))),
      sourceList(slide.sourceIds, context))));
}

function referencesSlide(slide: ReferencesSlide, context: RenderContext): HTMLElement {
  return h('article', { class: 'slide references-slide' }, h('h1', {}, slide.heading),
    h('div', { class: 'reference-groups' }, ...slide.groups.map((group) =>
      h('section', {}, h('h2', {}, group.heading), h('ul', {}, ...group.sourceIds.map((id) => sourceEntry(id, context, true)))))));
}

function verificationSlide(slide: Slide, { presentation }: RenderContext): HTMLElement {
  const open = presentation.slides.filter((s): s is TrackSlide => s.type === 'track' && s.unverified.length > 0);
  return h('article', { class: 'slide references-slide' }, h('h1', {}, slide.heading),
    h('p', { class: 'caption' }, 'The following points could not be confirmed. They do not affect the historical explanation on the slides concerned.'),
    h('dl', { class: 'open-items' }, ...open.map((s) => h('div', {},
      h('dt', {}, h('a', { href: `#${s.id}` }, `${s.track.artist}, ${s.track.title}`)), ...s.unverified.map((text) => h('dd', {}, text))))));
}

export function renderSlide(slide: Slide, context: RenderContext): HTMLElement {
  switch (slide.type) {
    case 'title': return titleSlide(slide);
    case 'chapter': return chapterSlide(slide, context);
    case 'history': return historySlide(slide, context);
    case 'track': return trackSlide(slide, context);
    case 'comparison': return comparisonSlide(slide, context);
    case 'timeline': return timelineSlide(slide, context);
    case 'milestones': return milestonesSlide(slide, context);
    case 'references': return referencesSlide(slide, context);
    case 'verification': return verificationSlide(slide, context);
  }
}
