import { NextRequest, NextResponse } from 'next/server';
import { getJson } from '@/lib/providers';
import { satellitePhoto, type PlacePhoto } from '@/lib/place-photo';

type WikiPage = { title: string; pageimage?: string; thumbnail?: { source: string }; coordinates?: { lat: number; lon: number }[] };
function distance(lat: number, lon: number, otherLat: number, otherLon: number) {
  const rad = Math.PI / 180;
  const a = Math.sin((otherLat - lat) * rad / 2) ** 2 + Math.cos(lat * rad) * Math.cos(otherLat * rad) * Math.sin((otherLon - lon) * rad / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
}
function isPhoto(page: WikiPage) {
  return page.thumbnail?.source && page.pageimage && !/\.svg$|flag[_ ]of|coat[_ ]of|locator|location[_ ]map/i.test(page.pageimage);
}
function plain(value?: string) { return (value || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').trim(); }

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const lat = Number(p.get('lat')), lon = Number(p.get('lon'));
  if (!p.get('lat')?.trim() || !p.get('lon')?.trim() || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return NextResponse.json({ error: 'Invalid coordinates' }, { status: 400 });
  const name = p.get('name')?.trim().slice(0, 150) || '';
  const fallback = satellitePhoto({ lat, lon });
  let page: WikiPage | undefined;
  const representative = [
    { name: 'Rabat', title: 'Hassan Tower', lat: 34.0209, lon: -6.8416 },
    { name: 'Tokyo', title: 'Tokyo Tower', lat: 35.6762, lon: 139.6503 },
    { name: 'Swiss Alps', title: 'Swiss Alps', lat: 46.577, lon: 8.005 },
  ].find((item) => name.toLowerCase() === item.name.toLowerCase() && distance(lat, lon, item.lat, item.lon) < 50);
  const title = representative?.title || (!/^(selected|point in)\b/i.test(name) ? name : '');
  try {
    if (title) {
      const result = await getJson(`https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&prop=pageimages%7Ccoordinates&piprop=thumbnail%7Cname&pithumbsize=240&titles=${encodeURIComponent(title)}`, 86400, 6000);
      const candidate: WikiPage | undefined = result.query?.pages?.[0];
      const coords = candidate?.coordinates?.[0];
      // Require geographic agreement; a shared place name alone is not enough.
      if (candidate && isPhoto(candidate) && coords && distance(lat, lon, coords.lat, coords.lon) < 100) page = candidate;
    }
    if (!page) {
      const nearby = await getJson(`https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&generator=geosearch&ggscoord=${lat}%7C${lon}&ggsradius=10000&ggslimit=8&prop=pageimages%7Ccoordinates&piprop=thumbnail%7Cname&pithumbsize=240`, 86400, 6000);
      page = (nearby.query?.pages as WikiPage[] | undefined)?.filter((item) => isPhoto(item) && item.coordinates?.[0]).sort((a, b) => distance(lat, lon, a.coordinates![0].lat, a.coordinates![0].lon) - distance(lat, lon, b.coordinates![0].lat, b.coordinates![0].lon))[0];
    }
    if (!page?.thumbnail || !page.pageimage) return NextResponse.json({ photo: fallback }, { headers: { 'Cache-Control': 'public, max-age=3600' } });
    const file = page.pageimage;
    let attribution = 'Wikimedia Commons contributors';
    let license: string | undefined;
    let sourceUrl = `https://en.wikipedia.org/wiki/File:${encodeURIComponent(file)}`;
    try {
      const metadata = await getJson(`https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&prop=imageinfo&iiprop=extmetadata%7Curl&titles=${encodeURIComponent(`File:${file}`)}`, 86400, 4000);
      const imageInfo = metadata.query?.pages?.[0]?.imageinfo?.[0];
      const info = imageInfo?.extmetadata;
      attribution = plain(info?.Artist?.value) || attribution;
      license = plain(info?.LicenseShortName?.value) || undefined;
      if (imageInfo?.descriptionurl?.startsWith('https://')) sourceUrl = imageInfo.descriptionurl;
      if (/fair.?use|non.free/i.test(license || '')) return NextResponse.json({ photo: fallback });
    } catch { /* The original file page always supplies full attribution and licensing. */ }
    const photo: PlacePhoto = {
      url: page.thumbnail.source,
      title: page.title,
      sourceUrl,
      attribution, license, kind: 'photo',
    };
    return NextResponse.json({ photo }, { headers: { 'Cache-Control': 'public, max-age=86400' } });
  } catch {
    return NextResponse.json({ photo: fallback }, { headers: { 'Cache-Control': 'public, max-age=300' } });
  }
}
