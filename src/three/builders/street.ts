import * as THREE from 'three'
import {
  box, cachedCylinderGeometry, cachedOctahedronGeometry, cachedPlaneGeometry, cachedSphereGeometry,
  createContactShadow, mergeStaticGroup, prismGeometry, sphere, std, tubeBetween,
} from '../shared'
import { COAL, GOLD, IRON, SNOW_MAT, WOOD, WOOD_DARK, bulb } from '../materials'
import type { TextureSet } from '../textures'
import { pick, range, type Rng } from '../rng'
import { createGift } from './gift'

export interface StringSpan {
  x1: number
  z1: number
  x2: number
  z2: number
  /** Osilish balandligi (standart — chiroq qalpoqi tagi) */
  y?: number
}

/** Ikki chiroq ustuni orasidagi cho'kma string-garland: rang bo'yicha 4 ta InstancedMesh, to'siqsiz (balandda). */
export function createStreetStringLights(spans: readonly StringSpan[]): THREE.Group {
  const g = new THREE.Group()
  const mats = [bulb(0xe02323), bulb(0xf2b134), bulb(0x3fae5a), bulb(0x5aa2e2)]
  const bulbGeo = cachedSphereGeometry(0.07, 8, 6)
  const perColor: THREE.Matrix4[][] = [[], [], [], []]
  const dummy = new THREE.Object3D()
  for (const s of spans) {
    const len = Math.hypot(s.x2 - s.x1, s.z2 - s.z1)
    const sag = THREE.MathUtils.clamp(len * 0.08, 0.35, 1.15)
    const y = s.y ?? 3.38
    const n = Math.max(2, Math.round(len / 0.6))
    for (let i = 0; i <= n; i++) {
      const f = i / n
      dummy.position.set(
        THREE.MathUtils.lerp(s.x1, s.x2, f),
        y - Math.sin(f * Math.PI) * sag,
        THREE.MathUtils.lerp(s.z1, s.z2, f),
      )
      dummy.updateMatrix()
      perColor[i % 4]!.push(dummy.matrix.clone())
    }
  }
  perColor.forEach((matrices, ci) => {
    if (!matrices.length) return
    const inst = new THREE.InstancedMesh(bulbGeo, mats[ci]!, matrices.length)
    matrices.forEach((m, i) => inst.setMatrixAt(i, m))
    inst.instanceMatrix.needsUpdate = true
    inst.userData.noShadow = true
    g.add(inst)
  })
  return g
}
// ---------- Qish yarmarkasi chodiri (old tomoni +Z) ----------
export function createMarketStall(color: number, tex: TextureSet, rng: Rng): THREE.Group {
  const g = new THREE.Group()
  const roofMat = std(color, { roughness: 0.8 })
  g.add(box(2.4, 0.95, 1.0, WOOD, 0, 0.48, 0.25))
  g.add(box(2.55, 0.08, 1.15, WOOD_DARK, 0, 0.99, 0.25))
  for (const sx of [-1.1, 1.1]) {
    for (const sz of [-0.45, 0.85]) {
      const post = new THREE.Mesh(cachedCylinderGeometry(0.05, 0.05, 2.3, 8), WOOD_DARK)
      post.position.set(sx, 1.15, sz)
      g.add(post)
    }
  }
  const roof = new THREE.Mesh(prismGeometry(2.9, 0.95, 2.0), roofMat)
  roof.position.set(0, 2.25, 0.2)
  g.add(roof)
  const snowRoof = new THREE.Mesh(prismGeometry(2.95, 0.5, 2.05), SNOW_MAT)
  snowRoof.position.set(0, 2.72, 0.2)
  g.add(snowRoof)
  // Peshtaxta ustida sovg'alar va qutilar
  const giftColors = [0xc22e2e, 0x2c6b9e, 0x3fae5a, 0xf2b134] as const
  for (let i = 0; i < 3; i++) {
    const gift = createGift(pick(rng, giftColors), 0xf2ede2, range(rng, 0.26, 0.36), tex)
    gift.position.set(-0.75 + i * 0.72, 1.03, 0.35)
    gift.rotation.y = range(rng, -0.4, 0.4)
    g.add(gift)
  }
  g.add(box(0.4, 0.3, 0.4, WOOD_DARK, 1.45, 0.15, 0.7))
  g.add(box(0.34, 0.26, 0.34, WOOD, 1.28, 0.43, 0.62))
  // Oldinda osilgan girlanda
  const bulbMats = [bulb(0xe02323), bulb(0xf2b134), bulb(0x3fae5a)]
  for (let i = 0; i < 9; i++) {
    const f = i / 8
    const b = sphere(0.055, bulbMats[i % 3]!, -1.15 + f * 2.3, 2.18 - Math.sin(f * Math.PI) * 0.22, 0.95, 8, 6)
    b.userData.noShadow = true
    g.add(b)
  }
  g.add(createContactShadow(1.9, 0.5, tex.contactShadow))
  mergeStaticGroup(g)
  return g
}
// ---------- Yo'l ustidagi girlanda arkasi (local X bo'ylab; joylashda 90° buriladi) ----------
export function createGarlandArch(tex: TextureSet): THREE.Group {
  const g = new THREE.Group()
  const postMat = IRON
  const gold = GOLD
  for (const s of [-1, 1]) {
    const post = new THREE.Mesh(cachedCylinderGeometry(0.09, 0.12, 4.1, 12), postMat)
    post.position.set(s * 2.8, 2.05, 0)
    g.add(post)
    g.add(sphere(0.16, gold, s * 2.8, 4.22, 0, 12, 10))
    const cap = sphere(0.2, SNOW_MAT, s * 2.8, 4.32, 0, 12, 8)
    cap.scale.y = 0.5
    g.add(cap)
    const shadow = createContactShadow(0.5, 0.5, tex.contactShadow)
    shadow.position.set(s * 2.8, 0.015, 0)
    g.add(shadow)
  }
  g.add(tubeBetween(new THREE.Vector3(-2.8, 4.05, 0), new THREE.Vector3(2.8, 4.05, 0), 0.05, postMat))
  const bulbMats = [bulb(0xe02323, 2.8), bulb(0xf2b134, 2.8), bulb(0x3fae5a, 2.8), bulb(0x5aa2e2, 2.8)]
  const bulbGeo = cachedSphereGeometry(0.085, 8, 6)
  // Ikki cho'kma girlanda
  for (const [sag, y0] of [[0.62, 4.0], [0.95, 3.95]] as const) {
    for (let i = 0; i <= 14; i++) {
      const f = i / 14
      const m = new THREE.Mesh(bulbGeo, bulbMats[i % 4]!)
      m.position.set(-2.8 + f * 5.6, y0 - Math.sin(f * Math.PI) * sag, 0)
      m.userData.noShadow = true
      g.add(m)
    }
  }
  const star = new THREE.Mesh(cachedOctahedronGeometry(0.24), bulb(0xf2b134, 3.2))
  star.scale.set(1, 1.4, 0.5)
  star.position.set(0, 4.32, 0)
  star.userData.noShadow = true
  g.add(star)
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex.snowSprite, color: 0xffd9a0, transparent: true, opacity: 0.5,
    depthWrite: false, blending: THREE.AdditiveBlending,
  }))
  halo.position.set(0, 4.32, 0)
  halo.scale.setScalar(1.7)
  halo.userData.noShadow = true
  g.add(halo)
  mergeStaticGroup(g)
  return g
}

