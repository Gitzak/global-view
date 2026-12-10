import type * as Cesium from 'cesium';
import type { Place } from './types';

type LabelPlace = { name: string; lon: number; lat: number; population?: number };
export type LabelData = { countries: LabelPlace[]; cities: LabelPlace[] };

/** Screen-facing labels, drawn independently of the imagery so text never bends with a tile. */
export function createGlobeLabels(C: typeof Cesium, viewer: Cesium.Viewer, data: LabelData) {
  const collection = viewer.scene.primitives.add(new C.LabelCollection({ scene: viewer.scene })) as Cesium.LabelCollection;
  const sortedCities = [...data.cities].sort((a, b) => (b.population || 0) - (a.population || 0));
  const items = [...data.countries.map((p) => ({ ...p, country: true })), ...sortedCities.map((p) => ({ ...p, country: false }))].map((p) => {
    const position = C.Cartesian3.fromDegrees(p.lon, p.lat, 500);
    const fontSize = p.country ? 13 : 12;
    return {
      ...p, position, width: Math.min(220, p.name.length * fontSize * .59),
      label: collection.add({
        position, text: p.name, font: `400 ${fontSize}px Now, sans-serif`,
        fillColor: C.Color.WHITE.withAlpha(p.country ? .85 : .95),
        outlineColor: C.Color.fromCssColorString('#071323').withAlpha(.8),
        outlineWidth: 2, style: C.LabelStyle.FILL_AND_OUTLINE,
        horizontalOrigin: C.HorizontalOrigin.CENTER, verticalOrigin: C.VerticalOrigin.CENTER,
        show: false,
      }),
    };
  });
  const occluder = new C.EllipsoidalOccluder(viewer.scene.globe.ellipsoid, viewer.camera.positionWC);
  const screen = new C.Cartesian2();
  let lastUpdate = -Infinity;
  return {
    collection,
    update(enabled: boolean, now: number, selected: Place | null) {
      collection.show = enabled;
      if (!enabled || now - lastUpdate < 140) return;
      lastUpdate = now;
      const height = viewer.camera.positionCartographic.height;
      const flat = viewer.scene.mode === C.SceneMode.SCENE2D;
      occluder.cameraPosition = viewer.camera.positionWC;
      const occupied: { x: number; y: number; width: number }[] = [];
      if (selected) {
        const p = C.SceneTransforms.worldToWindowCoordinates(viewer.scene, C.Cartesian3.fromDegrees(selected.lon, selected.lat), new C.Cartesian2());
        if (p) occupied.push({ x: p.x, y: p.y - 25, width: Math.max(110, selected.name.length * 8) });
      }
      for (const item of items) {
        item.label.show = false;
        // The whole-Earth view stays clean; add context progressively as the camera approaches.
        if (height > (item.country ? 12000000 : 2500000)) continue;
        if (!flat && !occluder.isPointVisible(item.position)) continue;
        const point = C.SceneTransforms.worldToWindowCoordinates(viewer.scene, item.position, screen);
        if (!point || point.x < 25 || point.y < 25 || point.x > viewer.scene.canvas.clientWidth - 25 || point.y > viewer.scene.canvas.clientHeight - 25) continue;
        if (occupied.some((p) => Math.abs(p.x - point.x) < (p.width + item.width) / 2 + 18 && Math.abs(p.y - point.y) < 30)) continue;
        occupied.push({ x: point.x, y: point.y, width: item.width });
        item.label.show = true;
      }
    },
  };
}
