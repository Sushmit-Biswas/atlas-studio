import React from 'react';
import type { Episode, TimelineEvent } from '../types';
import { clamp01, ease } from '../anim';

interface SceneCardProps { episode: Episode; event: TimelineEvent; currentTime: number }

/** Full-screen cards on a fixed 1920x1080 canvas: large type left, uncropped photography right. */
export const SceneCardOverlay: React.FC<SceneCardProps> = ({ episode, event, currentTime }) => {
  const kind = event.sceneKind;
  if (!kind || kind === 'data') return null;
  const t = currentTime - event.time;
  const scale = episode.mode === 'scale';

  if (kind === 'outro') {
    return (
      <div className="card card-outro">
        <div>
          <h2 className="display card-outro-title">{event.title}</h2>
          <p className="card-outro-text">{event.caption}</p>
        </div>
        <div className="card-stats">
          {event.stats.map((s) => (
            <div key={s.label}>
              <div className="display card-stat-value">{s.value}</div>
              <div className="card-stat-label">{s.label}</div>
            </div>
          ))}
        </div>
        {/* Left-aligned callout + CTA pill; right 360px kept clear for YouTube Studio Subscribe end-screen element */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            borderTop: '2px solid #f2eee322',
            paddingTop: 36,
            gap: 48,
          }}
        >
          <div style={{ maxWidth: 1120 }}>
            <div className="display" style={{ fontSize: 64, color: '#ffb000' }}>
              Subscribe for more visual stories
            </div>
            <div style={{ fontSize: 30, color: '#93a9c4', marginTop: 10 }}>
              New maps, engineering comparisons, and data documentaries.
            </div>
            <div
              className="display"
              style={{
                display: 'inline-block',
                marginTop: 24,
                fontSize: 40,
                color: '#07111f',
                background: '#ffb000',
                padding: '14px 36px',
                borderRadius: 12,
              }}
            >
              {event.ctaLabel ?? 'Comment below'}
            </div>
          </div>
          <div style={{ width: 360, height: 220, flexShrink: 0 }} aria-hidden="true" />
        </div>
      </div>
    );
  }

  const photos = event.gallery ?? (event.mediaSrc ? [event.mediaSrc] : []);
  const numericHook = kind === 'hook' && /^\d+$/.test(event.heroValue);
  const count = scale && kind === 'hook'
    ? `${Math.round(1000 * ease(t / 3.2)).toLocaleString('en-US')} m`
    : numericHook
      ? `${Math.round(Number(event.heroValue) * ease(t / 3.0)).toLocaleString('en-US')}`
      : event.heroValue;

  return (
    <div className="card">
      <div className={`card-photos ${scale ? '' : 'stacked'}`}>
        {photos.map((src, i) => {
          const k = ease((t - i * 0.5) / 1.2);
          return (
            <div key={src} style={{ opacity: k, transform: `translateY(${(1 - k) * 60}px)` }}>
              <img src={src} alt="" onError={(e) => e.currentTarget.parentElement?.setAttribute('hidden', '')} style={{ transform: `scale(${1 + 0.04 * clamp01(t / 12)})` }} />
            </div>
          );
        })}
      </div>
      <div className="card-rule" style={{ height: `${100 * ease(t / 3.2)}%` }} />
      <div className="card-copy">
        {kind === 'hook' && <div className="display card-count" style={{ fontSize: count.length > 7 ? 180 : 250 }}>{count}</div>}
        <h1 className={`display ${kind === 'hook' ? 'card-hook-title' : 'card-title'}`}>{event.title}</h1>
        {kind === 'chapter' && <div className="display card-range">{event.heroValue}</div>}
        <p className="card-text">{kind === 'title' ? episode.tagline : event.caption}</p>
      </div>
    </div>
  );
};
