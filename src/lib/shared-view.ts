import type { MapView } from './types';
export function parseSharedView(search: string): MapView | null | undefined {
  const p = new URLSearchParams(search);
  if (!p.has('lat') && !p.has('lon')) return;
  const numeric = (key: string, fallback: number) => p.has(key) && p.get(key)?.trim() ? Number(p.get(key)) : fallback;
  const lat = numeric('lat', NaN), lon = numeric('lon', NaN), height = numeric('h', 21000000);
  const heading = numeric('heading',0), pitch = numeric('pitch',-Math.PI/2), roll = numeric('roll',0);
  if (![lat,lon,height,heading,pitch,roll].every(Number.isFinite) || Math.abs(lat)>90 || Math.abs(lon)>180 || height<250 || height>45000000 || Math.abs(heading)>Math.PI*4 || Math.abs(pitch)>Math.PI || Math.abs(roll)>Math.PI*4) return null;
  const view: MapView = {lat,lon,height,heading,pitch,roll,flat:p.get('view')==='2d',streets:p.get('layer')==='streets',labels:p.get('labels')!=='0'};
  const plat = numeric('plat',NaN), plon = numeric('plon',NaN);
  if (p.has('place') && Number.isFinite(plat) && Number.isFinite(plon) && Math.abs(plat)<=90 && Math.abs(plon)<=180) view.selected = {name:p.get('place')!.slice(0,150),lat:plat,lon:plon,kind:p.get('kind')?.slice(0,30)};
  return view;
}
export function sharedViewUrl(href: string, view: MapView) {
  const url = new URL(href); url.search=''; url.hash='';
  const p = url.searchParams;
  for (const [key,value] of Object.entries({lat:view.lat,lon:view.lon,h:view.height,heading:view.heading,pitch:view.pitch,roll:view.roll})) p.set(key,value.toFixed(key==='h'?1:6));
  p.set('view',view.flat?'2d':'3d');p.set('layer',view.streets?'streets':'satellite');p.set('labels',view.labels?'1':'0');
  if(view.selected) { p.set('place',view.selected.name);p.set('plat',view.selected.lat.toFixed(6));p.set('plon',view.selected.lon.toFixed(6));if(view.selected.kind)p.set('kind',view.selected.kind); }
  return url.toString();
}
