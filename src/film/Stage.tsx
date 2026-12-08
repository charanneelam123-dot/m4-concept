/**
 * The one WebGL canvas. Frames are drawn on demand: every animation calls invalidate(), and nothing is drawn
 * while the page is idle, the tab is hidden or the film is offscreen. Lighting is baked once into an environment
 * map and the floor shadow is a baked texture, so there are no shadow or reflection passes.
 */
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, invalidate, useFrame, useThree, type RootState } from '@react-three/fiber'
import { Environment, useGLTF, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { gsap } from '../lib/motion'
import { FailGuard } from './FailGuard'
import { PAINTS, rig, type PaintId } from './rig'

export const MODEL_URL = import.meta.env.BASE_URL + 'models/m4.glb'
const RAD = Math.PI / 180
// Redraw this canvas only. The global invalidate() walks every canvas on the page, and throws on one that failed
// to start (the configurator's), which would break this one too.
let root: RootState | null = null
const redraw = () => { if (root) invalidate(root.get()) } // the live state: onCreated hands over a snapshot
rig.draw = redraw

function Car({ paint, instant, onReady }: { paint: PaintId; instant: boolean; onReady: () => void }) {
  const { scene } = useGLTF(MODEL_URL, false, true) // Meshopt, decoded locally; no Draco CDN
  const body = useMemo(() => {
    const p = PAINTS[0]
    return new THREE.MeshPhysicalMaterial({
      name: 'paint', color: p.color, metalness: p.metalness, roughness: p.roughness,
      clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide,
    })
  }, [])

  useLayoutEffect(() => {
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      const m = mesh.material as THREE.MeshPhysicalMaterial
      if (m.name === 'paint') mesh.material = body
      else if (m.name === 'glass') { m.color.set('#0b0e11'); m.opacity = 0.9; m.roughness = 0.05; m.metalness = 0; m.clearcoat = 0; m.specularIntensity = 0.15; m.envMapIntensity = 0.35; m.depthWrite = false }
      else if (m.name === 'lampglass') { m.color.set('#05070a'); m.opacity = 0.16; m.roughness = 0.02; m.depthWrite = false }
      else if (m.name === 'upholstery') m.color.set('#2b2c2e')
      else if (m.name === 'rim') { m.color.set('#4a4d52'); m.metalness = 0.85; m.roughness = 0.24; m.clearcoat = 0.6; m.clearcoatRoughness = 0.1 }
      else if (m.name === 'tyre') { m.color.set('#1c1c1e'); m.metalness = 0; m.roughness = 0.78 }
      else if (m.name === 'Material_698') { m.color.set('#6a6c70'); m.clearcoat = 0.5 } // carbon roof and trim
      else if (m.name === 'muffler') { m.color.set('#0c0c0d'); m.roughness = 0.8 }
    })
    onReady()
    redraw()
  }, [scene, body, onReady])

  // Only the painted panels change; glass, lamps, tyres and trim have their own materials.
  useEffect(() => {
    const p = PAINTS.find((x) => x.id === paint)!
    const c = new THREE.Color(p.color)
    const duration = instant ? 0 : 0.8
    const tweens = [
      gsap.to(body.color, { r: c.r, g: c.g, b: c.b, duration, ease: 'power2.inOut', onUpdate: redraw }),
      gsap.to(body, { metalness: p.metalness, roughness: p.roughness, duration, ease: 'power2.inOut' }),
    ]
    redraw()
    return () => tweens.forEach((t) => t.kill())
  }, [paint, body, instant])

  return (
    <>
      <primitive object={scene} />
      {/* blocks daylight showing through the wheel arches */}
      <mesh position={[0, 0.46, 0]}>
        <boxGeometry args={[1.1, 0.5, 4]} />
        <meshBasicMaterial color="#08080a" />
      </mesh>
    </>
  )
}

/** The baked contact shadow, over a soft pool of light (left out where the floor's edge would show). */
export function Floor({ pool: withPool = true }: { pool?: boolean }) {
  const shadow = useTexture(import.meta.env.BASE_URL + 'models/shadow.webp')
  const pool = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const g = c.getContext('2d')!
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128)
    grad.addColorStop(0, 'rgba(255,255,255,1)')
    grad.addColorStop(0.45, 'rgba(255,255,255,.55)')
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 256, 256)
    return new THREE.CanvasTexture(c)
  }, [])
  useEffect(() => () => pool.dispose(), [pool])
  return (
    <group rotation-x={-Math.PI / 2}>
      {withPool && <mesh renderOrder={-3} position-z={-0.004}>
        <planeGeometry args={[17, 17]} />
        <meshBasicMaterial map={pool} color="#4c515b" transparent opacity={0.7} depthWrite={false} toneMapped={false} />
      </mesh>}
      <mesh renderOrder={-2} position-z={0.002}>
        <planeGeometry args={[4.8, 7.2]} />
        <meshBasicMaterial alphaMap={shadow} color="#1d1915" transparent opacity={0.92} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  )
}