// ---------- Pochta qutisi (Santa xati uchun bezak) ----------
export function createMailbox(tex: TextureSet): THREE.Group {
  const g = new THREE.Group()
  const red = std(0xb51f24, { roughness: 0.5, metalness: 0.25 })
  const post = new THREE.Mesh(cachedCylinderGeometry(0.06, 0.08, 1.0, 10), WOOD_DARK)
  post.position.y = 0.5
  g.add(post)
  g.add(box(0.62, 0.42, 0.78, red, 0, 1.18, 0))
  const top = new THREE.Mesh(cachedCylinderGeometry(0.31, 0.31, 0.78, 16), red)
  top.rotation.x = Math.PI / 2
  top.position.y = 1.39
  g.add(top)
  g.add(box(0.4, 0.06, 0.04, COAL, 0, 1.28, 0.4))
  const flag = box(0.04, 0.34, 0.16, std(0xf2b134, { roughness: 0.5 }), 0.36, 1.42, 0.18)
  g.add(flag)
  const snowTop = box(0.66, 0.09, 0.82, SNOW_MAT, 0, 1.68, 0)
  g.add(snowTop)
  g.add(createContactShadow(0.6, 0.5, tex.contactShadow))
  mergeStaticGroup(g)
  return g
}

// ---------- Skameyka (old tomoni +Z) ----------
export function createBench(tex: TextureSet): THREE.Group {
  const g = new THREE.Group()
  const iron = IRON
  g.add(box(1.9, 0.09, 0.52, WOOD, 0, 0.52, 0))
  g.add(box(1.9, 0.07, 0.5, SNOW_MAT, 0, 0.6, 0))
  for (const y of [0.85, 1.12]) g.add(box(1.9, 0.16, 0.06, WOOD, 0, y, -0.28))
  for (const s of [-0.8, 0.8]) {
    g.add(box(0.08, 0.52, 0.45, iron, s, 0.26, 0))
    g.add(box(0.08, 0.75, 0.08, iron, s, 0.85, -0.28))
  }
  g.add(createContactShadow(1.3, 0.45, tex.contactShadow))
  mergeStaticGroup(g)
  return g
}

