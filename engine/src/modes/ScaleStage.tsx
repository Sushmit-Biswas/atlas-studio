import React from 'react';
import type { Episode, TimelineEvent, TowerSilhouette } from '../types';
import { clamp01, ease, lerp } from '../anim';

/** viewBox width / height, so zoomed-in silhouettes keep true proportions */
export const RATIO: Record<TowerSilhouette, number> = {
  'qutub-minar': 40 / 73, 'taj-mahal': 90 / 73, 'statue-of-unity': 80 / 182, 'eiffel-tower': 120 / 330,
  'empire-state': 100 / 443, 'petronas-towers': 110 / 452, 'one-wtc': 100 / 541, 'lotte-world-tower': 90 / 555,
  'shanghai-tower': 100 / 632, 'merdeka-118': 110 / 679, 'burj-azizi': 100 / 725, 'burj-khalifa': 120 / 828,
  'jeddah-tower': 110 / 502, 'jeddah-wireframe': 130 / 1000,
};

interface ScaleStageProps {
  episode: Episode;
  activeEvent: TimelineEvent;
  aspect?: '16:9' | '9:16';
  currentTime: number;
}

/**
 * True-shape architectural SVG silhouettes scaled cleanly to exact real-world heights.
 * Jeddah Tower matches Adrian Smith + Gordon Gill's sweeping tri-wing base +
 * sharp asymmetrical cantilevered sky terrace at ~630 m (Level 157).
 */
