/**
 * Music for the opening and closing films, locked to the video so the cuts land on the beat (the films are edited to
 * the music's beat grid by scripts/films/edit.html). One switch for both films, off until the visitor turns it on.
 * The music follows its film: it starts, pauses, seeks and loops with it, and is nudged back if the two drift apart.
 */
export type Track = {
  src: string
  /** Seconds into the decoded file where film time 0 falls. */
  lead: number
  /** Loop with the film (the closing film loops one musical phrase). */
  loop?: boolean
}

type Player = { video: HTMLVideoElement; track: Track; src?: AudioBufferSourceNode; gain?: GainNode; t0: number; v0: number }

let ctx: AudioContext | null = null
let out: GainNode | null = null
let on = false
const buffers = new Map<string, Promise<AudioBuffer>>()
const players = new Set<Player>()
const listeners = new Set<(on: boolean) => void>()

function load(src: string) {
  let b = buffers.get(src)
  if (!b) {
    b = fetch(src).then((r) => { if (!r.ok) throw new Error('music missing'); return r.arrayBuffer() }).then((a) => ctx!.decodeAudioData(a))
    b.catch(() => buffers.delete(src))
    buffers.set(src, b)
  }
  return b
}

function silence(p: Player, fade = 0.2) {
  if (!p.src || !p.gain || !ctx) return
  const t = ctx.currentTime
  p.gain.gain.cancelScheduledValues(t); p.gain.gain.setValueAtTime(p.gain.gain.value, t); p.gain.gain.linearRampToValueAtTime(0, t + fade)
  try { p.src.stop(t + fade + 0.02) } catch { /* already stopped */ }
  p.src = undefined; p.gain = undefined
}

async function play(p: Player) {
  if (!on || !ctx || p.video.paused || p.video.ended) return
  const buf = await load(p.track.src).catch(() => null)
  if (!buf || !on || p.video.paused || p.video.ended) return
  silence(p, 0.04)
  const v = p.video, len = v.duration
  const s = ctx.createBufferSource(); s.buffer = buf
  let at = p.track.lead + v.currentTime
  if (p.track.loop && len) {
    // loop exactly the film's length, so the two wrap together
    s.loop = true; s.loopStart = p.track.lead; s.loopEnd = p.track.lead + len
    at = p.track.lead + (v.currentTime % len)
  }
  if (at >= buf.duration - 0.05) return
  const g = ctx.createGain(); g.gain.value = 0
  g.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.08)
  s.connect(g).connect(out!)
  s.start(0, at)
  p.src = s; p.gain = g; p.t0 = ctx.currentTime; p.v0 = v.currentTime
}

/** Where the music is, in film time, so drift can be caught. */
function drift(p: Player) {
  if (!ctx || !p.src) return 0
  const len = p.video.duration
  let d = p.v0 + (ctx.currentTime - p.t0) - p.video.currentTime
  if (p.track.loop && len) { d = ((d % len) + len) % len; if (d > len / 2) d -= len }
  return d
}

function setOn(v: boolean) {
  on = v
  if (v) {
    ctx ??= new AudioContext()
    if (!out) { out = ctx.createGain(); out.gain.value = 0.8; out.connect(ctx.destination) }
    void ctx.resume() // inside the click
    players.forEach((p) => void play(p))
  } else players.forEach((p) => silence(p))
  listeners.forEach((l) => l(on))
}

export const filmMusic = {
  get on() { return on },
  /** Must be called from a click. */
  setOn,
  toggle() { setOn(!on) },
  subscribe(l: (on: boolean) => void) { listeners.add(l); return () => { listeners.delete(l) } },
  /** Ties a track to a film. Returns a clean-up function. */
  attach(video: HTMLVideoElement, track: Track) {
    const p: Player = { video, track, t0: 0, v0: 0 }
    players.add(p)
    const start = () => void play(p)
    // the opening film stops on its last frame (it pauses, then ends); let the music ring out instead of cutting it
    const stop = () => silence(p, video.ended ? 2.2 : 0.2)
    const ended = () => silence(p, 2.2)
    // resync only on a real, lasting drift (two readings in a row), never while the audio clock is paused
    let off = 0
    const check = () => {
      if (!p.src || ctx?.state !== 'running') return
      off = Math.abs(drift(p)) > 0.1 ? off + 1 : 0
      if (off >= 2) { off = 0; void play(p) }
    }
    // a looping film seeks back to the start each time round; the music loops by itself, so only fix real jumps
    const seeked = () => { if (p.src) check(); else start() }
    video.addEventListener('playing', start)
    video.addEventListener('seeked', seeked)
    video.addEventListener('pause', stop)
    video.addEventListener('ended', ended)
    video.addEventListener('timeupdate', check)
    if (on && !video.paused) start()
    return () => {
      silence(p)
      players.delete(p)
      video.removeEventListener('playing', start)
      video.removeEventListener('seeked', seeked)
      video.removeEventListener('pause', stop)
      video.removeEventListener('ended', ended)
      video.removeEventListener('timeupdate', check)
    }
  },
}

document.addEventListener('visibilitychange', () => {
  if (!ctx) return
  if (document.hidden) void ctx.suspend()
  else if (on) void ctx.resume().then(() => players.forEach((p) => void play(p))) // pick up where the films are now
})
