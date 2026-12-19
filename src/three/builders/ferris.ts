import * as THREE from 'three'
import {
  box, cachedCylinderGeometry, cachedTorusGeometry,
  createContactShadow, mergeStaticGroup, mergeStaticScene, sphere, std, tubeBetween,
} from '../shared'
import { GOLD, SNOW_MAT, bulb } from '../materials'
import type { TextureSet } from '../textures'

// ---------- Ko'rish g'ildiragi ----------
export interface FerrisRig {
  group: THREE.Group
  wheel: THREE.Group
  cabins: THREE.Group[]
}

export function createFerrisWheel(tex: TextureSet): FerrisRig {
  const group = new THREE.Group()
  const steel = std(0x2e7f8f, { roughness: 0.45, metalness: 0.5 })
  const red = std(0xb51f24, { roughness: 0.55 })
  const gold = GOLD

  const base = new THREE.Mesh(cachedCylinderGeometry(5, 5.4, 0.25, 28), std(0x8a939e, { roughness: 0.9 }))
  base.position.y = 0.12
  base.userData.receiveOnly = true
  group.add(base)
  const supports = new THREE.Group()
  for (const sz of [-0.9, 0.9]) {
    supports.add(tubeBetween(new THREE.Vector3(-3.4, 0.2, sz), new THREE.Vector3(0, 7.5, sz), 0.16, steel))
    supports.add(tubeBetween(new THREE.Vector3(3.4, 0.2, sz), new THREE.Vector3(0, 7.5, sz), 0.16, steel))
  }
  supports.add(tubeBetween(new THREE.Vector3(-3.4, 0.25, -0.9), new THREE.Vector3(-3.4, 0.25, 0.9), 0.09, steel))
  supports.add(tubeBetween(new THREE.Vector3(3.4, 0.25, -0.9), new THREE.Vector3(3.4, 0.25, 0.9), 0.09, steel))
  mergeStaticGroup(supports)
  group.add(supports)
  const hub = new THREE.Mesh(cachedCylinderGeometry(0.5, 0.5, 2.0, 14), gold)
  hub.rotation.x = Math.PI / 2
  hub.position.y = 7.5
  group.add(hub)

  const wheel = new THREE.Group()
  wheel.position.y = 7.5
  const rim = new THREE.Mesh(cachedTorusGeometry(6, 0.14, 10, 48), red)
  wheel.add(rim)
  const innerRim = new THREE.Mesh(cachedTorusGeometry(3.2, 0.07, 8, 36), steel)
  wheel.add(innerRim)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    wheel.add(tubeBetween(new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(a) * 6, Math.sin(a) * 6, 0), 0.05, gold))
  }
  const bulbMats = [bulb(0xf2b134), bulb(0xe260b0), bulb(0x5aa2e2)]
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    const b = sphere(0.09, bulbMats[i % 3]!, Math.cos(a) * 6, Math.sin(a) * 6, 0.18, 8, 6)
    b.userData.noShadow = true
    wheel.add(b)
  }
  const cabinColors = [0xc22227, 0x2c6b9e, 0x3fae5a, 0xf2b134, 0x7a4fd0, 0xe260b0, 0x2c8a9e, 0xe8730c] as const
  const cabins: THREE.Group[] = []
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const cabin = new THREE.Group()
    cabin.position.set(Math.cos(a) * 6, Math.sin(a) * 6, 0)
    cabin.add(box(0.08, 0.5, 0.08, gold, 0, -0.25, 0))
    const bodyMat = std(cabinColors[i]!, { roughness: 0.55 })
    cabin.add(box(1.15, 0.85, 0.95, bodyMat, 0, -0.95, 0))
    cabin.add(box(1.3, 0.16, 1.1, SNOW_MAT, 0, -0.48, 0))
    const win = box(0.85, 0.4, 0.04, bulb(0xffdca6, 1.6), 0, -0.92, 0.49)
    win.userData.noShadow = true
    cabin.add(win)
    wheel.add(cabin)
    cabins.push(cabin)
  }
  // G'ildirak statik qismlari (halqalar, spitsalar, lampochkalar) birlashadi; kabinalar alohida qoladi
  mergeStaticScene(wheel, cabins)
  group.add(wheel)
  group.add(createContactShadow(6.5, 0.35, tex.contactShadow))
  return { group, wheel, cabins }
}
