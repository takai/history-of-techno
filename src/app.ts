import { h } from './dom.ts';
import { clampIndex, indexFromHash, keyTarget, ownsKeyboard, swipeStep } from './navigation.ts';
import { renderSlide, type RenderContext } from './render.ts';
import { axisPercent, decadeTargets, slideYears } from './timeline.ts';

/** Builds the presentation inside `root` and returns a function that removes its listeners. */
export function createApp(root: HTMLElement, context: RenderContext): () => void {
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
  const progress = h('div', { class: 'progress', role: 'progressbar', 'aria-label': 'Slide progress', 'aria-valuemin': 1, 'aria-valuemax': slides.length }, h('span'));
  const stage = h('main', { class: 'stage' });
  const more = button('Continue reading', () => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    stage.scrollBy({ top: stage.clientHeight * 0.8, behavior: reduced ? 'auto' : 'smooth' });
  }, 'more');
  const previous = button('Previous', () => go(index - 1));
  const next = button('Next', () => go(index + 1), 'next');
  const fullscreen = button('Full screen', () => void toggleFullscreen(), 'fullscreen');
  const marker = h('span', { class: 'marker', hidden: true });
  const decades = decadeTargets(slides).map(({ decade, index: target }) => {
    const element = button(`${decade}s`, () => go(target), 'decade');
    element.setAttribute('aria-label', `${decade}s: go to the first slide for this period`);
    element.style.left = `${axisPercent(decade)}%`;
    element.style.width = `${axisPercent(decade + 10) - axisPercent(decade)}%`;
    return element;
  });
  const contents = h('dialog', { class: 'contents', 'aria-labelledby': 'contents-heading' });
  const contentsButtons: HTMLButtonElement[] = [];

  contents.append(
    h('header', {}, h('h2', { id: 'contents-heading' }, 'Table of contents'), button('Close', () => contents.close())),
    ...chapters.map((chapter) => h('section', {},
      h('h3', {}, chapter.label, h('span', {}, [chapter.title, chapter.period].filter(Boolean).join(', '))),
      h('ol', {}, ...slides.flatMap((slide, i) => {
        if (slide.chapter !== chapter.id) return [];
        const name = slide.type === 'track' ? `${slide.track.artist}, ${slide.track.title}` : slide.type === 'chapter' ? 'Chapter introduction' : slide.heading;
        const item = button(name, () => { contents.close(); go(i); });
        contentsButtons[i] = item;
        return [h('li', {}, item)];
      })))));

  root.replaceChildren(
    h('header', { class: 'topbar' }, h('p', { class: 'name' }, 'The History of Techno'), position), progress, stage, more,
    h('footer', { class: 'controls' },
      h('nav', { class: 'history-axis', 'aria-label': 'Historical timeline' }, ...decades, marker),
      h('nav', { class: 'buttons', 'aria-label': 'Slides' }, button('Contents', openContents), previous, next, fullscreen)),
    contents);
  fullscreen.hidden = !document.fullscreenEnabled;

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
      h('span', { class: 'visually-hidden' }, ` ${slide.type === 'track' ? `${slide.track.artist}, ${slide.track.title}` : slide.heading}`));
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
    document.title = index === 0 ? 'The History of Techno' : `${slide.type === 'track' ? slide.track.title : slide.heading} | The History of Techno`;

    if (focusWasInSlide) {
      const heading = stage.querySelector('h1')!;
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
    resizes.disconnect();
    resizes.observe(stage.firstElementChild!);
    updateMore();
  }

  function go(target: number) {
    const bounded = clampIndex(target, slides.length);
    if (bounded === index) return;
    window.location.hash = slides[bounded]!.id;
    show(bounded);
  }

  window.addEventListener('hashchange', () => show(indexFromHash(window.location.hash, slides)), { signal });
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
    fullscreen.textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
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
