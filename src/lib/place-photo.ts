import type { Place } from './types';

export type PlacePhoto = {
  url: string;
  title: string;
  sourceUrl: string;
  attribution: string;
  license?: string;
  kind: 'photo' | 'satellite';
};

export function satellitePhoto(place: Pick<Place, 'lat' | 'lon'>): PlacePhoto {
  const zoom = 12, tiles = 2 ** zoom;
  const lat = Math.max(-85.051128, Math.min(85.051128, place.lat));
  const latitude = lat * Math.PI / 180;
  const x = Math.max(0, Math.min(tiles - 1, Math.floor((place.lon + 180) / 360 * tiles)));
  const y = Math.max(0, Math.min(tiles - 1, Math.floor((1 - Math.asinh(Math.tan(latitude)) / Math.PI) / 2 * tiles)));
  return {
    url: `https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${zoom}/${y}/${x}`,
    title: 'Satellite imagery near the selected coordinates',
    sourceUrl: `https://www.arcgis.com/home/webmap/viewer.html?center=${place.lon},${place.lat}&level=${zoom}`,
    attribution: 'Esri, Maxar, Earthstar Geographics and the GIS User Community',
    kind: 'satellite',
  };
}
