'use client';
import { useEffect,useRef,useState } from 'react';
import { ArrowUpRight,LoaderCircle,MapPin,Search,X } from 'lucide-react';
import type { Place } from '@/lib/types';
import { localSuggestions,normalizeSearch,uniquePlaces } from '@/lib/search';
import { readCache,writeCache } from '@/lib/client-cache';

export default function PlaceSearch({onSelect}:{onSelect:(p:Place)=>void}) {
  const [query,setQuery]=useState(''),[results,setResults]=useState<Place[]>([]),[open,setOpen]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[highlight,setHighlight]=useState(-1);
  const input=useRef<HTMLInputElement>(null),controller=useRef<AbortController|null>(null),allowOpen=useRef(false),skip=useRef(false),sequence=useRef(0);
  useEffect(()=>{
    if(skip.current){skip.current=false;return;}
    controller.current?.abort(); const id=++sequence.current,q=query.trim();
    if(q.length<2)return;
    const key=`search:${normalizeSearch(q)}`,cached=readCache<Place[]>(key);
    if(cached){setResults(cached);setBusy(false);setMessage(cached.length?'':'No places found. Try another spelling.');return;}
    const abort=new AbortController();controller.current=abort;
    const timer=setTimeout(async()=>{
      if(abort.signal.aborted||sequence.current!==id)return;
      setBusy(true);
      try {
        const res=await fetch(`/api/search?q=${encodeURIComponent(q)}`,{signal:abort.signal});
        const data=await res.json();if(!res.ok)throw new Error(data.error);
        if(abort.signal.aborted||sequence.current!==id)return;
        const places=uniquePlaces([...data.results,...localSuggestions(q)]);
        writeCache(key,places,300000);setResults(places);setHighlight(-1);setMessage(places.length?'':'No places found. Try another spelling.');if(allowOpen.current)setOpen(true);
      } catch {if(!abort.signal.aborted&&sequence.current===id)setMessage(localSuggestions(q).length?'Showing offline suggestions.':'Search unavailable. You can still click the map.');}
      finally {if(!abort.signal.aborted&&sequence.current===id)setBusy(false);}
    },350);
    return ()=>{clearTimeout(timer);abort.abort();};
  },[query]);
  useEffect(()=>{if(open&&highlight>=0)document.getElementById(`place-option-${highlight}`)?.scrollIntoView({block:'nearest'});},[open,highlight]);
  function choose(p:Place){allowOpen.current=false;skip.current=true;sequence.current++;controller.current?.abort();setBusy(false);setQuery(p.name);setOpen(false);setHighlight(-1);input.current?.blur();onSelect(p);}
  function close(){allowOpen.current=false;sequence.current++;controller.current?.abort();setBusy(false);setOpen(false);setHighlight(-1);}
  return <div className="search-wrap" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))close();}}>
    <form className="searchbox" onSubmit={e=>{e.preventDefault();if(results.length)choose(results[highlight<0?0:highlight]);else{allowOpen.current=true;setOpen(query.trim().length>=2);}}}>
      <Search size={18}/><input ref={input} role="combobox" aria-label="Search countries, cities, places" aria-autocomplete="list" aria-expanded={open} aria-controls="place-options" aria-activedescendant={open&&highlight>=0?`place-option-${highlight}`:undefined} placeholder="Search a country or city" value={query} maxLength={150} autoComplete="off"
        onFocus={()=>{allowOpen.current=true;if(query.trim().length>=2)setOpen(true);}}
        onChange={e=>{controller.current?.abort();sequence.current++;allowOpen.current=true;setQuery(e.target.value);setResults(localSuggestions(e.target.value));setHighlight(-1);setBusy(false);setMessage('');setOpen(e.target.value.trim().length>=2);}}
        onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();close();}if((e.key==='ArrowDown'||e.key==='ArrowUp')&&results.length){e.preventDefault();setOpen(true);setHighlight(i=>e.key==='ArrowDown'?(i+1)%results.length:(i<=0?results.length-1:i-1));}}}/>
      <button aria-label="Search places" type="submit">{busy?<LoaderCircle size={17} className="spin"/>:<span>↵</span>}</button>
    </form>
    {open&&<div className="search-results"><div className="results-title"><span>{busy?'SEARCHING…':'PLACES'}</span><button aria-label="Close search results" onMouseDown={e=>e.preventDefault()} onClick={close}><X size={14}/></button></div>
      <div id="place-options" role="listbox" aria-label="Suggested places">{results.map((p,i)=><button type="button" role="option" aria-selected={i===highlight} id={`place-option-${i}`} tabIndex={-1} className={`search-result ${i===highlight?'is-highlighted':''}`} key={`${p.name}-${p.lat}-${p.lon}`} onMouseDown={e=>e.preventDefault()} onClick={()=>choose(p)}><MapPin size={16}/><span><strong>{p.name}</strong><small>{[p.region,p.country].filter(Boolean).join(', ')}{p.kind==='country'?' · Country':''}</small></span><ArrowUpRight size={15}/></button>)}</div>
      {message&&<p role="status">{message}</p>}{!busy&&results.length>0&&<small className="search-hint">↑ ↓ to browse · Enter to explore · Esc to close</small>}
    </div>}
  </div>;
}
