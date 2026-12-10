'use client';
import {useState} from 'react';
import {ArrowUpRight,Bookmark,Pencil,X} from 'lucide-react';
import type {Place,SavedPlace} from '@/lib/types';
import {samePlace} from '@/lib/saved';
import PlaceThumbnail from './PlaceThumbnail';

export default function SavedPlaces({places,onSelect,onChange}:{places:SavedPlace[];onSelect:(p:Place)=>void;onChange:(p:SavedPlace[])=>void}){
  const [filter,setFilter]=useState('All'),[editing,setEditing]=useState<string|null>(null);
  const shown=places.filter(p=>filter==='All'||p.collection===filter);
  function update(p:SavedPlace,patch:Partial<SavedPlace>){onChange(places.map(item=>samePlace(p,item)?{...item,...patch}:item));}
  return <><div className="collection-filters" aria-label="Saved collections">{['All','Favorites','To visit'].map(name=><button key={name} aria-pressed={filter===name} onClick={()=>setFilter(name)}>{name}</button>)}</div>
    <div className="destination-list">{shown.length?shown.map(p=>{const key=`${p.lat}:${p.lon}`;return <div className="saved-entry" key={key}>
      <div className="destination-item saved-item"><PlaceThumbnail place={p} onSelect={()=>onSelect(p)}/><button className="saved-place" onClick={()=>onSelect(p)}><span><strong>{p.name}</strong><small>{p.country||`${p.lat.toFixed(3)}, ${p.lon.toFixed(3)}`}</small></span><ArrowUpRight size={17}/></button></div>
      <div className="saved-entry-meta"><span>{p.collection}</span><button aria-label={`Edit note for ${p.name}`} aria-expanded={editing===key} onClick={()=>setEditing(editing===key?null:key)}><Pencil size={12}/>Note</button><button aria-label={`Remove ${p.name} from saved`} onClick={()=>onChange(places.filter(item=>!samePlace(item,p)))}><X size={13}/></button></div>
      {editing===key?<div className="saved-editor"><label>Collection<select aria-label={`Collection for ${p.name}`} value={p.collection} onChange={e=>update(p,{collection:e.target.value as SavedPlace['collection']})}><option>Favorites</option><option>To visit</option></select></label><label>Personal note<textarea aria-label={`Note for ${p.name}`} placeholder="What would you like to remember?" maxLength={500} value={p.note} onChange={e=>update(p,{note:e.target.value})}/></label><small>{p.note.length}/500 · Saved on this browser</small></div>:p.note&&<p className="saved-note">{p.note}</p>}
    </div>}):<div className="empty-saved"><Bookmark size={25}/><p>{places.length?'No places in this collection yet.':'Keep a little piece of the world.'}</p><span>{places.length?'Change a saved place’s collection using its Note button.':'Explore a place and tap the bookmark to save it here.'}</span></div>}</div></>;
}
