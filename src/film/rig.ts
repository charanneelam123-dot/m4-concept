/**
 * Camera state for the film. GSAP writes to these plain objects; the stage reads them when it draws.
 *
 * A pose says where the camera stands (az/el, degrees; az 0 = nose, 90 = the car's left flank, 180 = tail)
 * and which part of the screen the car must fill (l/r/t/b, fractions of the viewport). The stage solves
 * distance and lens shift from that box, so type and car stay apart at every aspect ratio.
 */
export type Pose = { az: number; el: number; l: number; r: number; t: number; b: number }
export type Chapter = 'arrival' | 'form' | 'presence' | 'studio' | 'closing'

export const CHAPTERS: { id: Chapter; nav?: string }[] = [
  { id: 'arrival' },
  { id: 'form', nav: 'Form' },
  { id: 'presence', nav: 'Presence' },
  { id: 'studio', nav: 'Your M4' },
  { id: 'closing' },
]

export const POSES: Record<'wide' | 'tall', Record<Chapter, Pose>> = {
  wide: {
    arrival: { az: 40, el: 7, l: 0.17, r: 0.97, t: 0.31, b: 0.93 },
    form: { az: 90, el: 2.5, l: 0.1, r: 0.9, t: 0.35, b: 0.83 },
    presence: { az: 146, el: 8, l: 0.17, r: 0.95, t: 0.36, b: 0.94 },
    studio: { az: 322, el: 8, l: 0.14, r: 0.86, t: 0.22, b: 0.8 },
    closing: { az: 360, el: 3, l: 0.22, r: 0.78, t: 0.4, b: 0.9 },
  },
  tall: {
    arrival: { az: 34, el: 8, l: 0.03, r: 0.97, t: 0.32, b: 0.76 },
    form: { az: 62, el: 7, l: 0.02, r: 0.98, t: 0.28, b: 0.62 }, // a ¾ view fills a tall frame better than a flat profile
    presence: { az: 150, el: 9, l: 0.03, r: 0.97, t: 0.36, b: 0.82 },
    studio: { az: 324, el: 9, l: 0.04, r: 0.96, t: 0.2, b: 0.64 },
    closing: { az: 360, el: 4, l: 0.08, r: 0.92, t: 0.4, b: 0.82 },
  },
}

export const rig = {
  pose: { ...POSES.wide.arrival } as Pose,
  /** Visitor's orbit, added on top of the film pose. `weight` is 1 only inside the studio chapter. */
  user: { az: 0, el: 0, weight: 0, zoom: 1, lx: 0, ly: 0, lz: 0 },
  /** Opening reveal. */
  intro: { light: 0, az: -16, pull: 1.14 },
  /** Asks the stage for a frame. Set once the stage has loaded, so this file never pulls in three.js. */
  draw: () => {},
  /** Labels pinned to points on the car, positioned by the stage. */
  notes: [] as { el: HTMLElement; at: [number, number, number] }[],
}

export type PaintId = 'black' | 'blue' | 'silver' | 'red' | 'green' | 'yellow' | 'white'
/** Illustrative colours, not factory paint names. */
export const PAINTS: { id: PaintId; name: string; swatch: string; color: string; metalness: number; roughness: number }[] = [
  { id: 'black', name: 'Metallic black', swatch: '#17181b', color: '#060709', metalness: 0.62, roughness: 0.26 },
  { id: 'blue', name: 'M blue', swatch: '#1d4f9c', color: '#0a4a94', metalness: 0.68, roughness: 0.3 },
  { id: 'silver', name: 'Silver', swatch: '#b9bdc1', color: '#a9aeb3', metalness: 0.85, roughness: 0.38 },
  { id: 'red', name: 'Racing red', swatch: '#b3141d', color: '#8e0b12', metalness: 0.6, roughness: 0.3 },
  { id: 'green', name: 'Deep green', swatch: '#1f5a3a', color: '#0d3a22', metalness: 0.66, roughness: 0.28 },
  { id: 'yellow', name: 'Signal yellow', swatch: '#e2b623', color: '#b8860b', metalness: 0.5, roughness: 0.3 },
  { id: 'white', name: 'Alpine white', swatch: '#e9eaec', color: '#d9dadc', metalness: 0.2, roughness: 0.32 },
]

/**
 * Orbit offsets from the studio pose. `zoom` scales the camera distance; `look` moves the point the camera aims at
 * (metres; +x is the car's left, +z its nose) so the close views frame a part rather than the middle of the car.
 */
export type ViewId = 'front' | 'side' | 'rear' | 'wheel' | 'lights'
export const VIEWS: { id: ViewId; name: string; az: number; el: number; zoom: number; look: [number, number, number] }[] = [
  { id: 'front', name: 'Front', az: 0, el: 0, zoom: 1, look: [0, 0, 0] },
  { id: 'side', name: 'Side', az: -52, el: -5, zoom: 1, look: [0, 0, 0] },
  { id: 'rear', name: 'Rear', az: -108, el: 0, zoom: 1, look: [0, 0, 0] },
  { id: 'wheel', name: 'Wheel', az: -30, el: -4, zoom: 0.42, look: [-0.9, -0.25, 1.5] },
  { id: 'lights', name: 'Headlight', az: 20, el: -2, zoom: 0.4, look: [-0.6, 0.1, 2.1] },
]
