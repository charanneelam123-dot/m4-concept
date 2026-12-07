// Builds public/models/m4.glb from Ricy's Sketchfab download (model-source/ricy/scene.gltf).
//   npm run model
import { NodeIO, getBounds } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { clearNodeTransform, dedup, flatten, join, meshopt, prune, textureCompress, weld } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'
import { Matrix4 } from 'three'
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'

const LENGTH_M = 4.794 // real G82 overall length, used only to scale the scene
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const doc = await io.read('model-source/ricy/scene.gltf')
const root = doc.getRoot()
const scene = root.listScenes()[0]
const node = (name) => root.listNodes().find((n) => n.getName() === name)
const mat = (id) => root.listMaterials().find((m) => m.getName() === `Material_${id}`)

root.listAnimations().forEach((a) => a.dispose())
for (const n of ['Plate', 'platebolts']) node(n)?.dispose()

// The export left zero-alpha vertex colours on the windows and lamps, which makes them invisible.
for (const mesh of root.listMeshes()) for (const p of mesh.listPrimitives()) p.setAttribute('COLOR_0', null)

// Front wheels are modelled at 20 degrees of steering lock. Straighten each corner and seat it like the rear.
const applyWorld = (n, m) => {
  const parent = new Matrix4().fromArray(n.getParentNode().getWorldMatrix()).invert()
  const world = new Matrix4().fromArray(n.getWorldMatrix())
  n.setMatrix(parent.multiply(m).multiply(world).toArray())
}
for (const [names, tyre, x] of [
  [['tire07', 'Rim', 'tire06', 'brake disc', 'Brake'], 'tire07', 1.114],
  [['tire013', 'Rim002', 'tire012', 'brake disc002', 'Brake002'], 'tire013', -1.117],
]) {
  const [px, , pz] = node(tyre).getWorldTranslation()
  const m = new Matrix4().makeTranslation(x, 0, 2.143)
    .multiply(new Matrix4().makeRotationY((20 * Math.PI) / 180))
    .multiply(new Matrix4().makeTranslation(-px, 0, -pz))
  for (const n of names) applyWorld(node(n), m)
}

// Named roles the site relies on.
mat(692).setName('paint').setExtension('KHR_materials_clearcoat', null)
mat(699).setName('glass')
mat(775).setName('lampglass')
mat(849).setName('upholstery')
mat(753).setName('rim')
mat(751).setName('tyre')
mat(752).setName('tyre')
const muffler = mat(697).clone().setName('muffler')
node('exhaust muffler').traverse((n) => n.getMesh()?.listPrimitives().forEach((p) => p.setMaterial(muffler)))

// Metres, centred, tyres on y = 0, nose towards +z.
const b = getBounds(scene)
const k = LENGTH_M / (b.max[2] - b.min[2])
const wrap = doc.createNode('car').setScale([k, k, k])
  .setTranslation([(-k * (b.min[0] + b.max[0])) / 2, -k * b.min[1], (-k * (b.min[2] + b.max[2])) / 2])
for (const c of scene.listChildren()) { scene.removeChild(c); wrap.addChild(c) }
scene.addChild(wrap)

// The painted panels are coarsely meshed. Diffuse their normals across gentle curvature (never across creases)
// so reflections flow instead of breaking up into facets.
function smoothPanels(d) {
  for (const mesh of d.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) {
    if (p.getMaterial()?.getName() !== 'paint') continue
    const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), I = p.getIndices(), n = P.getCount()
    const key = new Map(), group = new Int32Array(n), members = []
    for (let i = 0; i < n; i++) {
      const k = P.getElement(i, []).map((v) => Math.round(v * 2000)).join()
      if (!key.has(k)) { key.set(k, members.length); members.push([]) }
      group[i] = key.get(k); members[group[i]].push(i)
    }
    const near = members.map(() => new Set())
    for (let t = 0; t < I.getCount(); t += 3) {
      const g = [0, 1, 2].map((j) => group[I.getScalar(t + j)])
      for (const a of g) for (const b of g) if (a !== b) near[a].add(b)
    }
    let cur = Float32Array.from(N.getArray())
    const pos = Float32Array.from(P.getArray())
    for (let it = 0; it < 4; it++) {
      const next = new Float32Array(cur.length)
      for (let i = 0; i < n; i++) {
        const nx = cur[i * 3], ny = cur[i * 3 + 1], nz = cur[i * 3 + 2]
        let x = nx, y = ny, z = nz
        const add = (j, w) => {
          const dot = nx * cur[j * 3] + ny * cur[j * 3 + 1] + nz * cur[j * 3 + 2]
          const k = w * Math.max(0, (dot - 0.96) / 0.04) // full weight when parallel, none past ~16 degrees
          x += cur[j * 3] * k; y += cur[j * 3 + 1] * k; z += cur[j * 3 + 2] * k
        }
        for (const j of members[group[i]]) if (j !== i) add(j, 1)
        for (const g of near[group[i]]) {
          const j0 = members[g][0]
          const len = Math.hypot(pos[i * 3] - pos[j0 * 3], pos[i * 3 + 1] - pos[j0 * 3 + 1], pos[i * 3 + 2] - pos[j0 * 3 + 2])
          for (const j of members[g]) add(j, 0.5 / members[g].length / (1 + len * 4))
        }
        const l = Math.hypot(x, y, z) || 1
        next.set([x / l, y / l, z / l], i * 3)
      }
      cur = next
    }
    N.setArray(cur)
  }
}

await MeshoptEncoder.ready
await doc.transform(
  flatten(),
  (d) => d.getRoot().listNodes().forEach((n) => n.getMesh() && clearNodeTransform(n)),
  dedup(),
  prune(),
  weld(),
  join({ keepNamed: false }),
  smoothPanels,
  prune(),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 82 }),
  // The paint's original clearcoat is detached above, but it stays in the file with a 316 KB texture nothing draws.
  // Drop detached extension settings, then any texture nobody points to.
  (d) => {
    const g = d.getGraph()
    for (const t of d.getRoot().listTextures()) {
      for (const p of t.listParents()) if (p.propertyType !== 'Root' && p.propertyType !== 'Material' && g.listParentEdges(p).length === 0) p.dispose()
      if (t.listParents().every((p) => p.propertyType === 'Root')) t.dispose()
    }
  },
  meshopt({ encoder: MeshoptEncoder, level: 'high' }),
)
mkdirSync('public/models', { recursive: true })
await io.registerDependencies({ 'meshopt.encoder': MeshoptEncoder }).write('public/models/m4.glb', doc)
const f = getBounds(scene)
console.log('bounds', f.min.map((v) => v.toFixed(2)), f.max.map((v) => v.toFixed(2)), 'meshes', root.listMeshes().length)
