import type { Slide } from './types.ts';

export const AXIS_START = 1970;
export const AXIS_END = 2030;
const DECADES = [1970, 1980, 1990, 2000, 2010, 2020] as const;

export function axisPercent(year: number): number {
  return ((year - AXIS_START) / (AXIS_END - AXIS_START)) * 100;
}

export function slideYears(slide: Slide): [number, number] | null {
  if (slide.type === 'chapter') return slide.years;
  return 'year' in slide && slide.year ? [slide.year, slide.year] : null;
}

/** First slide, in presentation order, that belongs to each decade. */
export function decadeTargets(slides: readonly Slide[]): { decade: number; index: number }[] {
  return DECADES.map((decade) => ({
    decade,
    index: slides.findIndex((slide) => {
      const start = slideYears(slide)?.[0];
      return start !== undefined && start >= decade && start < decade + 10;
    }),
  })).filter(({ index }) => index >= 0);
}
