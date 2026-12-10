import { NextRequest, NextResponse } from 'next/server';
import { getJson, normalizeFeature, photon } from '@/lib/providers';
import type { Place } from '@/lib/types';
import { canonicalSearch, localSuggestions, normalizeSearch, uniquePlaces } from '@/lib/search';
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q')?.trim();
  if (!q || q.length < 2 || q.length > 150) return NextResponse.json({ error: 'Enter 2–150 characters.' }, { status: 400 });
  try {
    const local = localSuggestions(q);
    const countries=local.filter(p=>p.kind==='country');
    if (countries.some((p) => normalizeSearch(p.name) === canonicalSearch(q)||p.countryCode?.toLowerCase()===normalizeSearch(q))) return NextResponse.json({ results: local }, { headers: { 'Cache-Control': 'public, max-age=3600' } });
    const [cities, localities] = await Promise.allSettled([
      getJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(normalizeSearch(q))}&count=6&language=en&format=json`, 3600, 2800),
      photon ? getJson(`${photon}/api/?q=${encodeURIComponent(q)}&limit=4&lang=en`, 3600, 3000) : Promise.resolve(null),
    ]);
    const cityResults: Place[] = cities.status === 'fulfilled' ? (cities.value.results || []).map((c: { name: string; country: string; country_code: string; admin1: string; latitude: number; longitude: number; feature_code?: string }) => ({ name: c.name, country: c.country, countryCode: c.country_code, region: c.admin1, lat: c.latitude, lon: c.longitude, kind: c.feature_code==='PCLI'?'country':'city' })) : [];
    const extras: Place[] = localities.status === 'fulfilled' && localities.value?.features ? localities.value.features.map(normalizeFeature) : [];
    const results = uniquePlaces([...countries, ...cityResults, ...extras, ...local]);
    if (!results.length && cities.status === 'rejected') throw new Error('Search unavailable');
    return NextResponse.json({ results }, { headers: { 'Cache-Control': 'public, max-age=300' } });
  } catch { return NextResponse.json({ error: 'Place search is temporarily unavailable. You can still click the globe.' }, { status: 503 }); }
}
