import { readFileSync } from 'node:fs';
import type { Presentation, SourceFile } from '../../src/types.ts';

const read = (path: string) => readFileSync(new URL(`../../${path}`, `file://${__filename}`), 'utf8');

export const presentation = JSON.parse(read('public/data/slides.json')) as Presentation;
export const sourceFile = JSON.parse(read('public/data/sources.json')) as SourceFile;
export const script = read('docs/techno-history-video-script.en.md');
export const mapping = read('docs/script-mapping.md');
export const geoFixture = {
  land: [[-90, 30, -70, 30, -70, 50, -90, 50], [100, 0, 110, 0, 110, 10, 100, 10]],
  lakes: [[-84, 41, -82, 41, -82, 43, -84, 43]],
};
