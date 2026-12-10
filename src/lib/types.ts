export type Place = { name: string; country?: string; countryCode?: string; region?: string; lat: number; lon: number; kind?: string };
export type SavedPlace = Place & { note: string; collection: 'Favorites' | 'To visit' };
export type MapView = { lat: number; lon: number; height: number; heading: number; pitch: number; roll: number; flat: boolean; streets: boolean; labels: boolean; selected?: Place };
export type PlaceDetails = {
  place: Place;
  weather?: { temperature: number; apparent: number; humidity: number; wind: number; code: number; time: string; timezone: string; elevation: number };
  country?: { name: string; capital: string; population?: number; populationYear?: string; region: string; languages: string[]; currencies: string[]; flag: string; area: number };
  article?: { title: string; extract: string; url: string; image?: string; distance?: number };
  unavailable: string[];
};
