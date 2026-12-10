'use client';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import dynamic from 'next/dynamic';
import { ArrowUpRight, Bookmark, Check, Compass, Crosshair, Globe2, Info, Layers, LoaderCircle, MapPin, Minus, MousePointer2, Pause, Play, Plus, Search, SlidersHorizontal, Sun, Wind, X, Droplets, ExternalLink, Navigation } from 'lucide-react';
import type { GlobeHandle } from './Globe';
import type { Place, SavedPlace } from '@/lib/types';
import PlaceThumbnail from './PlaceThumbnail';
import PlaceSearch from './PlaceSearch';
import SavedPlaces from './SavedPlaces';
import ShareView from './ShareView';
import { usePlaceDetails } from '@/hooks/usePlaceDetails';
import { normalizeSaved, samePlace } from '@/lib/saved';
import { parseSharedView, sharedViewUrl } from '@/lib/shared-view';
import { PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen, ChevronUp, ChevronDown } from 'lucide-react';
const Globe = dynamic(() => import('./Globe'), { ssr: false });
const destinations: (Place & { caption: string; tag: string })[] = [
  { name: 'Rabat', country: 'Morocco', lat: 34.0209, lon: -6.8416, caption: 'Morocco’s capital, between river and ocean.', tag: 'CULTURE' },
  { name: 'Swiss Alps', country: 'Switzerland', lat: 46.577, lon: 8.005, caption: 'A little closer to the clouds.', tag: 'NATURE' },
  { name: 'Tokyo', country: 'Japan', lat: 35.6762, lon: 139.6503, caption: 'Where tomorrow meets tradition.', tag: 'CITY LIFE' },
];
const fmt = (v: number) => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(v);
function coordinate(v: number, lat: boolean) { return `${Math.abs(v).toFixed(3)}° ${lat ? v >= 0 ? 'N' : 'S' : v >= 0 ? 'E' : 'W'}`; }
function weatherLabel(code: number) { return code === 0 ? 'Clear sky' : code < 4 ? 'Partly cloudy' : code < 49 ? 'Foggy' : code < 68 ? 'Rainy' : code < 78 ? 'Snowy' : code < 90 ? 'Showers' : 'Thunderstorms'; }
export default function Explorer() {
  const globe = useRef<GlobeHandle>(null);
  const { selected, details, loading, error, inspect: loadPlace, clear: clearPlace } = usePlaceDetails();
  const [rotating,setRotating]=useState(false),[labels,setLabels]=useState(true),[flat,setFlat]=useState(false),[streets,setStreets]=useState(false),[layersOpen,setLayersOpen]=useState(false);
  const [tab,setTab]=useState('explore'),[sources,setSources]=useState(false);
  const [saved,setSaved]=useState<SavedPlace[]>([]),[storageReady,setStorageReady]=useState(false),[storageError,setStorageError]=useState('');
  const [leftOpen,setLeftOpen]=useState(true),[infoOpen,setInfoOpen]=useState(true),[infoExpanded,setInfoExpanded]=useState(false),[globeReady,setGlobeReady]=useState(false),[viewError,setViewError]=useState('');
  const [camera,setCamera]=useState({lat:24,lon:8,height:21000000});
  const current=details?.place||selected;
  const restored=useRef(false);
  useEffect(()=>{
    try {setSaved(normalizeSaved(JSON.parse(localStorage.getItem('atlas-places')||'[]')));}catch{setStorageError('Saved places could not be read from this browser.');}
    setStorageReady(true);
    const media=window.matchMedia('(max-width:760px)');
    if(media.matches)setLeftOpen(false);
    const change=()=>{setLeftOpen(!media.matches);setInfoExpanded(false);};
    media.addEventListener('change',change);
    return()=>media.removeEventListener('change',change);
  },[]);
  useEffect(()=>{if(storageReady)try{localStorage.setItem('atlas-places',JSON.stringify(saved));setStorageError('');}catch{setStorageError('Browser storage is unavailable. Changes last for this visit only.');}},[saved,storageReady]);
  useEffect(()=>{
    if(!sources)return;
    const previous=document.activeElement as HTMLElement|null,dialog=document.querySelector<HTMLElement>('.sources-modal');
    dialog?.querySelector<HTMLButtonElement>('button')?.focus();
    const key=(e:KeyboardEvent)=>{if(e.key==='Escape')setSources(false);if(e.key==='Tab'&&dialog){const items=dialog.querySelectorAll<HTMLElement>('a[href],button,input'),first=items[0],last=items[items.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}};
    document.addEventListener('keydown',key);const old=document.body.style.overflow;document.body.style.overflow='hidden';
    return()=>{document.removeEventListener('keydown',key);document.body.style.overflow=old;previous?.focus();};
  },[sources]);
  const inspect=useCallback((p:Place,fly=false,force=false)=>{
    setInfoOpen(true);setInfoExpanded(false);setRotating(false);setLayersOpen(false);
    if(window.matchMedia('(max-width:760px)').matches)setLeftOpen(false);
    if(fly)globe.current?.flyTo(p);
    loadPlace(p,force);
  },[loadPlace]);
  const handleReady=useCallback(()=>{
    setGlobeReady(true);
    if(restored.current)return;restored.current=true;
    const view=parseSharedView(window.location.search);
    if(view===null){setViewError('This shared view has invalid coordinates. Showing the globe instead.');return;}
    if(view){setFlat(view.flat);setStreets(view.streets);setLabels(view.labels);globe.current?.restore(view);if(view.selected)inspect(view.selected);}
  },[inspect]);
  const onMove=useCallback((lat:number,lon:number,height:number)=>setCamera({lat,lon,height}),[]);
  const isSaved=!!current&&saved.some(p=>samePlace(p,current));
  function toggleSaved(){if(current)setSaved(items=>isSaved?items.filter(p=>!samePlace(p,current)):[...items.slice(-49),{...current,note:'',collection:'Favorites'}]);}
  function closePlace(){clearPlace();globe.current?.clearSelection();setInfoExpanded(false);}
  function selectTab(value:string){setTab(value);setLeftOpen(true);if(window.matchMedia('(max-width:760px)').matches)setInfoOpen(false);}
  function getShareUrl(){const view=globe.current?.getView();if(!view)return null;view.selected=current||undefined;const url=sharedViewUrl(window.location.href,view);window.history.replaceState(null,'',url);return url;}

  return <main className={`atlas-app ${current ? 'has-place' : ''} ${leftOpen ? 'places-open' : ''}`}>
    <div className="space-grain" />
    <Globe ref={globe} onSelect={inspect} onMove={onMove} onReady={handleReady} rotating={rotating} labels={labels} />
    <header className="topbar">
      <a className="brand" href="/" aria-label="Global View home"><span className="brand-mark" aria-hidden="true"><Globe2 size={25} strokeWidth={1.5} /></span>Global View</a>
      <nav aria-label="Main navigation"><button className={tab === 'explore' ? 'nav-active' : ''} onClick={() => selectTab('explore')}>Explore</button><button className={tab === 'saved' ? 'nav-active' : ''} onClick={() => selectTab('saved')}><span className="desktop-nav-label">Saved places</span><span className="mobile-nav-label">Saved</span>{saved.length > 0 && <span className="count">{saved.length}</span>}</button><button onClick={() => setSources(true)}>About the data <ArrowUpRight size={13} /></button></nav>
      <ShareView getUrl={getShareUrl} disabled={!globeReady}/>
    </header>
    <section className="left-panel" id="places-panel" aria-label="Discover places" hidden={!leftOpen}>
      <div className="panel-headingbar"><span>{tab==='saved'?'YOUR COLLECTION':'EXPLORE THE WORLD'}</span><button aria-label="Hide places panel" aria-controls="places-panel" aria-expanded={leftOpen} onClick={()=>setLeftOpen(false)}><PanelLeftClose size={18}/></button></div>
      <div className="eyebrow"><span /> YOUR WINDOW TO THE WORLD</div>
      <h1>A little curiosity.<br /><span>An entire planet.</span></h1>
      <p className="intro">Go somewhere new. Find a different perspective.<br className="desktop-break" /> There’s a whole world out there.</p>
      <PlaceSearch onSelect={p=>inspect(p,true)}/>
      <div className="discover-title"><h2>{tab === 'saved' ? 'Your collection' : 'A good place to start'}</h2><span>{tab === 'saved' ? `${saved.length} PLACES` : 'A LITTLE INSPIRATION'}</span></div>
      {tab==='explore'?<div className="destination-list">{destinations.map(p=><div className="destination-item" key={p.name}>
        <PlaceThumbnail place={p} onSelect={()=>inspect(p,true)}/><button className="destination" onClick={()=>inspect(p,true)}><span className="destination-text"><small>{p.country} <span>· {p.tag}</span></small><strong>{p.name}</strong><span>{p.caption}</span></span><ArrowUpRight size={18} className="destination-arrow"/></button>
      </div>)}</div>:<SavedPlaces places={saved} onSelect={p=>inspect(p,true)} onChange={setSaved}/>}
      {storageError && <p className="notice">{storageError}</p>}
      <div className="explorer-note"><MousePointer2 size={16} /><span>Drag to explore. Scroll to get closer.<br /><strong>Click anywhere. Discover something.</strong></span></div>
    </section>
    <div className="globe-heading"><span className="live-dot" /> A WORLD WORTH EXPLORING <span className="heading-line" /></div>
    <aside className={`info-panel ${current ? 'has-selection' : ''} ${infoExpanded?'sheet-expanded':''}`} id="info-panel" aria-label="Location information" hidden={!infoOpen}>
      {current&&<button className="sheet-resize" aria-label={infoExpanded?'Reduce place details':'Expand place details'} aria-expanded={infoExpanded} onClick={()=>setInfoExpanded(!infoExpanded)}><span/>{infoExpanded?<ChevronDown size={16}/>:<ChevronUp size={16}/>}</button>}
      {current ? <><div className="panel-topline"><span><MapPin size={13}/> PLACE IN FOCUS</span><div className="panel-actions"><button aria-label="Hide info panel" aria-controls="info-panel" aria-expanded={infoOpen} onClick={()=>setInfoOpen(false)}><PanelRightClose size={17}/></button><button aria-label="Close location" onClick={closePlace}><X size={17}/></button></div></div><div className="place-heading"><div><span className="place-country">{current.country||'EXPLORING THE PLANET'}</span><h2>{current.name}</h2></div><button className={`save-button ${isSaved?'is-saved':''}`} onClick={toggleSaved} aria-label={isSaved?'Remove saved place':'Save place'}>{isSaved?<Check size={19}/>:<Bookmark size={19}/>}</button></div><div className="place-coordinates">{coordinate(current.lat,true)} <span>/</span> {coordinate(current.lon,false)}</div>
      {loading&&<div className="details-loading compact" role="status"><LoaderCircle size={16} className="spin"/><span>Updating local information…</span></div>}
      {error && <div className="notice" role="alert">{error}<button className="text-button" onClick={() => inspect(current,false,true)}>Try again</button></div>}
      {details?.weather && <div className="weather-card"><div className="weather-heading"><span>THE WEATHER HERE</span><Sun size={17} /></div><div className="temperature">{Math.round(details.weather.temperature)}<sup>°C</sup><span>{weatherLabel(details.weather.code)}<small>Feels like {Math.round(details.weather.apparent)}°</small></span></div><div className="weather-stats"><span><Wind size={14} /> {details.weather.wind} km/h</span><span><Droplets size={14} /> {details.weather.humidity}%</span></div><small className="weather-time">Model estimate · {details.weather.time.replace('T', ' ')}<br />{details.weather.timezone}</small></div>}
      {details?.article && <div className="story-card">{details.article.image && <img className="story-image" src={details.article.image} alt={details.article.title} loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} />}<div className="section-label">A STORY NEAR THIS POINT {details.article.distance !== undefined && <span>{details.article.distance < 1000 ? `${Math.round(details.article.distance)} m` : `${(details.article.distance / 1000).toFixed(1)} km`} away</span>}</div><h3>{details.article.title}</h3><p>{details.article.extract}</p><a href={details.article.url} target="_blank" rel="noreferrer">Read on Wikipedia <ExternalLink size={12} /></a></div>}
      {details?.country && <div className="country-facts"><div className="section-label">COUNTRY AT A GLANCE <span>{details.country.flag}</span></div><dl><div><dt>Capital</dt><dd>{details.country.capital}</dd></div><div><dt>Population {details.country.populationYear && `(${details.country.populationYear})`}</dt><dd>{details.country.population !== undefined ? fmt(details.country.population) : loading ? 'Loading…' : 'Unavailable'}</dd></div><div><dt>Region</dt><dd>{details.country.region}</dd></div><div><dt>Language</dt><dd>{details.country.languages.join(', ')}</dd></div><div><dt>Currency</dt><dd>{details.country.currencies.join(', ')}</dd></div></dl><small>Country metadata snapshot · Dec 2026. Population: World Bank, dated above.</small></div>}
      {details && <><a className="osm-link" href={`https://www.openstreetmap.org/?mlat=${current.lat}&mlon=${current.lon}#map=14/${current.lat}/${current.lon}`} target="_blank" rel="noreferrer">Explore this point on OpenStreetMap <ArrowUpRight size={14} /></a>{details.unavailable.length > 0 && <p className="notice">Unavailable right now: {details.unavailable.join(', ')}. The coordinates remain exact.</p>}{!loading && !details.article && !details.unavailable.some(value=>value==='Nearby story'||value==='Some location services') && <p className="notice">No nearby Wikipedia story was found for this point.</p>}</>}
      </> : <><button className="empty-info-hide" aria-label="Hide info panel" onClick={()=>setInfoOpen(false)}><PanelRightClose size={17}/></button><div className="discovery-card"><div className="discovery-icon"><Navigation size={23} strokeWidth={1.5} /></div><span className="eyebrow">FOLLOW YOUR CURIOSITY</span><h2>Every place<br /> has a story.</h2><p>Pick a city, a country, or a tiny corner of the planet. See what makes it worth a closer look.</p><div className="discovery-divider" /><div className="discovery-feature"><Layers size={17} /><span>Real satellite imagery</span></div><div className="discovery-feature"><Sun size={17} /><span>Local weather & conditions</span></div><div className="discovery-feature"><Globe2 size={17} /><span>Places, people & perspectives</span></div><button className="surprise-button" onClick={() => inspect(destinations[Math.floor(Math.random() * destinations.length)], true)}>Take me somewhere <ArrowUpRight size={16} /></button></div></>}
    </aside>
    {!leftOpen&&<button className="panel-reopen left" aria-label="Show places panel" aria-controls="places-panel" aria-expanded={leftOpen} onClick={()=>{setLeftOpen(true);if(window.matchMedia('(max-width:760px)').matches)setInfoOpen(false);}}><PanelLeftOpen size={18}/><span>Explore places</span></button>}
    {!infoOpen&&<button className="panel-reopen right" aria-label="Show info panel" aria-controls="info-panel" aria-expanded={infoOpen} onClick={()=>{setInfoOpen(true);if(window.matchMedia('(max-width:760px)').matches)setLeftOpen(false);}}><PanelRightOpen size={18}/><span>{current?.name||'Place information'}</span></button>}
    {viewError&&<div className="view-error" role="alert">{viewError}<button aria-label="Dismiss view message" onClick={()=>setViewError('')}><X size={15}/></button></div>}
    <div className="map-bottom"><div className="camera-coordinates"><span>YOUR PERSPECTIVE</span><strong>{coordinate(camera.lat, true)} <i>/</i> {coordinate(camera.lon, false)}</strong><small>{fmt(camera.height / 1000)} km above Earth</small></div><div className="planet-caption"><span className="tiny-planet">✳</span> ONE PLANET. ENDLESS POSSIBILITIES.</div></div>
    <div className="map-controls"><div className="view-switch"><button className={!flat ? 'active' : ''} onClick={() => { setFlat(false); globe.current?.mode(false); }}><Globe2 size={15} />3D</button><button className={flat ? 'active' : ''} onClick={() => { setFlat(true); setRotating(false); globe.current?.mode(true); }}><Layers size={15} />2D</button></div><div className="controls-row"><button aria-label="Zoom in" title="Zoom in" onClick={() => globe.current?.zoom(true)}><Plus size={20} /></button><button aria-label="Zoom out" title="Zoom out" onClick={() => globe.current?.zoom(false)}><Minus size={20} /></button><button aria-label="Reset global view" title="Reset global view" onClick={() => globe.current?.home()}><Crosshair size={19} /></button><button aria-label="Point north" title="Point north" onClick={() => globe.current?.north()}><Compass size={19} /></button></div><div className="utility-controls"><button aria-pressed={rotating} disabled={flat} onClick={() => setRotating(!rotating)}>{rotating ? <Pause size={13} /> : <Play size={13} />} {rotating ? 'Pause orbit' : 'Auto orbit'}</button><button className={layersOpen ? 'highlight' : ''} onClick={() => setLayersOpen(!layersOpen)} aria-expanded={layersOpen}><SlidersHorizontal size={14} />Layers</button></div>{layersOpen && <div className="layers-popover"><div className="results-title">MAP LAYERS<button aria-label="Close layers" onClick={() => setLayersOpen(false)}><X size={14} /></button></div><button className={!streets ? 'layer-selected' : ''} onClick={() => { setStreets(false); globe.current?.layer(false); }}><Globe2 size={16} /> Satellite {!streets && <Check size={14} />}</button><button className={streets ? 'layer-selected' : ''} onClick={() => { setStreets(true); globe.current?.layer(true); }}><Layers size={16} /> Street map {streets && <Check size={14} />}</button><label><input type="checkbox" checked={labels} onChange={(e) => setLabels(e.target.checked)} />Place names</label><small>Imagery dates vary by location.<br />Borders follow the selected provider.</small></div>}</div>
    <footer className="footer"><span>MADE FOR THE EXPLORER IN YOU.</span><button onClick={() => setSources(true)}><Info size={12} /> Data & attribution</button><span>EARTH IS HOME <span className="footer-star">✳</span></span></footer>
    {sources && <div className="modal-backdrop" onClick={() => setSources(false)}><section className="sources-modal" role="dialog" aria-modal="true" aria-label="Data and attribution" onClick={(e) => e.stopPropagation()}><button className="modal-close" aria-label="Close data and attribution" autoFocus onClick={() => setSources(false)}><X size={20} /></button><div className="eyebrow">OPEN WORLD. OPEN KNOWLEDGE.</div><h2>A real world.<br />Transparent sources.</h2><p>Global View brings together public geographic data. Imagery is a mosaic captured on different dates, rather than a live camera feed. Boundaries and place names reflect each provider’s dataset.</p><ul><li><a href="https://cesium.com/platform/cesiumjs/" target="_blank" rel="noreferrer">CesiumJS</a> · The 3D globe engine. Camera-relative display lighting adds depth; it does not show the current day/night line. Default terrain is a smooth ellipsoid; World Terrain can be enabled with an ion token.</li><li><a href="https://nasa-gibs.github.io/gibs-api-docs/" target="_blank" rel="noreferrer">NASA Blue Marble / GIBS</a> · Historical Earth composite for the global view, with shaded relief and ocean bathymetry. Detailed Esri satellite imagery fades in as you zoom closer. Country and major-city names use Natural Earth data with screen-facing text.</li><li><a href="https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9" target="_blank" rel="noreferrer">Esri World Imagery</a> · Satellite imagery © Esri, Maxar, Earthstar Geographics and the GIS User Community. Credits also appear on the map.</li><li><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a> · Place data and street tiles, ODbL. Optional address search via <a href="https://github.com/komoot/photon" target="_blank" rel="noreferrer">Photon</a>. The demo service is for occasional use.</li><li><a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> · Modeled current weather, CC BY 4.0. Free API for noncommercial use. City search uses GeoNames through Open-Meteo.</li><li><a href="https://en.wikipedia.org/" target="_blank" rel="noreferrer">Wikipedia</a> · Nearby articles, CC BY-SA. Images retain their individual licenses on the linked article.</li><li><a href="https://www.naturalearthdata.com/about/terms-of-use/" target="_blank" rel="noreferrer">Natural Earth</a> · Public-domain country boundaries for local country search and coordinate lookup.</li><li><a href="https://github.com/mledoze/countries" target="_blank" rel="noreferrer">mledoze/countries</a> · Country metadata snapshot, December 2026. Contains data available under <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noreferrer">ODbL 1.0</a>. Population: <a href="https://data.worldbank.org/indicator/SP.POP.TOTL" target="_blank" rel="noreferrer">World Bank</a>, latest available observation with year.</li></ul><p className="notice">Country lookup uses generalized 1:50m Natural Earth boundaries (public domain), which can differ near coasts, small islands, and disputed borders. A selected point keeps its exact coordinates. A nearest address or article may refer to a nearby place. Coverage and availability vary. No photorealistic 3D buildings are included.</p><button className="surprise-button" onClick={() => setSources(false)}>Back to exploring <Globe2 size={16} /></button></section></div>}
  </main>;
}
