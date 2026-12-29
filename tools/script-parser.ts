/** Extracts narration from the source script so slide data can be checked against it. */
export interface ScriptSection {
  id: string;
  title: string;
  paragraphs: string[];
}

const STOP = /^(\*\*|#|---|\|)/;

function sectionFor(line: string): { id: string; title: string } | null {
  const numbered = /^### (\d-\d[a-z]?)\. (.+)$/.exec(line);
  if (numbered) return { id: numbered[1]!, title: numbered[2]! };
  const named = /^# (Opening|Closing)$/.exec(line);
  if (named) return { id: named[1]!.toLowerCase(), title: named[1]! };
  return null;
}

export function parseScript(markdown: string): ScriptSection[] {
  const sections: ScriptSection[] = [];
  let current: ScriptSection | null = null;
  let narrating = false;
  for (const raw of markdown.split('\n')) {
    const line = raw.trim();
    const next = sectionFor(line);
    if (next) {
      current = { ...next, paragraphs: [] };
      sections.push(current);
      narrating = false;
    } else if (line.startsWith('# ')) {
      current = null;
      narrating = false;
    } else if (line === '**Narration**') {
      narrating = true;
    } else if (STOP.test(line)) {
      // A closing table is followed by explanatory text that is part of the content.
      narrating = line.startsWith('|');
    } else if (line && narrating && current) {
      current.paragraphs.push(line);
    }
  }
  return sections;
}

export function splitSentences(paragraph: string): string[] {
  return paragraph
    .split(/(?<=[.?!]["”*]?)\s+(?=["“*]?[A-Z])/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

/** Script sentences that are production directions or refer to the medium, with the wording used on screen. */
export const ADAPTED_SENTENCES: Readonly<Record<string, string>> = {
  'This documentary covers these developments only as far as their divergence from techno.':
    'This presentation covers these developments only as far as their divergence from techno.',
  'Avoid declaring a definitive founding year for any particular musical style or identifying the most popular style worldwide without sufficient evidence.':
    'There is not yet sufficient evidence to declare a definitive founding year for any particular musical style or to identify the most popular style worldwide.',
};

export function displayedSentence(sentence: string): string {
  return ADAPTED_SENTENCES[sentence] ?? sentence;
}
