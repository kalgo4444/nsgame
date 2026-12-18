import * as THREE from 'three'
import {
  cachedCylinderGeometry, cachedOctahedronGeometry, cachedSphereGeometry, cachedTorusGeometry,
  createContactShadow, foliageColor, mergeStaticGroup, roughenGeometry, sphere, std,
} from '../shared'
import type { TextureSet } from '../textures'
import { pick, range, type Rng } from '../rng'

function foliageMaterial(tex: TextureSet): THREE.MeshStandardMaterial {
  return std(0xffffff, {
    vertexColors: true, roughness: 0.95,
    bumpMap: tex.needleBump, bumpScale: 0.5,
  })
}

function coneLayer(radius: number, height: number, snow: number, tex: TextureSet, rng: Rng): THREE.Mesh {
  const geom = new THREE.ConeGeometry(radius, height, 16, 4)
  roughenGeometry(geom, 0.16, rng, foliageColor(rng, snow))
  const mesh = new THREE.Mesh(geom, foliageMaterial(tex))
  return mesh
}

export function createPineTree(scale: number, tex: TextureSet, rng: Rng): THREE.Group {
  const group = new THREE.Group()
  const trunkMat = std(0x6b4a33, { map: tex.bark, roughness: 0.95 })
  const trunk = new THREE.Mesh(cachedCylinderGeometry(0.13, 0.19, 1.1, 8), trunkMat)
  trunk.position.y = 0.55
  group.add(trunk)

  const layers = [
    { r: 1.25, y: 1.55, h: 1.7 },
    { r: 0.95, y: 2.45, h: 1.5 },
    { r: 0.62, y: 3.25, h: 1.35 },
    { r: 0.3, y: 3.95, h: 1.0 },
  ]
  // Har daraxtda qor miqdori har xil (0.10–0.42, tepa qatlamda +0.28)
  const snowBase = range(rng, 0.1, 0.42)
  for (const [i, l] of layers.entries()) {
    const cone = coneLayer(l.r, l.h, i === 3 ? Math.min(0.75, snowBase + 0.28) : snowBase, tex, rng)
    cone.position.y = l.y
    group.add(cone)
  }
  // Uchda kichkina qor «shlyapa»
  const tipSnow = sphere(0.16, std(0xf4f8ff, { roughness: 0.95 }), 0, 4.42, 0, 10, 8)
  tipSnow.scale.y = 0.55
  tipSnow.userData.noShadow = true
  group.add(tipSnow)

  group.scale.setScalar(scale)
  group.rotation.z = range(rng, -0.06, 0.06) // tabiiy og'ish (world rotation.y ni ustiga qo'yadi)
  group.add(createContactShadow(1.5, 0.45, tex.contactShadow))
  mergeStaticGroup(group)
  return group
}

export interface ChristmasTreeRig {
  group: THREE.Group
  star: THREE.Group
  starLight: THREE.PointLight
  garlandMats: THREE.MeshStandardMaterial[]
}

const ORNAMENT_COLORS = [0xd92b2b, 0xf2b134, 0x3f8fe2, 0xc0c8d8, 0xe260b0] as const

