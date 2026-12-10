import index from '@/data/search-index.json';
import type { Place } from './types';
export const normalizeSearch = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
export function canonicalSearch(text:string){const q=normalizeSearch(text);return ({usa:'united states of america',uk:'united kingdom',uae:'united arab emirates'} as Record<string,string>)[q]||q;}
export function localSuggestions(query: string): Place[] {
  const q = normalizeSearch(query);
  const target=canonicalSearch(query);
  if (q.length < 2) return [];
  return (index as Place[]).map((p) => {
    const name = normalizeSearch(p.name);
    const rank = name === target || (p.kind==='country'&&p.countryCode?.toLowerCase()===q) ? 0 : name.startsWith(target) ? 1 : name.split(/\s/).some((word) => word.startsWith(target)) ? 2 : name.includes(target) ? 3 : 99;
    return { p, rank };
  }).filter((p) => p.rank < 99).sort((a,b) => a.rank - b.rank || (a.p.kind === 'country' ? -1 : 1)).slice(0, 6).map(({p}) => p);
}
export function uniquePlaces(places: Place[]) {
  const result:Place[]=[];
  for(const p of places){if(result.some(item=>normalizeSearch(item.name)===normalizeSearch(p.name)&&(item.countryCode||item.country)===(p.countryCode||p.country)&&item.kind===p.kind&&Math.abs(item.lat-p.lat)<.1&&Math.abs(item.lon-p.lon)<.1))continue;result.push(p);if(result.length===8)break;}
  return result;
}
