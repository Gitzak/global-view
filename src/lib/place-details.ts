import 'server-only';
import { getJson, normalizeFeature, photon } from './providers';
import type { PlaceDetails } from './types';
import { countryAt } from './countries';
import countryFacts from '@/data/country-facts.json';

export async function loadPlace(lat: number, lon: number, name: string | null, part: string): Promise<PlaceDetails> {
  const boundary = countryAt(lat, lon);
  const code = boundary?.code && boundary.code !== '-99' ? boundary.code.toUpperCase() : undefined;
  const base: PlaceDetails = {
    place: { name: name?.trim().slice(0, 150) || (boundary ? `Point in ${boundary.name}` : 'Selected coordinates'), country: boundary?.name, countryCode: code, lat, lon }, unavailable: [],
  };
  const facts = countryFacts[code as keyof typeof countryFacts];
  if (facts) base.country = { ...facts };
  const tasks: Promise<void>[] = [];
  if (part !== 'extra') tasks.push((async () => {
    try {
      const data = await getJson(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&timezone=auto`, 900, 2800);
      if (!data.current) throw new Error('No weather');
      const w = data.current;
      base.weather = { temperature: w.temperature_2m, apparent: w.apparent_temperature, humidity: w.relative_humidity_2m, wind: w.wind_speed_10m, code: w.weather_code, time: w.time, timezone: data.timezone, elevation: data.elevation };
    } catch { base.unavailable.push('Weather'); }
  })());
  if (part !== 'core') {
    if (code && base.country) tasks.push((async () => {
      try {
        const data = await getJson(`https://api.worldbank.org/v2/country/${code}/indicator/SP.POP.TOTL?format=json&mrnev=1`, 86400, 2800);
        const observation = data?.[1]?.[0];
        if (typeof observation?.value !== 'number') throw new Error('No observation');
        base.country!.population = observation.value; base.country!.populationYear = observation.date;
      } catch { base.unavailable.push('Population'); }
    })());
    tasks.push((async () => {
      try {
        const data = await getJson(`https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&generator=geosearch&ggscoord=${lat}%7C${lon}&ggsradius=10000&ggslimit=1&prop=extracts%7Cpageimages%7Cinfo%7Ccoordinates&inprop=url&exintro=1&explaintext=1&exsentences=3&piprop=thumbnail&pithumbsize=480`, 3600, 3000);
        const article = data.query?.pages?.[0];
        if (article?.extract && article.fullurl) {
          const coords = article.coordinates?.[0], rad = Math.PI / 180;
          const a = coords ? Math.sin((coords.lat-lat)*rad/2)**2 + Math.cos(lat*rad)*Math.cos(coords.lat*rad)*Math.sin((coords.lon-lon)*rad/2)**2 : undefined;
          base.article = { title: article.title, extract: article.extract, url: article.fullurl, image: article.thumbnail?.source, distance: a === undefined ? undefined : 6371000*2*Math.atan2(Math.sqrt(a),Math.sqrt(Math.max(0,1-a))) };
        }
      } catch { base.unavailable.push('Nearby story'); }
    })());
    if (photon) tasks.push((async () => {
      try {
        const data = await getJson(`${photon}/reverse?lat=${lat}&lon=${lon}&limit=1&lang=en`, 3600, 2200);
        if (data.features?.[0] && !name) base.place.name = normalizeFeature(data.features[0]).name;
      } catch { base.unavailable.push('Nearest address'); }
    })());
  }
  await Promise.all(tasks);
  return base;
}
