import React, { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { EPISODES } from '../data/episodes';
import { RATIO, TowerSvg } from '../modes/ScaleStage';
import { clamp01, ease, lerp } from '../anim';
import { CLIPS } from './clips';

const CHART_H = 640;

/** 1080x1920 clip. Nothing important sits in the bottom 400px or right 130px, where the Shorts buttons go. */
export const ShortStage: React.FC<{ id: string; capture: boolean }> = ({ id, capture }) => {
  const clip = CLIPS[id] ?? CLIPS.hook;
  const items = EPISODES.find((e) => e.id.startsWith('05'))!.scaleItems!;
  const [time, setTime] = useState(0);
  const [fit, setFit] = useState(1);

  useEffect(() => {
    const resize = () => setFit(Math.min(window.innerWidth / 1080, window.innerHeight / 1920));
    resize();
    window.addEventListener('resize', resize);
    window.__ATLAS_DURATION__ = clip.duration;
    window.__ATLAS_SEEK__ = async (t: number) => {
      flushSync(() => setTime(t));
    };
    window.__ATLAS_READY__ = true;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setTime(((now - start) / 1000) % clip.duration);
      raf = requestAnimationFrame(tick);
    };
    if (!capture) raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [clip, capture]);

  const index = clip.steps.reduce((n, s, i) => (time >= s.t ? i : n), 0);
  const step = clip.steps[index];
  const before = clip.steps[Math.max(0, index - 1)];
  const k = ease((time - step.t) / 1.4);
  const tallest = (ids: string[]) => Math.max(...items.filter((i) => ids.includes(i.id)).map((i) => i.heightMeters));
  const max = lerp(tallest(before.show), tallest(step.show), k) * 1.12;
  const startOf = (itemId: string) => clip.steps.find((s) => s.show.includes(itemId))!.t;
  const value = Math.round(lerp(index ? before.value : 0, step.value, k));
  const shown = step.show.map((s) => items.find((i) => i.id === s)!);
  const accent = items.find((i) => i.id === step.hot)!.accent;

  return (
    <div className="short" style={{ transform: `scale(${fit})` }}>
      <h1 className="display short-head">{clip.headline}</h1>
      <div className="display short-value" style={{ color: accent }}>{value.toLocaleString('en-US')} m</div>
      <div className="short-chart">
        {clip.photo && <img className="short-photo" src={clip.photo} alt="" />}
        <div className="short-towers">
          {max >= 1000 && (
            <div className="short-km" style={{ bottom: (1000 / max) * CHART_H }}>
              <span className="display">1 km</span>
            </div>
          )}
          {shown.map((item) => (
            <div key={item.id} className="short-slot">
              <div
                style={{
                  height: (item.heightMeters / max) * CHART_H * ease(clamp01((time - startOf(item.id)) / 1.2)),
                  aspectRatio: RATIO[item.silhouette],
                  flexShrink: 0,
                }}
              >
                <TowerSvg kind={item.silhouette} accent={item.accent} isActive={item.id === step.hot} />
              </div>
              {shown.length <= 3 && <div className="display short-name">{item.shortName}</div>}
            </div>
          ))}
        </div>
      </div>
      <p className="short-caption" style={{ borderColor: accent }}>{step.caption}</p>
      <div className="short-brand">Atlas to Scale</div>
    </div>
  );
};
