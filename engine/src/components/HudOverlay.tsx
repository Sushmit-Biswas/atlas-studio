import React from 'react';
import type { Episode, TimelineEvent } from '../types';
import { SceneCardOverlay } from './SceneCards';

interface HudOverlayProps { episode: Episode; activeEvent: TimelineEvent; currentTime: number }

/** Data frames on a fixed 1920x1080 canvas. Nothing here is smaller than 26px, so it survives a phone. */
export const HudOverlay: React.FC<HudOverlayProps> = ({ episode, activeEvent: ev, currentTime }) => {
  if (ev.sceneKind && ev.sceneKind !== 'data') {
    return <SceneCardOverlay episode={episode} event={ev} currentTime={currentTime} />;
  }
  return (
    <div className="hud">
      <div key={ev.id} className="hud-column atlas-caption-in">
        <h1 className="display hud-title">{ev.title}</h1>
        {ev.subtitle && <div className="hud-subtitle">{ev.subtitle}</div>}
        <div
          className="display hud-value"
          style={{
            color: ev.accent,
            fontSize: ev.heroValue.length > 10 ? 102 : ev.heroValue.length > 7 ? 136 : 180,
          }}
        >
          {ev.heroValue}
        </div>
        <div className="hud-date">{ev.dateLabel}</div>
        <div className="hud-stats">
          {ev.stats.map((s) => (
            <div key={s.label}>
              <div className="display hud-stat-value">{s.value}</div>
              <div className="hud-stat-label">{s.label}</div>
            </div>
          ))}
        </div>
        {ev.mediaSrc && (
          <figure className="hud-photo">
            <img
              src={ev.mediaSrc}
              alt=""
              onError={(e) => e.currentTarget.parentElement?.setAttribute('hidden', '')}
            />
            {ev.mediaCaption && <figcaption>{ev.mediaCaption}</figcaption>}
          </figure>
        )}
      </div>
      <p key={`c-${ev.id}`} className="hud-caption atlas-caption-in" style={{ borderColor: ev.accent }}>
        {ev.caption}
      </p>
      {episode.mode !== 'scale' && <div className="hud-credit">© OpenStreetMap · OpenFreeMap · DataMeet</div>}
    </div>
  );
};
