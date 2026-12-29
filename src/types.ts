export interface Chapter { id: number; label: string; title: string; period: string }

export interface Place {
  name: string;
  lat: number;
  lon: number;
  /** Side of the marker on which the label is set. */
  anchor: 'start' | 'end' | 'above' | 'below';
  /** True for a country or region, drawn as a ring rather than a point. */
  area?: boolean;
}

export interface MapFigure { kind: 'map'; places: string[]; connections: [string, string][]; caption?: string }
export interface FactsFigure { kind: 'facts'; items: { label: string; value: string; note?: string }[] }
export type Figure = MapFigure | FactsFigure;

export interface Style {
  id: string;
  name: string;
  /** Wording from the script. `from` and `to` only position the bar. */
  period: string;
  from: number;
  to: number;
  regions: string;
  relation: 'techno' | 'related' | 'divergent' | 'intersection';
  example: string;
  slideId: string;
}

interface SlideBase { id: string; chapter: number; heading: string }

export interface TitleSlide extends SlideBase { type: 'title'; subtitle: string; period: string }
export interface ChapterSlide extends SlideBase {
  type: 'chapter'; period: string; years: [number, number]; regions: string[]; figure: Figure;
}
export interface HistorySlide extends SlideBase {
  type: 'history'; year?: number; place?: string; narration: string[]; scriptRefs: string[]; sourceIds: string[]; figure?: Figure;
}

export interface TrackLink { youtubeUrl: string | null; linkNote?: string }
export interface Track extends TrackLink {
  artist: string;
  title: string;
  releaseYear: number;
  label: string;
  labelNote?: string;
  genre: string[];
  edition?: string;
  artwork: string | null;
}
export interface TrackSlide extends SlideBase {
  type: 'track';
  year: number;
  trackNumber?: number;
  comparison?: boolean;
  location: { city: string | null; country: string; placeId: string };
  track: Track;
  narration: string[];
  listeningNotes: string[];
  unverified: string[];
  scriptRefs: string[];
  sourceIds: string[];
}

interface ComparisonNote { role: string; characteristic: string }
export interface TrackReference extends ComparisonNote { slideId: string }
export interface ComparisonWork extends ComparisonNote, TrackLink { artist: string; title: string; year: number; comparison: true }
export interface ComparisonSlide extends SlideBase {
  type: 'comparison'; year?: number; items: (TrackReference | ComparisonWork)[]; narration: string[]; scriptRefs: string[]; sourceIds: string[];
}
export interface TimelineSlide extends SlideBase {
  type: 'timeline'; styles: string[]; figure?: Figure; scriptRefs: string[]; sourceIds: string[];
}
export interface ReferencesSlide extends SlideBase { type: 'references'; groups: { heading: string; sourceIds: string[] }[] }
/** Lists every `unverified` note in the presentation; it has no content of its own. */
export interface VerificationSlide extends SlideBase { type: 'verification' }

export type Slide =
  | TitleSlide | ChapterSlide | HistorySlide | TrackSlide | ComparisonSlide | TimelineSlide | ReferencesSlide | VerificationSlide;

export interface Presentation { chapters: Chapter[]; places: Record<string, Place>; styles: Style[]; slides: Slide[] }

export interface Source {
  id: string;
  name: string;
  url: string | null;
  type: 'web' | 'book';
  /** `candidate`: recommended reading whose relevant pages have not been checked. */
  status: 'verified' | 'candidate';
  /** `blocked`: the site refused an automated check, so the link needs a manual one. */
  linkCheck: 'ok' | 'blocked' | 'not-found' | null;
  note?: string;
}
export interface SourceFile { checkedOn: string; sources: Source[] }

/** Rings are flat lists of alternating longitude and latitude. */
export interface GeoData { land: number[][]; lakes: number[][] }
