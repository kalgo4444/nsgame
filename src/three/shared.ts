import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Rng } from './rng'

// Xotira cache: bir xil material/geometriya bitta nusxada ulashiladi (VRAM + startup tejaladi).
const materialCache = new Map<string, THREE.MeshStandardMaterial>()
const cachedMaterials = new WeakSet<THREE.Material>()
const geometryCache = new Map<string, THREE.BufferGeometry>()
const cachedGeometries = new WeakSet<THREE.BufferGeometry>()
const textureIds = new WeakMap<THREE.Texture, string>()
let textureSeq = 0

function textureKey(tex: THREE.Texture): string {
  let id = textureIds.get(tex)
  if (!id) {
    id = `t${++textureSeq}`
    textureIds.set(tex, id)
  }
  return id
}

/** Cache kaliti uchun parametr qiymati; noma’lum obyekt bo‘lsa null (keshlamaymiz). */
function paramKey(v: unknown): string | null {
  if (v === null || v === undefined) return 'u'
  if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') return String(v)
  if (typeof v === 'object') {
    const o = v as { isTexture?: boolean; isColor?: boolean; r?: number; g?: number; b?: number }
    if (o.isTexture) return textureKey(v as THREE.Texture)
    if (o.isColor) return `c${o.r},${o.g},${o.b}`
  }
  return null
}

export function std(
  color: number,
  opts: THREE.MeshStandardMaterialParameters = {},
): THREE.MeshStandardMaterial {
  const parts = [String(color)]
  let cacheable = true
  const entries = Object.entries(opts).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  for (const [k, v] of entries) {
    const pk = paramKey(v)
    if (pk === null) {
      cacheable = false
      break
    }
    parts.push(`${k}=${pk}`)
  }
  if (cacheable) {
    const key = parts.join('|')
    const hit = materialCache.get(key)
    if (hit) return hit
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...opts })
    materialCache.set(key, mat)
    cachedMaterials.add(mat)
    return mat
  }
  return new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...opts })
}

export function cachedGeometry<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  const hit = geometryCache.get(key)
  if (hit) return hit as T
  const geom = make()
  geometryCache.set(key, geom)
  cachedGeometries.add(geom)
  return geom
}

/** `new THREE.*Geometry` o‘rniga: bir xil parametrlar uchun bitta geometriya (VRAM + upload tejaladi). */
export function cachedCapsuleGeometry(radius: number, length: number, capSegments = 4, radialSegments = 8): THREE.CapsuleGeometry {
  return cachedGeometry(`capsule|${radius}|${length}|${capSegments}|${radialSegments}`, () => new THREE.CapsuleGeometry(radius, length, capSegments, radialSegments))
}

export function cachedSphereGeometry(radius: number, widthSegments = 20, heightSegments = 14): THREE.SphereGeometry {
  return cachedGeometry(`sphere|${radius}|${widthSegments}|${heightSegments}`, () => new THREE.SphereGeometry(radius, widthSegments, heightSegments))
}

export function cachedBoxGeometry(width: number, height: number, depth: number): THREE.BoxGeometry {
  return cachedGeometry(`box|${width}|${height}|${depth}`, () => new THREE.BoxGeometry(width, height, depth))
}

export function cachedCylinderGeometry(
  radiusTop: number, radiusBottom: number, height: number,
  radialSegments = 32, heightSegments = 1, openEnded = false, thetaStart = 0, thetaLength = Math.PI * 2,
): THREE.CylinderGeometry {
  return cachedGeometry(
    `cylinder|${radiusTop}|${radiusBottom}|${height}|${radialSegments}|${heightSegments}|${openEnded}|${thetaStart}|${thetaLength}`,
    () => new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments, heightSegments, openEnded, thetaStart, thetaLength),
  )
}

export function cachedConeGeometry(
  radius: number, height: number, radialSegments = 32, heightSegments = 1, openEnded = false, thetaStart = 0, thetaLength = Math.PI * 2,
): THREE.ConeGeometry {
  return cachedGeometry(
    `cone|${radius}|${height}|${radialSegments}|${heightSegments}|${openEnded}|${thetaStart}|${thetaLength}`,
    () => new THREE.ConeGeometry(radius, height, radialSegments, heightSegments, openEnded, thetaStart, thetaLength),
  )
}