export const TowerSvg: React.FC<{
  kind: TowerSilhouette;
  accent: string;
  isActive: boolean;
}> = ({ kind, accent, isActive }) => {
  const fill = isActive ? `${accent}e8` : `${accent}52`;
  const stroke = isActive ? '#ffffff' : `${accent}99`;
  const sw = isActive ? 1.8 : 1.0;

  switch (kind) {
    case 'qutub-minar':
      return (
        <svg viewBox="0 0 40 73" preserveAspectRatio="xMidYMax meet" className="h-full w-full overflow-visible">
          <path d="M10 73 L14 48 L15 32 L16.5 18 L18 4 L22 4 L23.5 18 L25 32 L26 48 L30 73 Z" fill={fill} stroke={stroke} strokeWidth={sw} />
          <line x1="13" y1="53" x2="27" y2="53" stroke={stroke} strokeWidth="1.2" />
          <line x1="14.5" y1="36" x2="25.5" y2="36" stroke={stroke} strokeWidth="1.2" />
          <line x1="16" y1="22" x2="24" y2="22" stroke={stroke} strokeWidth="1.2" />
        </svg>
      );

    case 'taj-mahal':
      return (
        <svg viewBox="0 0 90 73" preserveAspectRatio="xMidYMax meet" className="h-full w-full overflow-visible">
          {/* Plinth + minarets + onion dome */}
          <rect x="6" y="64" width="78" height="9" fill={fill} stroke={stroke} strokeWidth={sw} />
          <rect x="10" y="34" width="5" height="30" fill={fill} stroke={stroke} strokeWidth={sw * 0.8} />
          <rect x="75" y="34" width="5" height="30" fill={fill} stroke={stroke} strokeWidth={sw * 0.8} />
          <rect x="24" y="42" width="42" height="22" fill={fill} stroke={stroke} strokeWidth={sw} />
          <path d="M32 42 C30 28 38 20 45 10 C52 20 60 28 58 42 Z" fill={fill} stroke={stroke} strokeWidth={sw} />
          <line x1="45" y1="0" x2="45" y2="11" stroke={accent} strokeWidth="1.8" />
        </svg>
      );

    case 'statue-of-unity':
      return (
        <svg viewBox="0 0 80 182" preserveAspectRatio="xMidYMax meet" className="h-full w-full overflow-visible">
          <path d="M18 182 L22 146 L58 146 L62 182 Z" fill="rgba(255,255,255,0.14)" stroke={stroke} strokeWidth={sw} />
          <path
            d="M27 146 L26 98 L22 68 L28 42 L34 36 L34 22 C34 13 46 13 46 22 L46 36 L52 42 L58 68 L54 98 L53 146 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={sw}
          />
          <line x1="36" y1="54" x2="31" y2="144" stroke="rgba(5,7,13,0.4)" strokeWidth="1.5" />
          <line x1="44" y1="54" x2="49" y2="144" stroke="rgba(5,7,13,0.4)" strokeWidth="1.5" />
        </svg>
      );

    case 'eiffel-tower':
      return (
        <svg viewBox="0 0 120 330" preserveAspectRatio="xMidYMax meet" className="h-full w-full overflow-visible">
          <path
            d="M12 330 Q36 245 48 160 L54 36 L58 36 L58 0 L62 0 L62 36 L66 36 L72 160 Q84 245 108 330 L84 330 Q68 275 60 275 Q52 275 36 330 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={sw * 1.6}
          />
          <rect x="33" y="255" width="54" height="8" fill={accent} />
          <rect x="44" y="175" width="32" height="7" fill={accent} />
        </svg>
      );

    case 'empire-state':
      return (
        <svg viewBox="0 0 100 443" preserveAspectRatio="xMidYMax meet" className="h-full w-full overflow-visible">
          <rect x="48" y="0" width="4" height="68" fill={accent} />
          <path
            d="M16 443 L16 375 L24 375 L24 250 L32 250 L32 145 L38 145 L38 100 L44 100 L44 68 L56 68 L56 100 L62 100 L62 145 L68 145 L68 250 L76 250 L76 375 L84 375 L84 443 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={sw * 2}
          />
        </svg>
      );

    case 'petronas-towers':
      return (
        <svg viewBox="0 0 110 452" preserveAspectRatio="xMidYMax meet" className="h-full w-full overflow-visible">
          {/* Skybridge connecting Twin Towers */}
          <rect x="39" y="246" width="32" height="10" fill={accent} />
          {/* Left tower */}
          <path d="M10 452 L10 175 L16 140 L20 95 L23 55 L26 0 L28 55 L31 95 L35 140 L41 175 L41 452 Z" fill={fill} stroke={stroke} strokeWidth={sw * 1.7} />
          {/* Right tower */}
          <path d="M69 452 L69 175 L75 140 L79 95 L82 55 L85 0 L87 55 L90 95 L94 140 L100 175 L100 452 Z" fill={fill} stroke={stroke} strokeWidth={sw * 1.7} />
        </svg>
      );

    case 'one-wtc':
      return (
        <svg viewBox="0 0 100 541" preserveAspectRatio="xMidYMax meet" className="h-full w-full overflow-visible">
          <rect x="48" y="0" width="4" height="124" fill={accent} />
          <path d="M22 541 L22 435 L29 124 L71 124 L78 435 L78 541 Z" fill={fill} stroke={stroke} strokeWidth={sw * 2} />
          {/* Iconic chamfered triangle glass facets */}
          <path d="M22 435 L50 124 L78 435 M29 124 L50 435 L71 124" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="2" />
        </svg>
      );

    case 'lotte-world-tower':
      return (
        <svg viewBox="0 0 90 555" preserveAspectRatio="xMidYMax meet" className="h-full w-full overflow-visible">
          {/* Sleek tapered diagrid with notched crown */}
          <path d="M20 555 L30 220 L38 0 L43 0 L43 45 L47 45 L47 0 L52 0 L60 220 L70 555 Z" fill={fill} stroke={stroke} strokeWidth={sw * 2} />
          <line x1="45" y1="45" x2="45" y2="555" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
        </svg>
      );

    case 'shanghai-tower':
      return (
        <svg viewBox="0 0 100 632" preserveAspectRatio="xMidYMax meet" className="h-full w-full overflow-visible">
          {/* Iconic curved twisting 120° glass ribbon */}
          <path d="M20 632 Q12 460 26 280 Q32 140 30 35 Q50 -8 70 35 Q68 140 74 280 Q88 460 80 632 Z" fill={fill} stroke={stroke} strokeWidth={sw * 2.2} />
          <path d="M26 280 Q50 250 74 280 M22 440 Q50 410 78 440 M30 130 Q50 112 70 130" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="2.5" />
        </svg>
      );

    case 'merdeka-118':
      return (
        <svg viewBox="0 0 110 679" preserveAspectRatio="xMidYMax meet" className="h-full w-full overflow-visible">
          <path d="M51 0 L56 0 L58 160 L50 160 Z" fill={accent} />
          <path
            d="M24 679 L18 540 L26 375 L20 245 L48 160 L63 146 L78 215 L88 385 L84 540 L86 679 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={sw * 2.2}
          />
          <path
            d="M48 160 L56 340 L26 375 M63 146 L56 340 L88 385 M56 340 L52 560 L24 679 M56 340 L84 540"
            fill="none"
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="2.2"
          />
        </svg>
      );

    case 'burj-azizi':
      return (
        <svg viewBox="0 0 100 725" preserveAspectRatio="xMidYMax meet" className="h-full w-full overflow-visible">
          <rect x="48" y="0" width="4" height="105" fill={accent} fillOpacity="0.45" />
          <path
            d="M22 725 L22 505 L28 505 L28 315 L34 315 L34 185 L40 185 L40 105 L60 105 L60 185 L66 185 L66 315 L72 315 L72 505 L78 505 L78 725 Z"
            fill={isActive ? `${accent}30` : 'transparent'}
            stroke={accent}
            strokeDasharray="14 9"
            strokeWidth={isActive ? 4.8 : 3.2}
          />
          <line x1="50" y1="105" x2="50" y2="725" stroke="rgba(255,255,255,0.35)" strokeWidth="2" />
        </svg>
      );

    case 'burj-khalifa':
      return (
        <svg viewBox="0 0 120 828" preserveAspectRatio="xMidYMax meet" className="h-full w-full overflow-visible">
          <rect x="58" y="0" width="4" height="185" fill={accent} />
          <path
            d="M12 828 L12 720 L22 720 L22 615 L30 615 L30 515 L37 515 L37 420 L43 420 L43 330 L49 330 L49 245 L54 245 L54 185 L66 185 L66 245 L71 245 L71 330 L77 330 L77 420 L83 420 L83 515 L90 515 L90 615 L98 615 L98 720 L108 720 L108 828 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={sw * 2.4}
          />
          <line x1="60" y1="185" x2="60" y2="828" stroke="rgba(255,255,255,0.42)" strokeWidth="2" />
        </svg>
      );

    case 'jeddah-tower':
      // Accurate current construction (~502 m): sturdy, gently tapering stepped fluted prism
      // matching real Dec 2026 photograph (clean flat core top — NO yellow cross!).
      return (
        <svg viewBox="0 0 110 502" preserveAspectRatio="xMidYMax meet" className="h-full w-full overflow-visible">
          {/* Slightly stepped wide base transitioning into clean tapered shaft */}
          <path
            d="M24 502 L26 420 L31 310 L35 160 L38 42 L43 42 L44 10 L66 10 L67 42 L72 42 L75 160 L79 310 L84 420 L86 502 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={sw * 2.1}
          />
          {/* Clean flat top core slab matching actual construction photo */}
          <rect x="42" y="0" width="26" height="12" rx="1" fill={isActive ? '#e0f2fe' : accent} fillOpacity="0.85" />
          {/* Vertical tri-wing structural flutes */}
          <line x1="46" y1="12" x2="42" y2="502" stroke="rgba(255,255,255,0.42)" strokeWidth="2.0" />
          <line x1="64" y1="12" x2="68" y2="502" stroke="rgba(255,255,255,0.42)" strokeWidth="2.0" />
          <line x1="55" y1="12" x2="55" y2="502" stroke="rgba(255,255,255,0.28)" strokeWidth="1.6" />
          {/* Subtle floor band lines */}
          <line x1="34" y1="190" x2="76" y2="190" stroke="rgba(255,255,255,0.2)" strokeWidth="1.2" />
          <line x1="30" y1="330" x2="80" y2="330" stroke="rgba(255,255,255,0.2)" strokeWidth="1.2" />
        </svg>
      );

    case 'jeddah-wireframe':
    default:
      // Accurate completed 1,000 m Adrian Smith + Gordon Gill silhouette:
      // Sturdy gently-tapered triangular prism + flat cantilevered Level 157 sky-terrace deck at ~630 m!
      return (
        <svg viewBox="0 0 130 1000" preserveAspectRatio="xMidYMax meet" className="h-full w-full overflow-visible">
          {/* Completed lower shaft (0–502 m) matching jeddah-tower geometry */}
          <path
            d="M32 1000 L35 880 L40 720 L44 498 L86 498 L90 720 L95 880 L98 1000 Z"
            fill={isActive ? `${accent}4c` : `${accent}28`}
            stroke={stroke}
            strokeWidth={sw * 2.5}
          />
          <line x1="55" y1="498" x2="51" y2="1000" stroke={accent} strokeOpacity="0.45" strokeWidth="2" />
          <line x1="75" y1="498" x2="79" y2="1000" stroke={accent} strokeOpacity="0.45" strokeWidth="2" />
          {/* Projected upper half (502–1,000 m): smooth sleek straight taper */}
          <path
            d="M44 498 L49 382 L55 240 L63 0 L67 0 L75 240 L81 382 L86 498 Z"
            fill={isActive ? `${accent}20` : 'transparent'}
            stroke={accent}
            strokeDasharray="18 10"
            strokeWidth={isActive ? 4.8 : 3.2}
          />
          {/* Authentic flat cantilevered Sky Terrace balcony at Level 157 (~630 m, y=370) */}
          <rect x="26" y="366" width="24" height="10" rx="2" fill={accent} fillOpacity={isActive ? 0.95 : 0.65} />
          <line x1="65" y1="0" x2="65" y2="498" stroke={accent} strokeOpacity="0.45" strokeWidth="2" />
        </svg>
      );
  }
};

