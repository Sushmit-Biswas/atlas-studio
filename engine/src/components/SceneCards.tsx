import React from 'react';
import type { Episode, TimelineEvent } from '../types';

interface SceneCardProps {
  episode: Episode;
  event: TimelineEvent;
}

/**
 * Full-screen documentary bumper cards: Cold-Open Hook, Main Title Reveal,
 * Act/Chapter Bumpers, and YouTube End-Screen Outro (with Watch-Next cards).
 */
export const SceneCardOverlay: React.FC<SceneCardProps> = ({ episode, event }) => {
  const kind = event.sceneKind;
  if (!kind || kind === 'data') return null;

  if (kind === 'hook') {
    return (
      <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#02050d] via-[#060d1f] to-[#0a1428] px-10">
        {/* Background moody blurred photo */}
        {event.mediaSrc && (
          <img
            src={event.mediaSrc}
            alt=""
            className="absolute inset-0 h-full w-full scale-105 object-cover opacity-22 blur-sm"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#02050d] via-[#02050d]/55 to-[#02050d]/70" />
        {/* Dramatic horizon accent beam */}
        <div
          className="absolute right-0 bottom-[26%] left-0 h-[1px] opacity-65"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${event.accent} 50%, transparent 100%)`,
          }}
        />
        <div className="atlas-caption-in relative z-10 max-w-4xl text-center">
          <div
            className="font-mono-num inline-flex items-center gap-2 rounded-full border px-4 py-1 text-xs font-bold tracking-[0.22em] uppercase"
            style={{
              borderColor: `${event.accent}66`,
              color: event.accent,
              backgroundColor: `${event.accent}18`,
            }}
          >
            {event.badge}
          </div>
          <div className="font-mono-num mt-6 text-6xl leading-none font-extrabold tracking-tight text-white md:text-8xl">
            {event.heroValue}
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-white/95 md:text-4xl">
            {event.title}
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/75 md:text-xl">
            {event.caption}
          </p>
        </div>
      </div>
    );
  }

  if (kind === 'title') {
    return (
      <div className="pointer-events-none absolute inset-0 z-40 flex flex-col items-center justify-center overflow-hidden bg-[#03060f] px-10">
        {event.mediaSrc && (
          <img
            src={event.mediaSrc}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-18"
          />
        )}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.14)_0%,rgba(3,6,15,0.92)_68%)]" />
        <div className="atlas-caption-in relative z-10 text-center">
          <div className="text-xs font-semibold tracking-[0.38em] text-cyan-300/80 uppercase">
            {episode.eyebrow}
          </div>
          <h1 className="mt-4 text-5xl font-extrabold tracking-tight text-white md:text-7xl">
            {episode.title}
          </h1>
          <div
            className="mx-auto my-6 h-1 w-28 rounded-full"
            style={{ backgroundColor: event.accent, boxShadow: `0 0 24px ${event.accent}` }}
          />
          <p className="mx-auto max-w-2xl text-lg font-medium text-white/75 md:text-2xl">
            {episode.tagline}
          </p>
          <div className="font-mono-num mt-8 flex items-center justify-center gap-6 text-xs font-semibold tracking-[0.2em] text-white/45 uppercase">
            <span>{episode.axisStart} — {episode.axisEnd}</span>
            <span>·</span>
            <span>14 TRUE-SCALE LANDMARKS</span>
            <span>·</span>
            <span>ATLAS STUDIO</span>
          </div>
        </div>
      </div>
    );
  }

  if (kind === 'chapter') {
    return (
      <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center overflow-hidden bg-[#03060f]/96 px-10">
        {event.mediaSrc && (
          <img
            src={event.mediaSrc}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-20 blur-[2px]"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#03060f] via-[#03060f]/75 to-[#03060f]/85" />
        <div className="atlas-caption-in relative z-10 flex max-w-4xl flex-col items-start border-l-4 pl-8" style={{ borderColor: event.accent }}>
          <div className="font-mono-num text-xs font-bold tracking-[0.3em] uppercase" style={{ color: event.accent }}>
            {event.chapterLabel ?? event.badge}
          </div>
          <h2 className="mt-3 text-4xl font-extrabold tracking-tight text-white md:text-6xl">
            {event.title}
          </h2>
          <div className="font-mono-num mt-2 text-2xl font-bold text-white/55 md:text-3xl">
            {event.heroValue}
          </div>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/78 md:text-xl">
            {event.caption}
          </p>
        </div>
      </div>
    );
  }

  // kind === 'outro' — True YouTube End-Screen Layout
  return (
    <div className="pointer-events-none absolute inset-0 z-40 flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#02050c] via-[#060d1f] to-[#081224] p-10 md:p-14">
      <div className="atlas-caption-in flex items-start justify-between gap-8">
        <div>
          <div className="font-mono-num text-xs font-bold tracking-[0.28em] text-amber-300 uppercase">
            {event.badge}
          </div>
          <h2 className="mt-2 text-4xl font-extrabold tracking-tight text-white md:text-5xl">
            {event.title}
          </h2>
          <p className="mt-3 max-w-2xl text-base text-white/75 md:text-lg">{event.caption}</p>
        </div>
        <div className="rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-center backdrop-blur-md">
          <div className="text-[10px] font-semibold tracking-[0.22em] text-white/50 uppercase">
            ATLAS STUDIO
          </div>
          <div className="mt-1 inline-flex items-center gap-2 rounded-full bg-red-600 px-4 py-1.5 text-xs font-bold tracking-wider text-white uppercase shadow-[0_0_24px_rgba(220,38,38,0.5)]">
            ● SUBSCRIBE
          </div>
        </div>
      </div>

      {/* Verdict Summary Stats */}
      <div className="my-auto grid grid-cols-2 gap-5 md:grid-cols-4">
        {event.stats.map((st) => (
          <div
            key={st.label}
            className="rounded-2xl border border-white/12 bg-white/[0.04] p-5 backdrop-blur-md"
          >
            <div className="text-[11px] font-semibold tracking-widest text-white/45 uppercase">
              {st.label}
            </div>
            <div className="font-mono-num mt-2 text-2xl font-extrabold text-white md:text-3xl">
              {st.value}
            </div>
          </div>
        ))}
      </div>

      {/* YouTube End-Screen "Watch Next" Cards */}
      <div className="grid grid-cols-2 gap-6 pb-8">
        <div className="flex items-center gap-4 overflow-hidden rounded-2xl border border-cyan-400/35 bg-[#0a1426]/85 p-3">
          <img
            src="/media/nmia-airport.jpg"
            alt="India Transport"
            className="h-24 w-40 shrink-0 rounded-xl object-cover"
          />
          <div>
            <div className="font-mono-num text-[10px] font-bold tracking-[0.2em] text-cyan-300 uppercase">
              UP NEXT · RECOMMENDED
            </div>
            <div className="mt-1 text-base font-bold text-white">
              India’s Transport Map Transformed (2025–2029)
            </div>
            <div className="mt-1 text-xs text-white/55">Twin Mega-Airports · Ring Metro · Bullet Train</div>
          </div>
        </div>
        <div className="flex items-center gap-4 overflow-hidden rounded-2xl border border-amber-400/35 bg-[#0a1426]/85 p-3">
          <img
            src="/media/skyroot-vikram.jpg"
            alt="Space Race 2026"
            className="h-24 w-40 shrink-0 rounded-xl object-cover"
          />
          <div>
            <div className="font-mono-num text-[10px] font-bold tracking-[0.2em] text-amber-300 uppercase">
              ALSO WATCH
            </div>
            <div className="mt-1 text-base font-bold text-white">
              2026’s Reusable Rocket Shock: Double Catch
            </div>
            <div className="mt-1 text-xs text-white/55">Starship Flight 16 · China · Skyroot Vikram-I</div>
          </div>
        </div>
      </div>

      <div className="text-center text-[10px] tracking-wider text-white/40">{episode.attribution}</div>
    </div>
  );
};
