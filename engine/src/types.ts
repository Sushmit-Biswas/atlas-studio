export type EpisodeMode = 'globe' | 'map' | 'scale' | 'span';

export type SceneKind = 'data' | 'hook' | 'title' | 'chapter' | 'outro';

export interface CameraTarget {
  center: [number, number]; // [lng, lat]
  zoom: number;
  pitch?: number;
  bearing?: number;
}

export interface ContextLabel {
  name: string;
  coord: [number, number];
  kind: 'country' | 'city' | 'ocean';
}

export interface TimelineEvent {
  id: string;
  /** Playback timestamp in seconds where this beat begins */
  time: number;
  /** Scene layout: regular data frame OR full-screen hook / title / chapter / outro card */
  sceneKind?: SceneKind;
  /** Optional chapter eyebrow (e.g. "ACT II · 1931–2014") */
  chapterLabel?: string;
  /** Display date/year label (giant counter on HUD) */
  heroValue: string;
  /** Small date + label below hero counter */
  dateLabel: string;
  /** Short delta / highlight badge (e.g. "+141 launches", "DOUBLE CATCH") */
  deltaBadge?: string;
  /** Category pill above hero counter */
  badge: string;
  /** CSS hex color for accent glow, beacon, and timeline dot */
  accent: string;
  /** Region / site heading */
  title: string;
  /** Optional subtitle line inside left HUD */
  subtitle?: string;
  /** Story caption shown cleanly for instrumental/no-voiceover playback */
  caption: string;
  /** Optional floating editorial visual photo/card (path under public/) */
  mediaSrc?: string;
  /** Several photos shown side by side on full-screen cards */
  gallery?: string[];
  /** Optional caption shown beneath the floating visual card */
  mediaCaption?: string;
  /** Secondary short stat lines displayed in left HUD */
  stats: Array<{ label: string; value: string }>;
  /** Extra fun fact / insight line inside hero card */
  fact?: string;
  /** Map/Globe camera target */
  camera: CameraTarget;
  /** Active coordinate for beacon pulse & mini locator */
  coord: [number, number];
  /** Optional animated arc destinations from `coord` (both endpoints labeled!) */
  arcs?: Array<{
    to: [number, number];
    color?: string;
    label?: string;
  }>;
  /** Optional path line to draw cumulatively (e.g. corridor / rail) */
  route?: Array<[number, number]>;
  /** Optional clean English labels for each coordinate in `route` */
  routeLabels?: string[];
  /** Optional country/city label rendered beside active pin */
  pinLabel?: string;
  /** Optional scale-mode highlight id */
  scaleHighlightId?: string;
  /** Optional SFX trigger name */
  sfx?: 'tick' | 'pulse' | 'impact' | 'whoosh';
  /** Optional custom CTA label on outro cards */
  ctaLabel?: string;
}

export type TowerSilhouette =
  | 'qutub-minar'
  | 'taj-mahal'
  | 'statue-of-unity'
  | 'eiffel-tower'
  | 'empire-state'
  | 'petronas-towers'
  | 'one-wtc'
  | 'lotte-world-tower'
  | 'shanghai-tower'
  | 'merdeka-118'
  | 'burj-azizi'
  | 'burj-khalifa'
  | 'jeddah-tower'
  | 'jeddah-wireframe';

export interface ScaleItem {
  id: string;
  name: string;
  shortName: string;
  country: string;
  heightMeters: number;
  year: string;
  status: string;
  accent: string;
  silhouette: TowerSilhouette;
  mediaSrc?: string;
}

export interface Episode {
  id: string;
  rankLabel: string;
  eyebrow: string;
  title: string;
  tagline: string;
  mode: EpisodeMode;
  durationSec: number;
  /** Timeline axis bounds shown on bottom scrubber */
  axisStart: string;
  axisEnd: string;
  locatorRegion: 'world' | 'india';
  /** Overlay Survey of India-aligned composite boundary */
  showIndiaBoundary?: boolean;
  /** Minimal curated geographic context labels (subtle, never crowded!) */
  contextLabels?: ContextLabel[];
  /** Optional local voiceover/music file path (public/) for future use */
  audioSrc?: string;
  /** Credits shown subtly in corner */
  attribution: string;
  events: TimelineEvent[];
  scaleItems?: ScaleItem[];
  /** Length leaderboard that fills in as each entry's beat starts */
  ranking?: { name: string; km: number; at: number }[];
}
