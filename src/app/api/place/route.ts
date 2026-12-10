import { NextRequest, NextResponse } from 'next/server';
import { loadPlace } from '@/lib/place-details';
export async function GET(req: NextRequest) {
  const started = performance.now(), p = req.nextUrl.searchParams;
  const lat = Number(p.get('lat')), lon = Number(p.get('lon'));
  if (!p.get('lat')?.trim() || !p.get('lon')?.trim() || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return NextResponse.json({ error: 'Invalid coordinates' }, { status: 400 });
  const part = p.get('part') || 'full';
  if (!['core', 'extra', 'full'].includes(part)) return NextResponse.json({ error: 'Invalid section' }, { status: 400 });
  const result = await loadPlace(lat, lon, p.get('name'), part);
  return NextResponse.json(result, { headers: { 'Server-Timing': `${part};dur=${(performance.now()-started).toFixed(1)}`, 'Cache-Control': 'no-store' } });
}
