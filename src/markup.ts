export interface InlineSegment { text: string; em: boolean }

/** Splits `*emphasised*` titles from plain text. Everything else stays literal text. */
export function parseInline(text: string): InlineSegment[] {
  return text
    .split(/(\*[^*\s](?:[^*]*[^*\s])?\*)/)
    .filter(Boolean)
    .map((part) =>
      part.length > 2 && part.startsWith('*') && part.endsWith('*') ? { text: part.slice(1, -1), em: true } : { text: part, em: false },
    );
}
