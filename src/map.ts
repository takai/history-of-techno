import { h, svg } from './dom.ts';
import type { Messages } from './i18n.ts';
import type { GeoData, MapFigure, Place } from './types.ts';

interface Point { lat: number; lon: number }
/** An equirectangular view, with longitude compressed for the central latitude. */
export interface MapView { lon: number; lat: number; scale: number; squeeze: number; width: number; height: number }

const MIN_DEGREES = 9;
const MARGIN = 70;

export function fitView(points: readonly Point[], width: number, height: number, minDegrees = MIN_DEGREES): MapView {
  const lons = points.map((p) => p.lon);
  const lats = points.map((p) => p.lat);
  const mid = (values: number[]) => (Math.min(...values) + Math.max(...values)) / 2;
  const span = (values: number[]) => Math.max(...values) - Math.min(...values);
  const lat = mid(lats);
  const squeeze = Math.cos((lat * Math.PI) / 180);
  const scale = Math.min((width - 2 * MARGIN) / Math.max(span(lons) * squeeze, 0.01), (height - 2 * MARGIN) / Math.max(span(lats), 0.01), height / minDegrees);
  return { lon: mid(lons), lat, scale, squeeze, width, height };
}

export function project({ lat, lon }: Point, view: MapView): { x: number; y: number } {
  return { x: view.width / 2 + (lon - view.lon) * view.squeeze * view.scale, y: view.height / 2 - (lat - view.lat) * view.scale };
}

function ringsPath(rings: readonly number[][], view: MapView): string {
  let path = '';
  for (const ring of rings) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    const points: string[] = [];
    for (let i = 0; i < ring.length; i += 2) {
      const { x, y } = project({ lon: ring[i]!, lat: ring[i + 1]! }, view);
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      points.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    if (maxX > 0 && minX < view.width && maxY > 0 && minY < view.height) path += `M${points.join('L')}Z`;
  }
  return path;
}

const LABEL_OFFSET = {
  start: { dx: 11, dy: 5, anchor: 'start' },
  end: { dx: -11, dy: 5, anchor: 'end' },
  above: { dx: 0, dy: -13, anchor: 'middle' },
  below: { dx: 0, dy: 23, anchor: 'middle' },
} as const;

const LABEL_CHARACTER_WIDTH = 10.5;
const LABEL_FULL_WIDTH = 16.5;
const labelWidth = (name: string) => [...name].reduce((sum, c) => sum + (c >= '\u3000' ? LABEL_FULL_WIDTH : LABEL_CHARACTER_WIDTH), 0);

/** Moves a side label to the other side of its marker when it would leave the map. */
function labelSide({ anchor, name }: Place, x: number, width: number): Place['anchor'] {
  const reach = 11 + labelWidth(name);
  if (anchor === 'end' && x < reach) return 'start';
  if (anchor === 'start' && x + reach > width) return 'end';
  return anchor;
}

export function renderMap(figure: MapFigure, places: Record<string, Place>, geo: GeoData | null, messages: Messages, { locator = false } = {}): HTMLElement {
  const shown = figure.places.map((id) => places[id]!);
  const names = messages.list(shown.map((place) => place.name));
  if (!geo) return h('p', { class: 'map-fallback' }, names);

  const width = 480;
  const height = 320;
  const view = fitView(shown, width, height, locator ? 20 : MIN_DEGREES);
  const map = svg('svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': messages.map(names) },
    svg('path', { class: 'land', d: ringsPath(geo.land, view) }),
    svg('path', { class: 'lake', d: ringsPath(geo.lakes, view) }));

  for (const [from, to] of figure.connections) {
    const a = project(places[from]!, view);
    const b = project(places[to]!, view);
    const lift = Math.hypot(b.x - a.x, b.y - a.y) * 0.4;
    const control = { x: (a.x + b.x) / 2, y: Math.max(12, (a.y + b.y) / 2 - lift) };
    const angle = (Math.atan2(b.y - control.y, b.x - control.x) * 180) / Math.PI;
    map.append(
      svg('path', { class: 'route', d: `M${a.x} ${a.y}Q${control.x} ${control.y} ${b.x} ${b.y}` }),
      svg('path', { class: 'route-head', d: 'M-8 0L-20 -5L-20 5Z', transform: `translate(${b.x} ${b.y}) rotate(${angle})` }));
  }
  for (const place of shown) {
    const { x, y } = project(place, view);
    const label = LABEL_OFFSET[labelSide(place, x, width)];
    map.append(
      svg('circle', { class: place.area ? 'place area' : 'place', cx: x, cy: y, r: place.area ? 6 : 4.5 }),
      svg('text', { x: x + label.dx, y: y + label.dy, 'text-anchor': label.anchor }, place.name));
  }
  return h('figure', { class: 'map' }, map, figure.caption && h('figcaption', {}, figure.caption));
}
