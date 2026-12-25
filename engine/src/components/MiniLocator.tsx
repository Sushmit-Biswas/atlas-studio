import React from 'react';
import type { Episode } from '../types';

interface MiniLocatorProps {
  episode: Episode;
  coord: [number, number]; // [lng, lat]
  accent: string;
}

export const MiniLocator: React.FC<MiniLocatorProps> = ({ episode, coord, accent }) => {
  const [lng, lat] = coord;

  if (episode.locatorRegion === 'india') {
    // Simple normalized projection for India box: lng [67, 98], lat [6, 38]
    const x = Math.max(8, Math.min(92, ((lng - 67) / (98 - 67)) * 84 + 8));
    const y = Math.max(8, Math.min(92, ((38 - lat) / (38 - 6)) * 84 + 8));
    return (
      <div className="relative h-24 w-24 rounded-xl border border-white/10 bg-[#070b14]/70 p-2 backdrop-blur-md">
        <div className="mb-0.5 text-[9px] font-semibold tracking-[0.18em] text-white/45 uppercase">
          India
        </div>
        <svg viewBox="0 0 100 100" className="h-[72px] w-full">
          {/* Stylized India silhouette locator outline */}
          <path
            d="M32 6 L44 6 L48 16 L45 24 L54 32 L66 36 L77 32 L90 36 L86 48 L75 50 L68 46 L62 56 L56 68 L48 80 L42 93 L37 88 L33 74 L28 60 L20 48 L12 42 L18 35 L27 32 L29 22 Z"
            fill="rgba(255,255,255,0.08)"
            stroke="rgba(255,255,255,0.32)"
            strokeWidth="1.4"
          />
          <circle cx={x} cy={y} r="7" fill={accent} fillOpacity="0.28" />
          <circle cx={x} cy={y} r="3.4" fill={accent} />
        </svg>
      </div>
    );
  }

  // World equirectangular mini-map: lng [-180, 180], lat [-60, 85]
  const x = Math.max(4, Math.min(96, ((lng + 180) / 360) * 100));
  const y = Math.max(6, Math.min(94, ((85 - lat) / 145) * 100));

  return (
    <div className="relative h-[90px] w-48 rounded-xl border border-white/10 bg-[#070b14]/75 p-2.5 backdrop-blur-md">
      <div className="mb-1 flex items-center justify-between gap-2 text-[9px] font-semibold tracking-[0.16em] text-white/45 uppercase">
        <span>Global</span>
        <span className="font-mono-num whitespace-nowrap text-white/60">
          {lat.toFixed(1)}°, {lng.toFixed(1)}°
        </span>
      </div>
      <svg viewBox="0 0 100 50" className="h-[52px] w-full">
        <rect
          x="0.5"
          y="0.5"
          width="99"
          height="49"
          rx="3"
          fill="rgba(255,255,255,0.03)"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="0.6"
        />
        {/* Simplified continent silhouettes */}
        <path
          d="M8,10 L26,8 L31,18 L24,24 L21,28 L16,24 L10,18 Z M24,29 L33,31 L34,42 L28,47 L25,38 Z M46,11 L61,10 L65,17 L56,19 L47,17 Z M47,20 L58,20 L62,30 L56,41 L50,36 L45,27 Z M60,12 L88,12 L90,22 L78,28 L69,28 L62,22 Z M78,34 L89,34 L90,42 L81,43 Z"
          fill="rgba(255,255,255,0.11)"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="0.6"
        />
        <line x1="0" y1="29.3" x2="100" y2="29.3" stroke="rgba(255,255,255,0.08)" strokeDasharray="1.5 1.5" strokeWidth="0.5" />
        <circle cx={x} cy={(y / 100) * 50} r="4.8" fill={accent} fillOpacity="0.3" />
        <circle cx={x} cy={(y / 100) * 50} r="2.2" fill={accent} />
      </svg>
    </div>
  );
};
