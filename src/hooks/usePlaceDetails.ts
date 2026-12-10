'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Place, PlaceDetails } from '@/lib/types';
import { forgetCache, readCache, writeCache } from '@/lib/client-cache';

export function usePlaceDetails() {
  const [selected,setSelected] = useState<Place|null>(null);
  const [details,setDetails] = useState<PlaceDetails|null>(null);
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState('');
  const active = useRef<AbortController|null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>|null>(null);
  const generation = useRef(0);
  const cancel = useCallback(() => { generation.current++;active.current?.abort();if(timer.current)clearTimeout(timer.current); },[]);
  useEffect(()=>cancel,[cancel]);
  const inspect = useCallback((place: Place, force=false) => {
    cancel(); const id=generation.current;
    const controller=new AbortController();active.current=controller;
    setSelected(place);setDetails(null);setError('');setLoading(true);
    const params=new URLSearchParams({lat:place.lat.toFixed(6),lon:place.lon.toFixed(6)});
    if(!/^(Selected location|Selected coordinates)$/.test(place.name))params.set('name',place.name);
    const fragments: Partial<Record<'core'|'extra',PlaceDetails>>={};
    const merge=()=>{
      if(id!==generation.current||controller.signal.aborted)return;
      const core=fragments.core, extra=fragments.extra;
      const value:PlaceDetails={place:{...place,...core?.place,...extra?.place},unavailable:[...new Set([...(core?.unavailable||[]),...(extra?.unavailable||[])])],weather:core?.weather,article:extra?.article};
      if(core?.country||extra?.country)value.country={...core?.country,...extra?.country} as NonNullable<PlaceDetails['country']>;
      setDetails(value);setSelected(value.place);
    };
    const keys={core:`place:${params}:core`,extra:`place:${params}:extra`};
    for(const part of ['core','extra'] as const){if(force)forgetCache(keys[part]);const cached=readCache<PlaceDetails>(keys[part]);if(cached)fragments[part]=cached;}
    if(fragments.core||fragments.extra)merge();
    if(fragments.core&&fragments.extra){setLoading(false);return;}
    // Coalesce rapid clicks, while highlighting the selected point immediately.
    timer.current=setTimeout(async()=>{
      const results=await Promise.allSettled((['core','extra'] as const).map(async part=>{
        if(fragments[part])return;
        const res=await fetch(`/api/place?${params}&part=${part}`,{signal:controller.signal});
        if(!res.ok)throw new Error('Location service unavailable');
        const data:PlaceDetails=await res.json();
        if(controller.signal.aborted||id!==generation.current)return;
        writeCache(keys[part],data,data.unavailable.length?15000:part==='core'?300000:3600000);
        fragments[part]=data;merge();
      }));
      if(controller.signal.aborted||id!==generation.current)return;
      const failed=results.filter(r=>r.status==='rejected').length;
      if(failed===2)setError('Could not reach location services. Your coordinates are preserved.');
      else if(failed)setDetails(d=>d?{...d,unavailable:[...d.unavailable,'Some location services']}:d);
      setLoading(false);
    },160);
  },[cancel]);
  const clear=useCallback(()=>{cancel();setSelected(null);setDetails(null);setLoading(false);setError('');},[cancel]);
  return {selected,details,loading,error,inspect,clear};
}
