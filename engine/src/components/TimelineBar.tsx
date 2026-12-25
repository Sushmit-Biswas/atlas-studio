import React from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX, Smartphone, Monitor } from 'lucide-react';
import type { Episode } from '../types';

/** Pure visual timeline scrubber rendered INSIDE the video frame (zero studio buttons!) */
export const VideoTimelineRail: React.FC<{
  episode: Episode;
  currentTime: number;
  onSeek: (time: number) => void;
}> = ({ episode, currentTime, onSeek }) => {
  const pct = Math.max(0, Math.min(100, (currentTime / episode.durationSec) * 100));

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onSeek(ratio * episode.durationSec);
  };

  return (
    <div className="absolute right-0 bottom-0 left-0 z-30 bg-gradient-to-t from-[#05070d]/95 via-[#05070d]/70 to-transparent px-4 pt-3 pb-2.5 md:px-7">
      <div className="relative flex items-center gap-3">
        <span className="font-mono-num text-[10px] font-semibold tracking-wider text-white/60">
          {episode.axisStart}
        </span>

        <div
          className="group relative h-4 flex-1 cursor-pointer select-none"
          onClick={handleTrackClick}
          role="slider"
          aria-label="Episode timeline"
          aria-valuemin={0}
          aria-valuemax={episode.durationSec}
          aria-valuenow={Math.round(currentTime)}
        >
          <div className="absolute top-1/2 right-0 left-0 h-[2px] -translate-y-1/2 rounded-full bg-white/18" />
          <div
            className="absolute top-1/2 left-0 h-[2px] -translate-y-1/2 rounded-full bg-gradient-to-r from-cyan-400 via-sky-300 to-emerald-400"
            style={{ width: `${pct}%` }}
          />
          {episode.events.map((ev) => {
            const evPct = (ev.time / episode.durationSec) * 100;
            const passed = currentTime >= ev.time;
            return (
              <div
                key={ev.id}
                title={`${ev.dateLabel} — ${ev.title}`}
                className="absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform group-hover:scale-125"
                style={{
                  left: `${evPct}%`,
                  backgroundColor: passed ? ev.accent : 'rgba(255,255,255,0.28)',
                  boxShadow: passed ? `0 0 8px ${ev.accent}` : 'none',
                }}
              />
            );
          })}
          <div
            className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-emerald-400 shadow-[0_0_16px_rgba(52,211,153,0.95)]"
            style={{ left: `${pct}%` }}
          />
        </div>

        <span className="font-mono-num text-[10px] font-semibold tracking-wider text-white/60">
          {episode.axisEnd}
        </span>
      </div>
    </div>
  );
};

interface StudioControlsProps {
  episodes: Episode[];
  episode: Episode;
  currentTime: number;
  isPlaying: boolean;
  audioEnabled: boolean;
  aspect: '16:9' | '9:16';
  onSelectEpisode: (id: string) => void;
  onTogglePlay: () => void;
  onRestart: () => void;
  onToggleAudio: () => void;
  onToggleAspect: () => void;
}

/** Studio playback & switcher bar placed cleanly OUTSIDE the video canvas! */
export const StudioControls: React.FC<StudioControlsProps> = ({
  episodes,
  episode,
  currentTime,
  isPlaying,
  audioEnabled,
  aspect,
  onSelectEpisode,
  onTogglePlay,
  onRestart,
  onToggleAudio,
  onToggleAspect,
}) => (
  <div className="flex w-full shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#070a12] px-4 py-2 text-xs md:px-6">
    <div className="flex items-center gap-2">
      <button
        onClick={onTogglePlay}
        className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1 font-semibold text-[#05070d] transition hover:bg-cyan-200"
      >
        {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        {isPlaying ? 'Pause' : 'Play'}
      </button>
      <button
        onClick={onRestart}
        className="inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/5 p-1.5 text-white/80 transition hover:bg-white/12"
        title="Restart"
      >
        <RotateCcw className="h-3.5 w-3.5" />
      </button>
      <button
        onClick={onToggleAudio}
        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
          audioEnabled
            ? 'border-emerald-400/50 bg-emerald-400/15 text-emerald-300'
            : 'border-white/15 bg-white/5 text-white/70 hover:bg-white/12'
        }`}
      >
        {audioEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
        {audioEnabled ? 'SFX On' : 'Muted'}
      </button>
      <span className="font-mono-num ml-1 text-[11px] text-white/50">
        {currentTime.toFixed(1)}s / {episode.durationSec}s
      </span>
    </div>

    <div className="flex flex-wrap items-center gap-1.5">
      {episodes.map((ep) => {
        const active = ep.id === episode.id;
        return (
          <button
            key={ep.id}
            onClick={() => onSelectEpisode(ep.id)}
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
              active
                ? 'border-cyan-400/60 bg-cyan-400/20 text-cyan-200'
                : 'border-white/10 bg-white/5 text-white/60 hover:bg-white/10 hover:text-white'
            }`}
          >
            {ep.rankLabel}
          </button>
        );
      })}
      <button
        onClick={onToggleAspect}
        className="ml-1 inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-white/80 transition hover:bg-white/12"
      >
        {aspect === '16:9' ? (
          <>
            <Monitor className="h-3.5 w-3.5" /> 16:9
          </>
        ) : (
          <>
            <Smartphone className="h-3.5 w-3.5" /> 9:16
          </>
        )}
      </button>
    </div>
  </div>
);
