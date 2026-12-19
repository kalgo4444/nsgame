import * as THREE from 'three'
import {
  box, cachedCylinderGeometry, cachedTorusGeometry, mergeStaticGroup, sphere, std, tubeBetween,
} from '../shared'
import { SNOW_MAT, WOOD, WOOD_DARK } from '../materials'

export interface BellRig {
  group: THREE.Group
  /** Osilgan qo'ng'iroq pivoti — challanganda aylanadi */
  swing: THREE.Group
}

// ---------- Katta bayram qo'ng'irog'i (markaz maydon): yog'och rom + oltin qo'ng'iroq ----------
export function createBell(): BellRig {
  const group = new THREE.Group()
  const gold = std(0xf2b134, { roughness: 0.22, metalness: 0.9, emissive: 0x6b4208, emissiveIntensity: 0.4 })

  const frame = new THREE.Group()
  for (const sx of [-0.72, 0.72]) {
    const base = box(0.3, 0.14, 0.3, WOOD_DARK, sx, 0.07, 0)
    frame.add(base)
    const post = new THREE.Mesh(cachedCylinderGeometry(0.085, 0.11, 2.4, 10), WOOD_DARK)
    post.position.set(sx, 1.32, 0)
    frame.add(post)
    const cap = sphere(0.16, SNOW_MAT, sx, 2.54, 0, 10, 8)
    cap.scale.y = 0.5
    cap.userData.noShadow = true
    frame.add(cap)
  }
  const beam = box(1.86, 0.16, 0.18, WOOD, 0, 2.42, 0)
  frame.add(beam)
  const snowBeam = box(1.7, 0.06, 0.14, SNOW_MAT, 0, 2.53, 0)
  snowBeam.userData.noShadow = true
  frame.add(snowBeam)
  frame.add(tubeBetween(new THREE.Vector3(-0.72, 1.7, 0), new THREE.Vector3(-0.28, 2.34, 0), 0.045, WOOD_DARK))
  frame.add(tubeBetween(new THREE.Vector3(0.72, 1.7, 0), new THREE.Vector3(0.28, 2.34, 0), 0.045, WOOD_DARK))
  mergeStaticGroup(frame)
  group.add(frame)

  const swing = new THREE.Group()
  swing.position.set(0, 2.34, 0)
  group.add(swing)
  // Arqon
  const cord = new THREE.Mesh(cachedCylinderGeometry(0.022, 0.022, 0.24, 6), WOOD_DARK)
  cord.position.y = -0.12
  swing.add(cord)
  // Qo'ng'iroq tanasi (ochiq konus + gardish)
  const body = new THREE.Mesh(cachedCylinderGeometry(0.13, 0.38, 0.52, 18, 1, true), gold)
  body.position.y = -0.5
  swing.add(body)
  const rim = new THREE.Mesh(cachedTorusGeometry(0.38, 0.05, 8, 22), gold)
  rim.rotation.x = Math.PI / 2
  rim.position.y = -0.76
  swing.add(rim)
  const topRing = new THREE.Mesh(cachedTorusGeometry(0.06, 0.02, 6, 12), gold)
  topRing.position.y = -0.24
  swing.add(topRing)
  // Tilkа (clapper)
  const clapperRod = new THREE.Mesh(cachedCylinderGeometry(0.02, 0.02, 0.16, 6), WOOD_DARK)
  clapperRod.position.y = -0.78
  swing.add(clapperRod)
  const clapper = sphere(0.075, gold, 0, -0.87, 0, 10, 8)
  swing.add(clapper)
  // Qizil lenta
  const ribbon = box(0.09, 0.34, 0.03, std(0xc22227, { roughness: 0.6 }), 0.3, -0.62, 0.2)
  ribbon.rotation.z = 0.35
  ribbon.userData.noShadow = true
  swing.add(ribbon)
  mergeStaticGroup(swing)

  return { group, swing }
}
