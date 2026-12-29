import { describe, expect, it } from 'vitest';
import { parseInline } from '../../src/markup.ts';
import { embedUrl, isHttpUrl, isYouTubeUrl } from '../../src/url.ts';
import { clampIndex, indexFromHash, keyTarget, ownsKeyboard, swipeStep } from '../../src/navigation.ts';
import { axisPercent, decadeTargets, slideYears } from '../../src/timeline.ts';
import { fitView, project } from '../../src/map.ts';
import { presentation } from './fixtures.ts';

const { slides } = presentation;

describe('parseInline', () => {
  it('splits emphasis from plain text', () =>
    expect(parseInline('released *Minimal Nation* in 1994')).toEqual([
      { text: 'released ', em: false }, { text: 'Minimal Nation', em: true }, { text: ' in 1994', em: false },
    ]));
  it('leaves a lone asterisk and markup characters as text', () =>
    expect(parseInline('a * b <b>')).toEqual([{ text: 'a * b <b>', em: false }]));
});

describe('URL checks', () => {
  it.each([['https://a.example/', true], ['http://a.example/', true], ['javascript:alert(1)', false], ['data:text/html,x', false], ['nope', false]])(
    'isHttpUrl(%s) is %s', (url, ok) => expect(isHttpUrl(url)).toBe(ok));
  it.each([
    ['https://www.youtube.com/watch?v=6a4HlgmlMuw', true], ['http://www.youtube.com/watch?v=6a4HlgmlMuw', false],
    ['https://www.youtube.com.evil.example/watch?v=6a4HlgmlMuw', false], ['https://www.youtube.com/watch?v=short', false], ['nope', false],
  ])('isYouTubeUrl(%s) is %s', (url, ok) => expect(isYouTubeUrl(url)).toBe(ok));
});

describe('embedUrl', () => {
  it('uses the privacy-enhanced player and does not autoplay', () =>
    expect(embedUrl('https://www.youtube.com/watch?v=6a4HlgmlMuw')).toBe('https://www.youtube-nocookie.com/embed/6a4HlgmlMuw'));
});

describe('navigation', () => {
  it('stays inside the first and last slide', () => {
    expect([clampIndex(-1, 5), clampIndex(2, 5), clampIndex(9, 5)]).toEqual([0, 2, 4]);
  });
  it('resolves hashes and falls back to the title', () => {
    expect(indexFromHash('#influences', slides)).toBe(slides.findIndex((s) => s.id === 'influences'));
    expect([indexFromHash('', slides), indexFromHash('#nope', slides), indexFromHash('#%E0%A4%A', slides)]).toEqual([0, 0, 0]);
  });
  it.each([['ArrowRight', 3], ['PageDown', 3], ['ArrowLeft', 1], ['PageUp', 1], ['Home', 0], ['End', 9], ['a', null]])(
    'maps %s from slide 2 of 10 to %s', (key, target) => expect(keyTarget(key, 2, 10)).toBe(target));
  it('leaves keys alone in links, inputs and dialogs only', () => {
    document.body.innerHTML = '<a href="#x">l</a><input><button>b</button><dialog open><button id="d">d</button></dialog>';
    const owns = (sel: string) => ownsKeyboard(document.querySelector(sel));
    expect([owns('a'), owns('input'), owns('button'), owns('#d'), ownsKeyboard(null)]).toEqual([true, true, false, true, false]);
  });
  it('recognises only clear horizontal swipes', () => {
    expect([swipeStep(-90, 10), swipeStep(90, 10), swipeStep(-30, 0), swipeStep(-90, 80)]).toEqual([1, -1, 0, 0]);
  });
});

describe('historical timeline', () => {
  it('targets the first slide in presentation order for each decade', () => {
    const ids = decadeTargets(slides).map((d) => [d.decade, slides[d.index!]!.id]);
    expect(ids).toEqual([
      [1970, 'influences'], [1980, 'chapter-1'], [1990, 'lfo-lfo'], [2000, 'trance-and-house-in-the-charts-2000'], [2010, 'blawan-why-they-hide'], [2020, 'pandemic-and-recognition'],
    ]);
  });
  it('places years on the axis', () => expect([axisPercent(1970), axisPercent(2000), axisPercent(2030)]).toEqual([0, 50, 100]));
  it('reads a year, a period or nothing from a slide', () => {
    const years = (id: string) => slideYears(slides.find((s) => s.id === id)!);
    expect([years('title'), years('lfo-lfo'), years('chapter-1')]).toEqual([null, [1990, 1990], [1980, 1988]]);
  });
});

describe('map projection', () => {
  const detroit = { lat: 42.33, lon: -83.05 };
  const berlin = { lat: 52.52, lon: 13.4 };
  it.each([[[detroit]], [[detroit, berlin]], [[berlin, { lat: 53, lon: 13.4 }]]])('keeps every place inside the frame', (points) => {
    const view = fitView(points, 400, 300);
    for (const point of points) {
      const { x, y } = project(point, view);
      expect(x).toBeGreaterThan(20); expect(x).toBeLessThan(380);
      expect(y).toBeGreaterThan(20); expect(y).toBeLessThan(280);
    }
  });
  it('puts north up and east right', () => {
    const view = fitView([detroit, berlin], 400, 300);
    expect(project(berlin, view).x).toBeGreaterThan(project(detroit, view).x);
    expect(project(berlin, view).y).toBeLessThan(project(detroit, view).y);
  });
});
