import type maplibregl from 'maplibre-gl';
import { feature, mesh } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import world from 'world-atlas/countries-50m.json';

/**
 * Every country's land and borders, bundled (Natural Earth, public domain), so the globe
 * never depends on online tiles. Borders touching India or disputed with it are left out:
 * the Survey of India layer drawn on top is the only source for those.
 */
export function addWorldLayers(map: maplibregl.Map) {
  const topology = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
  const countries = topology.objects.countries;
  const name = (g: unknown) => (g as { properties?: { name?: string } }).properties?.name ?? '';
  const borders = mesh(topology, countries, (a, b) => {
    if (a === b) return false; // coastlines: the land/ocean contrast already shows them
    const pair = [name(a), name(b)];
    if (pair.includes('India') || pair.includes('Siachen Glacier')) return false;
    return !(pair.includes('Pakistan') && pair.includes('China'));
  });

  map.addSource('world-land', { type: 'geojson', data: feature(topology, countries) });
  map.addSource('world-borders', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: borders } });
  map.addLayer({ id: 'world-land-fill', type: 'fill', source: 'world-land', paint: { 'fill-color': '#35496a', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 5, 1, 6.5, 0] } });
  map.addLayer({
    id: 'world-land-active',
    type: 'fill',
    source: 'world-land',
    filter: ['==', ['get', 'name'], ''],
    paint: { 'fill-color': '#4f7cba', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 5, 1, 6.5, 0] },
  });
  map.addLayer({
    id: 'world-borders-line',
    type: 'line',
    source: 'world-borders',
    paint: { 'line-color': '#aac4e8', 'line-width': 1.4, 'line-opacity': 0.95 },
  });
}

type Ring = number[][];
const inside = ([x, y]: [number, number], ring: Ring) =>
  ring.reduce((hit, [xi, yi], i) => {
    const [xj, yj] = ring[(i + ring.length - 1) % ring.length];
    return yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi ? !hit : hit;
  }, false);

/** Light up the country a scene is about. India is left to its Survey of India layer. */
export function highlightCountry(map: maplibregl.Map, coord: [number, number]) {
  if (!map.getLayer('world-land-active')) return;
  const topology = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
  const all = feature(topology, topology.objects.countries).features.map((f) => {
    const g = f.geometry;
    const rings = (g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []).map((p) => p[0]);
    return { f, rings };
  });
  // Coastal launch pads can fall just outside the simplified coastline, so allow half a degree
  const near = (r: Ring) => r.some(([x, y]) => Math.hypot(x - coord[0], y - coord[1]) < 0.5);
  const found = (all.find((c) => c.rings.some((r) => inside(coord, r))) ?? all.find((c) => c.rings.some(near)))?.f;
  const name = found?.properties?.name ?? '';
  map.setFilter('world-land-active', ['==', ['get', 'name'], name === 'India' ? '' : name]);
}