// ---------- Panjara (X bo'ylab) ----------
export function createFence(length: number): THREE.Group {
  const g = new THREE.Group()
  const n = Math.max(2, Math.round(length / 1.5))
  for (let i = 0; i <= n; i++) {
    const x = -length / 2 + (i / n) * length
    g.add(box(0.12, 0.95, 0.12, WOOD, x, 0.48, 0))
    const cap = sphere(0.1, SNOW_MAT, x, 0.98, 0, 8, 6)
    cap.scale.y = 0.55
    g.add(cap)
  }
  g.add(box(length, 0.09, 0.05, WOOD_DARK, 0, 0.72, 0.06))
  g.add(box(length, 0.09, 0.05, WOOD_DARK, 0, 0.38, 0.06))
  g.add(box(length, 0.06, 0.14, SNOW_MAT, 0, 0.79, 0.06))
  mergeStaticGroup(g)
  return g
}
// ---------- Svetafor (chiroqlari ikki tomonga ham ko'rinadi) ----------
export interface TrafficLightRig {
  group: THREE.Group
  red: THREE.MeshStandardMaterial
  yellow: THREE.MeshStandardMaterial
  green: THREE.MeshStandardMaterial
  phase: number
}

function lampMat(color: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0x222222, emissive: color, emissiveIntensity: 0.12, roughness: 0.4,
  })
}

export function createTrafficLight(phase: number): TrafficLightRig {
  const group = new THREE.Group()
  const poleMat = IRON
  const base = new THREE.Mesh(cachedCylinderGeometry(0.16, 0.22, 0.4, 12), poleMat)
  base.position.y = 0.2
  group.add(base)
  const pole = new THREE.Mesh(cachedCylinderGeometry(0.06, 0.08, 3.6, 10), poleMat)
  pole.position.y = 1.9
  group.add(pole)
  group.add(box(0.36, 1.0, 0.3, std(0x14161a, { roughness: 0.6 }), 0, 3.3, 0))
  const mats = { red: lampMat(0xff2a1e), yellow: lampMat(0xffb81e), green: lampMat(0x2ee66b) }
  const lampGeom = cachedSphereGeometry(0.11, 12, 10)
  const ys = [3.62, 3.3, 2.98] as const
  const keys = ['red', 'yellow', 'green'] as const
  keys.forEach((k, i) => {
    for (const s of [-1, 1]) {
      const lamp = new THREE.Mesh(lampGeom, mats[k])
      lamp.position.set(0, ys[i]!, s * 0.17)
      lamp.userData.noShadow = true
      group.add(lamp)
    }
  })
  return { group, ...mats, phase }
}

