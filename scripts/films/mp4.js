// Minimal MP4 writer for one H.264 track (WebCodecs output, avc format). Shared by render.html and edit.html.
export function mp4(samples, avcC, w, h, fps) {
  const u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255], u16 = (n) => [(n >> 8) & 255, n & 255]
  const str = (s) => [...s].map((c) => c.charCodeAt(0))
  const box = (type, ...parts) => { const body = parts.flat(); return [...u32(body.length + 8), ...str(type), ...body] }
  const full = (type, v, flags, ...parts) => box(type, [v, ...u32(flags).slice(1)], ...parts)
  const matrix = [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].flatMap(u32)
  const n = samples.length, durMs = Math.round(n * 1000 / fps)
  const build = (offset) => box('moov',
    full('mvhd', 0, 0, u32(0), u32(0), u32(1000), u32(durMs), u32(0x10000), u16(0x100), Array(10).fill(0), matrix, Array(24).fill(0), u32(2)),
    box('trak',
      full('tkhd', 0, 3, u32(0), u32(0), u32(1), u32(0), u32(durMs), Array(8).fill(0), u16(0), u16(0), u16(0), u16(0), matrix, u32(w << 16), u32(h << 16)),
      box('mdia',
        full('mdhd', 0, 0, u32(0), u32(0), u32(fps), u32(n), u16(0x55c4), u16(0)),
        full('hdlr', 0, 0, u32(0), str('vide'), Array(12).fill(0), str('VideoHandler'), [0]),
        box('minf',
          full('vmhd', 0, 1, Array(8).fill(0)),
          box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))),
          box('stbl',
            full('stsd', 0, 0, u32(1), box('avc1', Array(6).fill(0), u16(1), Array(16).fill(0), u16(w), u16(h), u32(0x480000), u32(0x480000), u32(0), u16(1), Array(32).fill(0), u16(0x18), u16(0xffff), box('avcC', [...avcC]))),
            full('stts', 0, 0, u32(1), u32(n), u32(1)),
            full('stss', 0, 0, u32(samples.filter((s) => s.key).length), samples.flatMap((s, i) => (s.key ? u32(i + 1) : []))),
            full('stsc', 0, 0, u32(1), u32(1), u32(n), u32(1)),
            full('stsz', 0, 0, u32(0), u32(n), samples.flatMap((s) => u32(s.b.length))),
            full('stco', 0, 0, u32(1), u32(offset)))))))
  const ftyp = box('ftyp', str('isom'), u32(512), str('isomiso2avc1mp41'))
  const moovLen = build(0).length, total = samples.reduce((a, s) => a + s.b.length, 0)
  const head = new Uint8Array([...ftyp, ...build(ftyp.length + moovLen + 8), ...u32(total + 8), ...str('mdat')])
  return new Blob([head, ...samples.map((s) => s.b)], { type: 'video/mp4' })
}