export function cachedTorusGeometry(radius: number, tube: number, radialSegments = 12, tubularSegments = 48, arc = Math.PI * 2): THREE.TorusGeometry {
  return cachedGeometry(`torus|${radius}|${tube}|${radialSegments}|${tubularSegments}|${arc}`, () => new THREE.TorusGeometry(radius, tube, radialSegments, tubularSegments, arc))
}

export function cachedCircleGeometry(radius: number, segments = 32, thetaStart = 0, thetaLength = Math.PI * 2): THREE.CircleGeometry {
  return cachedGeometry(`circle|${radius}|${segments}|${thetaStart}|${thetaLength}`, () => new THREE.CircleGeometry(radius, segments, thetaStart, thetaLength))
}

export function cachedPlaneGeometry(width: number, height: number, widthSegments = 1, heightSegments = 1): THREE.PlaneGeometry {
  return cachedGeometry(`plane|${width}|${height}|${widthSegments}|${heightSegments}`, () => new THREE.PlaneGeometry(width, height, widthSegments, heightSegments))
}

export function cachedRingGeometry(
  innerRadius: number, outerRadius: number, thetaSegments = 32, phiSegments = 1, thetaStart = 0, thetaLength = Math.PI * 2,
): THREE.RingGeometry {
  return cachedGeometry(
    `ring|${innerRadius}|${outerRadius}|${thetaSegments}|${phiSegments}|${thetaStart}|${thetaLength}`,
    () => new THREE.RingGeometry(innerRadius, outerRadius, thetaSegments, phiSegments, thetaStart, thetaLength),
  )
}

export function cachedIcosahedronGeometry(radius: number, detail = 0): THREE.IcosahedronGeometry {
  return cachedGeometry(`ico|${radius}|${detail}`, () => new THREE.IcosahedronGeometry(radius, detail))
}

export function cachedOctahedronGeometry(radius: number, detail = 0): THREE.OctahedronGeometry {
  return cachedGeometry(`octa|${radius}|${detail}`, () => new THREE.OctahedronGeometry(radius, detail))
}

export function cachedLatheGeometry(points: THREE.Vector2[], segments = 12, phiStart = 0, phiLength = Math.PI * 2): THREE.LatheGeometry {
  const pts = points.map((p) => `${p.x},${p.y}`).join(';')
  return cachedGeometry(`lathe|${pts}|${segments}|${phiStart}|${phiLength}`, () => new THREE.LatheGeometry(points, segments, phiStart, phiLength))
}

const basicMaterialCache = new Map<string, THREE.MeshBasicMaterial>()

function cachedBasicMaterial(key: string, make: () => THREE.MeshBasicMaterial): THREE.MeshBasicMaterial {
  const hit = basicMaterialCache.get(key)
  if (hit) return hit
  const mat = make()
  basicMaterialCache.set(key, mat)
  cachedMaterials.add(mat)
  return mat
}

export function box(
  w: number, h: number, d: number,
  mat: THREE.Material,
  x = 0, y = 0, z = 0,
): THREE.Mesh {
  const mesh = new THREE.Mesh(cachedBoxGeometry(w, h, d), mat)
  mesh.position.set(x, y, z)
  return mesh
}

export function sphere(
  r: number,
  mat: THREE.Material,
  x = 0, y = 0, z = 0,
  widthSegs = 20, heightSegs = 14,
): THREE.Mesh {
  const mesh = new THREE.Mesh(cachedSphereGeometry(r, widthSegs, heightSegs), mat)
  mesh.position.set(x, y, z)
  return mesh
}

/** Ikki nuqta orasidagi silindr (ustun, jilov, shaft...). */
export function tubeBetween(a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(b, a)
  const len = dir.length()
  const mesh = new THREE.Mesh(cachedGeometry(`tube|${r}|${len}`, () => new THREE.CylinderGeometry(r, r, len, 8)), mat)
  mesh.position.copy(a).addScaledVector(dir, 0.5)
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())
  return mesh
}

