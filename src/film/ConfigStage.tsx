/**
 * The configurator's side view: the site's own 3D car, lit like the studio, drawn on demand. It is a copy of the
 * model with its own materials, so the configurator's wheels, calipers and seats never touch the main stage.
 */
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, invalidate, useThree, type RootState } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { gsap } from '../lib/motion'
import { FailGuard } from './FailGuard'
import { PAINTS, type PaintId } from './rig'
import { Floor, Lights, MODEL_URL } from './Stage'

// redraw this canvas only (see Stage.tsx)
let root: RootState | null = null
const redraw = () => { if (root) invalidate(root.get()) } // the live state: onCreated hands over a snapshot

/** Where the camera sits around the car, in degrees: 0 looks at the nose, -90 at the left side. */
export const CONFIG_VIEWS = [
  { id: 'side', name: 'Side', az: -90, dist: 21 },
  { id: 'front34', name: 'Front ¾', az: -38, dist: 19 },
  { id: 'front', name: 'Front', az: 0, dist: 14.5 }, // the car is narrow end-on: come closer
  { id: 'rear', name: 'Rear', az: 180, dist: 14.5 },
] as const
export type ConfigView = (typeof CONFIG_VIEWS)[number]['id']
const HEIGHT = 2.1, LOOK = new THREE.Vector3(0, 0.62, 0)

/** Swings the long lens round the car to the chosen view, the short way round. Dragging turns it freely. */
function Orbit({ view, shot, instant, spin }: { view: ConfigView; shot: number; instant: boolean; spin: React.RefObject<((deg: number) => void) | null> }) {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const at = useRef({ az: -90, dist: 21 })
  const place = useRef(() => {})
  // the views were framed for a wide strip; a taller box (phones) steps back so the whole car still fits
  place.current = () => {
    const a = (at.current.az * Math.PI) / 180
    const d = at.current.dist * Math.max(1, 2.2 / (size.width / size.height))
    camera.position.set(d * Math.sin(a), HEIGHT * (d / 21), d * Math.cos(a))
    camera.lookAt(LOOK)
    redraw()
  }
  useEffect(() => { place.current() }, [size])
  useEffect(() => {
    spin.current = (deg) => {
      gsap.killTweensOf(at.current, 'az')
      at.current.az += deg
      // between the fixed views the car is nearer side-on or end-on; ease the distance between them
      const side = Math.abs(Math.sin((at.current.az * Math.PI) / 180))
      at.current.dist = 14.5 + (21 - 14.5) * side
      place.current()
    }
    return () => { spin.current = null }
  }, [spin])
  useEffect(() => {
    const v = CONFIG_VIEWS.find((x) => x.id === view)!
    const from = at.current.az
    const to = from + ((((v.az - from) % 360) + 540) % 360) - 180
    const t = gsap.to(at.current, { az: to, dist: v.dist, duration: instant ? 0 : 1.1, ease: 'power3.inOut', onUpdate: () => place.current() })
    place.current()
    return () => { t.kill() }
  }, [view, shot, instant, camera])
  return null
}

export type Look = { paint: PaintId; wheel: string; caliper: string; seat: string; carbon: boolean }

