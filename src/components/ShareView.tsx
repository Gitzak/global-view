'use client';
import {useEffect,useRef,useState} from 'react';
import {Check,Copy,Share2,X} from 'lucide-react';
export default function ShareView({getUrl,disabled}:{getUrl:()=>string|null;disabled:boolean}){
  const [url,setUrl]=useState(''),[copied,setCopied]=useState(false);
  const input=useRef<HTMLInputElement>(null),button=useRef<HTMLButtonElement>(null);
  useEffect(()=>{if(!url)return;function key(e:KeyboardEvent){if(e.key==='Escape'){setUrl('');button.current?.focus();}}document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key);},[url]);
  async function copy(value:string){try{await navigator.clipboard.writeText(value);setCopied(true);}catch{setCopied(false);setTimeout(()=>{input.current?.focus();input.current?.select();},0);}}
  return <div className="share-control"><button ref={button} className="share-trigger" disabled={disabled} aria-label="Share current view" aria-expanded={!!url} onClick={()=>{const value=getUrl();if(value){setUrl(value);setCopied(false);copy(value);}}}><Share2 size={17}/><span>Share view</span></button>
    {url&&<div className="share-popover" role="dialog" aria-label="Share this map view"><div className="results-title">SHARE THIS VIEW<button aria-label="Close sharing" onClick={()=>{setUrl('');button.current?.focus();}}><X size={16}/></button></div><p>Same place, zoom, map layer and perspective.</p><div className="share-link"><input ref={input} aria-label="View link" readOnly value={url} onFocus={e=>e.target.select()}/><button aria-label="Copy view link" onClick={()=>copy(url)}>{copied?<Check size={17}/>:<Copy size={17}/>}</button></div><small role="status">{copied?'Link copied.':'Select the link and copy it to share.'}</small></div>}
  </div>;
}