export const ScaleStage: React.FC<ScaleStageProps> = ({
  episode,
  activeEvent,
  aspect = '16:9',
  currentTime,
}) => {
  const items = episode.scaleItems ?? [];
  // Each landmark enters when its beat starts; the view zooms out to fit what has been revealed.
  const beats = episode.events.filter((e) => e.scaleHighlightId);
  const startOf = (id: string) => beats.find((e) => e.scaleHighlightId === id)?.time ?? Infinity;
  const fit = (t: number) => {
    const shown = items.filter((i) => startOf(i.id) <= t).map((i) => i.heightMeters);
    return Math.min(1150, Math.max(100, Math.max(0, ...shown) * 1.3));
  };
  const last = [...beats].reverse().find((e) => e.time <= currentTime);
  const maxHeight = last
    ? lerp(fit(last.time - 0.01), fit(last.time), ease((currentTime - last.time) / 1.8))
    : 100;
  const step = maxHeight > 600 ? 200 : maxHeight > 300 ? 100 : maxHeight > 150 ? 50 : 25;
  const lines = Array.from({ length: Math.floor(maxHeight / step) }, (_, i) => (i + 1) * step);
  const activeId = activeEvent.scaleHighlightId;
  const isVertical = aspect === '9:16';

  return (
    <div
      className={`relative flex h-full w-full items-end overflow-hidden bg-gradient-to-b from-[#02050c] via-[#060d1e] to-[#0a1428] ${
        isVertical
          ? 'justify-center px-3 pt-64 pb-56'
          : 'justify-end pl-[680px] pr-[70px] pt-[150px] pb-[310px]'
      }`}
    >
      {/* Subtle blueprint star/grid background removing dead blackness */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #38bdf8 1px, transparent 1px), linear-gradient(to bottom, #38bdf8 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />

      {/* Full-width true-scale architectural skyline (leaves headroom for 1 km badge & full bottom clearance!) */}
      <div
        className={`relative z-10 flex w-full items-end justify-between border-b-2 border-white/30 ${
          isVertical ? 'h-[82%] gap-1' : 'h-[84%] gap-1.5 md:gap-2'
        }`}
      >
        {/* Horizontal elevation gridlines */}
        <div className="pointer-events-none absolute inset-0">
          {lines.map((m) => {
            const bottomPct = (m / maxHeight) * 100;
            const isKm = m === 1000;
            return (
              <div
                key={m}
                className={`absolute right-0 left-0 border-t ${
                  isKm ? 'border-amber-400/80 border-dashed' : 'border-white/12'
                }`}
                style={{ bottom: `${bottomPct}%` }}
              >
                <span
                  className={`display absolute -top-8 left-0 text-[28px] ${
                    isKm ? 'text-amber-300' : 'text-white/60'
                  }`}
                >
                  {isKm ? '1,000 m' : `${m} m`}
                </span>
              </div>
            );
          })}
        </div>

        {items.filter((i) => startOf(i.id) <= currentTime).map((item) => {
          const isActive = item.id === activeId;
          const rise = ease((currentTime - startOf(item.id)) / 1.6);
          const hPct = (item.heightMeters / maxHeight) * 100 * rise;
          return (
            <div key={item.id} className="relative z-10 flex h-full min-w-0 flex-col items-center justify-end" style={{ flex: `${clamp01(rise * 1.5) || 0.001} 1 0%` }}>
              {/* Architectural silhouette scaled to exact real-world proportion */}
              <div
                className="relative flex shrink-0 items-end justify-center"
                style={{
                  height: `${hPct}%`,
                  aspectRatio: RATIO[item.silhouette],
                  filter: isActive ? `drop-shadow(0 0 24px ${item.accent}cc)` : 'none',
                  transform: isActive ? 'scale(1.06)' : 'scale(1)',
                  transformOrigin: 'bottom center',
                }}
              >
                <TowerSvg kind={item.silhouette} accent={item.accent} isActive={isActive} />

                {/* The HUD already names the active tower, so the chart carries only height and name */}
                <div
                  className="display absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap"
                  style={{ fontSize: isActive ? 40 : 28, color: isActive ? '#fff' : '#b8c7da' }}
                >
                  {item.heightMeters}
                </div>
              </div>

              <div
                className="display absolute top-full left-1/2 -translate-x-1/2 whitespace-nowrap"
                style={{ fontSize: 28, marginTop: items.indexOf(item) % 2 ? 42 : 12, color: isActive ? '#ffb000' : '#f2eee3' }}
              >
                {item.shortName}
              </div>
            </div>
          );
        })}
      </div>

      <div className="atlas-vignette pointer-events-none absolute inset-0 z-10" />
    </div>
  );
};
