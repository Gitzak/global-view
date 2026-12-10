'use client';
import { forwardRef, memo, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type * as Cesium from 'cesium';
import type { Place, MapView } from '@/lib/types';
import { createGlobeLabels, type LabelData } from '@/lib/globe-labels';
declare global { interface Window { Cesium: typeof Cesium; CESIUM_BASE_URL: string } }
export type GlobeHandle = { flyTo: (p: Place) => void; zoom: (inside: boolean) => void; home: () => void; north: () => void; mode: (flat: boolean) => void; layer: (streets: boolean) => void; getView: () => MapView | null; restore: (view: MapView) => void; clearSelection: () => void };
const home = { lon: 8, lat: 24, height: 21000000 };
const Globe = forwardRef<GlobeHandle, { onSelect: (p: Place) => void; onMove: (lat: number, lon: number, height: number) => void; onReady: () => void; rotating: boolean; labels: boolean }>(function Globe({ onSelect, onMove, onReady, rotating, labels }, ref) {
  const container = useRef<HTMLDivElement>(null);
  const viewer = useRef<Cesium.Viewer | null>(null);
  const detailLayer = useRef<Cesium.ImageryLayer | null>(null);
  const streetMode = useRef(false);
  const showLabels = useRef(labels);
  const selectedPlace = useRef<Place | null>(null);
  const callbacks = useRef({ onSelect, onMove, onReady });
  const rotation = useRef(rotating);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  callbacks.current = { onSelect, onMove, onReady };
  rotation.current = rotating;
  showLabels.current = labels;
  useImperativeHandle(ref, () => ({
    clearSelection() { viewer.current?.entities.removeAll(); selectedPlace.current=null; },
    getView() {
      const v=viewer.current,C=window.Cesium;if(!v)return null;
      const p=v.camera.positionCartographic;
      const frustum=v.camera.frustum as Cesium.OrthographicOffCenterFrustum;
      return {lat:C.Math.toDegrees(p.latitude),lon:C.Math.toDegrees(C.Math.negativePiToPi(p.longitude)),height:v.scene.mode===C.SceneMode.SCENE2D?frustum.right!-frustum.left!:p.height,heading:v.camera.heading,pitch:v.camera.pitch,roll:v.camera.roll,flat:v.scene.mode===C.SceneMode.SCENE2D,streets:streetMode.current,labels:showLabels.current};
    },
    restore(view) {
      const v=viewer.current,C=window.Cesium;if(!v)return;
      v.camera.cancelFlight();
      if(view.flat)v.scene.morphTo2D(0);else v.scene.morphTo3D(0);
      streetMode.current=view.streets;
      if(detailLayer.current)v.imageryLayers.remove(detailLayer.current);
      detailLayer.current=v.imageryLayers.addImageryProvider(view.streets?new C.OpenStreetMapImageryProvider({url:'https://tile.openstreetmap.org/'}):new C.UrlTemplateImageryProvider({url:'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',maximumLevel:19,credit:'Imagery © Esri, Maxar, Earthstar Geographics and the GIS User Community'}));
      if(view.selected){
        selectedPlace.current=view.selected;v.entities.removeAll();
        const p=view.selected;
      v.entities.add({ position: C.Cartesian3.fromDegrees(p.lon, p.lat), point: { pixelSize: 11, color: C.Color.fromCssColorString('#64dcb1'), outlineColor: C.Color.fromCssColorString('#ffffff'), outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY }, label: { show: new C.CallbackProperty(() => showLabels.current, false), text: p.name, font: '400 13px Now, sans-serif', fillColor: C.Color.WHITE, outlineColor: C.Color.fromCssColorString('#071323'), outlineWidth: 1, style: C.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new C.Cartesian2(0, -25), showBackground: true, backgroundColor: C.Color.fromCssColorString('#10213b').withAlpha(.82), backgroundPadding: new C.Cartesian2(8, 5), distanceDisplayCondition: new C.DistanceDisplayCondition(0, 7000000) } });
      }
      v.camera.setView({destination:C.Cartesian3.fromDegrees(view.lon,view.lat,view.height),orientation:{heading:view.heading,pitch:view.pitch,roll:view.roll}});
    },
    flyTo(p) {
      const v = viewer.current, C = window.Cesium;
      if (!v) return;
      selectedPlace.current = p;
      v.entities.removeAll();
      v.entities.add({ position: C.Cartesian3.fromDegrees(p.lon, p.lat), point: { pixelSize: 11, color: C.Color.fromCssColorString('#64dcb1'), outlineColor: C.Color.fromCssColorString('#ffffff'), outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY }, label: { show: new C.CallbackProperty(() => showLabels.current, false), text: p.name, font: '400 13px Now, sans-serif', fillColor: C.Color.WHITE, outlineColor: C.Color.fromCssColorString('#071323'), outlineWidth: 1, style: C.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new C.Cartesian2(0, -25), showBackground: true, backgroundColor: C.Color.fromCssColorString('#10213b').withAlpha(.82), backgroundPadding: new C.Cartesian2(8, 5), distanceDisplayCondition: new C.DistanceDisplayCondition(0, 7000000) } });
      v.camera.flyTo({ destination: C.Cartesian3.fromDegrees(p.lon, p.lat, p.kind === 'country' ? 5000000 : 180000), duration: 2 });
    },
    zoom(inside) { const v=viewer.current;if(v){const h=v.camera.positionCartographic.height;const distance=Math.max(0,Math.min(h*.45,inside?h-250:45000000-h));if(inside)v.camera.zoomIn(distance);else v.camera.zoomOut(distance);} },
    home() { const v = viewer.current; if (v) v.camera.flyTo({ destination: window.Cesium.Cartesian3.fromDegrees(home.lon, home.lat, home.height), duration: 1.7 }); },
    north() { const v = viewer.current; if (v) v.camera.flyTo({ destination: v.camera.position, orientation: { heading: 0, pitch: -Math.PI / 2, roll: 0 }, duration: .7 }); },
    mode(flat) { const v = viewer.current; if (v) { if (flat) v.scene.morphTo2D(1); else v.scene.morphTo3D(1); } },
    layer(streets) {
      const v = viewer.current, C = window.Cesium;
      if (!v) return;
      streetMode.current = streets;
      if (detailLayer.current) v.imageryLayers.remove(detailLayer.current);
      detailLayer.current = v.imageryLayers.addImageryProvider(streets
        ? new C.OpenStreetMapImageryProvider({ url: 'https://tile.openstreetmap.org/' })
        : new C.UrlTemplateImageryProvider({ url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', maximumLevel: 19, credit: 'Imagery © Esri, Maxar, Earthstar Geographics and the GIS User Community' }));
    },
  }), []);
  useEffect(() => {
    let disposed = false;
    let handler: Cesium.ScreenSpaceEventHandler | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    let script: HTMLScriptElement | undefined;
    let removeReady: (() => void) | undefined;
    async function init() {
      try {
        window.CESIUM_BASE_URL = '/cesium/';
        if (!window.Cesium) await new Promise<void>((resolve, reject) => {
          script = document.createElement('script'); script.src = '/cesium/Cesium.js'; script.onload = () => resolve(); script.onerror = () => reject(new Error('The globe engine could not load. Please refresh.')); document.head.appendChild(script);
        });
        if (disposed || !container.current) return;
        const C = window.Cesium;
        C.Ion.defaultAccessToken = process.env.NEXT_PUBLIC_CESIUM_ION_TOKEN || '';
        const [earth, labelData] = await Promise.all([
          C.SingleTileImageryProvider.fromUrl('/earth/blue-marble.jpg', { credit: 'Earth overview: NASA Blue Marble / GIBS' }),
          fetch('/earth/labels.json').then((res) => { if (!res.ok) throw new Error('Place labels could not load.'); return res.json() as Promise<LabelData>; }),
          document.fonts.load('400 13px Now'),
        ]);
        if (disposed || !container.current) return;
        const v = new C.Viewer(container.current, {
          animation: false, timeline: false, baseLayerPicker: false, geocoder: false, homeButton: false,
          sceneModePicker: false, navigationHelpButton: false, fullscreenButton: false, infoBox: false, selectionIndicator: false,
          baseLayer: new C.ImageryLayer(earth),
          terrain: process.env.NEXT_PUBLIC_CESIUM_ION_TOKEN ? C.Terrain.fromWorldTerrain() : undefined,
          skyBox: false, skyAtmosphere: new C.SkyAtmosphere(), shouldAnimate: true,
          contextOptions: { webgl: { alpha: true } },
        });
        viewer.current = v;
        v.scene.backgroundColor = C.Color.TRANSPARENT;
        v.scene.globe.baseColor = C.Color.fromCssColorString('#081a36');
        v.scene.globe.enableLighting = true;
        v.scene.globe.showGroundAtmosphere = false;
        v.scene.globe.dynamicAtmosphereLighting = false;
        v.scene.globe.lightingFadeOutDistance = 500000;
        v.scene.globe.lightingFadeInDistance = 3000000;
        v.scene.globe.maximumScreenSpaceError = 1.5;
        if (v.scene.skyAtmosphere) v.scene.skyAtmosphere.brightnessShift = -.15;
        const light = new C.DirectionalLight({ direction: new C.Cartesian3(1, 0, 0), intensity: 1.3 });
        v.scene.light = light;
        v.scene.screenSpaceCameraController.minimumZoomDistance = 250;
        v.scene.screenSpaceCameraController.maximumZoomDistance = 45000000;
        v.resolutionScale = Math.min(window.devicePixelRatio, 1.6);
        detailLayer.current = v.imageryLayers.addImageryProvider(new C.UrlTemplateImageryProvider({ url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', maximumLevel: 19, credit: 'Imagery © Esri, Maxar, Earthstar Geographics and the GIS User Community' }));
        detailLayer.current.show = false;
        const placeLabels = createGlobeLabels(C, v, labelData);
        v.camera.setView({ destination: C.Cartesian3.fromDegrees(home.lon, home.lat, home.height) });
        handler = new C.ScreenSpaceEventHandler(v.scene.canvas);
        handler.setInputAction((event: { position: Cesium.Cartesian2 }) => {
          const ray = v.camera.getPickRay(event.position);
          const point = ray ? v.scene.globe.pick(ray, v.scene) : undefined;
          if (!point) return;
          const geo = C.Cartographic.fromCartesian(point);
          const p = { name: 'Selected location', lat: C.Math.toDegrees(geo.latitude), lon: C.Math.toDegrees(geo.longitude) };
          selectedPlace.current = p;
          v.entities.removeAll();
          v.entities.add({ position: point, point: { pixelSize: 11, color: C.Color.fromCssColorString('#64dcb1'), outlineColor: C.Color.WHITE, outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY } });
          callbacks.current.onSelect(p);
        }, C.ScreenSpaceEventType.LEFT_CLICK);
        let last = performance.now();
        v.scene.preRender.addEventListener(() => {
          const now = performance.now();
          if (rotation.current && v.scene.mode === C.SceneMode.SCENE3D) v.camera.rotate(C.Cartesian3.UNIT_Z, -.022 * Math.min((now - last) / 1000, .1));
          last = now;
          if (detailLayer.current) {
            const t = C.Math.clamp((v.camera.positionCartographic.height - 1500000) / 3500000, 0, 1);
            const alpha = streetMode.current ? 1 : 1 - t * t * (3 - 2 * t);
            detailLayer.current.show = alpha > .001;
            detailLayer.current.alpha = alpha;
          }
          // A camera-relative studio light adds depth without claiming to depict the current day/night line.
          C.Cartesian3.add(v.camera.directionWC, C.Cartesian3.multiplyByScalar(v.camera.rightWC, .35, new C.Cartesian3()), light.direction);
          C.Cartesian3.add(light.direction, C.Cartesian3.multiplyByScalar(v.camera.upWC, -.2, new C.Cartesian3()), light.direction);
          C.Cartesian3.normalize(light.direction, light.direction);
          placeLabels.update(showLabels.current && !streetMode.current, now, selectedPlace.current);
        });
        timer = setInterval(() => { const c = v.camera.positionCartographic; callbacks.current.onMove(C.Math.toDegrees(c.latitude), C.Math.toDegrees(c.longitude), c.height); }, 400);
        v.scene.renderError.addEventListener(() => setError('Your browser could not render the globe. Enable hardware acceleration and refresh.'));
        let renderedFrames=0;
        removeReady=v.scene.postRender.addEventListener(()=>{
          if(disposed||++renderedFrames<2||!v.scene.globe.tilesLoaded)return;
          removeReady?.();removeReady=undefined;
          setReady(true);callbacks.current.onReady();
        });
      } catch (e) { if (!disposed) setError(e instanceof Error ? e.message : 'WebGL is unavailable. Try a browser with hardware acceleration.'); }
    }
    init();
    return () => { disposed = true; removeReady?.(); if (timer) clearInterval(timer); handler?.destroy(); if (viewer.current && !viewer.current.isDestroyed()) viewer.current.destroy(); viewer.current = null; script?.remove(); };
    // The viewer is constructed once; changing controls uses refs and separate effects.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <><div ref={container} className="globe-canvas" aria-label="Interactive 3D Earth. Drag to rotate, scroll to zoom, click to inspect a location." />{!ready && !error && <div className="globe-loading"><span className="orbit-loader" /><span>Bringing the world to you…</span></div>}{error && <div className="globe-error" role="alert">{error}<button onClick={() => window.location.reload()}>Try again</button></div>}</>;
});
export default memo(Globe);
