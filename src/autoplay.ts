import { readSetting, saveSetting } from './settings.ts';

const STORAGE_KEY = 'autoplay';

/** Starts the player of a slide when the reader has turned autoplay on. */
export function createAutoplay(stage: HTMLElement, signal: AbortSignal) {
  let enabled = readSetting(STORAGE_KEY) === 'on';
  let observer: IntersectionObserver | null = null;
  /** The player the reader has clicked or tabbed into. Replacing it could restart a track. */
  let used: Element | null = null;

  const cancel = () => {
    observer?.disconnect();
    observer = null;
  };

  signal.addEventListener('abort', cancel);
  // A page cannot see events inside another site's frame, only that the frame has taken the focus.
  window.addEventListener('blur', () => setTimeout(() => {
    if (document.activeElement?.matches('iframe.player')) used = document.activeElement;
  }), { signal });

  /** Call after each slide change. */
  const watch = () => {
    cancel();
    const players = stage.querySelectorAll<HTMLIFrameElement>('iframe.player');
    const player = players[0];
    // YouTube allows one autoplaying player per page, and only while more than half of it is visible.
    if (!enabled || !player || players.length > 1 || isAutoplaying(player)) return;
    observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.intersectionRatio > 0.5)) return;
      cancel();
      if (used !== player) player.replaceWith(autoplaying(player));
    }, { threshold: [0.51, 1] });
    observer.observe(player);
  };

  return {
    isEnabled: () => enabled,
    /** Turning it off affects the following slides; a track that is playing continues. */
    setEnabled(value: boolean) {
      enabled = value;
      saveSetting(STORAGE_KEY, value ? 'on' : 'off');
      watch();
    },
    watch,
  };
}

const isAutoplaying = (player: HTMLIFrameElement) => new URL(player.src).searchParams.has('autoplay');

/** A new element, because changing the address of a loaded frame would add an entry to the browser history. */
function autoplaying(player: HTMLIFrameElement): HTMLIFrameElement {
  const copy = player.cloneNode() as HTMLIFrameElement;
  const url = new URL(player.src);
  url.searchParams.set('autoplay', '1');
  copy.setAttribute('src', url.href);
  copy.setAttribute('allow', `autoplay; ${player.getAttribute('allow')}`);
  return copy;
}
