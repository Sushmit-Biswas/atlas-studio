import React, { useEffect, useRef } from 'react';
import maplibregl, { type GeoJSONSource } from 'maplibre-gl';
import type { Episode, TimelineEvent } from '../types';
import { clamp01, ease, lerp } from '../anim';
import { addWorldLayers, highlightCountry } from '../worldLayers';

interface GlobeMapStageProps {
  episode: Episode;
  activeEvent: TimelineEvent;
  currentTime: number;
  onMapReady?: (map: maplibregl.Map) => void;
}

/** Generate smooth great-circle-like arc coordinates between two [lng, lat] points */
function buildArcCoords(
  from: [number, number],
  to: [number, number],
  steps = 48
): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const lng = from[0] + (to[0] - from[0]) * t;
    const lat = from[1] + (to[1] - from[1]) * t;
    const curve = Math.sin(t * Math.PI) * Math.min(14, Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.14);
    pts.push([lng, Math.max(-85, Math.min(85, lat + curve))]);
  }
  return pts;
}

/** Module-level cache so the 10 MB SoI India GeoJSON only parses once */
let cachedIndiaGeoJson: GeoJSON.GeoJSON | null = null;
async function loadIndiaGeoJson(): Promise<GeoJSON.GeoJSON> {
  if (cachedIndiaGeoJson) return cachedIndiaGeoJson;
  const res = await fetch('/geo/india-composite.geojson');
  cachedIndiaGeoJson = (await res.json()) as GeoJSON.GeoJSON;
  return cachedIndiaGeoJson;
}

