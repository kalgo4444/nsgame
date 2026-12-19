import * as THREE from 'three'
import {
  box, cachedConeGeometry, cachedCylinderGeometry, cachedTorusGeometry,
  createContactShadow, mergeStaticGroup, sphere, std, tubeBetween,
} from '../shared'
import { CARROT, COAL, SNOW_MAT, WOOD } from '../materials'
import type { TextureSet } from '../textures'

// ---------- Qor odam (tayyor haykal) ----------
export function createSnowman(tex: TextureSet, hatColor: number): THREE.Group {
  const g = new THREE.Group()
  const bottom = sphere(0.55, SNOW_MAT, 0, 0.46, 0, 20, 14)
  bottom.scale.y = 0.85
  const mid = sphere(0.42, SNOW_MAT, 0, 1.18, 0, 18, 12)
  const head = sphere(0.3, SNOW_MAT, 0, 1.72, 0, 18, 12)
  g.add(bottom, mid, head)
  for (const s of [-1, 1]) g.add(sphere(0.045, COAL, s * 0.1, 1.8, 0.26, 10, 8))
  const nose = new THREE.Mesh(cachedConeGeometry(0.055, 0.3, 10), CARROT)
  nose.rotation.x = Math.PI / 2
  nose.position.set(0, 1.7, 0.4)
  g.add(nose)
  for (let i = 0; i < 5; i++) {
    const a = -0.5 + i * 0.25
    g.add(sphere(0.025, COAL, Math.sin(a) * 0.17, 1.6 - Math.abs(a) * 0.06, 0.24, 8, 6))
  }
  for (const y of [1.3, 1.12]) g.add(sphere(0.04, COAL, 0, y, 0.4, 10, 8))
  const scarf = new THREE.Mesh(cachedTorusGeometry(0.27, 0.07, 8, 20), std(0xc22e2e, { roughness: 0.85 }))
  scarf.rotation.x = Math.PI / 2
  scarf.position.y = 1.47
  g.add(scarf)
  g.add(box(0.13, 0.34, 0.05, std(0xc22e2e, { roughness: 0.85 }), 0.16, 1.28, 0.36))
  // Qo'llar (novda)
  const twig = std(0x5a4230, { roughness: 0.95 })
  for (const s of [-1, 1]) {
    g.add(tubeBetween(new THREE.Vector3(s * 0.3, 1.3, 0), new THREE.Vector3(s * 0.92, 1.62, 0.08), 0.035, twig))
    g.add(tubeBetween(new THREE.Vector3(s * 0.68, 1.5, 0.05), new THREE.Vector3(s * 0.85, 1.72, 0.1), 0.022, twig))
  }
  // Shlyapa
  const hatMat = std(hatColor, { roughness: 0.7 })
  const brim = new THREE.Mesh(cachedCylinderGeometry(0.3, 0.3, 0.04, 18), hatMat)
  brim.position.y = 1.96
  brim.rotation.z = 0.1
  const top = new THREE.Mesh(cachedCylinderGeometry(0.19, 0.21, 0.3, 16), hatMat)
  top.position.set(0.02, 2.12, 0)
  top.rotation.z = 0.1
  g.add(brim, top, sphere(0.07, SNOW_MAT, 0.05, 2.28, 0, 10, 8))
  g.add(createContactShadow(0.85, 0.5, tex.contactShadow))
  mergeStaticGroup(g)
  return g
}

// ---------- Itariladigan qor shari (kvest) ----------
export interface SnowballRig {
  group: THREE.Group
  rolling: THREE.Group
  shadow: THREE.Mesh
  r: number
  /** Docking nuqtasi (stack tagi y bilan) */
  target: THREE.Vector3
  done: boolean
}

export function createSnowball(r: number, tex: TextureSet, start: THREE.Vector3, target: THREE.Vector3): SnowballRig {
  const group = new THREE.Group()
  group.position.copy(start)
  const rolling = new THREE.Group()
  rolling.position.y = r
  const ball = sphere(r, SNOW_MAT, 0, 0, 0, 20, 14)
  rolling.add(ball)
  // Aylanishni ko'rsatish uchun dog'lar
  const speck = std(0xd8e4f2, { roughness: 0.95 })
  for (const [x, y, z] of [[0.6, 0.5, 0.62], [-0.7, -0.2, 0.68], [0.1, -0.75, 0.64], [-0.3, 0.8, -0.5]] as const) {
    const s = sphere(r * 0.16, speck, x * r, y * r, z * r, 8, 6)
    s.userData.noShadow = true
    rolling.add(s)
  }
  mergeStaticGroup(rolling)
  group.add(rolling)
  const shadow = createContactShadow(r * 1.35, 0.4, tex.contactShadow)
  group.add(shadow)
  return { group, rolling, shadow, r, target, done: false }
}