export function createChristmasTree(tex: TextureSet, rng: Rng): ChristmasTreeRig {
  const group = new THREE.Group()

  const stand = new THREE.Mesh(cachedCylinderGeometry(0.55, 0.75, 0.35, 14), std(0x3a2c1c, { roughness: 0.8 }))
  stand.position.y = 0.18
  group.add(stand)
  const goldTrim = new THREE.Mesh(cachedTorusGeometry(0.6, 0.045, 8, 24), std(0xd9a83c, { metalness: 0.85, roughness: 0.3 }))
  goldTrim.rotation.x = Math.PI / 2
  goldTrim.position.y = 0.36
  group.add(goldTrim)

  const trunk = new THREE.Mesh(cachedCylinderGeometry(0.14, 0.2, 0.9, 8), std(0x6b4a33, { map: tex.bark, roughness: 0.95 }))
  trunk.position.y = 0.7
  group.add(trunk)

  const layers = [
    { r: 1.95, y: 1.55, h: 1.7 },
    { r: 1.55, y: 2.5, h: 1.55 },
    { r: 1.12, y: 3.35, h: 1.45 },
    { r: 0.68, y: 4.15, h: 1.3 },
  ]
  for (const l of layers) {
    const cone = coneLayer(l.r, l.h, 0.4, tex, rng)
    cone.position.y = l.y
    group.add(cone)
  }

  // Spiral girova — 2 ta InstancedMesh (qizil / oltin navbatma-navbat)
  const garlandMats = [
    std(0x7a1010, { emissive: 0xe02323, emissiveIntensity: 2, roughness: 0.3 }),
    std(0x7a5c10, { emissive: 0xf2b134, emissiveIntensity: 2, roughness: 0.3 }),
  ]
  const bulbGeom = cachedSphereGeometry(0.065, 8, 6)
  const perColor: THREE.Matrix4[][] = [[], []]
  const dummy = new THREE.Object3D()
  const totalBulbs = 110
  for (let i = 0; i < totalBulbs; i++) {
    const f = i / (totalBulbs - 1)
    const y = 0.95 + f * 3.35
    const r = 1.78 - f * 1.42 + Math.sin(i * 1.7) * 0.05
    const a = i * 0.52
    dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r)
    dummy.updateMatrix()
    perColor[i % 2]!.push(dummy.matrix.clone())
  }
  perColor.forEach((matrices, ci) => {
    const inst = new THREE.InstancedMesh(bulbGeom, garlandMats[ci]!, matrices.length)
    matrices.forEach((m, i) => inst.setMatrixAt(i, m))
    inst.instanceMatrix.needsUpdate = true
    inst.userData.noShadow = true
    group.add(inst)
  })

  // O'yinchoqlar — bitta InstancedMesh + instance ranglari
  const ornamentGeom = cachedSphereGeometry(0.095, 12, 10)
  const ornamentMat = std(0xffffff, { roughness: 0.22, metalness: 0.35 })
  const ornaments = new THREE.InstancedMesh(ornamentGeom, ornamentMat, 70)
  const color = new THREE.Color()
  for (let i = 0; i < 70; i++) {
    const f = rng()
    const y = 1.0 + f * 3.1
    const r = (1.78 - f * 1.42) * range(rng, 0.86, 1.02)
    const a = rng() * Math.PI * 2
    dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r)
    const s = range(rng, 0.8, 1.3)
    dummy.scale.setScalar(s)
    dummy.updateMatrix()
    ornaments.setMatrixAt(i, dummy.matrix)
    color.setHex(pick(rng, ORNAMENT_COLORS))
    ornaments.setColorAt(i, color)
  }
  dummy.scale.setScalar(1)
  ornaments.instanceMatrix.needsUpdate = true
  if (ornaments.instanceColor) ornaments.instanceColor.needsUpdate = true
  ornaments.userData.noShadow = true
  group.add(ornaments)

  // Yulduz
  const star = new THREE.Group()
  const starMat = std(0xf2b134, { emissive: 0xffc33e, emissiveIntensity: 2.4, metalness: 0.6, roughness: 0.25 })
  const starMesh = new THREE.Mesh(cachedOctahedronGeometry(0.34), starMat)
  starMesh.scale.set(1, 1.45, 0.45)
  star.add(starMesh)
  const starLight = new THREE.PointLight(0xffd27a, 26, 13, 1.7)
  star.add(starLight)
  star.position.y = 4.98
  group.add(star)

  group.add(createContactShadow(2.3, 0.5, tex.contactShadow))
  return { group, star, starLight, garlandMats }
}

export function createMountain(width: number, height: number, tex: TextureSet, rng: Rng): THREE.Group {
  const group = new THREE.Group()
  const gray = new THREE.Color(0x707a8c)
  const lightGray = new THREE.Color(0xa7b2c4)
  const snow = new THREE.Color(0xf4f8ff)
  const geom = new THREE.ConeGeometry(width, height, 20, 6)
  const c = new THREE.Color()
  roughenGeometry(geom, 0.3, rng, (_x, _y, _z, ny) => {
    c.copy(gray).lerp(lightGray, ny * 0.7)
    if (ny > 0.58) c.lerp(snow, Math.min((ny - 0.58) / 0.42, 1))
    return new THREE.Color(c.r, c.g, c.b)
  })
  const mesh = new THREE.Mesh(geom, std(0xffffff, { vertexColors: true, bumpMap: tex.rock, bumpScale: 0.6, roughness: 0.95 }))
  mesh.position.y = height / 2 - 0.5
  mesh.userData.noShadow = true // tog'lar shadow kamera tashqarisida
  group.add(mesh)
  return group
}

export function createSnowPile(radius: number, tex: TextureSet): THREE.Mesh {
  const mesh = sphere(radius, std(0xf2f6fc, { roughness: 0.95 }), 0, 0, 0, 14, 10)
  mesh.scale.y = 0.38
  mesh.add(createContactShadow(radius * 1.3, 0.35, tex.contactShadow))
  return mesh
}
