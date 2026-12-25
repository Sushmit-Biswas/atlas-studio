import React from 'react';
import type { Episode, TimelineEvent } from '../types';
import { MiniLocator } from './MiniLocator';
import { SceneCardOverlay } from './SceneCards';

interface HudOverlayProps {
  episode: Episode;
  activeEvent: TimelineEvent;
  aspect: '16:9' | '9:16';
}

/**
 * Editorial HUD overlay with TALL, UNCROPPED portrait-safe hero photo frame
 * (uses blurred atmospheric fill + sharp `object-contain` so Statue of Unity,
 * Burj Khalifa, Merdeka 118, & Jeddah Tower show head-to-toe with ZERO cropping!).
 */
export const HudOverlay: React.FC<HudOverlayProps> = ({ episode, activeEvent, aspect }) => {
  const isVertical = aspect === '9:16';

  // Full-screen Hook, Title, Chapter, or Outro card replaces regular data HUD
  if (activeEvent.sceneKind && activeEvent.sceneKind !== 'data') {
    return <SceneCardOverlay episode={episode} event={activeEvent} />;
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-5 md:p-7">
      <div className="flex items-start justify-between gap-4">
        {/* LEFT EDITORIAL COLUMN — Filled cleanly top-to-bottom (zero dead space!) */}
        <div className={`flex flex-col ${isVertical ? 'max-w-[78%]' : 'w-[340px]'}`}>
          <div className="text-[10px] font-semibold tracking-[0.26em] text-white/55 uppercase">
            {activeEvent.chapterLabel ?? episode.eyebrow}
          </div>
          <h1
            className={`${
              isVertical ? 'text-2xl' : 'text-3xl md:text-4xl'
            } mt-1 font-extrabold tracking-tight text-white drop-shadow-[0_2px_16px_rgba(0,0,0,0.88)]`}
          >
            {activeEvent.title}
          </h1>
          {activeEvent.subtitle && (
            <div className="mt-0.5 text-xs font-medium text-white/70 md:text-sm">
              {activeEvent.subtitle}
            </div>
          )}

          {/* Category Pill */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10.5px] font-bold tracking-wide text-[#05070d] shadow-lg"
              style={{
                backgroundColor: activeEvent.accent,
                boxShadow: `0 0 18px ${activeEvent.accent}66`,
              }}
            >
              {activeEvent.badge}
            </span>
          </div>

          {/* Giant Tabular Counter / Height / Year */}
          <div
            className={`font-mono-num mt-2 leading-none font-bold tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.9)] ${
              isVertical ? 'text-4xl' : 'text-5xl md:text-[64px]'
            }`}
          >
            {activeEvent.heroValue}
          </div>

          {/* Exact Date + Delta Badge */}
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <span
              className="inline-block h-0.5 w-4 rounded-full"
              style={{ backgroundColor: activeEvent.accent }}
            />
            <span className="font-medium text-white/85">{activeEvent.dateLabel}</span>
            {activeEvent.deltaBadge && (
              <span
                className="font-mono-num rounded-md px-2 py-0.5 text-[9.5px] font-bold tracking-wider uppercase"
                style={{
                  color: activeEvent.accent,
                  backgroundColor: `${activeEvent.accent}22`,
                  border: `1px solid ${activeEvent.accent}55`,
                }}
              >
                {activeEvent.deltaBadge}
              </span>
            )}
          </div>

          {/* Running Totals */}
          {activeEvent.stats.length > 0 && (
            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-white/20 pt-2.5">
              {activeEvent.stats.map((st) => (
                <div key={st.label}>
                  <div className="text-[11px] font-semibold tracking-wider text-white/70 uppercase">
                    {st.label}
                  </div>
                  <div className="font-mono-num text-base font-bold text-white md:text-lg">
                    {st.value}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TALL, UNCROPPED HERO PHOTO SHOWCASE (True-Scale Mode — fills left column cleanly!) */}
          {!isVertical && episode.mode === 'scale' && activeEvent.mediaSrc && (
            <div
              key={activeEvent.mediaSrc + activeEvent.id}
              className="atlas-caption-in mt-3.5 w-[335px] overflow-hidden rounded-2xl border bg-[#060b16]/95 shadow-[0_18px_50px_rgba(0,0,0,0.85)] backdrop-blur-md"
              style={{ borderColor: `${activeEvent.accent}66` }}
            >
              <div className="relative h-[270px] w-full overflow-hidden bg-[#080f1d]">
                <img
                  src={activeEvent.mediaSrc}
                  alt=""
                  loading="eager"
                  decoding="sync"
                  className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-lg"
                />
                <img
                  src={activeEvent.mediaSrc}
                  alt={activeEvent.mediaCaption ?? activeEvent.title}
                  loading="eager"
                  decoding="sync"
                  className="relative z-10 h-full w-full object-contain p-1.5 drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]"
                />
              </div>
              <div className="border-t border-white/15 px-3.5 py-2.5">
                {activeEvent.mediaCaption && (
                  <div className="text-[13px] font-bold text-white">
                    {activeEvent.mediaCaption}
                  </div>
                )}
                {activeEvent.fact && (
                  <div className="mt-1 text-[11.5px] leading-snug text-white/75">
                    {activeEvent.fact}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* TOP RIGHT: Mini Locator + Floating Real Documentary Photo Card (Map/Globe modes) */}
        {!isVertical && (
          <div className="hidden flex-col items-end gap-2.5 sm:flex">
            <div className="flex flex-col items-end gap-1.5">
              <MiniLocator episode={episode} coord={activeEvent.coord} accent={activeEvent.accent} />
              <div className="rounded-md border border-white/12 bg-[#05070d]/85 px-2.5 py-0.5 text-[9px] font-semibold tracking-wider text-white/65 uppercase backdrop-blur-md">
                {episode.mode === 'globe' ? '3D GLOBE' : episode.mode === 'map' ? '2D VECTOR MAP' : 'TRUE SCALE'}
              </div>
            </div>

            {episode.mode !== 'scale' && activeEvent.mediaSrc && (
              <div
                key={activeEvent.mediaSrc}
                className="atlas-caption-in w-64 overflow-hidden rounded-xl border bg-[#070b14]/90 shadow-[0_12px_40px_rgba(0,0,0,0.8)] backdrop-blur-md"
                style={{ borderColor: `${activeEvent.accent}55` }}
              >
                <div className="relative h-36 w-full overflow-hidden bg-[#0b1220]">
                  <img
                    src={activeEvent.mediaSrc}
                    alt=""
                    className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-md"
                  />
                  <img
                    src={activeEvent.mediaSrc}
                    alt={activeEvent.mediaCaption ?? activeEvent.title}
                    className="relative z-10 h-full w-full object-contain p-1"
                  />
                </div>
                {activeEvent.mediaCaption && (
                  <div className="border-t border-white/10 px-2.5 py-1.5 text-[10px] leading-snug font-medium text-white/88">
                    {activeEvent.mediaCaption}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Story Caption + Attribution (cleanly BELOW all tower names, LARGE readable font!) */}
      <div className="mb-4 flex flex-col items-center gap-1">
        <div
          key={activeEvent.id}
          className={`atlas-caption-in max-w-4xl rounded-xl border bg-[#060a14]/95 px-6 py-2.5 text-center shadow-2xl backdrop-blur-md ${
            isVertical ? 'text-xs leading-snug' : 'text-base leading-snug font-semibold md:text-[19px]'
          }`}
          style={{ borderColor: `${activeEvent.accent}66` }}
        >
          <span className="text-white">{activeEvent.caption}</span>
        </div>
        <div className="rounded bg-[#05070d]/80 px-2.5 py-0.5 text-[10.5px] font-medium tracking-wide text-white/65 backdrop-blur-sm">
          {episode.attribution}
        </div>
      </div>
    </div>
  );
};
