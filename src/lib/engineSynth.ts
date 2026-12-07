/**
 * The engine sound, played from a real recording of a BMW M4: "audio m4.wav" by Andreabarata (Freesound, via Pixabay,
 * Pixabay content licence). scripts/films/engine.html cuts the start, a looping idle, two throttle blips and the key-off
 * into one small WAV, public/media/engine.wav. One engine-speed value drives the tachometer, timed to match the
 * recordings, and nudges the pitch of the idle loop. Nothing is fetched or created until the visitor asks for sound.
 */
type Listener = (rpm: number, running: boolean) => void

const IDLE = 850
const LIMIT = 7200
const SPRITE = import.meta.env.BASE_URL + 'media/engine.wav'
// [offset, length] in seconds within the sprite, as printed by scripts/films/engine.html
const CUT = { start: [0, 6.45], idle: [6.55, 8], revA: [14.65, 1.95], revB: [16.7, 1.65], stop: [18.45, 1.4] } as const
type Cut = keyof typeof CUT

let ctx: AudioContext | null = null
let out: GainNode | null = null
let bytes: Promise<ArrayBuffer> | null = null
let sprite: Promise<AudioBuffer> | null = null
let idle: { src: AudioBufferSourceNode; gain: GainNode } | null = null
let voice: { src: AudioBufferSourceNode; gain: GainNode } | null = null // the start or a rev, whichever is playing
let nextRev: Cut = 'revA'
let timers: number[] = []
let rpm = 0
let target = 0
let running = false
let volume = 0.7
let muted = false
let timer = 0
let lastT = 0
const listeners = new Set<Listener>()

const later = (ms: number, f: () => void) => { timers.push(window.setTimeout(() => { if (running) f() }, ms)) }
const clearTimers = () => { timers.forEach(clearTimeout); timers = [] }

function preload() {
  bytes ??= fetch(SPRITE).then((r) => { if (!r.ok) throw new Error('engine sound missing'); return r.arrayBuffer() })
  return bytes
}

/** Plays one cut of the sprite once and returns it, so it can be faded. */
function play(buf: AudioBuffer, cut: Cut, at: number) {
  const c = ctx!, [off, len] = CUT[cut]
  const src = c.createBufferSource(); src.buffer = buf
  const gain = c.createGain()
  src.connect(gain).connect(out!)
  src.start(at, off, len)
  return { src, gain }
}

function fadeOut(v: { src: AudioBufferSourceNode; gain: GainNode } | null, dur = 0.08) {
  if (!v || !ctx) return
  const t = ctx.currentTime
  v.gain.gain.cancelScheduledValues(t); v.gain.gain.setValueAtTime(v.gain.gain.value, t); v.gain.gain.linearRampToValueAtTime(0, t + dur)
  try { v.src.stop(t + dur + 0.02) } catch { /* already stopped */ }
}

/** Brings the idle loop to full level between two times. */
function idleIn(from: number, to: number) {
  if (!idle) return
  const g = idle.gain.gain
  g.cancelScheduledValues(ctx!.currentTime); g.setValueAtTime(g.value, ctx!.currentTime)
  g.setValueAtTime(g.value, from); g.linearRampToValueAtTime(1, to)
}

function apply() {
  if (!ctx || !idle) return
  // the idle loop rises a little in pitch with the engine speed; the recorded start and revs carry the big changes
  const rate = 1 + Math.min(0.35, Math.max(-0.25, (rpm - IDLE) / 6000))
  idle.src.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.05)
}

function tick() {
  const now = performance.now()
  const dt = Math.min(0.05, (now - lastT) / 1000)
  lastT = now
  // the engine climbs quickly under throttle and falls back more slowly
  const rate = target > rpm ? 7 : 2.4
  rpm += (target - rpm) * Math.min(1, rate * dt)
  if (!running && rpm < 20) { rpm = 0; clearInterval(timer); timer = 0 }
  apply()
  listeners.forEach((l) => l(rpm, running))
}

function loop() {
  if (timer) return
  lastT = performance.now()
  timer = window.setInterval(tick, 16)
}

export const engine = {
  IDLE,
  LIMIT,
  get running() { return running },
  /** Starts fetching the recording, e.g. when a start button is hovered or focused. */
  preload() { void preload().catch(() => { bytes = null }) },
  /** Must be called from a click or key press. */
  async start() {
    ctx ??= new AudioContext()
    const c = ctx
    const resumed = c.resume() // inside the gesture
    sprite ??= preload().then((b) => c.decodeAudioData(b.slice(0))).catch((e) => { bytes = null; sprite = null; throw e })
    const [buf] = await Promise.all([sprite, resumed])
    if (running) return
    if (!out) { out = c.createGain(); out.gain.value = muted ? 0 : volume; out.connect(c.destination) }
    running = true
    const t0 = c.currentTime + 0.03
    // the recorded start, crossfading into the idle loop as it settles
    fadeOut(voice); voice = play(buf, 'start', t0)
    const startLen = CUT.start[1]
    voice.gain.gain.setValueAtTime(1, t0 + startLen - 0.6); voice.gain.gain.linearRampToValueAtTime(0, t0 + startLen)
    if (idle) fadeOut(idle)
    const src = c.createBufferSource(); src.buffer = buf; src.loop = true
    src.loopStart = CUT.idle[0]; src.loopEnd = CUT.idle[0] + CUT.idle[1]
    const gain = c.createGain(); gain.gain.value = 0
    src.connect(gain).connect(out)
    src.start(t0, CUT.idle[0])
    idle = { src, gain }
    idleIn(t0 + startLen - 0.6, t0 + startLen)
    // the tachometer follows the recording: starter, catch, flare, settle
    loop()
    target = 260
    later(750, () => { target = 2300 })
    later(1800, () => { target = 1400 })
    later(2400, () => { target = IDLE })
  },
  stop() {
    if (!running) return
    running = false
    target = 0
    clearTimers()
    loop()
    if (ctx && sprite) {
      void sprite.then((buf) => {
        if (running || !ctx) return
        play(buf, 'stop', ctx.currentTime)
        fadeOut(voice, 0.15); voice = null
        fadeOut(idle, 0.25); idle = null
      })
    }
  },
  /** A blip of the throttle, from one of two recorded revs. */
  rev() {
    if (!running || !ctx || !idle || !sprite) return
    const c = ctx
    void sprite.then((buf) => {
      if (!running || !idle) return
      const cut = nextRev; nextRev = cut === 'revA' ? 'revB' : 'revA'
      const t = c.currentTime, len = CUT[cut][1]
      fadeOut(voice, 0.05)
      voice = play(buf, cut, t)
      // the recording carries its own idle either side of the blip, so the loop steps aside until it ends
      const g = idle.gain.gain
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + 0.1)
      idleIn(t + len - 0.4, t + len)
      clearTimers()
      target = LIMIT * 0.92
      later(330, () => { target = IDLE })
    })
  },
  setVolume(v: number) {
    volume = v
    if (out && ctx && !muted) out.gain.setTargetAtTime(v, ctx.currentTime, 0.05)
  },
  setMuted(m: boolean) {
    muted = m
    if (out && ctx) out.gain.setTargetAtTime(m ? 0 : volume, ctx.currentTime, 0.05)
  },
  subscribe(l: Listener) { listeners.add(l); return () => { listeners.delete(l) } },
}

document.addEventListener('visibilitychange', () => {
  if (!ctx) return
  if (document.hidden) void ctx.suspend()
  else if (running) void ctx.resume()
})