export const GlobeMapStage: React.FC<GlobeMapStageProps> = ({
  episode,
  activeEvent,
  currentTime,
  onMapReady,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const markerElRef = useRef<HTMLDivElement | null>(null);
  const stopMarkersRef = useRef<maplibregl.Marker[]>([]);
  const contextMarkersRef = useRef<maplibregl.Marker[]>([]);
  const styleReadyRef = useRef<boolean>(false);
  const activeEventRef = useRef<TimelineEvent>(activeEvent);
  const timeRef = useRef(currentTime);
  activeEventRef.current = activeEvent;
  timeRef.current = currentTime;

  /** Camera glide, slow push-in, routes/arcs drawing on, traveling route tip, and label decluttering */
  const animateMap = (map: maplibregl.Map, ev: TimelineEvent, t: number) => {
    const prev = episode.events[episode.events.indexOf(ev) - 1] ?? ev;
    const prevDur = Math.max(0, ev.time - prev.time);
    const dt = t - ev.time;
    const k = ease(dt / 2.6);
    const a = prev.camera;
    const b = ev.camera;
    const prevEndZoom = a.zoom + 0.25 * clamp01((prevDur - 2.6) / 14);
    const prevEndBearing = (a.bearing ?? 0) + 3 * clamp01(prevDur / 18);
    const hasPhoto = Boolean(ev.mediaSrc);
    map.jumpTo({
      center: [lerp(a.center[0], b.center[0], k), lerp(a.center[1], b.center[1], k)],
      zoom: lerp(prevEndZoom, b.zoom, k) + 0.25 * clamp01((dt - 2.6) / 14) - (hasPhoto ? 0.35 : 0),
      pitch: lerp(a.pitch ?? 0, b.pitch ?? 0, k),
      bearing: lerp(prevEndBearing, b.bearing ?? 0, k) + 3 * clamp01(dt / 18),
      padding: { top: 20, right: hasPhoto ? 780 : 40, bottom: 220, left: 660 },
    });
    const draw = ease((dt - 0.8) / 2.8);
    const partial = (pts: Array<[number, number]>) => {
      const x = draw * (pts.length - 1);
      const n = Math.floor(x);
      const out = pts.slice(0, n + 1);
      if (n < pts.length - 1) {
        const f = x - n;
        out.push([lerp(pts[n][0], pts[n + 1][0], f), lerp(pts[n][1], pts[n + 1][1], f)]);
      }
      return out;
    };
    const headPts: Array<{ color: string; coord: [number, number] }> = [];
    const lines = (list: Array<{ color: string; pts: Array<[number, number]> }>) => ({
      type: 'FeatureCollection' as const,
      features: draw <= 0 ? [] : list.map((l) => {
        const seg = partial(l.pts);
        if (draw < 0.995 && seg.length > 0) {
          headPts.push({ color: l.color, coord: seg[seg.length - 1] });
        }
        return {
          type: 'Feature' as const,
          properties: { color: l.color },
          geometry: { type: 'LineString' as const, coordinates: seg },
        };
      }),
    });
    (map.getSource('atlas-route') as GeoJSONSource | undefined)?.setData(
      lines(ev.route && ev.route.length > 1 ? [{ color: ev.accent, pts: ev.route }] : [])
    );
    (map.getSource('atlas-arcs') as GeoJSONSource | undefined)?.setData(
      lines((ev.arcs ?? []).map((arc) => ({ color: arc.color ?? ev.accent, pts: buildArcCoords(ev.coord, arc.to) })))
    );
    (map.getSource('atlas-head') as GeoJSONSource | undefined)?.setData({
      type: 'FeatureCollection',
      features: headPts.map((h) => ({
        type: 'Feature' as const,
        properties: { color: h.color },
        geometry: { type: 'Point' as const, coordinates: h.coord },
      })),
    });

    // Nudge overlapping map labels apart so dense clusters stay legible and clear of .map-photo
    const stage = containerRef.current;
    if (stage) {
      const spans = Array.from(stage.querySelectorAll<HTMLElement>('.maplibregl-marker span[style*="font-size"]'));
      for (const s of spans) {
        s.style.translate = '0px 0px';
      }
      const placed: DOMRect[] = [];
      const photoEl = stage.closest('.relative')?.parentElement?.querySelector<HTMLElement>('.map-photo');
      const photoRect = photoEl ? photoEl.getBoundingClientRect() : null;
      if (photoRect) placed.push(photoRect);
      for (const s of spans) {
        if (!s.textContent?.trim()) continue;
        let rect = s.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        let dx = 0;
        let dy = 0;
        // Pull left if a pin label pokes underneath the right-side photo panel
        if (photoRect && rect.right > photoRect.left - 12 && rect.top < photoRect.bottom + 8 && rect.bottom > photoRect.top - 8) {
          dx = -(rect.right - (photoRect.left - 16));
          s.style.translate = `${dx}px ${dy}px`;
          rect = s.getBoundingClientRect();
        }
        for (let attempt = 0; attempt < 6; attempt++) {
          const hit = placed.find(
            (p) =>
              rect.left < p.right + 6 &&
              rect.right > p.left - 6 &&
              rect.top < p.bottom + 4 &&
              rect.bottom > p.top - 4
          );
          if (!hit) break;
          dy += attempt % 2 === 0 ? -(rect.height + 8) : rect.height + 16;
          s.style.translate = `${dx}px ${dy}px`;
          rect = s.getBoundingClientRect();
        }
        placed.push(rect);
      }
    }
  };

  const applyEventToMap = (map: maplibregl.Map, ev: TimelineEvent, allEvents: TimelineEvent[]) => {
    // Update pulsing beacon
    if (markerRef.current && markerElRef.current) {
      markerRef.current.setLngLat(ev.coord);
      const label = ev.pinLabel
        ? `<span style="position:absolute;left:18px;top:50%;transform:translateY(-50%);white-space:nowrap;font-family:'JetBrains Mono',monospace;font-size:28px;font-weight:700;letter-spacing:0.12em;color:#fff;background:rgba(5,7,13,0.86);border:1px solid ${ev.accent}88;padding:5px 12px;border-radius:8px;box-shadow:0 0 12px ${ev.accent}44;">${ev.pinLabel}</span>`
        : '';
      markerElRef.current.innerHTML = `
        <span class="atlas-pulse-ring" style="position:absolute;left:50%;top:50%;width:22px;height:22px;border-radius:9999px;background:${ev.accent};"></span>
        <span style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:10px;height:10px;border-radius:9999px;background:#fff;box-shadow:0 0 16px 4px ${ev.accent};"></span>
        ${label}
      `;
    }

    // Update cumulative corridor route + station nodes (snap exact route vertices & named stops!)
    const nodesSource = map.getSource('atlas-nodes') as GeoJSONSource | undefined;
    // Clear previous HTML stop/arc labels so endpoints are razor-sharp & always connected!
    for (const m of stopMarkersRef.current) m.remove();
    stopMarkersRef.current = [];

    // Render labeled endpoint pins for every arc destination (so lines NEVER look ungrounded!)
    for (const arc of ev.arcs ?? []) {
      const arcColor = arc.color ?? ev.accent;
      const el = document.createElement('div');
      el.className = 'pointer-events-none flex items-center gap-1.5';
      const lblHtml = arc.label
        ? `<span style="font-family:'JetBrains Mono',monospace;font-size:28px;font-weight:700;letter-spacing:0.06em;color:#e2e8f0;background:rgba(5,7,13,0.86);border:1px solid ${arcColor}66;padding:5px 12px;border-radius:8px;white-space:nowrap;">${arc.label}</span>`
        : '';
      el.innerHTML = `<span style="width:12px;height:12px;border-radius:9999px;background:#fff;border:2px solid ${arcColor};box-shadow:0 0 10px ${arcColor};display:inline-block;"></span>${lblHtml}`;
      const m = new maplibregl.Marker({ opacityWhenCovered: '0', element: el, anchor: 'left', offset: [-4, 0] })
        .setLngLat(arc.to)
        .addTo(map);
      stopMarkersRef.current.push(m);
    }

    if (nodesSource) {
      const features: Array<{
        type: 'Feature';
        properties: { color: string; isEndpoint: number };
        geometry: { type: 'Point'; coordinates: [number, number] };
      }> = [];

      if (ev.route && ev.route.length >= 2) {
        const stopLabels = ev.routeLabels ?? [];
        ev.route.forEach((pt, idx) => {
          const isEndpoint = idx === 0 || idx === ev.route!.length - 1 ? 1 : 0;
          features.push({
            type: 'Feature',
            properties: { color: ev.accent, isEndpoint },
            geometry: { type: 'Point', coordinates: pt },
          });
          // Skip duplicating the label if it's already the active main pulsing beacon coordinate
          const isActiveCoord =
            Math.abs(pt[0] - ev.coord[0]) < 0.02 && Math.abs(pt[1] - ev.coord[1]) < 0.02;
          const lbl = stopLabels[idx];
          if (lbl && !(isActiveCoord && ev.pinLabel)) {
            const hasEastNeighbor = ev.route!.some(
              (o, oi) =>
                oi !== idx &&
                stopLabels[oi] &&
                o[0] >= pt[0] &&
                Math.abs(o[0] - pt[0]) < 2.2 &&
                Math.abs(o[1] - pt[1]) < 1.2
            );
            const flipLeft = hasEastNeighbor;
            const el = document.createElement('div');
            el.className = `pointer-events-none flex items-center gap-1.5 ${flipLeft ? 'flex-row-reverse' : ''}`;
            el.innerHTML = `<span style="width:${isEndpoint ? 14 : 10}px;height:${isEndpoint ? 14 : 10}px;border-radius:9999px;background:#fff;border:2px solid ${ev.accent};box-shadow:0 0 12px ${ev.accent};display:inline-block;"></span><span style="font-family:'JetBrains Mono',monospace;font-size:28px;font-weight:700;letter-spacing:0.06em;color:#f8fafc;background:rgba(5,7,13,0.84);border:1px solid ${ev.accent}55;padding:5px 12px;border-radius:8px;white-space:nowrap;">${lbl}</span>`;
            const m = new maplibregl.Marker({
              opacityWhenCovered: '0',
              element: el,
              anchor: flipLeft ? 'right' : 'left',
              offset: flipLeft ? [7, 0] : [-5, 0],
            })
              .setLngLat(pt)
              .addTo(map);
            stopMarkersRef.current.push(m);
          }
        });
      } else {
        // Show subtle dots for previously visited story sites (no unrelated clutter)
        const seenEvents = allEvents.filter((e) => e.time <= ev.time);
        const dedup = new Set<string>();
        for (const e of seenEvents) {
          const key = `${e.coord[0].toFixed(2)},${e.coord[1].toFixed(2)}`;
          if (dedup.has(key)) continue;
          dedup.add(key);
          features.push({
            type: 'Feature',
            properties: { color: e.accent, isEndpoint: 0 },
            geometry: { type: 'Point', coordinates: e.coord },
          });
        }
      }
      nodesSource.setData({ type: 'FeatureCollection', features });
    }

    highlightCountry(map, ev.coord);
    animateMap(map, ev, timeRef.current);
  };

  useEffect(() => {
    if (!containerRef.current) return;
    styleReadyRef.current = false;

    const initialEv = activeEventRef.current;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: 'https://tiles.openfreemap.org/styles/dark',
      center: initialEv.camera.center,
      zoom: initialEv.camera.zoom,
      pitch: initialEv.camera.pitch ?? 20,
      bearing: initialEv.camera.bearing ?? 0,
      attributionControl: { compact: true },
      fadeDuration: 0,
    });

    map.on('style.load', async () => {
      // === CINEMATIC CLEANUP: Strip ALL noisy multilingual basemap text labels! ===
      // Keep only crisp dark ocean, land, subtle roads, coastlines & borders — just like Connect the Dots!
      const styleLayers = map.getStyle().layers ?? [];
      for (const lyr of styleLayers) {
        if (lyr.type === 'symbol') {
          map.setLayoutProperty(lyr.id, 'visibility', 'none');
          continue;
        }
        // High-contrast editorial dark palette so land, coastlines & borders clearly pop!
        if (lyr.type === 'background') {
          map.setPaintProperty(lyr.id, 'background-color', '#18263b');
        } else if (lyr.id === 'water' && lyr.type === 'fill') {
          map.setPaintProperty(lyr.id, 'fill-color', '#061124');
        } else if (lyr.id.includes('waterway') && lyr.type === 'line') {
          map.setPaintProperty(lyr.id, 'line-color', '#122947');
        } else if (lyr.id.includes('landuse') || lyr.id.includes('landcover') || lyr.id.includes('park')) {
          if (lyr.type === 'fill') {
            map.setPaintProperty(lyr.id, 'fill-opacity', 0.22);
          }
        } else if (lyr.id.includes('boundary_state') || lyr.id.includes('admin_1') || lyr.id.includes('subnational')) {
          // Hide noisy internal province borders on global views so it doesn't look cluttered
          if (episode.mode === 'globe') {
            map.setLayoutProperty(lyr.id, 'visibility', 'none');
          } else if (lyr.type === 'line') {
            map.setPaintProperty(lyr.id, 'line-color', '#2d4563');
            map.setPaintProperty(lyr.id, 'line-opacity', 0.35);
          }
        } else if (lyr.id.includes('boundary') && lyr.type === 'line') {
          map.setPaintProperty(lyr.id, 'line-color', '#5d7b9e');
          map.setPaintProperty(lyr.id, 'line-opacity', 0.85);
        } else if (lyr.id.includes('highway') || lyr.id.includes('motorway') || lyr.id.includes('road')) {
          if (lyr.type === 'line') {
            map.setPaintProperty(lyr.id, 'line-color', '#283d58');
            map.setPaintProperty(lyr.id, 'line-opacity', 0.45);
          }
        }
      }

      if (episode.mode === 'globe') {
        map.setProjection({ type: 'globe' });
        map.setSky({
          'sky-color': '#02040a',
          'horizon-color': '#1d4ed8',
          'fog-color': '#071426',
          'sky-horizon-blend': 0.55,
          'horizon-fog-blend': 0.35,
          'fog-ground-blend': 0.45,
          'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.92, 4, 0.55, 7, 0],
        });
      }

      addWorldLayers(map);

      // Overlay Survey of India-aligned composite boundary when enabled (cached!)
      if (episode.showIndiaBoundary) {
        const layers = map.getStyle().layers ?? [];
        for (const lyr of layers) {
          if (lyr.id.includes('boundary_country') || lyr.id.includes('admin_0_boundary')) {
            map.setLayoutProperty(lyr.id, 'visibility', 'none');
          }
        }
        const geo = await loadIndiaGeoJson();
        if (!mapRef.current) return;
        map.addSource('india-soi', {
          type: 'geojson',
          data: geo,
        });
        map.addLayer({
          id: 'india-soi-fill',
          type: 'fill',
          source: 'india-soi',
          paint: {
            'fill-color': '#4a6f9f',
            'fill-opacity': 0.9,
          },
        });
        map.addLayer({
          id: 'india-soi-glow',
          type: 'line',
          source: 'india-soi',
          paint: {
            'line-color': '#38bdf8',
            'line-width': 4.2,
            'line-opacity': 0.28,
            'line-blur': 2.5,
          },
        });
        map.addLayer({
          id: 'india-soi-line',
          type: 'line',
          source: 'india-soi',
          paint: {
            'line-color': '#93c5fd',
            'line-width': 1.35,
            'line-opacity': 0.95,
          },
        });
      }

      // Empty GeoJSON sources for dynamic arcs and corridor routes
      map.addSource('atlas-arcs', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'atlas-arcs-glow',
        type: 'line',
        source: 'atlas-arcs',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': 8,
          'line-opacity': 0.3,
          'line-blur': 4,
        },
      });
      map.addLayer({
        id: 'atlas-arcs-core',
        type: 'line',
        source: 'atlas-arcs',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': 2.6,
          'line-opacity': 0.98,
          'line-dasharray': [2.2, 1.6],
        },
      });

      map.addSource('atlas-route', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'atlas-route-glow',
        type: 'line',
        source: 'atlas-route',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': 12,
          'line-opacity': 0.38,
          'line-blur': 6,
        },
      });
      map.addLayer({
        id: 'atlas-route-core',
        type: 'line',
        source: 'atlas-route',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': 3.8,
          'line-opacity': 1,
        },
      });

      map.addSource('atlas-nodes', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'atlas-nodes-halo',
        type: 'circle',
        source: 'atlas-nodes',
        paint: {
          'circle-radius': ['case', ['==', ['get', 'isEndpoint'], 1], 18, 12],
          'circle-color': ['get', 'color'],
          'circle-opacity': 0.28,
          'circle-blur': 0.6,
        },
      });
      map.addLayer({
        id: 'atlas-nodes-dot',
        type: 'circle',
        source: 'atlas-nodes',
        paint: {
          'circle-radius': ['case', ['==', ['get', 'isEndpoint'], 1], 6, 4.2],
          'circle-color': '#ffffff',
          'circle-stroke-color': ['get', 'color'],
          'circle-stroke-width': 2.5,
        },
      });

      map.addSource('atlas-head', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'atlas-head-glow',
        type: 'circle',
        source: 'atlas-head',
        paint: {
          'circle-radius': 20,
          'circle-color': ['get', 'color'],
          'circle-opacity': 0.5,
          'circle-blur': 0.75,
        },
      });
      map.addLayer({
        id: 'atlas-head-core',
        type: 'circle',
        source: 'atlas-head',
        paint: {
          'circle-radius': 7,
          'circle-color': '#ffffff',
          'circle-stroke-color': ['get', 'color'],
          'circle-stroke-width': 3,
        },
      });

      // Add subtle, curated geographic context labels ONLY on 2D flat maps
      // (avoids back-of-globe DOM markers bleeding through on 3D globe horizon!)
      for (const m of contextMarkersRef.current) m.remove();
      contextMarkersRef.current = [];
      if (episode.mode !== 'globe') {
        for (const cl of episode.contextLabels ?? []) {
          const cel = document.createElement('div');
          cel.className = 'pointer-events-none select-none';
          if (cl.kind === 'ocean') {
            cel.innerHTML = `<span style="font-family:'Inter',sans-serif;font-size:28px;font-weight:500;font-style:italic;letter-spacing:0.22em;color:rgba(148,163,184,0.38);text-transform:uppercase;white-space:nowrap;">${cl.name}</span>`;
          } else if (cl.kind === 'country') {
            cel.innerHTML = `<span style="font-family:'Inter',sans-serif;font-size:28px;font-weight:700;letter-spacing:0.24em;color:rgba(226,232,240,0.42);text-transform:uppercase;white-space:nowrap;text-shadow:0 1px 6px rgba(0,0,0,0.9);">${cl.name}</span>`;
          } else {
            cel.innerHTML = `<span style="font-family:'Inter',sans-serif;font-size:28px;font-weight:600;letter-spacing:0.1em;color:rgba(203,213,225,0.52);white-space:nowrap;text-shadow:0 1px 5px rgba(0,0,0,0.95);">${cl.name}</span>`;
          }
          const cm = new maplibregl.Marker({ opacityWhenCovered: '0', element: cel, anchor: 'center' })
            .setLngLat(cl.coord)
            .addTo(map);
          contextMarkersRef.current.push(cm);
        }
      }

      styleReadyRef.current = true;
      // Immediately apply whatever event is active right now (handles ?capture seek before style loaded!)
      applyEventToMap(map, activeEventRef.current, episode.events);
      onMapReady?.(map);
    });

    // Pulsing DOM beacon for the active event coordinate
    const el = document.createElement('div');
    el.className = 'relative pointer-events-none';
    el.style.width = '18px';
    el.style.height = '18px';
    markerElRef.current = el;

    const marker = new maplibregl.Marker({ opacityWhenCovered: '0', element: el, anchor: 'center' })
      .setLngLat(initialEv.coord)
      .addTo(map);

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      styleReadyRef.current = false;
      for (const m of stopMarkersRef.current) m.remove();
      stopMarkersRef.current = [];
      for (const m of contextMarkersRef.current) m.remove();
      contextMarkersRef.current = [];
      marker.remove();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // Rebuild map only when episode ID or projection mode changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [episode.id, episode.mode]);

  // Labels and beacon change per beat; camera and line drawing change every frame
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    applyEventToMap(map, activeEvent, episode.events);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeEvent, episode.events]);

  useEffect(() => {
    const map = mapRef.current;
    if (map && styleReadyRef.current) animateMap(map, activeEvent, currentTime);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTime]);

  return (
    <div className="relative h-full w-full bg-[#03050a]">
      <div ref={containerRef} className="h-full w-full" />
      <div className="atlas-vignette pointer-events-none absolute inset-0 z-10" />
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-[760px] bg-gradient-to-r from-[#07111f] via-[#07111f]/85 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[240px] bg-gradient-to-t from-[#07111f] via-[#07111f]/75 to-transparent" />
    </div>
  );
};
