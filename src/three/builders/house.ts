import * as THREE from 'three'
import {
  box, cachedCylinderGeometry, cachedTorusGeometry, createContactShadow, mergeStaticGroup,
  prismGeometry, sphere, std,
} from '../shared'
import type { TextureSet } from '../textures'
import type { Rng } from '../rng'
import { pick, range } from '../rng'

export interface HouseRig {
  group: THREE.Group
  /** Mo'ri uchi — lokal koordinata (tutun manbai uchun) */
  smokeLocal: THREE.Vector3
}

const CANDY_COLORS = [0xe23b3b, 0xffffff, 0x3fae5a, 0xf2b134, 0x5aa2e2] as const
const ICING = std(0xfff6ea, { roughness: 0.55 })

function candyCane(height: number): THREE.Group {
  const g = new THREE.Group()
  const stick = new THREE.Mesh(cachedCylinderGeometry(0.045, 0.045, height, 8), ICING)
  stick.position.y = height / 2
  g.add(stick)
  const hook = new THREE.Mesh(cachedTorusGeometry(0.11, 0.045, 8, 14, Math.PI), ICING)
  hook.position.set(0.11, height, 0)
  g.add(hook)
  const red = std(0xd92b2b, { roughness: 0.4 })
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(cachedTorusGeometry(0.048, 0.016, 6, 12), red)
    ring.userData.noShadow = true
    ring.rotation.x = Math.PI / 2
    ring.position.y = 0.18 + i * (height * 0.22)
    g.add(ring)
  }
  return g
}