/** Uchburchak prizma: XY uchburchak, Z bo'ylab ekstruziya. Engi (0,0) da. */
export function prismGeometry(w: number, h: number, d: number): THREE.BufferGeometry {
  return cachedGeometry(`prism|${w}|${h}|${d}`, () => {
    const shape = new THREE.Shape()
    shape.moveTo(-w / 2, 0)
    shape.lineTo(w / 2, 0)
    shape.lineTo(0, h)
    shape.closePath()
    const geom = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false })
    geom.translate(0, 0, -d / 2)
    return geom
  })
}

const LIGHT_CONE_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vViewDir = -mv.xyz;
    vNormal = normalMatrix * normal;
    gl_Position = projectionMatrix * mv;
  }
`

const LIGHT_CONE_FRAG = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  uniform vec3 uColor;
  uniform float uOpacity;
  void main() {
    // Yumshoq tushish: tepada yorqin, asosda so'nadi; siluet chetlari ham so'nadi — qattiq konus chizig'i qolmaydi
    float rim = abs(dot(normalize(vNormal), normalize(vViewDir)));
    float fade = pow(vUv.y, 1.6) * pow(rim, 1.4);
    gl_FragColor = vec4(uColor, fade * uOpacity);
  }
`

/**
 * Volumetrik nur konusi: apex originda, pastga (-Y) kengayadi.
 * uv.y apexda 1 (yqori) — yorqin, asosda 0 — so'ngan.
 */
const lightConeCache = new Map<string, { geom: THREE.ConeGeometry; mat: THREE.ShaderMaterial }>()

export function createLightCone(len: number, radius: number, color: number, opacity: number): THREE.Mesh {
  const key = `${len}|${radius}|${color}|${opacity}`
  let shared = lightConeCache.get(key)
  if (!shared) {
    const geom = new THREE.ConeGeometry(radius, len, 24, 1, true)
    geom.translate(0, -len / 2, 0)
    const mat = new THREE.ShaderMaterial({
      vertexShader: LIGHT_CONE_VERT,
      fragmentShader: LIGHT_CONE_FRAG,
      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uOpacity: { value: opacity },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
    cachedGeometries.add(geom)
    cachedMaterials.add(mat)
    shared = { geom, mat }
    lightConeCache.set(key, shared)
  }
  const mesh = new THREE.Mesh(shared.geom, shared.mat)
  mesh.userData.noShadow = true
  mesh.renderOrder = 5
  return mesh
}

/** Yerga yumshoq radial "kontakt soya" diski. */
export function createContactShadow(
  radius: number,
  opacity: number,
  tex: THREE.Texture,
): THREE.Mesh {
  const mat = cachedBasicMaterial(
    `contact|${textureKey(tex)}|${opacity}`,
    () => new THREE.MeshBasicMaterial({
      map: tex, transparent: true, opacity, depthWrite: false,
    }),
  )
  const mesh = new THREE.Mesh(cachedCircleGeometry(radius, 28), mat)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = 0.015
  mesh.renderOrder = 1
  mesh.userData.noShadow = true
  return mesh
}

/**
 * Konus geometriyani sinus+tasodifiy shovqin bilan "yeydi" va vertex ranglarini yozadi.
 * colorFn(x,y,z,normalizedY) — rang tanlash (yashil barg / tosh va h.k.).
 */
export function roughenGeometry(
  geom: THREE.ConeGeometry,
  amount: number,
  rng: Rng,
  colorFn: (x: number, y: number, z: number, ny: number) => THREE.Color,
): THREE.ConeGeometry {
  const pos = geom.attributes.position as THREE.BufferAttribute
  const height = geom.parameters.height
  const colors = new Float32Array(pos.count * 3)
  const c = new THREE.Color()
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i)
    const y = pos.getY(i)
    let z = pos.getZ(i)
    const ny = (y + height / 2) / height
    const radial = Math.hypot(x, z)
    if (radial > 0.001) {
      const ang = Math.atan2(z, x)
      const n = 1 + (Math.sin(ang * 5 + y * 2.7) * 0.6 + Math.sin(ang * 11 - y * 5) * 0.4) * amount + (rng() - 0.5) * amount * 0.5
      x *= n
      z *= n
      pos.setX(i, x)
      pos.setZ(i, z)
    }
    c.copy(colorFn(x, y, z, ny))
    colors[i * 3] = c.r
    colors[i * 3 + 1] = c.g
    colors[i * 3 + 2] = c.b
  }
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geom.computeVertexNormals()
  return geom
}

