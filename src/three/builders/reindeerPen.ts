import * as THREE from 'three'
import { box, cachedBoxGeometry, cachedCylinderGeometry, sphere, std } from '../shared'
import { WOOD_DARK } from '../materials'
import type { TextureSet } from '../textures'
import { createReindeer, type ReindeerRig } from './reindeer'
import { createFence } from './street'

// ---------- Bug'u qo'rag'i ----------
export interface ReindeerPenRig {
  group: THREE.Group
  reindeer: ReindeerRig[]
}

export function createReindeerPen(tex: TextureSet): ReindeerPenRig {
  const group = new THREE.Group()
  const ground = new THREE.Mesh(cachedBoxGeometry(8.2, 0.05, 6.2), std(0xd8e2ee, { roughness: 0.95 }))
  ground.position.y = 0.025
  ground.userData.receiveOnly = true
  group.add(ground)
  const north = createFence(8)
  north.position.set(0, 0, -3)
  group.add(north)
  for (const s of [-1, 1]) {
    const south = createFence(3.2)
    south.position.set(s * 2.4, 0, 3)
    group.add(south)
    const side = createFence(6)
    side.position.set(s * 4, 0, 0)
    side.rotation.y = Math.PI / 2
    group.add(side)
  }
  const hayMat = std(0xd9b45a, { roughness: 0.95 })
  for (const [hx, hz] of [[-2.6, -1.6], [-2.8, 1.4]] as const) {
    const bale = new THREE.Mesh(cachedCylinderGeometry(0.45, 0.45, 0.9, 14), hayMat)
    bale.rotation.z = Math.PI / 2
    bale.position.set(hx, 0.47, hz)
    group.add(bale)
  }
  group.add(box(1.9, 0.35, 0.65, WOOD_DARK, 1.9, 0.2, 1.9))
  const hayTop = sphere(0.55, hayMat, 1.9, 0.42, 1.9, 12, 8)
  hayTop.scale.set(1.6, 0.4, 0.55)
  group.add(hayTop)

  const reindeer: ReindeerRig[] = []
  const spots: Array<[number, number, number, boolean]> = [
    [-1.4, -0.6, 0.7, false], [2.1, 0.7, -1.1, true],
  ]
  for (const [rx, rz, ry, glowing] of spots) {
    const r = createReindeer(glowing, tex)
    r.group.position.set(rx, 0.02, rz)
    r.group.rotation.y = ry
    r.group.scale.setScalar(0.92)
    group.add(r.group)
    reindeer.push(r)
  }
  return { group, reindeer }
}
