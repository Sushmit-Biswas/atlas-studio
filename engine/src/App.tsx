import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type maplibregl from 'maplibre-gl';
import { EPISODES } from './data/episodes';
import { GlobeMapStage } from './modes/GlobeMapStage';
import { ScaleStage } from './modes/ScaleStage';
import { SpanStage } from './modes/SpanStage';
import { HudOverlay } from './components/HudOverlay';
import { StudioControls, VideoTimelineRail } from './components/TimelineBar';
import { ProceduralAudio } from './proceduralAudio';

declare global {
  interface Window {
    __ATLAS_READY__?: boolean;
    __ATLAS_SEEK__?: (timeSec: number) => Promise<void>;
    __ATLAS_SET_EPISODE__?: (id: string) => void;
    __ATLAS_DURATION__?: number;
    __ATLAS_EVENTS__?: Array<{ time: number; sceneKind?: string }>;
    __ATLAS_MEDIA__?: string[];
  }
}

export const App: React.FC = () => {
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const captureMode = params.get('capture') === '1';
  const initialEp = params.get('episode') ?? EPISODES[0].id;
  const initialAspect = params.get('aspect') === '9:16' ? '9:16' : '16:9';

  const [episodeId, setEpisodeId] = useState(
    EPISODES.some((e) => e.id === initialEp) ? initialEp : EPISODES[0].id
  );
  const [aspect, setAspect] = useState<'16:9' | '9:16'>(initialAspect);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(!captureMode);
  const [audioEnabled, setAudioEnabled] = useState(false);

  const audioRef = useRef<ProceduralAudio | null>(null);
  const lastEventIdRef = useRef<string>('');
  const mapRef = useRef<maplibregl.Map | null>(null);

  const episode = useMemo(
    () => EPISODES.find((e) => e.id === episodeId) ?? EPISODES[0],
    [episodeId]
  );

  const activeEvent = useMemo(() => {
    let best = episode.events[0];
    for (const ev of episode.events) {
      if (currentTime >= ev.time) best = ev;
    }
    return best;
  }, [episode.events, currentTime]);

  useEffect(() => {
    audioRef.current = new ProceduralAudio();
    return () => {
      audioRef.current?.dispose();
    };
  }, []);

  useEffect(() => {
    if (activeEvent.id !== lastEventIdRef.current) {
      if (lastEventIdRef.current !== '' && audioEnabled) {
        audioRef.current?.playSfx(activeEvent.sfx ?? 'tick');
      }
      lastEventIdRef.current = activeEvent.id;
    }
  }, [activeEvent, audioEnabled]);

  useEffect(() => {
    if (!isPlaying || captureMode) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setCurrentTime((t) => {
        const next = t + dt;
        return next >= episode.durationSec ? 0 : next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, captureMode, episode.durationSec]);

  const handleMapReady = useCallback((map: maplibregl.Map) => {
    mapRef.current = map;
    window.__ATLAS_READY__ = true;
  }, []);

  useEffect(() => {
    window.__ATLAS_DURATION__ = episode.durationSec;
    window.__ATLAS_EVENTS__ = episode.events.map((e) => ({ time: e.time, sceneKind: e.sceneKind }));
    window.__ATLAS_MEDIA__ = [
      ...new Set(
        episode.events.flatMap((e) => [e.mediaSrc, ...(e.gallery ?? [])]).filter((s): s is string => Boolean(s))
      ),
    ];
    if (captureMode) document.documentElement.classList.add('atlas-capture');
    window.__ATLAS_SET_EPISODE__ = (id: string) => {
      if (EPISODES.some((e) => e.id === id)) {
        setEpisodeId(id);
        setCurrentTime(0);
      }
    };
    window.__ATLAS_SEEK__ = async (timeSec: number) => {
      setIsPlaying(false);
      setCurrentTime(Math.max(0, Math.min(episode.durationSec, timeSec)));
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      // Freeze CSS animations at the matching moment of the current beat
      const start = episode.events.reduce((s, e) => (timeSec >= e.time ? e.time : s), 0);
      for (const a of document.getAnimations()) {
        a.pause();
        a.currentTime = (timeSec - start) * 1000;
      }
      const map = mapRef.current;
      if (map && episode.mode !== 'scale' && episode.mode !== 'span') {
        map.triggerRepaint();
        await new Promise((r) => requestAnimationFrame(r));
        await new Promise<void>((resolve) => {
          if (map.loaded() && map.areTilesLoaded()) {
            resolve();
            return;
          }
          const done = () => {
            clearTimeout(timer);
            resolve();
          };
          const timer = window.setTimeout(done, 1500);
          map.once('idle', done);
        });
      }
    };
    if (episode.mode === 'scale' || episode.mode === 'span') {
      window.__ATLAS_READY__ = true;
    }
  }, [episode, captureMode]);

  // The video is always composed at 1920x1080 and scaled to fit, so preview matches export
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [fitScale, setFitScale] = useState(1);
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setFitScale(Math.min(el.clientWidth / 1920, el.clientHeight / 1080)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleSelectEpisode = (id: string) => {
    setEpisodeId(id);
    setCurrentTime(0);
    lastEventIdRef.current = '';
    setIsPlaying(true);
  };

  const handleToggleAudio = () => {
    const next = !audioEnabled;
    setAudioEnabled(next);
    audioRef.current?.setEnabled(next);
    if (next) audioRef.current?.playSfx('pulse');
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#020307]">
      {/* Pure Video Canvas — Studio buttons NEVER overlap the frame! */}
      <div ref={stageRef} className="relative min-h-0 flex-1 overflow-hidden">
        <div
          className="absolute top-1/2 left-1/2 h-[1080px] w-[1920px] overflow-hidden bg-[#07111f]"
          style={{ transform: `translate(-50%, -50%) scale(${fitScale})` }}
        >
          {episode.mode === 'scale' ? (
            <ScaleStage episode={episode} activeEvent={activeEvent} aspect="16:9" currentTime={currentTime} />
          ) : episode.mode === 'span' ? (
            <SpanStage episode={episode} activeEvent={activeEvent} currentTime={currentTime} />
          ) : (
            <GlobeMapStage
              episode={episode}
              activeEvent={activeEvent}
              currentTime={currentTime}
              onMapReady={handleMapReady}
            />
          )}

          <HudOverlay episode={episode} activeEvent={activeEvent} currentTime={currentTime} />

          {/* The exported video has no burned-in scrubber: YouTube already shows one */}
          {!captureMode && (
            <VideoTimelineRail episode={episode} currentTime={currentTime} onSeek={(t) => setCurrentTime(t)} />
          )}
        </div>
      </div>

      {/* Studio Controls Docked Cleanly BELOW the Video Frame */}
      {!captureMode && (
        <StudioControls
          episodes={EPISODES}
          episode={episode}
          currentTime={currentTime}
          isPlaying={isPlaying}
          audioEnabled={audioEnabled}
          aspect={aspect}
          onSelectEpisode={handleSelectEpisode}
          onTogglePlay={() => setIsPlaying((p) => !p)}
          onRestart={() => {
            setCurrentTime(0);
            setIsPlaying(true);
          }}
          onToggleAudio={handleToggleAudio}
          onToggleAspect={() => setAspect((a) => (a === '16:9' ? '9:16' : '16:9'))}
        />
      )}
    </div>
  );
};

export default App;
