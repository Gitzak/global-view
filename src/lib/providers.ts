import 'server-only';
const state = globalThis as typeof globalThis & { globalViewProviderCache?: Map<string, { expires: number; value: unknown }>; globalViewProviderPending?: Map<string, Promise<unknown>> };
const cache = state.globalViewProviderCache ||= new Map();
const pending = state.globalViewProviderPending ||= new Map();
export async function getJson(url: string, seconds = 3600, timeout = 9000) {
  const key = `${seconds}:${url}`;
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now()) { cache.delete(key); cache.set(key, cached); return cached.value as any; }
  if (pending.has(key)) return pending.get(key) as Promise<any>;
  if (pending.size > 64) throw new Error('Provider capacity reached');
  const task = (async () => {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeout), next: { revalidate: seconds }, headers: { 'User-Agent': 'GlobalView/1.0 (personal globe explorer)', Accept: 'application/json' } });
    if (!res.ok) throw new Error(`Provider returned ${res.status}`);
    const value = await res.json();
    if (value?.error || value?.success === false) throw new Error('Provider returned an error payload');
    cache.set(key, { value, expires: Date.now() + seconds * 1000 });
    while (cache.size > 256) cache.delete(cache.keys().next().value!);
    return value;
  })();
  pending.set(key, task);
  try { return await task; } finally { pending.delete(key); }
}
export const photon = (process.env.PHOTON_BASE_URL || '').replace(/\/$/, '');
export function normalizeFeature(feature: { properties: Record<string, string>; geometry: { coordinates: number[] } }) {
  const p = feature.properties;
  return { name: p.name || p.city || p.county || 'Selected location', country: p.country, countryCode: p.countrycode, region: p.state, lat: feature.geometry.coordinates[1], lon: feature.geometry.coordinates[0], kind: p.osm_value };
}