/** Points on the car's outline, used to fit it to the pose's screen box. */
const HULL = [
  [0.72, 0.15, 2.36], [0.88, 0.7, 2.0], [0.95, 0, 1.56], [0.95, 0, -1.3], [0.9, 0.3, -2.2], [0.75, 0.98, -2.3],
  [0.5, 1.36, 0.1], [0.5, 1.39, -0.7], [1.0, 0.95, 0.62],
].flatMap(([x, y, z]) => [new THREE.Vector3(x, y, z), new THREE.Vector3(-x, y, z)])
const CENTER = new THREE.Vector3(0, 0.6, 0)
/** Half-extents of a shell a little larger than the body, centred on CENTER. */
const SHELL = new THREE.Vector3(1.6, 1.4, 3.1)

function Rig() {
  const { camera, scene, size } = useThree()
  const t = useMemo(() => ({ f: new THREE.Vector3(), r: new THREE.Vector3(), u: new THREE.Vector3(), v: new THREE.Vector3(), look: new THREE.Vector3() }), [])

  useFrame(() => {
    const cam = camera as THREE.PerspectiveCamera
    const { pose, user, intro } = rig
    const az = (pose.az + user.az * user.weight + intro.az) * RAD
    const el = Math.max(1, pose.el + user.el * user.weight) * RAD
    const { f, r, u, v } = t
    f.set(-Math.sin(az) * Math.cos(el), -Math.sin(el), -Math.cos(az) * Math.cos(el))
    r.set(Math.cos(az), 0, -Math.sin(az))
    u.crossVectors(r, f)

    const tanV = Math.tan((cam.fov * RAD) / 2)
    const tanH = (tanV * size.width) / size.height
    const fw = pose.r - pose.l
    const fh = pose.b - pose.t

    // Distance at which the car exactly fills the box. Two passes: perspective makes the outline lopsided.
    let dist = 12
    let cx = 0
    let cy = 0
    for (let pass = 0; pass < 6; pass++) {
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9
      for (const p of HULL) {
        v.copy(p).sub(CENTER)
        const z = dist + v.dot(f)
        const x = v.dot(r) / (z * tanH)
        const y = v.dot(u) / (z * tanV)
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
      }
      cx = (x0 + x1) / 2
      cy = (y0 + y1) / 2
      // smooth maximum, so the camera never kinks when the limiting side changes
      const a = (x1 - x0) / 2 / fw
      const b = (y1 - y0) / 2 / fh
      dist *= Math.pow(a ** 8 + b ** 8, 1 / 8)
    }
    // the visitor's zoom and aim, only inside the explorer chapter
    const w = user.weight
    const zoom = 1 + (user.zoom - 1) * w
    t.look.set(user.lx * w, user.ly * w, user.lz * w).add(CENTER)
    cam.position.copy(t.look).addScaledVector(f, -dist * intro.pull * zoom)
    // last guard against the lens ever entering the car: keep it outside an ellipsoid round the body
    v.copy(cam.position).sub(CENTER)
    const inside = Math.hypot(v.x / SHELL.x, v.y / SHELL.y, v.z / SHELL.z)
    if (inside < 1) cam.position.copy(CENTER).addScaledVector(v, 1 / Math.max(inside, 0.05))
    cam.up.set(0, 1, 0)
    cam.lookAt(t.look)
    const W = size.width
    const H = size.height
    const wantX = pose.l + pose.r - 1
    const wantY = 1 - pose.t - pose.b
    cam.setViewOffset(W, H, ((cx - wantX) * W) / 2, ((wantY - cy) * H) / 2, W, H)
    scene.environmentIntensity = intro.light

    if (rig.notes.length) {
      cam.updateMatrixWorld()
      for (const n of rig.notes) {
        v.set(...n.at).project(cam)
        n.el.style.transform = `translate3d(${(((v.x + 1) * W) / 2).toFixed(1)}px,${(((1 - v.y) * H) / 2).toFixed(1)}px,0)`
      }
    }
  })
  return null
}

/** Softbox with feathered edges, so highlights roll off along the bodywork instead of ending in a hard line. */
function Softbox({ at, size, color = '#ffffff', power, feather = 0.45 }: {
  at: [number, number, number]; size: [number, number]; color?: string; power: number; feather?: number
}) {
  const ref = useRef<THREE.Mesh>(null)
  useLayoutEffect(() => ref.current!.lookAt(0, 0, 0), [])
  const uniforms = useMemo(() => ({ c: { value: new THREE.Color(color).multiplyScalar(power) }, f: { value: feather } }), [color, power, feather])
  return (
    <mesh ref={ref} position={at}>
      <planeGeometry args={size} />
      <shaderMaterial
        transparent depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} toneMapped={false} uniforms={uniforms}
        vertexShader="varying vec2 p; void main(){ p = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }"
        fragmentShader="varying vec2 p; uniform vec3 c; uniform float f; void main(){ vec2 e = smoothstep(0., f, min(p, 1. - p)); gl_FragColor = vec4(c * e.x * e.y, 1.); }"
      />
    </mesh>
  )
}