function Car({ look, onReady }: { look: Look; onReady: () => void }) {
  const { scene } = useGLTF(MODEL_URL, false, true)
  // a deep copy with its own materials
  const { car, m, pack, packOn, packOff } = useMemo(() => {
    const car = scene.clone(true)
    const m: Record<string, THREE.MeshPhysicalMaterial> = {}
    car.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      const src = mesh.material as THREE.MeshPhysicalMaterial
      const mat = (m[src.name] ??= src.clone())
      mesh.material = mat
    })
    const p = PAINTS[0]
    if (m.paint) Object.assign(m.paint, { metalness: p.metalness, roughness: p.roughness, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide })
    if (m.glass) { m.glass.color.set('#0b0e11'); m.glass.opacity = 0.86; m.glass.roughness = 0.05; m.glass.metalness = 0; m.glass.clearcoat = 0; m.glass.specularIntensity = 0.15; m.glass.envMapIntensity = 0.35; m.glass.depthWrite = false }
    if (m.lampglass) { m.lampglass.color.set('#05070a'); m.lampglass.opacity = 0.16; m.lampglass.depthWrite = false }
    if (m.tyre) { m.tyre.color.set('#1c1c1e'); m.tyre.metalness = 0; m.tyre.roughness = 0.78 }
    if (m.Material_698) { m.Material_698.color.set('#6a6c70'); m.Material_698.clearcoat = 0.5 }
    if (m.muffler) { m.muffler.color.set('#0c0c0d'); m.muffler.roughness = 0.8 }

    // The model's carbon parts share one material: the roof (carbon as standard) and the mirror caps, splitter and
    // diffuser (the carbon exterior package). Split them by position, so the package can switch on its own.
    const pack = new THREE.Mesh()
    // without the package these parts are body-coloured, as on the car; with it, carbon
    const packOn = m.Material_698.clone()
    // the weave texture is pale; tint it near-black, under a clear lacquer, like real carbon
    Object.assign(packOn, { roughness: 0.32, metalness: 0.45, clearcoat: 1, clearcoatRoughness: 0.06 })
    packOn.color.set('#2e3035')
    const packOff = m.paint
    car.updateMatrixWorld(true)
    const owners: THREE.Mesh[] = []
    car.traverse((o) => { const mesh = o as THREE.Mesh; if (mesh.isMesh && mesh.material === m.Material_698) owners.push(mesh) })
    for (const mesh of owners) {
      const g = mesh.geometry, pos = g.getAttribute('position'), idx = g.getIndex()
      if (!idx) continue
      const v = new THREE.Vector3(), c = new THREE.Vector3(), roof: number[] = [], rest: number[] = []
      for (let t = 0; t < idx.count; t += 3) {
        c.set(0, 0, 0)
        for (let j = 0; j < 3; j++) c.add(v.fromBufferAttribute(pos, idx.getX(t + j)).applyMatrix4(mesh.matrixWorld))
        c.divideScalar(3)
        const tri = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)]
        ;(c.y > 1.15 && Math.abs(c.x) < 0.8 ? roof : rest).push(...tri)
      }
      const part = (list: number[]) => {
        const p = new THREE.BufferGeometry()
        for (const [name, attr] of Object.entries(g.attributes)) p.setAttribute(name, attr)
        p.setIndex(list)
        return p
      }
      mesh.geometry = part(roof)
      pack.geometry = part(rest)
      pack.position.copy(mesh.position); pack.quaternion.copy(mesh.quaternion); pack.scale.copy(mesh.scale)
      mesh.parent!.add(pack)
    }
    pack.material = packOff
    return { car, m, pack, packOn, packOff }
  }, [scene])
  useEffect(() => { pack.material = look.carbon ? packOn : packOff; redraw() }, [look.carbon, pack, packOn, packOff])
  useLayoutEffect(() => { onReady(); redraw() }, [onReady])

  // paint eases across like the studio's; wheels, calipers and seats switch straight away
  useEffect(() => {
    const p = PAINTS.find((x) => x.id === look.paint)!
    const c = new THREE.Color(p.color)
    const t = gsap.to(m.paint.color, { r: c.r, g: c.g, b: c.b, duration: 0.7, ease: 'power2.inOut', onUpdate: redraw })
    gsap.to(m.paint, { metalness: p.metalness, roughness: p.roughness, duration: 0.7 })
    return () => { t.kill() }
  }, [look.paint, m])
  useEffect(() => {
    const rim = { dark: ['#4a4d52', 0.85, 0.24], bronze: ['#8a6a3a', 0.85, 0.3], silver: ['#c9ccd1', 0.9, 0.22] }[look.wheel] ?? ['#4a4d52', 0.85, 0.24]
    m.rim?.color.set(rim[0] as string)
    if (m.rim) { m.rim.metalness = rim[1] as number; m.rim.roughness = rim[2] as number; m.rim.clearcoat = 0.6; m.rim.clearcoatRoughness = 0.1 }
    m.Material_773?.color.set({ blue: '#16588e', red: '#c41d26', black: '#141414' }[look.caliper] ?? '#16588e')
    m.upholstery?.color.set({ black: '#2b2c2e', blue: '#1d4f86', red: '#7e1a1f' }[look.seat] ?? '#2b2c2e')
    redraw()
  }, [look.wheel, look.caliper, look.seat, m])

  return (
    <>
      <primitive object={car} />
      <mesh position={[0, 0.46, 0]}>
        <boxGeometry args={[1.1, 0.5, 4]} />
        <meshBasicMaterial color="#08080a" />
      </mesh>
    </>
  )
}

export default function ConfigStage({ look, view, shot, instant, spin, onReady, onError }: {
  look: Look; view: ConfigView; shot: number; instant: boolean; spin: React.RefObject<((deg: number) => void) | null>; onReady: () => void; onError: () => void
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const [awake, setAwake] = useState(true)
  useEffect(() => {
    let on = true
    const apply = () => setAwake(on && !document.hidden)
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; apply() })
    io.observe(wrap.current!)
    document.addEventListener('visibilitychange', apply)
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', apply) }
  }, [])
  useEffect(() => { if (awake) redraw() }, [awake])
  useEffect(() => () => { root = null }, [])

  return (
    <div ref={wrap} className="config__3d" aria-hidden="true">
      <Canvas
        frameloop={awake ? 'demand' : 'never'}
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: true }}
        // a long lens from the side, slightly above the beltline, like a brochure profile
        camera={{ fov: 7.6, near: 1, far: 80, position: [-21, 2.1, 0] }}
        onCreated={(state) => {
          const { gl } = state
          root = state
          gl.toneMapping = THREE.NeutralToneMapping
          gl.domElement.addEventListener('webglcontextlost', onError, { once: true })
        }}
      >
        <FailGuard onError={onError}>
          <Suspense fallback={null}>
            <Lights />
            <Floor pool={false} />
            <Car look={look} onReady={onReady} />
            <Orbit view={view} shot={shot} instant={instant} spin={spin} />
          </Suspense>
        </FailGuard>
      </Canvas>
    </div>
  )
}
