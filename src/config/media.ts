/**
 * Film slots. Both films are cut from real stock footage of an M4 Competition coupé: Pexels video 30678639 by
 * CALI_ MEDIA _ (Pexels licence: free to use on a website, no attribution required; credited anyway). The edit is made
 * by scripts/films/edit.html, which uses only shots without number plates or bystanders. The earlier 3D renders are in
 * archive/render-films/, made by scripts/films/render.html.
 */
export type Film = {
  /** Small caption shown over the film. */
  label: string
  wide: { webm?: string; mp4: string; poster: string }
  tall: { webm?: string; mp4: string; poster: string }
}

/** Engine sound: "audio m4.wav" by Andreabarata, originally on Freesound, from Pixabay (Pixabay content licence). */
export const ENGINE_AUDIO = { by: 'Andreabarata', url: 'https://pixabay.com/sound-effects/city-audio-m4-wav-50124/' }

/** Interior photo: Pexels photo 12687849 by Matt Weissinger (a G80 M3, same cockpit as the M4), cropped by scripts/films. */
const M = import.meta.env.BASE_URL + 'media/'

export const COCKPIT = { src: M + 'interior-cockpit.webp', by: 'Matt Weissinger', url: 'https://www.pexels.com/photo/12687849/' }

/**
 * Film music: "Trailer Sport Stylish" by Anton_Vlasov (Pixabay content licence), sliced by scripts/films/music.html,
 * which prints each lead. The films are cut to its beat grid.
 */
export const MUSIC_CREDIT = { by: 'Anton_Vlasov', url: 'https://pixabay.com/music/beats-trailer-sport-stylish-16073/' }
export const MUSIC = {
  intro: { src: M + 'music-intro.mp3', lead: 0.075 },
  finale: { src: M + 'music-finale.mp3', lead: 0.1101, loop: true },
}

/** M collection photos, from Pexels (Pexels licence), cropped by scripts/films/photos.html; the M4 is a frame of the films' source footage. */
export const COLLECTION_PHOTOS = {
  m2: { src: M + 'collection-m2.webp', by: 'Francois Van Vuuren', url: 'https://www.pexels.com/photo/8556278/' },
  m3: { src: M + 'collection-m3.webp', by: 'Muhammad Muzamil', url: 'https://www.pexels.com/photo/32255226/' },
  m4: { src: M + 'collection-m4.webp' }, // a frame of the source footage, by the sea at dusk
  m5: { src: M + 'collection-m5.webp', by: 'Nikola Kolev', url: 'https://www.pexels.com/photo/17888840/' },
  m8: { src: M + 'collection-m8.webp', by: 'Redyar Rzgar', url: 'https://www.pexels.com/photo/40445220/' },
}

export const FOOTAGE = { by: 'CALI_ MEDIA _', url: 'https://www.pexels.com/video/30678639/' }

export const INTRO: Film = {
  label: 'Footage: CALI_ MEDIA _ / Pexels',
  wide: { mp4: M + 'intro-wide.mp4', poster: M + 'intro-end.webp' },
  tall: { mp4: M + 'intro-tall.mp4', poster: M + 'intro-tall-end.webp' },
}

export const FINALE: Film = {
  label: 'Footage: CALI_ MEDIA _ / Pexels',
  wide: { mp4: M + 'finale-wide.mp4', poster: M + 'finale-poster.webp' },
  tall: { mp4: M + 'finale-tall.mp4', poster: M + 'finale-tall-poster.webp' },
}