/** Yig'ilgan qor odam aksessuarlari (kvest tugagach ko'rinadi). Koordinata: build nuqtasi, +Z old. */
export function createSnowmanAccessories(): THREE.Group {
  const g = new THREE.Group()
  g.visible = false
  for (const s of [-1, 1]) g.add(sphere(0.05, COAL, s * 0.11, 2.1, 0.28, 10, 8))
  const nose = new THREE.Mesh(cachedConeGeometry(0.06, 0.34, 10), CARROT)
  nose.rotation.x = Math.PI / 2
  nose.position.set(0, 2.02, 0.46)
  g.add(nose)
  for (let i = 0; i < 5; i++) {
    const a = -0.5 + i * 0.25
    g.add(sphere(0.028, COAL, Math.sin(a) * 0.19, 1.93 - Math.abs(a) * 0.07, 0.26, 8, 6))
  }
  for (const y of [1.5, 1.3]) g.add(sphere(0.045, COAL, 0, y, 0.4, 10, 8))
  const scarfMat = std(0x2c6b3e, { roughness: 0.85 })
  const scarf = new THREE.Mesh(cachedTorusGeometry(0.3, 0.08, 8, 20), scarfMat)
  scarf.rotation.x = Math.PI / 2
  scarf.position.y = 1.74
  g.add(scarf)
  g.add(box(0.14, 0.38, 0.05, scarfMat, 0.18, 1.52, 0.38))
  const twig = std(0x5a4230, { roughness: 0.95 })
  for (const s of [-1, 1]) {
    g.add(tubeBetween(new THREE.Vector3(s * 0.34, 1.5, 0), new THREE.Vector3(s * 1.05, 1.9, 0.08), 0.04, twig))
    g.add(tubeBetween(new THREE.Vector3(s * 0.78, 1.75, 0.05), new THREE.Vector3(s * 0.98, 1.98, 0.1), 0.025, twig))
  }
  const hatMat = std(0xc22e2e, { roughness: 0.7 })
  const brim = new THREE.Mesh(cachedCylinderGeometry(0.34, 0.34, 0.045, 18), hatMat)
  brim.position.y = 2.28
  brim.rotation.z = -0.08
  const top = new THREE.Mesh(cachedCylinderGeometry(0.21, 0.23, 0.34, 16), hatMat)
  top.position.set(-0.02, 2.46, 0)
  top.rotation.z = -0.08
  g.add(brim, top, sphere(0.08, SNOW_MAT, -0.04, 2.64, 0, 10, 8))
  mergeStaticGroup(g)
  return g
}
// ---------- Eshik oldidagi pechenye tarelkasi (do'mpan ustida) ----------
export interface CookiePlateRig {
  group: THREE.Group
  cookie: THREE.Group
}

function cookieMesh(r: number): THREE.Group {
  const g = new THREE.Group()
  const c = new THREE.Mesh(
    cachedCylinderGeometry(r, r, r * 0.32, 18),
    std(0x9a6a42, { roughness: 0.85 }),
  )
  g.add(c)
  const chip = std(0x3a2418, { roughness: 0.7 })
  for (const [x, z] of [[0.35, 0.2], [-0.3, 0.35], [0.1, -0.4], [-0.45, -0.15], [0.5, -0.3]] as const) {
    const s = sphere(r * 0.16, chip, x * r, r * 0.18, z * r, 8, 6)
    s.userData.noShadow = true
    g.add(s)
  }
  mergeStaticGroup(g)
  return g
}

export function createCookiePlate(): CookiePlateRig {
  const group = new THREE.Group()
  const stump = new THREE.Mesh(cachedCylinderGeometry(0.3, 0.34, 0.55, 14), WOOD)
  stump.position.y = 0.275
  group.add(stump)
  const stumpSnow = sphere(0.32, SNOW_MAT, 0, 0.55, 0, 14, 8)
  stumpSnow.scale.y = 0.25
  group.add(stumpSnow)
  const plate = new THREE.Mesh(
    cachedCylinderGeometry(0.27, 0.19, 0.045, 20),
    std(0xf6f1e7, { roughness: 0.35 }),
  )
  plate.position.y = 0.6
  group.add(plate)
  const cookie = cookieMesh(0.16)
  cookie.position.y = 0.65
  group.add(cookie)
  return { group, cookie }
}

/** Qorbobo qo'lidagi pechenye (yeyish animatsiyasi uchun) */
export function createCookieProp(): THREE.Group {
  return cookieMesh(0.11)
}
