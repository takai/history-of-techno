import { createAutoplay } from './autoplay.ts';
import { h, svg } from './dom.ts';
import { MESSAGES, type Locale } from './i18n.ts';
import { clampIndex, indexFromHash, keyTarget, ownsKeyboard, swipeStep } from './navigation.ts';
import { renderSlide, type RenderContext } from './render.ts';
import { axisPercent, decadeTargets, slideYears } from './timeline.ts';
import type { Slide } from './types.ts';

/** The 文A translation symbol, drawn as strokes so that it does not depend on a font. */
const translationIcon = () => svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' },
  svg('path', { d: 'M7.5 2v3M2 5h11M10.5 5C9.6 9.4 6.6 13 2.5 15M4.5 5c.9 4.2 3.4 7.4 7 9.3M12 22l5-12 5 12M13.7 18h6.6' }));

/** Builds the presentation inside `root` and returns a function that removes its listeners. */
export function createApp(root: HTMLElement, context: RenderContext, onSwitchLanguage: (locale: Locale) => void = () => {}): () => void {
  const m = MESSAGES[context.locale];
  const { slides, chapters } = context.presentation;
  const listeners = new AbortController();
  const { signal } = listeners;
  // Late layout changes, such as artwork loading, can make a slide taller.
  const resizes = new ResizeObserver(() => updateMore());
  let index = -1;

  const button = (label: string, onClick: () => void, className = '') => {
    const element = h('button', { type: 'button', class: className }, label);
    element.addEventListener('click', onClick);
    return element;
  };

  const position = h('p', { class: 'position', 'aria-live': 'polite' });
  const progress = h('div', { class: 'progress', role: 'progressbar', 'aria-label': m.slideProgress, 'aria-valuemin': 1, 'aria-valuemax': slides.length }, h('span'));
  const stage = h('main', { class: 'stage' });
  const more = button(m.more, () => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    stage.scrollBy({ top: stage.clientHeight * 0.8, behavior: reduced ? 'auto' : 'smooth' });
  }, 'more');
  const previous = button(m.previous, () => go(index - 1));
  const next = button(m.next, () => go(index + 1), 'next');
  const fullscreen = button(m.fullscreen, () => void toggleFullscreen(), 'fullscreen');
  const marker = h('span', { class: 'marker', hidden: true });
  const decades = decadeTargets(slides).map(({ decade, index: target }) => {
    const element = button(m.decade(decade), () => go(target), 'decade');
    element.setAttribute('aria-label', m.decadeLabel(decade));
    element.style.left = `${axisPercent(decade)}%`;
    element.style.width = `${axisPercent(decade + 10) - axisPercent(decade)}%`;
    return element;
  });
  const { switchTo } = m;
  const language = h('button', { type: 'button', class: 'language', 'aria-label': switchTo.label }, translationIcon(), h('span', { lang: switchTo.locale }, switchTo.name));
  language.addEventListener('click', () => onSwitchLanguage(switchTo.locale));
  const autoplay = createAutoplay(stage, signal);
  const autoplaySwitch = h('button', { type: 'button', class: 'autoplay', role: 'switch', 'aria-checked': String(autoplay.isEnabled()) },
    h('span', { class: 'autoplay-label' }, m.autoplay), h('span', { class: 'track-switch', 'aria-hidden': 'true' }));
  autoplaySwitch.addEventListener('click', () => {
    autoplay.setEnabled(!autoplay.isEnabled());
    autoplaySwitch.setAttribute('aria-checked', String(autoplay.isEnabled()));
  });
  const slideName = (slide: Slide) => (slide.type === 'track' ? m.workEntry(slide.track.artist, slide.track.title) : slide.heading);
  const contents = h('dialog', { class: 'contents', 'aria-labelledby': 'contents-heading' });
  const contentsButtons: HTMLButtonElement[] = [];

  contents.append(
    h('header', {}, h('h2', { id: 'contents-heading' }, m.contentsHeading), button(m.close, () => contents.close())),
    ...chapters.map((chapter) => h('section', {},
      h('h3', {}, chapter.label, h('span', {}, m.list([chapter.title, chapter.period].filter(Boolean)))),
      h('ol', {}, ...slides.flatMap((slide, i) => {
        if (slide.chapter !== chapter.id) return [];
        const name = slide.type === 'chapter' ? m.chapterIntroduction : slideName(slide);
        const item = button(name, () => { contents.close(); go(i); });
        contentsButtons[i] = item;
        return [h('li', {}, item)];
      })))));

  root.replaceChildren(
    h('header', { class: 'topbar' }, h('p', { class: 'name' }, m.name), position, autoplaySwitch, language), progress, stage, more,
    h('footer', { class: 'controls' },
      h('nav', { class: 'history-axis', 'aria-label': m.historyAxis }, ...decades, marker),
      h('nav', { class: 'buttons', 'aria-label': m.slideControls }, button(m.contents, openContents), previous, next, fullscreen)),
    contents);
  fullscreen.hidden = !document.fullscreenEnabled;
  if (document.fullscreenElement) fullscreen.textContent = m.exitFullscreen;

  function openContents() {
    contents.showModal();
    contentsButtons[index]?.focus();
    contentsButtons[index]?.scrollIntoView?.({ block: 'center' });
  }

  async function toggleFullscreen() {
    try {
      await (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
    } catch {
      // The browser may refuse full screen; the presentation works without it.
    }
  }

  function updateMore() {
    const remaining = stage.scrollHeight - stage.clientHeight - stage.scrollTop;
    more.hidden = remaining < 24;
    if (stage.scrollHeight > stage.clientHeight + 1) stage.tabIndex = 0;
    else stage.removeAttribute('tabindex');
  }

  function show(target: number) {
    if (target === index) return;
    const focusWasInSlide = stage.contains(document.activeElement);
    index = target;
    const slide = slides[index]!;
    const chapter = chapters.find((c) => c.id === slide.chapter)!;
    stage.replaceChildren(renderSlide(slide, context));
    stage.querySelector('[data-action="next"]')?.addEventListener('click', () => go(index + 1));
    stage.scrollTop = 0;

    position.replaceChildren(h('span', { class: 'chapter-label' }, chapter.label), ' ', h('span', { class: 'count' }, `${index + 1} / ${slides.length}`),
      h('span', { class: 'visually-hidden' }, ` ${slideName(slide)}`));
    progress.setAttribute('aria-valuenow', String(index + 1));
    (progress.firstElementChild as HTMLElement).style.width = `${((index + 1) / slides.length) * 100}%`;
    const focused = document.activeElement;
    previous.disabled = index === 0;
    next.disabled = index === slides.length - 1;
    if (previous.disabled && focused === previous) next.focus();
    if (next.disabled && focused === next) previous.focus();
    contentsButtons.forEach((item, i) => (i === index ? item.setAttribute('aria-current', 'page') : item.removeAttribute('aria-current')));

    const years = slideYears(slide);
    marker.hidden = !years;
    if (years) {
      marker.style.left = `${axisPercent(years[0])}%`;
      marker.style.width = `${axisPercent(years[1]) - axisPercent(years[0])}%`;
    }
    document.title = index === 0 ? m.name : `${slide.type === 'track' ? slide.track.title : slide.heading} | ${m.name}`;

    if (focusWasInSlide) {
      const heading = stage.querySelector('h1')!;
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
    resizes.disconnect();
    resizes.observe(stage.firstElementChild!);
    autoplay.watch();
    updateMore();
  }

  function go(target: number) {
    const bounded = clampIndex(target, slides.length);
    if (bounded === index) return;
    window.location.hash = slides[bounded]!.id;
    show(bounded);
  }

  const followAddress = () => show(indexFromHash(window.location.hash, slides));
  window.addEventListener('hashchange', followAddress, { signal });
  // Going back past a language switch changes the query too, and browsers then send no hashchange.
  window.addEventListener('popstate', followAddress, { signal });
  window.addEventListener('resize', updateMore, { signal });
  stage.addEventListener('scroll', updateMore, { passive: true });
  document.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || contents.open || ownsKeyboard(event.target as Element)) return;
    const target = keyTarget(event.key, index, slides.length);
    if (target === null) return;
    event.preventDefault();
    go(target);
  }, { signal });
  document.addEventListener('fullscreenchange', () => {
    fullscreen.textContent = document.fullscreenElement ? m.exitFullscreen : m.fullscreen;
  }, { signal });

  let touch: { x: number; y: number } | null = null;
  stage.addEventListener('touchstart', ({ touches }) => {
    touch = touches.length === 1 ? { x: touches[0]!.clientX, y: touches[0]!.clientY } : null;
  }, { passive: true });
  stage.addEventListener('touchend', ({ changedTouches }) => {
    const end = changedTouches[0];
    if (touch && end) go(index + swipeStep(end.clientX - touch.x, end.clientY - touch.y));
    touch = null;
  }, { passive: true });

  show(indexFromHash(window.location.hash, slides));
  return () => {
    listeners.abort();
    resizes.disconnect();
  };
}
