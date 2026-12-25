import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type maplibregl from 'maplibre-gl';
import { EPISODES } from './data/episodes';
import { GlobeMapStage } from './modes/GlobeMapStage';
import { ScaleStage } from './modes/ScaleStage';
import { HudOverlay } from './components/HudOverlay';
import { StudioControls, VideoTimelineRail } from './components/TimelineBar';
import { ProceduralAudio } from './proceduralAudio';

declare global {
  interface Window {
    __ATLAS_READY__?: boolean;
    __ATLAS_SEEK__?: (timeSec: number) => Promise<void>;
    __ATLAS_SET_EPISODE__?: (id: string) => void;
    __ATLAS_DURATION__?: number;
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
      const map = mapRef.current;
      if (map && episode.mode !== 'scale') {
        await new Promise<void>((resolve) => {
          if (!map.isMoving() && map.areTilesLoaded()) {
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
    if (episode.mode === 'scale') {
      window.__ATLAS_READY__ = true;
    }
  }, [episode]);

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

  const frameStyle = captureMode
    ? 'h-full w-full'
    : aspect === '16:9'
      ? 'h-full w-full'
      : 'aspect-[9/16] h-full max-w-full rounded-2xl border border-white/15 shadow-[0_0_80px_rgba(0,0,0,0.9)] overflow-hidden';

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#020307]">
      {/* Pure Video Canvas — Studio buttons NEVER overlap the frame! */}
      <div className={`relative flex min-h-0 flex-1 items-center justify-center ${captureMode ? '' : 'p-0 sm:p-2'}`}>
        <div className={`relative overflow-hidden bg-[#05070d] ${frameStyle}`}>
          {episode.mode === 'scale' ? (
            <ScaleStage episode={episode} activeEvent={activeEvent} aspect={aspect} />
          ) : (
            <GlobeMapStage
              episode={episode}
              activeEvent={activeEvent}
              instantCamera={captureMode}
              onMapReady={handleMapReady}
            />
          )}

          <HudOverlay episode={episode} activeEvent={activeEvent} aspect={aspect} />

          <VideoTimelineRail
            episode={episode}
            currentTime={currentTime}
            onSeek={(t) => setCurrentTime(t)}
          />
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
