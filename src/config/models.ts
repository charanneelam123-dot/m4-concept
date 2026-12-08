/**
 * The M line-up shown on the page, one car per generation in the photos. Figures are BMW's US press release numbers
 * for that generation (the source for each is listed). The F87 M2 Competition has no 0–60 time here because its own
 * release gives two that contradict each other.
 */
import { COLLECTION_PHOTOS as P } from './media'

export type Model = {
  name: string; code: string; body: string; line: string; tint: string; img: string; alt: string; pos: string
  current?: boolean
  year: string; engine: string; hp: number; torque: number; zero?: number; drive: 'RWD' | 'AWD'
  source: string
}

const NEWS = 'https://newsroom.bmwgroup.com/americas/'

export const MODELS: Model[] = [
  // pos: where the car sits in the photo, so a narrow phone crop keeps it in frame
  { name: 'M2 Competition', code: 'F87', body: 'Coupé', line: 'The compact one. Short, wide and rear-drive at heart.', tint: '#16588e', img: P.m2.src, alt: 'A blue M2 Competition outside a stone building', pos: '62% 70%',
    year: '2019', engine: '3.0 L twin-turbo inline-six', hp: 405, torque: 406, drive: 'RWD', source: NEWS + 'the-first-ever-2019-bmw-m2-competition' },
  { name: 'M3 Competition', code: 'G80', body: 'Sedan', line: 'Four doors, the same straight-six.', tint: '#81c4ff', img: P.m3.src, alt: 'A blue M3 Competition sedan parked by a glass building', pos: '50% 55%',
    year: '2025', engine: '3.0 L twin-turbo inline-six', hp: 523, torque: 479, zero: 3.4, drive: 'AWD', source: NEWS + 'the-new-2025-bmw-m3' },
  { name: 'M4 Competition', code: 'G82', body: 'Coupé', line: 'The one on this page.', tint: '#e7222e', current: true, img: P.m4.src, alt: 'The M4 Competition by the sea at dusk', pos: '45% 55%',
    year: '2025', engine: '3.0 L twin-turbo inline-six', hp: 523, torque: 479, zero: 3.4, drive: 'AWD', source: NEWS + 'the-new-2025-bmw-m4-coupe-and-m4-convertible' },
  { name: 'M5 Competition', code: 'F90', body: 'Sedan', line: 'The executive express.', tint: '#c0c0c0', img: P.m5.src, alt: 'A teal M5 Competition under street lights at night', pos: '50% 60%',
    year: '2021', engine: '4.4 L twin-turbo V8', hp: 617, torque: 553, zero: 3.1, drive: 'AWD', source: NEWS + 'the-new-2021-bmw-m5-sedan' },
  { name: 'M8 Competition', code: 'F92', body: 'Coupé', line: 'Grand touring, at full stretch.', tint: '#16588e', img: P.m8.src, alt: 'A black M8 Competition coupé at speed', pos: '50% 50%',
    year: '2023', engine: '4.4 L twin-turbo V8', hp: 617, torque: 553, zero: 3.0, drive: 'AWD', source: NEWS + '2023-bmw-m8-competition' },
]
