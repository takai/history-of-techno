import type { Content } from './content.ts';
import type { ChartResult, Style } from './types.ts';

export const LOCALES = ['ja', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'ja';

const isLocale = (value: string | null): value is Locale => LOCALES.some((locale) => locale === value);

/** The address decides, then the saved choice, then the default. */
export function initialLocale(search: string, saved: string | null): Locale {
  return [new URLSearchParams(search).get('lang'), saved].find(isLocale) ?? DEFAULT_LOCALE;
}

/** The same address in another language. The default language needs no parameter. */
export function localeUrl(href: string, locale: Locale): string {
  const url = new URL(href);
  if (locale === DEFAULT_LOCALE) url.searchParams.delete('lang');
  else url.searchParams.set('lang', locale);
  return url.href;
}

/**
 * Text that replaces the English text of `slides.json` and `sources.json`, by entry ID.
 * `terms` translates place and chart names, which recur throughout.
 */
export type Translation = Partial<Record<'chapters' | 'styles' | 'slides' | 'sources', Record<string, unknown>>> & { terms?: Record<string, string> };

/** Replaces strings only. Structure, numbers, and untranslated text come from `base`. */
function overlay<T>(base: T, patch: unknown): T {
  if (typeof base === 'string') return (typeof patch === 'string' ? patch : base) as T;
  if (typeof base !== 'object' || base === null || typeof patch !== 'object' || patch === null) return base;
  const values = patch as Record<string, unknown>;
  if (Array.isArray(base)) return base.map((value, i) => overlay(value, values[i])) as T;
  return Object.fromEntries(Object.entries(base).map(([key, value]) => [key, overlay(value, values[key])])) as T;
}

export function localize(content: Content, translation: Translation, locale: Locale): Content {
  const { terms = {}, chapters = {}, styles = {}, slides = {}, sources = {} } = translation;
  const term = <T extends string | null>(name: T): T => ((name !== null && terms[name]) || name) as T;
  const { presentation } = content;
  return {
    ...content,
    locale,
    sources: content.sources.map((source) => overlay(source, sources[source.id])),
    presentation: {
      chapters: presentation.chapters.map((chapter) => overlay(chapter, chapters[chapter.id])),
      places: Object.fromEntries(Object.entries(presentation.places).map(([id, place]) => [id, { ...place, name: term(place.name) }])),
      styles: presentation.styles.map((style) => overlay(style, styles[style.id])),
      slides: presentation.slides.map((original) => {
        const slide = overlay(original, slides[original.id]);
        if (slide.type === 'chapter') return { ...slide, regions: slide.regions.map(term) };
        if (slide.type !== 'track') return slide;
        const { location, chart } = slide;
        return {
          ...slide,
          location: { ...location, city: term(location.city), country: term(location.country) },
          ...(chart && { chart: { ...chart, country: term(chart.country), name: term(chart.name) } }),
        };
      }),
    },
  };
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const present = (parts: readonly (string | number | false | null | undefined)[]) => parts.filter(Boolean);

const en = {
  name: 'The History of Techno',
  description: 'A slide-by-slide history of techno, from 1980s Detroit to the 2020s, told through places, dates, and recordings.',
  loadFailed: 'The presentation could not be loaded. Check that the data files are available, then reload the page.',
  switchTo: { locale: 'ja' as Locale, name: '日本語', label: '日本語 (view in Japanese)' },

  slideProgress: 'Slide progress',
  slideControls: 'Slides',
  historyAxis: 'Historical timeline',
  start: 'Start',
  previous: 'Previous',
  next: 'Next',
  more: 'Continue reading',
  contents: 'Contents',
  contentsHeading: 'Table of contents',
  close: 'Close',
  fullscreen: 'Full screen',
  exitFullscreen: 'Exit full screen',
  chapterIntroduction: 'Chapter introduction',
  decade: (year: number) => `${year}s`,
  decadeLabel: (year: number) => `${year}s: go to the first slide for this period`,

  list: (parts: readonly string[]) => parts.join(', '),
  sentences: (parts: readonly (string | false | null | undefined)[]) => present(parts).join('. '),
  joinRemarks: (parts: readonly (string | false | null | undefined)[]) => present(parts).join(' '),
  aside: (text: string) => ` (${text.replace(/\.$/, '')})`,
  work: (artist: string, title: string) => `${title} by ${artist}`,
  workEntry: (artist: string, title: string) => `${artist}, ${title}`,
  place: (city: string | null, country: string) => present([city, country]).join(', '),
  release: (label: string, year: number, month?: number) => `${label}, ${present([month && MONTHS[month - 1], year]).join(' ')}`,
  map: (places: string) => `Map: ${places}`,
  artwork: (work: string) => `Artwork for ${work}`,

  openTrack: 'Open track on YouTube',
  openTrackLabel: (work: string) => `Open track on YouTube: ${work} (new tab)`,
  linkUnverified: 'Track link unverified',
  player: (work: string) => `YouTube player: ${work}`,
  comparisonTrack: 'Comparison track: ',
  listenFor: 'Listen for',
  unverified: 'Unverified',
  comparison: 'Comparison',
  goToTrack: 'Go to track slide',
  goToTrackLabel: (work: string) => `Go to track slide: ${work}`,
  goToSlide: 'Go to slide',
  goToSlideLabel: (name: string) => `Go to slide: ${name}`,

  sources: 'Sources',
  notChecked: 'Not yet checked',
  candidate: 'Candidate for further verification: relevant pages not yet checked.',
  pageGone: 'Page no longer available.',
  linkBlocked: 'The link could not be checked automatically.',

  peak: (position: number) => `No. ${position}`,
  peakYear: (position: number, year?: number) => present([`No. ${position}`, year]).join(', '),
  chartName: ({ name, country }: ChartResult) => `${name}, ${country}`,
  weeks: ({ weeksAtNumberOne, weeksOnChart }: ChartResult) =>
    present([weeksAtNumberOne && `${weeksAtNumberOne} weeks at No. 1`, weeksOnChart && `${weeksOnChart} weeks on the chart`]).join(', '),
  chartResult: (chart: ChartResult, weeks: string) => `Chart result: ${present([`No. ${chart.peak}`, chart.name, chart.country, chart.year, weeks]).join(', ')}.`,

  relation: { techno: null, related: 'Related genre', divergent: 'Related, divergent genre', intersection: 'Intersection of genres' } as Record<Style['relation'], string | null>,
  style: 'Style',
  period: 'Period',
  periodAxis: 'Period on a time axis',
  mainRegions: 'Main regions',
  example: 'Example',
  chartPeaks: 'National chart peaks',
  chartPeaksNote: 'Commercial results, not style formation',
  timelineCaption: 'Years indicate approximate periods in which recognizable bodies of work emerged, not exact dates of invention. The order of the rows does not indicate descent.',

  milestoneColumns: ['Peak year', 'Work', 'First released', 'Peak'],
  yearUnconfirmed: 'Year not confirmed',
  milestonesCaption: 'A chart position shows commercial reach in one country at one time. Positions in different countries, years, or charts do not share a scale, and they do not measure musical influence. Many of these works belong to genres related to techno.',
  awardsAndSales: 'Awards and album sales',
  notChartResults: 'These are not chart results.',
  award: (kind: string, year: number) => `${kind}, ${year}`,
  verificationCaption: 'The following points could not be confirmed. They do not affect the historical explanation on the slides concerned.',
};

export type Messages = typeof en;

const ja: Messages = {
  name: 'テクノの世界史',
  description: '1980年代のデトロイトから2020年代まで、テクノの歴史を場所、年代、作品を通してたどるスライド。',
  loadFailed: 'プレゼンテーションを読み込めませんでした。データファイルがあることを確認し、ページを再読み込みしてください。',
  switchTo: { locale: 'en', name: 'English', label: 'English（英語で表示）' },

  slideProgress: 'スライドの進行状況',
  slideControls: 'スライド操作',
  historyAxis: '年代の軸',
  start: '開始',
  previous: '前へ',
  next: '次へ',
  more: '続きを読む',
  contents: '目次',
  contentsHeading: '目次',
  close: '閉じる',
  fullscreen: '全画面表示',
  exitFullscreen: '全画面表示を終了',
  chapterIntroduction: '章の導入',
  decade: (year) => `${year}年代`,
  decadeLabel: (year) => `${year}年代：この時期の最初のスライドへ移動`,

  list: (parts) => parts.join('、'),
  sentences: (parts) => present(parts).join('。'),
  joinRemarks: (parts) => present(parts).join(''),
  aside: (text) => `（${text.replace(/。$/, '')}）`,
  work: (artist, title) => `${artist}「${title}」`,
  workEntry: (artist, title) => `${artist}「${title}」`,
  place: (city, country) => present([country, city]).join('・'),
  release: (label, year, month) => `${label}、${year}年${month ? `${month}月` : ''}`,
  map: (places) => `地図：${places}`,
  artwork: (work) => `${work}のアートワーク`,

  openTrack: 'YouTubeで曲を開く',
  openTrackLabel: (work) => `YouTubeで曲を開く：${work}（新しいタブ）`,
  linkUnverified: '曲のリンクは未確認',
  player: (work) => `YouTubeプレーヤー：${work}`,
  comparisonTrack: '比較用楽曲：',
  listenFor: '聴取の観点',
  unverified: '未確認の事項',
  comparison: '比較',
  goToTrack: '曲のスライドへ',
  goToTrackLabel: (work) => `曲のスライドへ：${work}`,
  goToSlide: 'スライドへ',
  goToSlideLabel: (name) => `スライドへ：${name}`,

  sources: '出典',
  notChecked: '未確認',
  candidate: '今後の確認候補。該当ページは未確認。',
  pageGone: 'ページは現在閲覧できない。',
  linkBlocked: 'リンクを自動で確認できなかった。',

  peak: (position) => `${position}位`,
  peakYear: (position, year) => present([year && `${year}年`, `${position}位`]).join('、'),
  chartName: ({ name, country }) => `${name}（${country}）`,
  weeks: ({ weeksAtNumberOne, weeksOnChart }) =>
    present([weeksAtNumberOne && `1位を${weeksAtNumberOne}週維持`, weeksOnChart && `通算${weeksOnChart}週チャートイン`]).join('、'),
  chartResult: (chart, weeks) => `チャート成績：${present([chart.country, chart.name, chart.year && `${chart.year}年`, `最高${chart.peak}位`, weeks]).join('、')}。`,

  relation: { techno: null, related: '関連ジャンル', divergent: '関連・分岐したジャンル', intersection: 'ジャンルの交差' },
  style: '様式',
  period: '成立期',
  periodAxis: '時間軸上の成立期',
  mainRegions: '主な地域',
  example: '代表例',
  chartPeaks: '各国チャートの最高位',
  chartPeaksNote: '商業的な成績であり、様式の成立を示すものではない',
  timelineCaption: '年は発明日ではなく、認識できる作品群が形成された時期の目安である。行の順序は系譜を示さない。',

  milestoneColumns: ['最高位の年', '作品', '初出', '最高位'],
  yearUnconfirmed: '年は未確認',
  milestonesCaption: 'チャートの順位は、ある国のある時点における商業的な広がりを示す。国、年、チャートが異なる順位は同じ尺度では比較できず、音楽的な影響力を測るものでもない。ここに挙げた作品の多くは、テクノに関連するジャンルに属する。',
  awardsAndSales: '受賞とアルバム売上',
  notChartResults: 'これらはチャート成績ではない。',
  award: (kind, year) => `${kind}、${year}年`,
  verificationCaption: '以下の点は確認できていない。該当するスライドの歴史的な説明には影響しない。',
};

export const MESSAGES: Record<Locale, Messages> = { ja, en };