const DARK_GREEN = new THREE.Color(0x14301d)
const LIGHT_GREEN = new THREE.Color(0x35744a)
const SNOW_WHITE = new THREE.Color(0xf2f6fc)

/** Ignabargli konus uchun rang: pastdan to'q yashil, yuqoriga och + ixtiyoriy qor kukuni. */
export function foliageColor(rng: Rng, snowAmount: number) {
  const c = new THREE.Color()
  return (_x: number, y: number, _z: number, ny: number): THREE.Color => {
    c.copy(DARK_GREEN).lerp(LIGHT_GREEN, THREE.MathUtils.clamp(ny * 1.15 + (rng() - 0.5) * 0.35, 0, 1))
    if (snowAmount > 0 && rng() < snowAmount * (0.35 + ny * 0.65)) {
      c.lerp(SNOW_WHITE, 0.75)
    }
    void y
    return new THREE.Color(c.r, c.g, c.b)
  }
}

interface MergeEntry {
  geoms: THREE.BufferGeometry[]
  noShadow: boolean
  receiveOnly: boolean
  renderOrder: number
}

/**
 * Guruhdagi statik meshlarni material bo‘yicha bitta geometriyaga birlashtiradi (draw call kamayadi).
 * Sprite/InstancedMesh/Points/Line saqlanib qoladi (ular guruhning to‘g‘ridan-to‘g‘ri bolasi deb faraz qilinadi).
 */
export function mergeStaticGroup(group: THREE.Group): void {
  const byMaterial = new Map<THREE.Material, MergeEntry>()
  const preserved: THREE.Object3D[] = []

  const walk = (obj: THREE.Object3D, parentMatrix: THREE.Matrix4): void => {
    obj.updateMatrix()
    const matrix = parentMatrix.clone().multiply(obj.matrix)
    if (
      (obj as THREE.Sprite).isSprite
      || (obj as THREE.InstancedMesh).isInstancedMesh
      || (obj as THREE.Points).isPoints
      || (obj as THREE.Line).isLine
      || (obj as THREE.Light).isLight
      || (!(obj as THREE.Mesh).isMesh && !(obj as THREE.Group).isGroup)
    ) {
      preserved.push(obj)
      return
    }
    const mesh = obj as THREE.Mesh
    if (mesh.isMesh) {
      const mat = mesh.material as THREE.Material
      if (mat && !Array.isArray(mat)) {
        let geom = mesh.geometry.clone()
        if (geom.index) geom = geom.toNonIndexed()
        geom.applyMatrix4(matrix)
        const entry = byMaterial.get(mat) ?? { geoms: [], noShadow: true, receiveOnly: true, renderOrder: 0 }
        entry.geoms.push(geom)
        entry.noShadow = entry.noShadow && mesh.userData.noShadow === true
        entry.receiveOnly = entry.receiveOnly && mesh.userData.receiveOnly === true
        entry.renderOrder = Math.max(entry.renderOrder, mesh.renderOrder)
        byMaterial.set(mat, entry)
      } else {
        preserved.push(obj)
      }
      return
    }
    for (const child of [...obj.children]) walk(child, matrix)
  }

  for (const child of [...group.children]) walk(child, new THREE.Matrix4())

  group.clear()
  for (const obj of preserved) group.add(obj)
  for (const [mat, entry] of byMaterial) {
    const addMesh = (geom: THREE.BufferGeometry) => {
      const merged = new THREE.Mesh(geom, mat)
      if (entry.noShadow) merged.userData.noShadow = true
      if (entry.receiveOnly) merged.userData.receiveOnly = true
      merged.renderOrder = entry.renderOrder
      group.add(merged)
    }
    if (entry.geoms.length > 1) {
      const merged = mergeGeometries(entry.geoms, false)
      if (merged) {
        addMesh(merged)
        entry.geoms.forEach((g) => g.dispose())
      } else {
        entry.geoms.forEach(addMesh)
      }
    } else if (entry.geoms[0]) {
      addMesh(entry.geoms[0])
    }
  }
}

