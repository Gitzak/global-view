'use client';
import { useEffect, useRef, useState } from 'react';
import { Info, MapPin } from 'lucide-react';
import type { Place } from '@/lib/types';
import { satellitePhoto, type PlacePhoto } from '@/lib/place-photo';

const requests = new Map<string, Promise<PlacePhoto>>();
function photoFor(place: Place) {
  const query = new URLSearchParams({ lat: place.lat.toFixed(6), lon: place.lon.toFixed(6), name: place.name });
  const key = query.toString();
  if (!requests.has(key)) requests.set(key, fetch(`/api/photo?${query}`).then(async (res) => {
    if (!res.ok) throw new Error('Photo unavailable');
    return (await res.json()).photo as PlacePhoto;
  }).catch(() => satellitePhoto(place)));
  while(requests.size>100)requests.delete(requests.keys().next().value!);
  return requests.get(key)!;
}

export default function PlaceThumbnail({ place, onSelect }: { place: Place; onSelect: () => void }) {
  const element = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [photo, setPhoto] = useState<PlacePhoto>(() => satellitePhoto(place));
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setVisible(true); observer.disconnect(); } }, { rootMargin: '80px' });
    if (element.current) observer.observe(element.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!visible) return;
    let active = true;
    photoFor(place).then((value) => { if (active) { setPhoto(value); setFailed(false); } });
    return () => { active = false; };
  }, [visible, place.name, place.lat, place.lon]);
  const credit = `${photo.title} · ${photo.attribution}${photo.license ? ` · ${photo.license}` : ''}`;
  return <div className="place-thumbnail" ref={element}>
    <button className="photo-select" onClick={onSelect} aria-label={`Explore ${place.name}`}>
      {visible && !failed ? <img src={photo.url} alt={photo.kind === 'photo' ? `${photo.title} — ${place.name}` : `Satellite view near ${place.name}`} loading="lazy" onError={() => { if (photo.kind === 'photo') setPhoto(satellitePhoto(place)); else setFailed(true); }} /> : <MapPin size={20} aria-hidden="true" />}
    </button>
    {!failed && visible && <a className="photo-credit" href={photo.sourceUrl} target="_blank" rel="noreferrer" title={credit} aria-label={`Image source for ${place.name}: ${credit}`}><Info size={11} /></a>}
  </div>;
}
