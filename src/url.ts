export function isHttpUrl(value: string): boolean {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

/** Artwork is either a file served with the site or an HTTP(S) URL. */
export function isImageUrl(value: string): boolean {
  return isHttpUrl(new URL(value, 'https://site.invalid/').href);
}

/** Player address for a URL accepted by `isYouTubeUrl`, using YouTube's privacy-enhanced domain. */
export function embedUrl(watchUrl: string): string {
  return `https://www.youtube-nocookie.com/embed/${new URL(watchUrl).searchParams.get('v')}`;
}

export function isYouTubeUrl(value: string): boolean {
  return /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(value);
}
