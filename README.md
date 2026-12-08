# M4 Competition. Engineered to thrill.

An independent design concept for the BMW M4 Competition (G82). Not affiliated with, or endorsed by, BMW AG.
It uses no BMW logo or roundel; the mark is the three M stripes.

**Live site: https://charanneelam123-dot.github.io/m4-concept/**

![The opening screen: a black M4 Competition head-on at dusk, under the headline "Engineered to thrill."](docs/screenshots/hero.jpg)

| | |
|---|---|
| ![The real-time 3D car, side-on in the studio](docs/screenshots/design.jpg) | ![The configurator: paints, wheels, upholstery and a running demo price](docs/screenshots/configurator.jpg) |
| A real-time 3D car with a scroll-driven camera | A configurator rendered live from the same model |
| ![The technical data sheet, grouped like a brochure's last pages](docs/screenshots/specs.jpg) | ![Two M cars compared side by side](docs/screenshots/compare.jpg) |
| Every figure, sourced, in US or metric units | Any two cars from the M range, side by side |

<img src="docs/screenshots/phone.jpg" width="260" alt="The opening screen on a phone">

What is on the page:

- An opening film cut from real stock footage, with its own soundtrack (plays only when asked).
- A 3D M4 to walk around, zoom and repaint, lit like a studio.
- Performance, with a real-time 0–60 run timed to the official 3.4 s.
- The cockpit, feature by feature, on a real interior photo.
- The engine: a real M4 recording you can start and rev, with a live tachometer.
- The full technical data, sourced from BMW's US press releases.
- A configurator with seven paints, three wheels, upholstery, calipers and packages; saves, shares and prints.
- The M range from M2 to M8, and a tool to compare any two.

## Run it

Requires Node 20+.

```
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build
```

Stack: Vite, React 19, TypeScript, GSAP + ScrollTrigger, React Three Fiber. This project was already on Vite, and
it stays on Vite rather than moving to Next.js.

## Sections

| # | Section | What is real, what is not |
|---|---|---|
| 1 | Hero film, `components/Hero.tsx` | **Real stock footage** of an M4 Competition coupé, edited for the site (see "Films" below), credited on the page. Tap to play: the page opens on the film's last frame (`media/intro-end.webp`, `intro-tall-end.webp`) with the headline over it, and the film is only downloaded when Play film or Sound on is pressed. While it plays the headline steps aside and returns on the second big hit. |
| 2 | The machine, `film/Film.tsx` | Real-time 3D model, scroll-driven camera. |
| 3 | Performance, `components/Performance.tsx` | Verified figures (source below), animated counters, SVG speedometer and tachometer. |
| 4 | 360° explorer, same 3D stage | Drag/arrow keys to turn, + / − to zoom, Front/Side/Rear/Wheel/Headlight views, seven illustrative paints. |
| 5 | Interior, `components/Interior.tsx` | **Real photo** of the G80 cockpit the M4 shares (Pexels, credited). Scroll moves a camera across five features; the ambient colour picker tints a light line drawn along the console trim. |
| 6 | Engine, `components/EngineSound.tsx` | Engine sound from a **real M4 recording** (start, looping idle, two throttle blips, key-off), credited. The tachometer is timed to the recordings. See Engine sound below. |
| 7 | Configurator, `components/Configurator.tsx` | Rendered live from the site's own 3D model (`film/ConfigStage.tsx`), with Side, Front ¾, Front and Rear views: paint, wheels, calipers, seats and the carbon package change on the car. The model's carbon parts share one material, so the configurator splits them by position: the roof stays carbon (standard), and the mirror caps, splitter and diffuser switch between body colour and carbon. The flat drawing is kept as a fallback without WebGL. **Demonstration pricing**, labelled. Saves to the device and copies a share link; opening that link lands on the configurator, and any value in it the configurator does not offer falls back to the default. |
| 7b | Technical data, `components/SpecSheet.tsx` | Every figure from BMW Group US press releases (`config/specs.ts`), with a US/metric toggle. Rows only stated in BMW's 2022 releases for the same car are marked MY2022; metric values are converted. |
| 8 | M collection, `components/Collection.tsx` | **Real photos** of the M2, M3, M5 and M8 (Pexels, credited; the M5's plate is blurred) and a frame of the site's M4 footage. Cropped by `scripts/films/photos.html?go`. Horizontal pinned reel on desktop, vertical list on phones. |
| 8b | Compare, `components/Compare.tsx` | Any two cars from the M range side by side, from `config/models.ts`; each car's figures are from its own BMW Group US press release, linked under the table. |
| 9 | Finale, `components/Finale.tsx` | **Real stock footage**, dusk by the sea, loops through black. Credited. |

Specifications: 2025 M4 Competition xDrive Coupé (US): 523 hp, 479 lb-ft, 0–60 mph 3.4 s, 155 mph limited
(180 mph with M Driver's Package), 3.0-litre M TwinPower Turbo inline-six, 8-speed M Steptronic, M xDrive. From the
[BMW Group US press release](https://newsroom.bmwgroup.com/americas/the-new-2025-bmw-m4-coupe-and-m4-convertible).

## Films

Both films are cut from one real clip: [Pexels video 30678639](https://www.pexels.com/video/30678639/) by
CALI_ MEDIA _ (titled "BMW M3" on Pexels, but it shows a two-door M4 Competition coupé). The
[Pexels licence](https://www.pexels.com/license/) allows use on a website without attribution or payment; the
films are credited on the page and in the footer anyway. Pexels asks that footage not imply endorsement by brands
shown in it: the footer says the site is not affiliated with or endorsed by BMW.

The edit uses only shots with no number plate or bystanders in view. `scripts/films/edit.html` seeks the source
frame by frame, crops (landscape, and 9:16 for phones), lifts the dark grade slightly, encodes H.264 with WebCodecs
and writes the MP4s and posters to `public/media/` through the dev server. The source file is kept in `stock-src/`
(not published).

```
npm run dev
# open each, and wait for the tab title to reach the last frame:
http://localhost:5173/scripts/films/edit.html?film=intro&go
http://localhost:5173/scripts/films/edit.html?film=intro&tall&go
http://localhost:5173/scripts/films/edit.html?film=finale&go
http://localhost:5173/scripts/films/edit.html?film=finale&tall&go
# preview one frame: ...edit.html?film=intro&t=10
```

| Film | Shots |
|---|---|
| Opening, 12.9 s | Headlight close-up into a front three-quarter view (13 beats), wheel and caliper (3), side gill and M badge (4), tail light (4), front corner (5), then head-on with the lights on (8), as the headline appears on the second big hit at 10.1 s. That shot is placed clear of the type: the car on the right of the landscape film and in the top 40% of the portrait one, and the headline is capped at 8vw on landscape screens, with the space it leaves fading to black under the headline. The previous cut is in `archive/hero-before/`. |
| Finale, 5.6 s, loops | One 16-beat phrase: by the sea at dusk (3), front corner (4), headlight (2), head-on (5), wheel (2). Fades through black at both ends. |

### Music

The films are cut to "Trailer Sport Stylish" by Anton_Vlasov ([Pixabay](https://pixabay.com/music/beats-trailer-sport-stylish-16073/),
Pixabay content licence, credited in the footer): 172 bpm, a beat every 0.3488 s, with a big hit every 16 beats. Each
shot lasts a whole number of beats (`BEAT` and the last number of each shot in `edit.html`), played a little faster or
slower to fit. `scripts/films/music.html?go` slices the MP3 on whole frames into `public/media/music-intro.mp3` and
`music-finale.mp3` and prints where film time 0 falls in each (`lead`, copied into `MUSIC` in `src/config/media.ts`).
`src/lib/filmMusic.ts` plays it only after the visitor presses Sound on, locked to the film: it starts, pauses, seeks
and loops with it, and resyncs if they drift. The un-synced cuts are in `archive/unsynced-films/`.

The earlier offline 3D renders of the site's own model are kept in `archive/render-films/`, and
`scripts/films/render.html` still makes them (`?shot=intro&go`, `?shot=finale&go`, add `&tall` for portrait).

## Car model

3D model: [2021 BMW M4 Competition](https://sketchfab.com/3d-models/2021-bmw-m4-competition-d3f07b471d9f4a2c9a2acf79d88a3645)
by [Ricy (ngon_3d)](https://sketchfab.com/ngon_3d). CC BY-NC 4.0; Ricy gave permission by email (3 December 2026) for
this non-commercial portfolio site **with the credit above**, shown in the footer. Commercial use is not covered.

`npm run model` rebuilds `public/models/m4.glb` from `model-source/` (not published): 1.38 MB, with Meshopt geometry and WebP textures. The previous 2.05 MB build is in `archive/model-before/`.

## Accessibility and motion

- Skip link, landmarks, `aria-pressed` toggles, keyboard control of the explorer (arrows, + / −), visible focus.
- `prefers-reduced-motion`: no pinning or scrubbed camera
  moves, counters show final values.
- Audio only starts from a click (Sound on in the hero, or Start in the engine section). Sound on plays the film music; the engine plays from Start in the engine section, and its 935 KB recording is fetched when that button is hovered or focused.

## Engine sound

`public/media/engine.wav` (mono, 24 kHz) is cut from "audio m4.wav" by Andreabarata, originally on Freesound, downloaded from
[Pixabay](https://pixabay.com/sound-effects/city-audio-m4-wav-50124/) (Pixabay content licence: free to use, no attribution
required; credited anyway in the engine section and footer). The source MP3 is in `stock-src/` and is not published.

To re-cut it, run the dev server and open `/scripts/films/engine.html?go`. It writes `engine.wav` and prints the offset of
each cut; copy those into `CUT` in `src/lib/engineSynth.ts` if you change the cut list.
- The opening film plays when asked for (Play film, or Sound on). While it plays, the headline and its buttons are inert until they return; Skip intro brings them back at once. Links to a section (`/#performance`) or a shared build open there.
- `public/robots.txt` allows all crawlers; `public/llms.txt` is a short Markdown summary of the site for AI tools.
- Lighthouse 13 (production build, `npm run build && npm run preview`): 100 Performance, Accessibility, Best Practices and SEO on mobile and desktop. What it took: the tap-to-play hero (an autoplaying film keeps the screen changing, which caps Speed Index); no loader screen; the background colour inlined in `index.html`; the Manrope font served from `public/fonts/` (Latin subset, every character the site uses; licence in `OFL.txt`) and preloaded, so the first layout does not redo all text when it arrives; and the first render started as a React transition (`src/main.tsx`), so it is built in short slices. The 3D car still loads 5 s after the page, or on the first scroll. The loader screen is kept in `archive/loader/`.
- Share preview: `public/og.jpg` (1200×630), the last frame of the opening film; `public/poster.webp` is the same frame, shown if the 3D stage fails and without JavaScript. The old blue studio render is in `archive/poster-before/`.

Earlier versions are in `archive/` and are not part of the build.