export function createGingerbreadHouse(
  w: number, h: number, d: number, wallColor: number,
  tex: TextureSet, rng: Rng,
): HouseRig {
  const group = new THREE.Group()
  const roofH = h * 0.52
  const wallMat = std(wallColor, { map: tex.cookie, bumpMap: tex.noiseBump, bumpScale: 0.4, roughness: 0.9 })
  const roofMat = std(0x7a4a2b, { map: tex.cookie, bumpMap: tex.noiseBump, bumpScale: 0.4, roughness: 0.92 })
  const snowMat = std(0xf4f8ff, { roughness: 0.95 })
  const frontZ = d / 2

  const walls = box(w, h, d, wallMat, 0, h / 2, 0)
  group.add(walls)

  // Tom + qor qopqog'i
  const roof = new THREE.Mesh(prismGeometry(w + 0.7, roofH, d + 0.7), roofMat)
  roof.position.y = h - 0.02
  group.add(roof)
  const snowRoof = new THREE.Mesh(prismGeometry(w + 0.78, roofH * 0.55, d + 0.78), snowMat)
  snowRoof.position.y = h + roofH * 0.42
  group.add(snowRoof)
  // Old gable (uchburchak devor)
  const gable = new THREE.Mesh(prismGeometry(w, roofH * 0.92, 0.14), wallMat)
  gable.position.set(0, h - 0.02, frontZ - 0.07)
  group.add(gable)

  // Glazur ustunlar (burchaklarda)
  for (const x of [-w / 2, w / 2]) {
    for (const z of [-d / 2, d / 2]) {
      const col = new THREE.Mesh(cachedCylinderGeometry(0.09, 0.09, h, 8), ICING)
      col.position.set(x, h / 2, z)
      group.add(col)
    }
  }
  // Glazur chiziq: tom etagi bo'ylab
  group.add(box(w + 0.2, 0.12, 0.1, ICING, 0, h + 0.02, frontZ + 0.3))

  // Konfet nuqtalari tom chetida (old tomonda)
  for (let i = 0; i < 9; i++) {
    const x = -w / 2 + (i / 8) * w
    const c = sphere(0.09, std(pick(rng, CANDY_COLORS), { roughness: 0.35 }), x, h + 0.1, frontZ + 0.42, 10, 8)
    c.userData.noShadow = true
    group.add(c)
  }

  // Eshik + osma + gulchambar
  const doorMat = std(0x6e3f22, { map: tex.cookie, roughness: 0.9 })
  const doorX = -w * 0.22
  group.add(box(0.72, 1.35, 0.08, doorMat, doorX, 0.68, frontZ + 0.05))
  group.add(box(0.84, 0.14, 0.12, ICING, doorX, 1.42, frontZ + 0.06))
  const knob = sphere(0.05, std(0xd9a83c, { metalness: 0.8, roughness: 0.3 }), doorX + 0.24, 0.72, frontZ + 0.12, 10, 8)
  knob.userData.noShadow = true
  group.add(knob)
  const wreath = new THREE.Mesh(cachedTorusGeometry(0.17, 0.055, 8, 18), std(0x2c6b3e, { roughness: 0.9 }))
  wreath.position.set(doorX, 1.05, frontZ + 0.12)
  group.add(wreath)
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2
    const dot = sphere(0.028, std(0xd92b2b, { roughness: 0.3, emissive: 0x7a0f0f, emissiveIntensity: 0.6 }),
      doorX + Math.cos(a) * 0.17, 1.05 + Math.sin(a) * 0.17, frontZ + 0.17, 8, 6)
    dot.userData.noShadow = true
    group.add(dot)
  }

  // Yonuvchi derazalar (old 2 + yon 1)
  const windowMat = std(0xffb45e, { emissive: 0xff8f2e, emissiveIntensity: 1.35, roughness: 0.3 })
  const frameMat = ICING
  const addWindow = (x: number, y: number, z: number, rotY: number) => {
    const win = new THREE.Group()
    win.add(box(0.56, 0.66, 0.06, frameMat, 0, 0, 0))
    win.add(box(0.44, 0.54, 0.08, windowMat, 0, 0, 0.01))
    win.add(box(0.05, 0.54, 0.09, frameMat, 0, 0, 0.02))
    win.add(box(0.44, 0.05, 0.09, frameMat, 0, 0, 0.02))
    win.add(box(0.68, 0.09, 0.16, snowMat, 0, 0.38, 0.03))
    for (const child of win.children) child.userData.noShadow = true
    win.position.set(x, y, z)
    win.rotation.y = rotY
    group.add(win)
  }
  addWindow(w * 0.24, 1.05, frontZ + 0.04, 0)
  addWindow(-w * 0.3, h * 0.62, frontZ + 0.04, 0)
  addWindow(w / 2 + 0.04, 1.05, 0, Math.PI / 2)

  const light = new THREE.PointLight(0xffb45e, 5, 8.5, 1.8)
  light.position.set(0, 1.3, frontZ + 0.7)
  light.userData.qualityLight = 'detail'
  group.add(light)

  // Mo'ri + qor qopqoq
  const chimneyX = w * 0.26
  const chimney = box(0.42, 1.0, 0.42, roofMat, chimneyX, h + roofH * 0.55, -d * 0.08)
  group.add(chimney)
  group.add(box(0.56, 0.14, 0.56, snowMat, chimneyX, h + roofH * 0.55 + 0.55, -d * 0.08))
  const smokeLocal = new THREE.Vector3(chimneyX, h + roofH * 0.55 + 0.66, -d * 0.08)

  // Eshik yonida konfet tayoqlar
  for (const dx of [-0.55, 0.55]) {
    const cane = candyCane(range(rng, 0.75, 1.05))
    cane.position.set(doorX + dx, 0, frontZ + 0.35)
    cane.rotation.z = dx > 0 ? -0.12 : 0.12
    group.add(cane)
  }

  // Tagida qor uyumlari
  for (let i = 0; i < 5; i++) {
    const pile = sphere(range(rng, 0.3, 0.55), snowMat, range(rng, -w / 2, w / 2), 0.02, frontZ + range(rng, 0.25, 0.7), 12, 8)
    pile.scale.y = 0.45
    group.add(pile)
  }

  group.add(createContactShadow(Math.max(w, d) * 0.78, 0.5, tex.contactShadow))
  mergeStaticGroup(group)
  return { group, smokeLocal }
}
