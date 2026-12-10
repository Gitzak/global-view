import data from '@/data/countries.json';
import type { Place } from './types';
// Natural Earth 1:50m is a generalized dataset, not a cadastral boundary service.
type Geometry = { type: string; coordinates: unknown };
type Country = { properties: { name: string; code: string; lon: number; lat: number }; geometry: Geometry };
const features = data.features as Country[];
function inRing(lon: number, lat: number, ring: number[][]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function inPolygon(lon: number, lat: number, rings: number[][][]) {
  return inRing(lon, lat, rings[0]) && !rings.slice(1).some((hole) => inRing(lon, lat, hole));
}
export function countryAt(lat: number, lon: number) {
  return features.find((f) => f.geometry.type === 'Polygon'
    ? inPolygon(lon, lat, f.geometry.coordinates as number[][][])
    : (f.geometry.coordinates as number[][][][]).some((p) => inPolygon(lon, lat, p)))?.properties;
}
export function searchCountries(q: string): Place[] {
  return features.filter((f) => f.properties.name.toLowerCase().includes(q.toLowerCase())).slice(0, 4).map(({ properties: p }) => ({ name: p.name, country: p.name, countryCode: p.code, lat: p.lat, lon: p.lon, kind: 'country' }));
}