/**
 * Butun sahna bo‘ylab statik meshlarni material bo‘yicha birlashtiradi (draw-call keskin kamayadi).
 * `dynamicRoots` ichidagi daraxtlar (animatsiya qilinadigan guruhlar) tegmaydi; sprite/light/instanced/points
 * saqlanadi, ularning ota-guruhlari ham joyida qoladi (lokal koordinatalar buzilmaydi).
 */
export function mergeStaticScene(root: THREE.Group, dynamicRoots: Iterable<THREE.Object3D>): void {
  const dynamicSet = new Set(dynamicRoots)
  root.updateMatrixWorld(true)
  const rootInverse = root.matrixWorld.clone().invert()
  const batches = new Map<THREE.Material, Map<string, MergeEntry>>()
  const toRemove: THREE.Mesh[] = []

  const attrSignature = (geom: THREE.BufferGeometry): string => Object.keys(geom.attributes).sort().join(',')

  const visit = (obj: THREE.Object3D): void => {
    if (dynamicSet.has(obj)) return
    if (
      (obj as THREE.Sprite).isSprite
      || (obj as THREE.InstancedMesh).isInstancedMesh
      || (obj as THREE.Points).isPoints
      || (obj as THREE.Line).isLine
      || (obj as THREE.Light).isLight
    ) return
    const mesh = obj as THREE.Mesh
    if (mesh.isMesh) {
      const mat = mesh.material as THREE.Material | THREE.Material[]
      // Bolali mesh (masalan, yopishtirilgan soya) va multi-material saqlanadi
      if (!mat || Array.isArray(mat) || mesh.children.length > 0) return
      let geom = mesh.geometry.clone()
      if (geom.index) geom = geom.toNonIndexed()
      geom.applyMatrix4(rootInverse.clone().multiply(mesh.matrixWorld))
      const sig = attrSignature(geom)
      let bySig = batches.get(mat)
      if (!bySig) {
        bySig = new Map()
        batches.set(mat, bySig)
      }
      const entry = bySig.get(sig) ?? { geoms: [], noShadow: true, receiveOnly: true, renderOrder: 0 }
      entry.geoms.push(geom)
      entry.noShadow = entry.noShadow && mesh.userData.noShadow === true
      entry.receiveOnly = entry.receiveOnly && mesh.userData.receiveOnly === true
      entry.renderOrder = Math.max(entry.renderOrder, mesh.renderOrder)
      bySig.set(sig, entry)
      toRemove.push(mesh)
      return
    }
    for (const child of [...obj.children]) visit(child)
  }

  for (const child of [...root.children]) visit(child)
  for (const mesh of toRemove) mesh.parent?.remove(mesh)

  for (const [mat, bySig] of batches) {
    for (const entry of bySig.values()) {
      const addMesh = (geom: THREE.BufferGeometry) => {
        const merged = new THREE.Mesh(geom, mat)
        if (entry.noShadow) merged.userData.noShadow = true
        if (entry.receiveOnly) merged.userData.receiveOnly = true
        merged.renderOrder = entry.renderOrder
        root.add(merged)
      }
      if (entry.geoms.length > 1) {
        const merged = mergeGeometries(entry.geoms, false)
        if (merged) {
          entry.geoms.forEach((g) => g.dispose())
          addMesh(merged)
        } else {
          entry.geoms.forEach(addMesh)
        }
      } else if (entry.geoms[0]) {
        addMesh(entry.geoms[0])
      }
    }
  }
}

/** Statik obyektlar uchun: lokal matritsa har kadrda yangilanmaydi (Sprite’lar tashqarida — billboard logikasi bor). */
export function freezeStatic(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if ((obj as THREE.Sprite).isSprite) return
    obj.matrixAutoUpdate = false
    obj.updateMatrix()
  })
}

/** Sahna grafigini dispose qiladi (geometriya + material; teksturalar va kesh resurslari qoladi). */
export function disposeObject(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh & THREE.Points
    if (mesh.geometry && !cachedGeometries.has(mesh.geometry)) mesh.geometry.dispose()
    const mats = mesh.material as THREE.Material | THREE.Material[] | undefined
    if (Array.isArray(mats)) mats.forEach((m) => { if (!cachedMaterials.has(m)) m.dispose() })
    else if (mats && !cachedMaterials.has(mats)) mats.dispose()
  })
}
