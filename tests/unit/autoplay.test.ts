import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.ts';
import { startPresentation } from '../../src/language.ts';
import { contents } from './fixtures.ts';

/** Lets a test decide when, and how much of, a player is on screen. */
class FakeObserver {
  static active = new Set<FakeObserver>();
  target: Element | null = null;
  constructor(readonly callback: (entries: { intersectionRatio: number }[]) => void) {}
  observe(target: Element) { this.target = target; FakeObserver.active.add(this); }
  disconnect() { FakeObserver.active.delete(this); }
}
const reveal = (intersectionRatio = 1) => [...FakeObserver.active].forEach((o) => o.callback([{ intersectionRatio }]));

let root: HTMLElement;
let stop: () => void;
const toggle = () => root.querySelector<HTMLButtonElement>('[role="switch"]')!;
const player = () => root.querySelector<HTMLIFrameElement>('.stage iframe')!;
const plays = () => new URL(player().src).searchParams.get('autoplay') === '1';
const open = (id: string) => { window.location.hash = id; window.dispatchEvent(new Event('hashchange')); };

beforeEach(() => {
  FakeObserver.active.clear();
  vi.stubGlobal('IntersectionObserver', FakeObserver);
  localStorage.clear();
  document.body.innerHTML = '<div id="app"></div>';
  window.history.replaceState(null, '', '/#lfo-lfo');
  root = document.querySelector('#app')!;
  stop = createApp(root, contents.en);
});
afterEach(() => { stop(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('autoplay switch', () => {
  it('is off by default', () => {
    expect(toggle().textContent).toBe('Autoplay');
    expect(toggle().getAttribute('aria-checked')).toBe('false');
    reveal();
    expect(plays()).toBe(false);
    expect(player().allow).not.toContain('autoplay');
  });

  it('starts the track on the current slide when turned on', () => {
    toggle().click();
    expect(toggle().getAttribute('aria-checked')).toBe('true');
    reveal();
    expect(plays()).toBe(true);
    expect(player().allow).toContain('autoplay');
    expect(root.querySelectorAll('.stage iframe')).toHaveLength(1);
  });

  it('starts each track slide opened afterwards', () => {
    toggle().click();
    open('model-500-no-ufos');
    reveal();
    expect(plays()).toBe(true);
  });

  it('waits until more than half of the player is visible', () => {
    toggle().click();
    reveal(0.5);
    expect(plays()).toBe(false);
    reveal(0.6);
    expect(plays()).toBe(true);
  });

  it('leaves slides with several players alone', () => {
    toggle().click();
    open('influences');
    reveal();
    expect(root.querySelectorAll('.stage iframe').length).toBeGreaterThan(1);
    expect(root.querySelector('.stage iframe[src*="autoplay"]')).toBeNull();
  });

  it('does not restart a track the reader started before turning it on', async () => {
    const original = player();
    original.tabIndex = 0;
    original.focus();
    // The page loses focus when the reader clicks inside the embedded player.
    window.dispatchEvent(new Event('blur'));
    await new Promise((done) => setTimeout(done));
    toggle().focus();
    toggle().click();
    reveal();
    expect(player()).toBe(original);
    open('model-500-no-ufos');
    reveal();
    expect(plays()).toBe(true);
  });

  it('does not interrupt the current track when turned off, and stops starting others', () => {
    toggle().click();
    reveal();
    const playing = player();
    toggle().click();
    expect(player()).toBe(playing);
    open('model-500-no-ufos');
    reveal();
    expect(plays()).toBe(false);
  });

  it('cancels a pending start when turned off', () => {
    toggle().click();
    toggle().click();
    reveal();
    expect(plays()).toBe(false);
  });

  it('does not restart the current track when turned off and on again', () => {
    toggle().click();
    reveal();
    const playing = player();
    toggle().click();
    toggle().click();
    reveal();
    expect(player()).toBe(playing);
  });

  it('is remembered on the next visit and in the other language', () => {
    toggle().click();
    stop();
    stop = startPresentation(root, contents);
    expect(toggle().textContent).toBe('自動再生');
    expect(toggle().getAttribute('aria-checked')).toBe('true');
  });

  it('stops watching when the presentation is removed', () => {
    toggle().click();
    stop();
    expect(FakeObserver.active.size).toBe(0);
  });

  it('still works when the browser blocks storage', () => {
    stop();
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    stop = createApp(root, contents.en);
    toggle().click();
    reveal();
    expect(plays()).toBe(true);
  });
});