// ---------- "To'xtash" belgisi ----------
export function createStopSign(): THREE.Group {
  const group = new THREE.Group()
  const poleMat = std(0x8a939e, { metalness: 0.7, roughness: 0.4 })
  const pole = new THREE.Mesh(cachedCylinderGeometry(0.045, 0.055, 2.5, 8), poleMat)
  pole.position.y = 1.25
  group.add(pole)
  const sign = new THREE.Mesh(
    cachedCylinderGeometry(0.44, 0.44, 0.06, 8),
    std(0xc22222, { roughness: 0.45 }),
  )
  sign.rotation.x = Math.PI / 2
  sign.rotation.z = Math.PI / 8
  sign.position.y = 2.35
  group.add(sign)
  const inner = new THREE.Mesh(
    cachedCylinderGeometry(0.31, 0.31, 0.075, 8),
    std(0xf6f1e7, { roughness: 0.5 }),
  )
  inner.rotation.x = Math.PI / 2
  inner.rotation.z = Math.PI / 8
  inner.position.y = 2.35
  group.add(inner)
  return group
}
function makeLabelTexture(text: string, bg = '#146b3a'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 176
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'
  ctx.lineWidth = 10
  ctx.strokeRect(14, 14, canvas.width - 28, canvas.height - 28)
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 96px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 6)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
// ---------- Kirish arkasi + belgi ustuni ----------
export function createEntranceArch(): THREE.Group {
  const group = new THREE.Group()
  const stone = std(0x8a939e, { roughness: 0.85 })
  for (const s of [-1, 1]) {
    group.add(box(0.75, 5.2, 0.75, stone, s * 3.5, 2.6, 0))
    group.add(box(1.0, 0.35, 1.0, SNOW_MAT, s * 3.5, 5.35, 0))
    group.add(sphere(0.22, GOLD, s * 3.5, 5.75, 0, 12, 10))
  }
  group.add(box(8.4, 0.55, 0.55, WOOD_DARK, 0, 5.05, 0))
  const signTex = makeLabelTexture('YANGI YIL', '#b51f24')
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6 })
  for (const s of [-1, 1]) {
    const sign = new THREE.Mesh(cachedPlaneGeometry(6.4, 1.1), signMat)
    sign.position.set(0, 4.35, s * 0.3)
    if (s < 0) sign.rotation.y = Math.PI
    sign.userData.noShadow = true
    group.add(sign)
  }
  const bulbMats = [bulb(0xe02323), bulb(0xf2b134), bulb(0x3fae5a)]
  for (let i = 0; i < 14; i++) {
    const f = i / 13
    const b = sphere(0.075, bulbMats[i % 3]!, -3.4 + f * 6.8, 3.72 - Math.sin(f * Math.PI) * 0.3, 0.32, 8, 6)
    b.userData.noShadow = true
    group.add(b)
  }
  return group
}

export function createSignpost(texts: readonly [string, string, string]): THREE.Group {
  const group = new THREE.Group()
  const pole = new THREE.Mesh(cachedCylinderGeometry(0.07, 0.1, 3.1, 10), WOOD_DARK)
  pole.position.y = 1.55
  group.add(pole)
  group.add(sphere(0.13, GOLD, 0, 3.2, 0, 10, 8))
  const dirs = [0.5, Math.PI - 0.5, 0.5] as const
  texts.forEach((text, i) => {
    const board = new THREE.Group()
    board.position.y = 2.75 - i * 0.48
    board.rotation.y = dirs[i]!
    board.add(box(2.0, 0.4, 0.06, WOOD, 0.55, 0, 0))
    const label = new THREE.Mesh(
      cachedPlaneGeometry(1.85, 0.34),
      new THREE.MeshStandardMaterial({ map: makeLabelTexture(text, i === 1 ? '#b51f24' : '#146b3a'), roughness: 0.7 }),
    )
    label.position.set(0.55, 0, 0.04)
    label.userData.noShadow = true
    board.add(label)
    group.add(board)
  })
  return group
}
