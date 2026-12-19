import * as THREE from 'three'
import {
  box, cachedCapsuleGeometry, cachedConeGeometry, cachedCylinderGeometry, cachedTorusGeometry,
  createContactShadow, mergeStaticGroup, prismGeometry, sphere, std, tubeBetween,
} from '../shared'
import { SNOW_MAT } from '../materials'
import type { TextureSet } from '../textures'

// ---------- Chang'i tepaligi + ko'targich (lift) ----------
export interface SkiChair { group: THREE.Group; phase: number }
export interface Skier { group: THREE.Group; a: THREE.Vector3; b: THREE.Vector3; phase: number }
export interface SkiRig {
  group: THREE.Group
  chairs: SkiChair[]
  skiers: Skier[]
  cableA: THREE.Vector3
  cableB: THREE.Vector3
}

export function createSkiHill(tex: TextureSet): SkiRig {
  const group = new THREE.Group()
  const R = 13
  const hillY = (x: number, z: number): number => {
    const d2 = x * x + z * z
    return d2 >= R * R ? 0 : Math.max(0, Math.sqrt(R * R - d2) * 0.32 - 0.5)
  }
  const hill = sphere(R, SNOW_MAT, 0, -0.5, 0, 36, 20)
  hill.scale.y = 0.32
  hill.userData.receiveOnly = true
  group.add(hill)

  const cableA = new THREE.Vector3(12.5, 3.0, -2)
  const cableB = new THREE.Vector3(1.5, 5.6, 0)
  const poleMat = std(0x3a4048, { roughness: 0.6, metalness: 0.5 })
  for (const f of [0, 0.33, 0.66, 1]) {
    const px = THREE.MathUtils.lerp(cableA.x, cableB.x, f)
    const pz = THREE.MathUtils.lerp(cableA.z, cableB.z, f)
    const py = THREE.MathUtils.lerp(cableA.y, cableB.y, f)
    const baseY = hillY(px, pz)
    const pole = new THREE.Mesh(cachedCylinderGeometry(0.09, 0.13, Math.max(0.4, py - baseY), 10), poleMat)
    pole.position.set(px, (baseY + py) / 2, pz)
    group.add(pole)
    const wheelTop = new THREE.Mesh(cachedTorusGeometry(0.28, 0.06, 8, 16), poleMat)
    wheelTop.position.set(px, py, pz)
    wheelTop.rotation.y = Math.atan2(cableB.x - cableA.x, cableB.z - cableA.z)
    group.add(wheelTop)
  }
  group.add(tubeBetween(cableA, cableB, 0.03, poleMat))

  const hut = (x: number, z: number, color: number) => {
    const h = new THREE.Group()
    h.position.set(x, hillY(x, z), z)
    h.add(box(2.2, 1.5, 1.8, std(color, { roughness: 0.8 }), 0, 0.75, 0))
    const roof = new THREE.Mesh(prismGeometry(2.7, 0.8, 2.2), SNOW_MAT)
    roof.position.y = 1.5
    h.add(roof)
    group.add(h)
  }
  hut(12.3, 1.2, 0xb51f24)
  hut(0.2, 2.2, 0x2c6b9e)

  const chairs: SkiChair[] = []
  ;[0xb51f24, 0x2c6b9e].forEach((color, i) => {
    const chair = new THREE.Group()
    chair.add(box(0.07, 0.9, 0.07, poleMat, 0, -0.45, 0))
    chair.add(box(1.15, 0.08, 0.5, std(color, { roughness: 0.6 }), 0, -0.92, 0))
    chair.add(box(1.15, 0.55, 0.07, std(color, { roughness: 0.6 }), 0, -0.62, -0.24))
    mergeStaticGroup(chair)
    group.add(chair)
    chairs.push({ group: chair, phase: i * Math.PI })
  })

  const skiers: Skier[] = []
  const skiColors = [0xc22227, 0x2c6b9e, 0xf2b134] as const
  ;([[3.5, -3], [4.5, -1.5], [2.5, -4.5]] as const).forEach(([sx, sz], i) => {
    const a = new THREE.Vector3(sx, hillY(sx, sz) + 0.12, sz)
    const bx = sx + 7
    const bz = sz - 3
    const b = new THREE.Vector3(bx, hillY(bx, bz) + 0.12, bz)
    const g = new THREE.Group()
    const suit = std(skiColors[i]!, { roughness: 0.8 })
    const torso = new THREE.Mesh(cachedCapsuleGeometry(0.16, 0.35, 4, 10), suit)
    torso.position.y = 0.62
    torso.rotation.x = 0.35
    g.add(torso)
    g.add(sphere(0.15, std(0xf8d9bd, { roughness: 0.65 }), 0, 1.05, 0.12, 12, 10))
    const hat = new THREE.Mesh(cachedConeGeometry(0.16, 0.28, 10), suit)
    hat.position.set(0, 1.22, 0.1)
    g.add(hat)
    for (const s of [-1, 1]) {
      g.add(box(0.07, 0.5, 0.07, suit, s * 0.13, 0.28, 0.02))
      g.add(box(0.08, 0.03, 0.85, std(0x3a2a1c, { roughness: 0.7 }), s * 0.13, 0.03, 0.12))
    }
    mergeStaticGroup(g)
    g.rotation.y = Math.atan2(b.x - a.x, b.z - a.z)
    g.position.copy(a)
    group.add(g)
    skiers.push({ group: g, a, b, phase: i * 0.33 })
  })
  group.add(createContactShadow(13.5, 0.3, tex.contactShadow))
  return { group, chairs, skiers, cableA, cableB }
}
