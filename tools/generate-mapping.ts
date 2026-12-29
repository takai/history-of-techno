import { readFileSync, writeFileSync } from 'node:fs';
import type { Presentation } from '../src/types.ts';
import { buildMapping } from './mapping.ts';

const script = readFileSync('docs/techno-history-video-script.en.md', 'utf8');
const presentation = JSON.parse(readFileSync('public/data/slides.json', 'utf8')) as Presentation;
writeFileSync('docs/script-mapping.md', buildMapping(script, presentation));
