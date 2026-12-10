import type { Place, SavedPlace } from './types';
export const samePlace = (a: Place, b: Place) => Math.abs(a.lat-b.lat) < .0001 && Math.abs(a.lon-b.lon) < .0001;
export function normalizeSaved(value: unknown): SavedPlace[] {
  if (!Array.isArray(value)) return [];
  return value.filter((p) => p && typeof p.name === 'string' && Number.isFinite(p.lat) && Number.isFinite(p.lon) && Math.abs(p.lat)<=90 && Math.abs(p.lon)<=180).slice(0,50).map((p) => ({
    ...p, name: p.name.slice(0,150), note: typeof p.note === 'string' ? p.note.slice(0,500) : '', collection: p.collection === 'To visit' ? 'To visit' : 'Favorites',
  }));
}
