export interface Step { t: number; show: string[]; hot: string; value: number; caption: string }
export interface Clip { duration: number; headline: string; photo?: string; steps: Step[] }

const climb = [
  ['qutub', 'Qutub Minar, begun around 1199'],
  ['taj', 'Taj Mahal, 1648'],
  ['eiffel', 'Eiffel Tower, 1889'],
  ['empire', 'Empire State, 1931'],
  ['petronas', 'Petronas Towers, 1998'],
  ['shanghai', 'Shanghai Tower, 2015'],
  ['merdeka', 'Merdeka 118'],
  ['burj-khalifa', 'Burj Khalifa, 2010'],
] as const;
const heights = [73, 73, 330, 443, 452, 632, 679, 828];

export const CLIPS: Record<string, Clip> = {
  hook: {
    duration: 16,
    headline: 'No building has reached 1 km',
    steps: [
      { t: 0, show: ['burj-khalifa'], hot: 'burj-khalifa', value: 828, caption: 'The tallest one today stops at 828 m.' },
      { t: 5, show: ['burj-khalifa', 'jeddah-now'], hot: 'jeddah-now', value: 502, caption: 'This one in Saudi Arabia is at 502 m and climbing.' },
      { t: 10, show: ['burj-khalifa', 'jeddah-now', 'jeddah-plan'], hot: 'jeddah-plan', value: 1000, caption: 'It is designed to reach 1 km. Will it?' },
    ],
  },
  climb: {
    duration: 26,
    headline: 'How high can we build?',
    steps: climb.map(([id, caption], i) => ({
      t: i * 3,
      show: climb.slice(0, i + 1).map((c) => c[0]),
      hot: id,
      value: heights[i],
      caption,
    })),
  },
  jeddah: {
    duration: 18,
    headline: 'The tower chasing 1 km',
    photo: '/media/jeddah-tower.jpg',
    steps: [
      { t: 0, show: ['jeddah-now'], hot: 'jeddah-now', value: 502, caption: 'By December 2026 it had 125 floors.' },
      { t: 6, show: ['jeddah-now'], hot: 'jeddah-now', value: 502, caption: 'About 62 of them went up in under two years.' },
      { t: 12, show: ['jeddah-now', 'jeddah-plan'], hot: 'jeddah-plan', value: 1000, caption: 'The target is late 2028. Dates can change.' },
    ],
  },
};
