export function clampIndex(index: number, total: number): number {
  return Math.min(Math.max(index, 0), total - 1);
}

/** Resolves a URL hash to a slide index. Unknown or malformed hashes lead to the title slide. */
export function indexFromHash(hash: string, slides: readonly { id: string }[]): number {
  const id = hash.replace(/^#/, '');
  return Math.max(0, slides.findIndex((slide) => slide.id === id));
}

export function keyTarget(key: string, index: number, total: number): number | null {
  switch (key) {
    case 'ArrowRight':
    case 'PageDown':
      return clampIndex(index + 1, total);
    case 'ArrowLeft':
    case 'PageUp':
      return clampIndex(index - 1, total);
    case 'Home':
      return 0;
    case 'End':
      return total - 1;
    default:
      return null;
  }
}

/** True when the focused element should keep its normal keyboard behaviour. */
export function ownsKeyboard(element: Element | null): boolean {
  return Boolean(element?.closest('a, input, textarea, select, [contenteditable], dialog'));
}

/** Slide step for a touch movement: 1 for a clear swipe left, -1 for right, otherwise 0. */
export function swipeStep(dx: number, dy: number): -1 | 0 | 1 {
  if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 2) return 0;
  return dx < 0 ? 1 : -1;
}