/**
 * A dark studio lit by long strip lights, the way cars are shot: the paint reflects mostly darkness, so its colour
 * stays deep, and the strips draw crisp highlight lines along the bonnet, roof and shoulders. A soft overhead box
 * and a broad glow around the horizon keep the flanks and light paints readable; a hard band there would show up
 * as white side windows and pick out every dent in the doors.
 */
export function Lights() {
  return (
    <Environment resolution={512} frames={1}>
      <mesh scale={30}>
        <sphereGeometry args={[1, 48, 32]} />
        <shaderMaterial
          side={THREE.BackSide} depthWrite={false} toneMapped={false}
          vertexShader="varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }"
          fragmentShader={`varying vec3 d;
            void main(){ float y = normalize(d).y;
              vec3 c = mix(vec3(.16,.16,.165), vec3(.035,.037,.042), smoothstep(-.5, -.02, y)); // floor, darkest at the horizon
              c = mix(c, vec3(.085,.088,.095), smoothstep(-.02, .3, y));
              c = mix(c, vec3(.15,.15,.155), smoothstep(.3, 1., y));
              c += vec3(.17,.17,.175) * exp(-pow((y - .12) / .26, 2.)); // a broad, soft glow around the horizon for the flanks
              gl_FragColor = vec4(c, 1.); }`}
        />
      </mesh>
      {/* a soft overhead box, dimmer than the strips, for the light that falls on the flat panels */}
      <Softbox power={2.6} color="#fffaf3" at={[0, 8, 0]} size={[9, 14]} feather={0.5} />
      {/* two strips high overhead, short enough that their ends stay well above the side windows and door tops,
          which lean inwards and would otherwise mirror them as white patches */}
      <Softbox power={10} color="#ffffff" at={[1.5, 8, 0]} size={[0.8, 8]} feather={0.25} />
      <Softbox power={10} color="#ffffff" at={[-1.5, 8, 0]} size={[0.8, 8]} feather={0.25} />
      {/* high in front and behind, on the car's axis: highlights along the bonnet, windscreen and boot lid that the
          side windows, facing out sideways, cannot pick up */}
      <Softbox power={5} color="#fffaf3" at={[0, 5.5, 6.5]} size={[7, 2.6]} feather={0.4} />
      <Softbox power={3.5} color="#f4f7fb" at={[0, 5.5, -6.5]} size={[7, 2.6]} feather={0.4} />
      {/* four soft panels low on the diagonals: crisp highlights on the bonnet and wings from three-quarter views,
          away from the straight-out sideways direction the side windows mirror */}
      <Softbox power={6} color="#fffaf3" at={[7, 2, 7]} size={[10, 3]} feather={0.45} />
      <Softbox power={6} color="#fffaf3" at={[-7, 2, 7]} size={[10, 3]} feather={0.45} />
      <Softbox power={7} color="#f4f7fb" at={[7, 2, -7]} size={[10, 3]} feather={0.45} />
      <Softbox power={7} color="#f4f7fb" at={[-7, 2, -7]} size={[10, 3]} feather={0.45} />
      {/* kickers low at each end: a cool edge along the shoulders and roof, so even black paint keeps its outline */}
      <Softbox power={4.5} color="#dbe9ff" at={[0, 2.2, -11]} size={[18, 3]} feather={0.5} />
      <Softbox power={3} color="#fff3e6" at={[0, 2.2, 11]} size={[18, 3]} feather={0.5} />
    </Environment>
  )
}

type Props = { paint: PaintId; instant: boolean; onReady: () => void; onError: () => void }

export default function Stage({ paint, instant, onReady, onError }: Props) {
  const wrap = useRef<HTMLDivElement>(null)
  const [awake, setAwake] = useState(true)
  const small = useMemo(() => window.matchMedia('(max-width: 820px)').matches, [])

  useEffect(() => {
    let onscreen = true
    const apply = () => setAwake(onscreen && !document.hidden)
    const io = new IntersectionObserver(([e]) => { onscreen = e.isIntersecting; apply() })
    io.observe(wrap.current!)
    document.addEventListener('visibilitychange', apply)
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', apply) }
  }, [])
  useEffect(() => { if (awake) redraw() }, [awake])
  useEffect(() => () => { root = null }, [])

  return (
    <div ref={wrap} className="stage__canvas" aria-hidden="true">
      <Canvas
        frameloop={awake ? 'demand' : 'never'}
        dpr={[1, small ? 1.5 : 1.75]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        camera={{ fov: 24, near: 0.5, far: 80 }}
        onCreated={(state) => {
          const { gl } = state
          root = state
          redraw()
          gl.toneMapping = THREE.NeutralToneMapping
          gl.domElement.addEventListener('webglcontextlost', onError, { once: true })
        }}
      >
        <FailGuard onError={onError}>
          <Suspense fallback={null}>
            <Lights />
            <Floor />
            <Car paint={paint} instant={instant} onReady={onReady} />
          </Suspense>
        </FailGuard>
        <Rig />
      </Canvas>
    </div>
  )
}

export const clearModel = () => useGLTF.clear(MODEL_URL)
