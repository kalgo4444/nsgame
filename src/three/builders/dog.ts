import * as THREE from 'three'
import {
  box, cachedCapsuleGeometry, cachedCylinderGeometry, cachedTorusGeometry,
  mergeStaticGroup, sphere, std, tubeBetween,
} from '../shared'
import { COAL, WOOD, WOOD_DARK } from '../materials'
import type { TextureSet } from '../textures'
import { createGift } from './gift'

// ---------- It va mushuk (old tomoni +X) ----------
export interface DogRig {
  group: THREE.Group
  head: THREE.Group
  legs: THREE.Group[]
  tail: THREE.Group
  headBaseY: number
}

export function createDog(tex: TextureSet, coatColor: number): DogRig {
  const group = new THREE.Group()
  const coat = std(coatColor, { roughness: 0.95, bumpMap: tex.noiseBump, bumpScale: 0.2 })
  const cream = std(0xf2e4cc, { roughness: 0.95 })
  const body = new THREE.Mesh(cachedCapsuleGeometry(0.24, 0.55, 4, 12), coat)
  body.rotation.z = Math.PI / 2
  body.position.y = 0.58
  group.add(body)
  const chest = sphere(0.2, cream, 0.32, 0.52, 0, 12, 10)
  group.add(chest)
  const collar = new THREE.Mesh(cachedTorusGeometry(0.21, 0.04, 8, 16), std(0xc22e2e, { roughness: 0.6 }))
  collar.rotation.y = Math.PI / 2
  collar.position.set(0.44, 0.68, 0)
  group.add(collar)

  const head = new THREE.Group()
  head.position.set(0.58, 0.82, 0)
  const skull = sphere(0.22, coat, 0, 0, 0, 16, 12)
  head.add(skull)
  head.add(box(0.26, 0.17, 0.2, cream, 0.22, -0.06, 0))
  head.add(sphere(0.055, COAL, 0.37, -0.02, 0, 10, 8))
  for (const s of [-1, 1]) {
    head.add(sphere(0.038, COAL, 0.14, 0.07, s * 0.12, 8, 6))
    const ear = box(0.09, 0.24, 0.06, coat, -0.04, -0.08, s * 0.2)
    ear.rotation.x = s * 0.25
    head.add(ear)
  }
  mergeStaticGroup(head)
  group.add(head)

  const legs: THREE.Group[] = []
  for (const [lx, lz] of [[0.34, 0.14], [0.34, -0.14], [-0.34, 0.14], [-0.34, -0.14]] as const) {
    const pivot = new THREE.Group()
    pivot.position.set(lx, 0.5, lz)
    const leg = new THREE.Mesh(cachedCylinderGeometry(0.055, 0.045, 0.46, 8), coat)
    leg.position.y = -0.22
    pivot.add(leg)
    pivot.add(box(0.13, 0.07, 0.09, cream, 0.03, -0.45, 0))
    group.add(pivot)
    legs.push(pivot)
  }
  const tail = new THREE.Group()
  tail.position.set(-0.52, 0.72, 0)
  const tailMesh = new THREE.Mesh(cachedCapsuleGeometry(0.05, 0.3, 4, 8), cream)
  tailMesh.position.set(-0.1, 0.12, 0)
  tailMesh.rotation.z = 0.9
  tail.add(tailMesh)
  group.add(tail)
  return { group, head, legs, tail, headBaseY: head.position.y }
}

// ---------- It chang'isi jamoasi (it + chang'i, old tomoni +X) ----------
export interface DogTeamRig {
  group: THREE.Group
  dog: DogRig
}

export function createDogTeam(tex: TextureSet): DogTeamRig {
  const group = new THREE.Group()
  const dog = createDog(tex, 0x9a7a52)
  dog.group.position.set(1.5, 0, 0)
  group.add(dog.group)

  const sled = new THREE.Group()
  sled.position.set(-1.5, 0, 0)
  for (const s of [-1, 1]) {
    sled.add(box(1.7, 0.07, 0.07, WOOD_DARK, 0, 0.12, s * 0.34))
    const tip = box(0.45, 0.07, 0.07, WOOD_DARK, 0.95, 0.26, s * 0.34)
    tip.rotation.z = 0.55
    sled.add(tip)
    sled.add(box(0.08, 0.22, 0.08, WOOD_DARK, -0.5, 0.26, s * 0.34))
    sled.add(box(0.08, 0.22, 0.08, WOOD_DARK, 0.5, 0.26, s * 0.34))
  }
  for (let i = 0; i < 4; i++) sled.add(box(0.22, 0.05, 0.78, WOOD, -0.6 + i * 0.4, 0.4, 0))
  sled.add(box(0.55, 0.28, 0.6, std(0xb51f24, { roughness: 0.65 }), -0.1, 0.57, 0))
  const gift = createGift(0x2c6b9e, 0xf2b134, 0.34, tex)
  gift.position.set(-0.08, 0.71, 0)
  sled.add(gift)
  sled.add(tubeBetween(new THREE.Vector3(-0.75, 0.4, -0.3), new THREE.Vector3(-0.95, 0.95, -0.3), 0.03, WOOD_DARK))
  sled.add(tubeBetween(new THREE.Vector3(-0.75, 0.4, 0.3), new THREE.Vector3(-0.95, 0.95, 0.3), 0.03, WOOD_DARK))
  sled.add(tubeBetween(new THREE.Vector3(-0.95, 0.95, -0.3), new THREE.Vector3(-0.95, 0.95, 0.3), 0.03, WOOD_DARK))
  mergeStaticGroup(sled)
  group.add(sled)
  group.add(tubeBetween(new THREE.Vector3(0.9, 0.55, 0), new THREE.Vector3(-0.55, 0.45, 0), 0.025, std(0xc22e2e, { roughness: 0.7 })))
  return { group, dog }
}
