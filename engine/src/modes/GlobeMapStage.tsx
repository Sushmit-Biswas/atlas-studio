import React, { useEffect, useRef } from 'react';
import maplibregl, { type GeoJSONSource } from 'maplibre-gl';
import type { Episode, TimelineEvent } from '../types';

interface GlobeMapStageProps {
  episode: Episode;
  activeEvent: TimelineEvent;
  /** Instant deterministic camera jump for frame-by-frame MP4 capture */
  instantCamera?: boolean;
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
  instantCamera = false,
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
  const instantCameraRef = useRef<boolean>(instantCamera);
  activeEventRef.current = activeEvent;
  instantCameraRef.current = instantCamera;

  const applyEventToMap = (map: maplibregl.Map, ev: TimelineEvent, allEvents: TimelineEvent[], instant: boolean) => {
    // Update pulsing beacon
    if (markerRef.current && markerElRef.current) {
      markerRef.current.setLngLat(ev.coord);
      const label = ev.pinLabel
        ? `<span style="position:absolute;left:18px;top:50%;transform:translateY(-50%);white-space:nowrap;font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:700;letter-spacing:0.12em;color:#fff;background:rgba(5,7,13,0.82);border:1px solid ${ev.accent}88;padding:2px 7px;border-radius:6px;box-shadow:0 0 12px ${ev.accent}44;">${ev.pinLabel}</span>`
        : '';
      markerElRef.current.innerHTML = `
        <span class="atlas-pulse-ring" style="position:absolute;left:50%;top:50%;width:22px;height:22px;border-radius:9999px;background:${ev.accent};"></span>
        <span style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:10px;height:10px;border-radius:9999px;background:#fff;box-shadow:0 0 16px 4px ${ev.accent};"></span>
        ${label}
      `;
    }

    // Update arcs + render labeled endpoint dots for every arc destination!
    const arcSource = map.getSource('atlas-arcs') as GeoJSONSource | undefined;
    if (arcSource) {
      const arcFeatures = (ev.arcs ?? []).map((arc) => ({
        type: 'Feature' as const,
        properties: { color: arc.color ?? ev.accent },
        geometry: {
          type: 'LineString' as const,
          coordinates: buildArcCoords(ev.coord, arc.to),
        },
      }));
      arcSource.setData({ type: 'FeatureCollection', features: arcFeatures });
    }

    // Update cumulative corridor route + station nodes (snap exact route vertices & named stops!)
    const routeSource = map.getSource('atlas-route') as GeoJSONSource | undefined;
    const nodesSource = map.getSource('atlas-nodes') as GeoJSONSource | undefined;
    if (routeSource) {
      const routeFeatures =
        ev.route && ev.route.length >= 2
          ? [
              {
                type: 'Feature' as const,
                properties: { color: ev.accent },
                geometry: {
                  type: 'LineString' as const,
                  coordinates: ev.route,
                },
              },
            ]
          : [];
      routeSource.setData({ type: 'FeatureCollection', features: routeFeatures });
    }

    // Clear previous HTML stop/arc labels so endpoints are razor-sharp & always connected!
    for (const m of stopMarkersRef.current) m.remove();
    stopMarkersRef.current = [];

    // Render labeled endpoint pins for every arc destination (so lines NEVER look ungrounded!)
    for (const arc of ev.arcs ?? []) {
      const arcColor = arc.color ?? ev.accent;
      const el = document.createElement('div');
      el.className = 'pointer-events-none flex items-center gap-1.5';
      const lblHtml = arc.label
        ? `<span style="font-family:'JetBrains Mono',monospace;font-size:9.5px;font-weight:700;letter-spacing:0.06em;color:#e2e8f0;background:rgba(5,7,13,0.82);border:1px solid ${arcColor}66;padding:1px 6px;border-radius:5px;white-space:nowrap;">${arc.label}</span>`
        : '';
      el.innerHTML = `<span style="width:8px;height:8px;border-radius:9999px;background:#fff;border:2px solid ${arcColor};box-shadow:0 0 10px ${arcColor};display:inline-block;"></span>${lblHtml}`;
      const m = new maplibregl.Marker({ element: el, anchor: 'left', offset: [-4, 0] })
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
          if (lbl && !isActiveCoord) {
            const el = document.createElement('div');
            el.className = 'pointer-events-none flex items-center gap-1.5';
            el.innerHTML = `<span style="width:${isEndpoint ? 10 : 7}px;height:${isEndpoint ? 10 : 7}px;border-radius:9999px;background:#fff;border:2px solid ${ev.accent};box-shadow:0 0 12px ${ev.accent};display:inline-block;"></span><span style="font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:700;letter-spacing:0.06em;color:#f8fafc;background:rgba(5,7,13,0.78);border:1px solid ${ev.accent}55;padding:1px 6px;border-radius:5px;white-space:nowrap;">${lbl}</span>`;
            const m = new maplibregl.Marker({ element: el, anchor: 'left', offset: [-5, 0] })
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

    // Camera transition
    const isNarrow = containerRef.current ? containerRef.current.clientWidth < 700 : false;
    const camOpts = {
      center: ev.camera.center,
      zoom: isNarrow ? Math.max(0.8, ev.camera.zoom - 0.65) : ev.camera.zoom,
      pitch: isNarrow ? Math.min(25, ev.camera.pitch ?? 15) : ev.camera.pitch ?? 20,
      bearing: ev.camera.bearing ?? 0,
      padding: isNarrow
        ? { top: 220, right: 20, bottom: 130, left: 20 }
        : { top: 20, right: 40, bottom: 90, left: episode.mode === 'globe' ? 160 : 200 },
    };
    if (instant) {
      map.jumpTo(camOpts);
    } else {
      map.flyTo({
        ...camOpts,
        duration: 1850,
        essential: true,
        curve: 1.25,
      });
    }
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
        // Richer midnight-blue water contrast so the globe pops cleanly instead of muddy grey
        if (lyr.type === 'background') {
          map.setPaintProperty(lyr.id, 'background-color', '#0a101d');
        } else if (lyr.id === 'water' && lyr.type === 'fill') {
          map.setPaintProperty(lyr.id, 'fill-color', '#050b16');
        } else if (lyr.id.includes('waterway') && lyr.type === 'line') {
          map.setPaintProperty(lyr.id, 'line-color', '#0c1c30');
        } else if (lyr.id.includes('landuse') || lyr.id.includes('landcover') || lyr.id.includes('park')) {
          if (lyr.type === 'fill') {
            map.setPaintProperty(lyr.id, 'fill-opacity', 0.14);
          }
        } else if (lyr.id.includes('boundary_state') || lyr.id.includes('admin_1') || lyr.id.includes('subnational')) {
          // Hide noisy internal province borders on global views so it doesn't look cluttered
          if (episode.mode === 'globe') {
            map.setLayoutProperty(lyr.id, 'visibility', 'none');
          } else if (lyr.type === 'line') {
            map.setPaintProperty(lyr.id, 'line-opacity', 0.18);
          }
        } else if (lyr.id.includes('boundary') && lyr.type === 'line') {
          map.setPaintProperty(lyr.id, 'line-color', '#334155');
          map.setPaintProperty(lyr.id, 'line-opacity', 0.6);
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
            'fill-color': '#1e293b',
            'fill-opacity': 0.28,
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

      // Add subtle, curated geographic context labels ONLY on 2D flat maps
      // (avoids back-of-globe DOM markers bleeding through on 3D globe horizon!)
      for (const m of contextMarkersRef.current) m.remove();
      contextMarkersRef.current = [];
      if (episode.mode !== 'globe') {
        for (const cl of episode.contextLabels ?? []) {
          const cel = document.createElement('div');
          cel.className = 'pointer-events-none select-none';
          if (cl.kind === 'ocean') {
            cel.innerHTML = `<span style="font-family:'Inter',sans-serif;font-size:10px;font-weight:500;font-style:italic;letter-spacing:0.22em;color:rgba(148,163,184,0.38);text-transform:uppercase;white-space:nowrap;">${cl.name}</span>`;
          } else if (cl.kind === 'country') {
            cel.innerHTML = `<span style="font-family:'Inter',sans-serif;font-size:10px;font-weight:700;letter-spacing:0.24em;color:rgba(226,232,240,0.42);text-transform:uppercase;white-space:nowrap;text-shadow:0 1px 6px rgba(0,0,0,0.9);">${cl.name}</span>`;
          } else {
            cel.innerHTML = `<span style="font-family:'Inter',sans-serif;font-size:9.5px;font-weight:600;letter-spacing:0.1em;color:rgba(203,213,225,0.52);white-space:nowrap;text-shadow:0 1px 5px rgba(0,0,0,0.95);">${cl.name}</span>`;
          }
          const cm = new maplibregl.Marker({ element: cel, anchor: 'center' })
            .setLngLat(cl.coord)
            .addTo(map);
          contextMarkersRef.current.push(cm);
        }
      }

      styleReadyRef.current = true;
      // Immediately apply whatever event is active right now (handles ?capture seek before style loaded!)
      applyEventToMap(map, activeEventRef.current, episode.events, instantCameraRef.current);
      onMapReady?.(map);
    });

    // Pulsing DOM beacon for the active event coordinate
    const el = document.createElement('div');
    el.className = 'relative pointer-events-none';
    el.style.width = '18px';
    el.style.height = '18px';
    markerElRef.current = el;

    const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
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

  // Sync camera, arcs, route, nodes, and beacon whenever activeEvent changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    applyEventToMap(map, activeEvent, episode.events, instantCamera);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeEvent, episode.events, instantCamera]);

  return (
    <div className="relative h-full w-full bg-[#03050a]">
      <div ref={containerRef} className="h-full w-full" />
      <div className="atlas-vignette pointer-events-none absolute inset-0 z-10" />
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-[340px] bg-gradient-to-r from-[#03050a]/88 via-[#03050a]/42 to-transparent" />
    </div>
  );
};
