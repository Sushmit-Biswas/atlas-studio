import React from 'react';
import type { Episode, TimelineEvent } from '../types';
import { ease } from '../anim';

const LEFT = 690;
const PX_PER_M = 760 / 2400; // one horizontal scale for every span

/** Suspension bridges drawn with their main spans to one scale, longest on top. */
export const SpanStage: React.FC<{ episode: Episode; activeEvent: TimelineEvent; currentTime: number }> = ({
  episode,
  activeEvent,
  currentTime,
}) => {
  const rows = (episode.ranking ?? []).filter((r) => r.at <= currentTime).sort((a, b) => b.km - a.km);
  const rowH = Math.min(150, 730 / Math.max(rows.length, 1));
  const rise = Math.min(rowH * 0.55, 66);
  return (
    <svg viewBox="0 0 1920 1080" className="absolute inset-0 h-full w-full bg-[#07111f]">
      {rows.map((r, i) => {
        const active = r.at === activeEvent.time;
        const draw = ease((currentTime - r.at) / 1.8);
        const w = r.km * PX_PER_M * draw;
        const y = 90 + i * rowH + rise;
        const x = LEFT + 40;
        const color = active ? activeEvent.accent : '#7f93b3';
        const top = y - rise;
        return (
          <g key={r.name} fill="none" stroke={color} strokeWidth={active ? 5 : 3}>
            {/* deck, two towers, main cable and side cables */}
            <path d={`M ${x - 40} ${y} H ${x + w + 40}`} />
            <path d={`M ${x} ${y + 8} V ${top} M ${x + w} ${y + 8} V ${top}`} />
            <path d={`M ${x - 40} ${y} L ${x} ${top} Q ${x + w / 2} ${2 * y - top - 8} ${x + w} ${top} L ${x + w + 40} ${y}`} />
            {[0.2, 0.35, 0.5, 0.65, 0.8].map((f) => (
              <path key={f} strokeWidth={1.5} d={`M ${x + w * f} ${top + 4 * f * (1 - f) * (rise - 4)} V ${y}`} />
            ))}
            <g stroke="none" fill={active ? '#fff' : '#b8c7da'} style={{ fontFamily: 'Archivo, sans-serif', fontWeight: 600 }}>
              <text x={x + w + 62} y={y - 24} fontSize={26}>{r.name}</text>
              <text x={x + w + 62} y={y + 10} fontSize={34} fill={color} style={{ fontFamily: 'Big Shoulders Display', fontWeight: 800 }}>
                {Math.round(r.km * draw).toLocaleString('en-US')} m
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
};
