import React from 'react';
import type { Episode, TimelineEvent } from '../types';
import { SceneCardOverlay } from './SceneCards';
import { ease } from '../anim';

interface HudOverlayProps { episode: Episode; activeEvent: TimelineEvent; currentTime: number }

/** Data frames on a fixed 1920x1080 canvas. Nothing here is smaller than 26px, so it survives a phone. */
export const HudOverlay: React.FC<HudOverlayProps> = ({ episode, activeEvent: ev, currentTime }) => {
  if (ev.sceneKind && ev.sceneKind !== 'data') {
    return <SceneCardOverlay episode={episode} event={ev} currentTime={currentTime} />;
  }
  const isMap = episode.mode === 'map' || episode.mode === 'globe';
  const showMapPhoto = isMap && Boolean(ev.mediaSrc);
  const photoIn = ease((currentTime - ev.time) / 0.65);

  return (
    <div className="hud">
      <div key={ev.id} className="hud-column atlas-caption-in">
        <h1 className="display hud-title">{ev.title}</h1>
        {ev.subtitle && <div className="hud-subtitle">{ev.subtitle}</div>}
        <div
          className="display hud-value"
          style={{
            color: ev.accent,
            fontSize: ev.heroValue.length > 10 ? 102 : ev.heroValue.length > 6 ? 136 : 180,
          }}
        >
          {ev.heroValue}
        </div>
        <div className="hud-date">{ev.dateLabel}</div>
        <div className="hud-stats">
          {ev.stats.map((s) => (
            <div key={s.label}>
              <div
                className="display hud-stat-value"
                style={s.value.length > 9 ? { fontSize: 40 } : undefined}
              >
                {s.value}
              </div>
              <div className="hud-stat-label">{s.label}</div>
            </div>
          ))}
        </div>
        {!isMap && ev.mediaSrc && (
          <figure className="hud-photo">
            <img src={ev.mediaSrc} alt={ev.mediaCaption ?? ev.title} />
            {ev.mediaCaption && <figcaption>{ev.mediaCaption}</figcaption>}
          </figure>
        )}
        {episode.ranking && episode.mode !== 'span' && (
          <div className="ranking">
            {episode.ranking
              .filter((r) => r.at <= currentTime)
              .sort((a, b) => b.km - a.km)
              .map((r) => (
                <div key={r.name} className="ranking-row" style={r.at === ev.time ? { color: ev.accent } : undefined}>
                  <span>{r.name}</span>
                  <i style={{ width: `${(r.km / 57.1) * 200 * ease((currentTime - r.at) / 1.6)}px` }} />
                </div>
              ))}
          </div>
        )}
      </div>

      {showMapPhoto && ev.mediaSrc && (
        <figure
          key={`p-${ev.id}`}
          className="map-photo"
          style={{
            opacity: photoIn,
            transform: `translateY(${(1 - photoIn) * 26}px)`,
            borderColor: `${ev.accent}88`,
          }}
        >
          <img src={ev.mediaSrc} alt={ev.mediaCaption ?? ev.title} />
          {ev.mediaCaption && <figcaption>{ev.mediaCaption}</figcaption>}
        </figure>
      )}

      <p key={`c-${ev.id}`} className="hud-caption atlas-caption-in" style={{ borderColor: ev.accent }}>
        {ev.caption}
      </p>
      {isMap && <div className="hud-credit">© OpenStreetMap · OpenFreeMap · DataMeet · Natural Earth</div>}
    </div>
  );
};
