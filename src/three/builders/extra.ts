import * as THREE from 'three'
import { box, createContactShadow, createLightCone, mergeStaticGroup, prismGeometry, sphere, std, tubeBetween } from '../shared'
import { createGift } from './gift'
import { createReindeer, type ReindeerRig } from './reindeer'
import type { CharacterRig } from './character'
import type { TextureSet } from '../textures'
import { pick, range, type Rng } from '../rng'

const SNOW_MAT = std(0xf4f8ff, { roughness: 0.95 })
const COAL = std(0x1c1e24, { roughness: 0.6 })
const CARROT = std(0xe8730c, { roughness: 0.7 })
const WOOD = std(0x7a5230, { roughness: 0.9 })
const WOOD_DARK = std(0x54371f, { roughness: 0.9 })

function bulb(color: number, intensity = 2.2): THREE.MeshStandardMaterial {
  return std(color, { emissive: color, emissiveIntensity: intensity, roughness: 0.35 })
}

// Garland lampochkalari rang bo'yicha bitta (keshdan kelgan) materialda — ularni miltillatish
// barcha arkalarda/yarmarka/karusel/g'ildirakda bir vaqtning o'zida, qo'shimcha draw-call siz ishlaydi.
const garlandMats = ([0xe02323, 0xf2b134, 0x3fae5a, 0x5aa2e2, 0xe8730c, 0xe260b0] as const)
  .map((c) => bulb(c))

export function updateGarlandGlow(t: number): void {
  for (let i = 0; i < garlandMats.length; i++) {
    garlandMats[i]!.emissiveIntensity = 2.0 + Math.sin(t * 2.6 + i * 1.7) * 0.8
  }
}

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
  const bulbGeo = new THREE.SphereGeometry(0.07, 8, 6)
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

// ---------- Qor odam (tayyor haykal) ----------
export function createSnowman(tex: TextureSet, hatColor: number): THREE.Group {
  const g = new THREE.Group()
  const bottom = sphere(0.55, SNOW_MAT, 0, 0.46, 0, 20, 14)
  bottom.scale.y = 0.85
  const mid = sphere(0.42, SNOW_MAT, 0, 1.18, 0, 18, 12)
  const head = sphere(0.3, SNOW_MAT, 0, 1.72, 0, 18, 12)
  g.add(bottom, mid, head)
  for (const s of [-1, 1]) g.add(sphere(0.045, COAL, s * 0.1, 1.8, 0.26, 10, 8))
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.3, 10), CARROT)
  nose.rotation.x = Math.PI / 2
  nose.position.set(0, 1.7, 0.4)
  g.add(nose)
  for (let i = 0; i < 5; i++) {
    const a = -0.5 + i * 0.25
    g.add(sphere(0.025, COAL, Math.sin(a) * 0.17, 1.6 - Math.abs(a) * 0.06, 0.24, 8, 6))
  }
  for (const y of [1.3, 1.12]) g.add(sphere(0.04, COAL, 0, y, 0.4, 10, 8))
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.07, 8, 20), std(0xc22e2e, { roughness: 0.85 }))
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
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 18), hatMat)
  brim.position.y = 1.96
  brim.rotation.z = 0.1
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.3, 16), hatMat)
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
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.34, 10), CARROT)
  nose.rotation.x = Math.PI / 2
  nose.position.set(0, 2.02, 0.46)
  g.add(nose)
  for (let i = 0; i < 5; i++) {
    const a = -0.5 + i * 0.25
    g.add(sphere(0.028, COAL, Math.sin(a) * 0.19, 1.93 - Math.abs(a) * 0.07, 0.26, 8, 6))
  }
  for (const y of [1.5, 1.3]) g.add(sphere(0.045, COAL, 0, y, 0.4, 10, 8))
  const scarfMat = std(0x2c6b3e, { roughness: 0.85 })
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.08, 8, 20), scarfMat)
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
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.045, 18), hatMat)
  brim.position.y = 2.28
  brim.rotation.z = -0.08
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.34, 16), hatMat)
  top.position.set(-0.02, 2.46, 0)
  top.rotation.z = -0.08
  g.add(brim, top, sphere(0.08, SNOW_MAT, -0.04, 2.64, 0, 10, 8))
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
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.3, 8), WOOD_DARK)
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

// ---------- Muz maydoni (katok): real o'yin maydoni — bortlar, darvozalar, yorug'lik ----------
export function createIceRink(radius: number, tex: TextureSet, rng: Rng): THREE.Group {
  const g = new THREE.Group()
  const ice = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.09, 48),
    std(0xa8d4e8, { roughness: 0.16, metalness: 0.08, emissive: 0x14303e, emissiveIntensity: 0.5 }),
  )
  ice.position.y = 0.045
  ice.userData.receiveOnly = true
  g.add(ice)
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.13, 10, 56), SNOW_MAT)
  rim.rotation.x = Math.PI / 2
  rim.position.y = 0.08
  rim.userData.noShadow = true
  g.add(rim)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + range(rng, -0.08, 0.08)
    const pile = sphere(range(rng, 0.35, 0.65), SNOW_MAT, Math.cos(a) * (radius + 0.3), 0.03, Math.sin(a) * (radius + 0.3), 12, 8)
    pile.scale.y = 0.45
    pile.userData.noShadow = true
    g.add(pile)
  }
  // Muz ustidagi konuscha bezaklar
  const coneMat = std(0xe8730c, { roughness: 0.6 })
  for (const [x, z] of [[-3.6, 1.8], [2.7, -3], [0.6, 3.9], [-1.5, -4.2]] as const) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 12), coneMat)
    cone.position.set(x, 0.36, z)
    cone.userData.noShadow = true
    g.add(cone)
  }

  // Bortlar (janubda kirish joyi qoldirilgan: theta 0 = +Z)
  const GAP = 0.7
  const boards = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.55, 56, 1, true, GAP / 2, Math.PI * 2 - GAP),
    std(0xf2f6fc, { roughness: 0.55, side: THREE.DoubleSide }),
  )
  boards.position.y = 0.36
  boards.userData.noShadow = true
  g.add(boards)
  const kick = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.05, 8, 56), std(0xf2b134, { roughness: 0.6 }))
  kick.rotation.x = Math.PI / 2
  kick.position.y = 0.15
  kick.userData.noShadow = true
  g.add(kick)
  const railGeom = new THREE.TorusGeometry(radius, 0.045, 8, 56, Math.PI * 2 - GAP)
  railGeom.rotateZ(Math.PI / 2 + GAP / 2)
  const rail = new THREE.Mesh(railGeom, std(0xc22227, { roughness: 0.5 }))
  rail.rotation.x = Math.PI / 2
  rail.position.y = 0.65
  rail.userData.noShadow = true
  g.add(rail)

  // Muz chiziqlari: markaziy doira + ikkita ko'k chiziq
  const faceoff = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.05, 8, 36), std(0xc22227, { roughness: 0.5 }))
  faceoff.rotation.x = Math.PI / 2
  faceoff.position.y = 0.1
  faceoff.userData.noShadow = true
  g.add(faceoff)
  const centerDot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 16), std(0x2c5f9e, { roughness: 0.5 }))
  centerDot.position.y = 0.1
  centerDot.userData.receiveOnly = true
  g.add(centerDot)
  for (const s of [-1, 1]) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.84, 0.02, 0.35), std(0x2c5f9e, { roughness: 0.5 }))
    line.position.set(0, 0.1, s * radius * 0.45)
    line.userData.receiveOnly = true
    g.add(line)
  }

  // Darvozalar (sharq/g'arb chetlarida)
  const goalRed = std(0xc22227, { roughness: 0.45 })
  const netMat = new THREE.MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0.28, depthWrite: false,
  })
  for (const s of [-1, 1]) {
    const goal = new THREE.Group()
    goal.position.set(s * (radius - 0.9), 0.09, 0)
    for (const gz of [-0.75, 0.75]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.15, 10), goalRed)
      post.position.set(0, 0.57, gz)
      goal.add(post)
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 10), goalRed)
    bar.rotation.x = Math.PI / 2
    bar.position.y = 1.15
    goal.add(bar)
    const net = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.1, 1.5), netMat)
    net.position.set(s * 0.3, 0.57, 0)
    net.userData.noShadow = true
    goal.add(net)
    g.add(goal)
  }

  // Yorug'lik minoralari (ikki burchakda)
  const towerMat = std(0x232830, { roughness: 0.6, metalness: 0.5 })
  const lampGlow = std(0xfff2c0, { emissive: 0xffe9a8, emissiveIntensity: 2.6, roughness: 0.3 })
  for (const [tx, tz] of [[-(radius + 2), -(radius + 2)], [radius + 2, radius + 2]] as const) {
    const tower = new THREE.Group()
    tower.position.set(tx, 0, tz)
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 7, 10), towerMat)
    pole.position.y = 3.5
    tower.add(pole)
    const head = new THREE.Group()
    head.position.y = 7.1
    head.add(box(1.5, 0.55, 0.25, towerMat, 0, 0, 0))
    for (let i = 0; i < 4; i++) {
      const bulbM = sphere(0.11, lampGlow, -0.5 + i * 0.33, 0, 0.16, 10, 8)
      bulbM.userData.noShadow = true
      head.add(bulbM)
    }
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex.snowSprite, color: 0xffe9a8, transparent: true, opacity: 0.35,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }))
    halo.scale.setScalar(2.4)
    halo.position.set(0, 0, 0.2)
    head.add(halo)
    tower.add(head)
    g.add(tower)
    head.lookAt(new THREE.Vector3(tx * 0.2, 0, tz * 0.2))
  }

  // Kirishdagi belgi (qor parcha-i bilan)
  const sign = new THREE.Group()
  sign.position.set(0, 0, radius + 1.6)
  for (const s of [-1, 1]) sign.add(box(0.09, 1.9, 0.09, WOOD_DARK, s * 1.5, 0.95, 0))
  sign.add(box(3.4, 0.95, 0.1, std(0x146b73, { roughness: 0.6 }), 0, 1.65, 0))
  const flakeMat = std(0xffffff, { roughness: 0.4, emissive: 0xbfd9e8, emissiveIntensity: 0.4 })
  for (const rz of [0, Math.PI / 3, -Math.PI / 3]) {
    const spoke = box(0.85, 0.09, 0.04, flakeMat, 0, 1.65, 0.08)
    spoke.rotation.z = rz
    spoke.userData.noShadow = true
    sign.add(spoke)
  }
  sign.add(sphere(0.09, flakeMat, 0, 1.65, 0.08, 10, 8))
  g.add(sign)
  return g
}

// ---------- Karusel ----------
export interface CarouselHorse {
  group: THREE.Group
  baseY: number
  phase: number
}
export interface CarouselRig {
  group: THREE.Group
  spinner: THREE.Group
  horses: CarouselHorse[]
}

export function createCarousel(tex: TextureSet): CarouselRig {
  const group = new THREE.Group()
  const red = std(0xb51f24, { roughness: 0.6 })
  const gold = std(0xd9a83c, { metalness: 0.8, roughness: 0.3 })
  const cream = std(0xf6ead2, { roughness: 0.7 })

  const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.7, 0.22, 32), std(0x5a4230, { roughness: 0.9 }))
  baseDisc.position.y = 0.11
  group.add(baseDisc)
  group.add(createContactShadow(4.1, 0.5, tex.contactShadow))

  const spinner = new THREE.Group()
  group.add(spinner)
  const platform = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.15, 0.16, 32), red)
  platform.position.y = 0.3
  spinner.add(platform)
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 2.7, 16), gold)
  column.position.y = 1.65
  spinner.add(column)
  spinner.add(box(0.9, 0.5, 0.9, cream, 0, 1.5, 0))

  const roofGroup = new THREE.Group()
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.7, 1.5, 24), red)
  roof.position.y = 3.45
  roofGroup.add(roof)
  const roofSnow = new THREE.Mesh(new THREE.ConeGeometry(2.2, 0.85, 24), SNOW_MAT)
  roofSnow.position.y = 3.95
  roofGroup.add(roofSnow)
  const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), gold)
  crown.scale.set(1, 1.5, 1)
  crown.position.y = 4.45
  roofGroup.add(crown)
  spinner.add(roofGroup)

  // Tom chetida lampochkalar
  const bulbMats = [bulb(0xf2b134), bulb(0xe8730c)]
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    const b = sphere(0.07, bulbMats[i % 2]!, Math.cos(a) * 3.55, 2.78, Math.sin(a) * 3.55, 8, 6)
    b.userData.noShadow = true
    spinner.add(b)
  }

  const horses: CarouselHorse[] = []
  const horseColors = [0xf6ead2, 0xd9b48a, 0xb08a5f, 0xf6ead2, 0x8a6a4a, 0xe8d8c8] as const
  const saddleColors = [0xc22e2e, 0x2c6b9e, 0x3fae5a, 0xf2b134, 0x7a4fd0, 0xe260b0] as const
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    const x = Math.cos(a) * 2.3
    const z = Math.sin(a) * 2.3
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.5, 8), gold)
    pole.position.set(x, 1.6, z)
    spinner.add(pole)

    const horse = new THREE.Group()
    horse.position.set(x, 1.05, z)
    horse.rotation.y = -a - Math.PI / 2
    const coat = std(horseColors[i]!, { roughness: 0.85 })
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.5, 4, 10), coat)
    body.rotation.z = Math.PI / 2
    horse.add(body)
    const neck = box(0.34, 0.42, 0.2, coat, 0.38, 0.22, 0)
    neck.rotation.z = -0.6
    horse.add(neck)
    horse.add(box(0.34, 0.17, 0.17, coat, 0.58, 0.38, 0))
    horse.add(box(0.1, 0.26, 0.2, std(0x5a4230, { roughness: 0.9 }), 0.28, 0.34, 0))
    horse.add(box(0.3, 0.09, 0.34, std(saddleColors[i]!, { roughness: 0.7 }), -0.03, 0.22, 0))
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.3, 4, 8), std(0x5a4230, { roughness: 0.9 }))
    tail.position.set(-0.5, 0.08, 0)
    tail.rotation.z = 0.7
    horse.add(tail)
    for (const [lx, lz, rz] of [[0.3, 0.11, -0.5], [0.3, -0.11, -0.2], [-0.3, 0.11, 0.4], [-0.3, -0.11, 0.65]] as const) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.5, 8), coat)
      leg.position.set(lx, -0.32, lz)
      leg.rotation.z = rz
      horse.add(leg)
    }
    mergeStaticGroup(horse)
    spinner.add(horse)
    horses.push({ group: horse, baseY: 1.05, phase: (i / 6) * Math.PI * 2 })
  }

  const light = new THREE.PointLight(0xffd27a, 8, 11, 1.8)
  light.position.y = 2.5
  light.userData.qualityLight = 'detail'
  group.add(light)
  return { group, spinner, horses }
}

// ---------- Yo'l ustidagi girlanda arkasi (local X bo'ylab; joylashda 90° buriladi) ----------
export function createGarlandArch(tex: TextureSet): THREE.Group {
  const g = new THREE.Group()
  const postMat = std(0x232830, { roughness: 0.6, metalness: 0.5 })
  const gold = std(0xd9a83c, { metalness: 0.8, roughness: 0.3 })
  for (const s of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 4.1, 12), postMat)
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
  const bulbMats = [bulb(0xe02323), bulb(0xf2b134), bulb(0x3fae5a), bulb(0x5aa2e2)]
  const bulbGeo = new THREE.SphereGeometry(0.075, 8, 6)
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
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), bulb(0xf2b134, 2.6))
  star.scale.set(1, 1.4, 0.5)
  star.position.set(0, 4.32, 0)
  star.userData.noShadow = true
  g.add(star)
  mergeStaticGroup(g)
  return g
}

// ---------- Pochta qutisi (Santa xati uchun bezak) ----------
export function createMailbox(tex: TextureSet): THREE.Group {
  const g = new THREE.Group()
  const red = std(0xb51f24, { roughness: 0.5, metalness: 0.25 })
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.0, 10), WOOD_DARK)
  post.position.y = 0.5
  g.add(post)
  g.add(box(0.62, 0.42, 0.78, red, 0, 1.18, 0))
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.78, 16), red)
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
  const iron = std(0x232830, { roughness: 0.6, metalness: 0.5 })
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
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.55, 4, 12), coat)
  body.rotation.z = Math.PI / 2
  body.position.y = 0.58
  group.add(body)
  const chest = sphere(0.2, cream, 0.32, 0.52, 0, 12, 10)
  group.add(chest)
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.04, 8, 16), std(0xc22e2e, { roughness: 0.6 }))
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
  group.add(head)

  const legs: THREE.Group[] = []
  for (const [lx, lz] of [[0.34, 0.14], [0.34, -0.14], [-0.34, 0.14], [-0.34, -0.14]] as const) {
    const pivot = new THREE.Group()
    pivot.position.set(lx, 0.5, lz)
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.46, 8), coat)
    leg.position.y = -0.22
    pivot.add(leg)
    pivot.add(box(0.13, 0.07, 0.09, cream, 0.03, -0.45, 0))
    group.add(pivot)
    legs.push(pivot)
  }
  const tail = new THREE.Group()
  tail.position.set(-0.52, 0.72, 0)
  const tailMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.3, 4, 8), cream)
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

// ---------- Eshik oldidagi pechenye tarelkasi (do'mpan ustida) ----------
export interface CookiePlateRig {
  group: THREE.Group
  cookie: THREE.Group
}

function cookieMesh(r: number): THREE.Group {
  const g = new THREE.Group()
  const c = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, r * 0.32, 18),
    std(0x9a6a42, { roughness: 0.85 }),
  )
  g.add(c)
  const chip = std(0x3a2418, { roughness: 0.7 })
  for (const [x, z] of [[0.35, 0.2], [-0.3, 0.35], [0.1, -0.4], [-0.45, -0.15], [0.5, -0.3]] as const) {
    const s = sphere(r * 0.16, chip, x * r, r * 0.18, z * r, 8, 6)
    s.userData.noShadow = true
    g.add(s)
  }
  return g
}

export function createCookiePlate(): CookiePlateRig {
  const group = new THREE.Group()
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.55, 14), WOOD)
  stump.position.y = 0.275
  group.add(stump)
  const stumpSnow = sphere(0.32, SNOW_MAT, 0, 0.55, 0, 14, 8)
  stumpSnow.scale.y = 0.25
  group.add(stumpSnow)
  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.27, 0.19, 0.045, 20),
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
  const poleMat = std(0x232830, { roughness: 0.6, metalness: 0.5 })
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.4, 12), poleMat)
  base.position.y = 0.2
  group.add(base)
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.6, 10), poleMat)
  pole.position.y = 1.9
  group.add(pole)
  group.add(box(0.36, 1.0, 0.3, std(0x14161a, { roughness: 0.6 }), 0, 3.3, 0))
  const mats = { red: lampMat(0xff2a1e), yellow: lampMat(0xffb81e), green: lampMat(0x2ee66b) }
  const lampGeom = new THREE.SphereGeometry(0.11, 12, 10)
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
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.5, 8), poleMat)
  pole.position.y = 1.25
  group.add(pole)
  const sign = new THREE.Mesh(
    new THREE.CylinderGeometry(0.44, 0.44, 0.06, 8),
    std(0xc22222, { roughness: 0.45 }),
  )
  sign.rotation.x = Math.PI / 2
  sign.rotation.z = Math.PI / 8
  sign.position.y = 2.35
  group.add(sign)
  const inner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.31, 0.31, 0.075, 8),
    std(0xf6f1e7, { roughness: 0.5 }),
  )
  inner.rotation.x = Math.PI / 2
  inner.rotation.z = Math.PI / 8
  inner.position.y = 2.35
  group.add(inner)
  return group
}

// ---------- Yashil elf (Qorbobo shapkasida, old tomoni +Z) ----------
export function createElf(tex: TextureSet, tunicColor: number, scarfColor: number): CharacterRig {
  const group = new THREE.Group()
  const body = new THREE.Group()
  group.add(body)

  const tunic = std(tunicColor, { roughness: 0.8, bumpMap: tex.noiseBump, bumpScale: 0.2 })
  const tunicDark = std(0x1e5631, { roughness: 0.85 })
  const skin = std(0xf8d9bd, { roughness: 0.65 })
  const white = std(0xf6f1e7, { roughness: 0.9 })
  const black = std(0x1c1e24, { roughness: 0.7 })
  const gold = std(0xd9a83c, { metalness: 0.8, roughness: 0.3 })
  const red = std(0xc22227, { roughness: 0.75 })

  // Oyoqlar + bukilgan uchli etikchalar
  const makeLeg = (side: 1 | -1): THREE.Group => {
    const pivot = new THREE.Group()
    pivot.position.set(side * 0.15, 0.62, 0)
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.34, 4, 10), tunicDark)
    leg.position.y = -0.24
    pivot.add(leg)
    pivot.add(box(0.18, 0.09, 0.3, red, 0, -0.5, 0.05))
    const toe = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 8), red)
    toe.rotation.x = Math.PI / 2.4
    toe.position.set(0, -0.48, 0.26)
    pivot.add(toe)
    body.add(pivot)
    return pivot
  }
  const leftLeg = makeLeg(-1)
  const rightLeg = makeLeg(1)

  // Tana: yashil tunika, oq etak, kamar, tugmalar
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.4, 6, 14), tunic)
  torso.position.y = 0.95
  body.add(torso)
  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.055, 8, 20), white)
  hem.rotation.x = Math.PI / 2
  hem.position.y = 0.68
  body.add(hem)
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.05, 8, 20), black)
  belt.rotation.x = Math.PI / 2
  belt.position.y = 0.88
  body.add(belt)
  body.add(box(0.15, 0.1, 0.04, gold, 0, 0.88, 0.31))
  for (const y of [1.02, 1.16]) body.add(sphere(0.032, gold, 0, y, 0.29, 8, 6))

  // Qo'llar
  const makeArm = (side: 1 | -1): THREE.Group => {
    const pivot = new THREE.Group()
    pivot.position.set(side * 0.38, 1.16, 0)
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.32, 4, 10), tunic)
    arm.position.y = -0.22
    pivot.add(arm)
    pivot.add(box(0.16, 0.1, 0.16, white, 0, -0.42, 0))
    pivot.add(sphere(0.075, skin, 0, -0.52, 0, 10, 8))
    body.add(pivot)
    return pivot
  }
  const leftArm = makeArm(-1)
  const rightArm = makeArm(1)

  // Sharf
  const scarfMat = std(scarfColor, { roughness: 0.85 })
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.065, 8, 18), scarfMat)
  scarf.rotation.x = Math.PI / 2
  scarf.position.y = 1.28
  body.add(scarf)
  body.add(box(0.11, 0.3, 0.05, scarfMat, 0.12, 1.1, 0.24))

  // Bosh: katta quloqlar, yuz, Qorbobo shapka
  const head = new THREE.Group()
  head.position.y = 1.48
  body.add(head)
  head.add(sphere(0.26, skin, 0, 0, 0, 20, 16))
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 10), skin)
    ear.rotation.z = s * -1.25
    ear.position.set(s * 0.34, 0.05, 0)
    head.add(ear)
    head.add(sphere(0.04, black, s * 0.09, 0.04, 0.23, 8, 6))
    head.add(sphere(0.055, std(0xf3a3a3, { roughness: 0.85 }), s * 0.15, -0.07, 0.19, 10, 8))
  }
  head.add(sphere(0.055, std(0xefa08a, { roughness: 0.55 }), 0, -0.03, 0.25, 10, 8))
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.014, 8, 18, Math.PI), std(0xc23a52, { roughness: 0.5 }))
  smile.position.set(0, -0.1, 0.21)
  smile.rotation.z = Math.PI
  head.add(smile)

  const hat = new THREE.Group()
  hat.position.set(0, 0.17, 0.01)
  hat.rotation.z = 0.22
  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.07, 10, 20), white)
  brim.rotation.x = Math.PI / 2
  hat.add(brim)
  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.5, 16), red)
  hatCone.position.set(-0.1, 0.22, -0.02)
  hatCone.rotation.z = 0.85
  hat.add(hatCone)
  hat.add(sphere(0.09, white, -0.32, 0.38, -0.02, 12, 10))
  head.add(hat)

  // Tanlash halqasi (elflarda ko'rinmaydi)
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.34, 0.44, 28),
    new THREE.MeshBasicMaterial({ color: 0xf2c14e, transparent: true, opacity: 0.9, depthWrite: false }),
  )
  ring.rotation.x = -Math.PI / 2
  ring.position.y = 0.03
  ring.renderOrder = 3
  ring.visible = false
  ring.userData.noShadow = true
  group.add(ring)

  const blobShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.4, 20),
    new THREE.MeshBasicMaterial({ map: tex.contactShadow, transparent: true, opacity: 0.4, depthWrite: false }),
  )
  blobShadow.rotation.x = -Math.PI / 2
  blobShadow.position.y = 0.025
  blobShadow.renderOrder = 2
  blobShadow.userData.noShadow = true

  return { group, body, head, leftLeg, rightLeg, leftArm, rightArm, ring, blobShadow }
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
  const gold = std(0xd9a83c, { metalness: 0.8, roughness: 0.3 })

  const base = new THREE.Mesh(new THREE.CylinderGeometry(5, 5.4, 0.25, 28), std(0x8a939e, { roughness: 0.9 }))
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
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 2.0, 14), gold)
  hub.rotation.x = Math.PI / 2
  hub.position.y = 7.5
  group.add(hub)

  const wheel = new THREE.Group()
  wheel.position.y = 7.5
  const rim = new THREE.Mesh(new THREE.TorusGeometry(6, 0.14, 10, 48), red)
  wheel.add(rim)
  const innerRim = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.07, 8, 36), steel)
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
  group.add(wheel)
  group.add(createContactShadow(6.5, 0.35, tex.contactShadow))
  return { group, wheel, cabins }
}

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
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, Math.max(0.4, py - baseY), 10), poleMat)
    pole.position.set(px, (baseY + py) / 2, pz)
    group.add(pole)
    const wheelTop = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 8, 16), poleMat)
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
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.35, 4, 10), suit)
    torso.position.y = 0.62
    torso.rotation.x = 0.35
    g.add(torso)
    g.add(sphere(0.15, std(0xf8d9bd, { roughness: 0.65 }), 0, 1.05, 0.12, 12, 10))
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 10), suit)
    hat.position.set(0, 1.22, 0.1)
    g.add(hat)
    for (const s of [-1, 1]) {
      g.add(box(0.07, 0.5, 0.07, suit, s * 0.13, 0.28, 0.02))
      g.add(box(0.08, 0.03, 0.85, std(0x3a2a1c, { roughness: 0.7 }), s * 0.13, 0.03, 0.12))
    }
    g.rotation.y = Math.atan2(b.x - a.x, b.z - a.z)
    g.position.copy(a)
    group.add(g)
    skiers.push({ group: g, a, b, phase: i * 0.33 })
  })
  group.add(createContactShadow(13.5, 0.3, tex.contactShadow))
  return { group, chairs, skiers, cableA, cableB }
}

// ---------- Kichkina poyezd (tramvay) ----------
export interface TrainWheel { group: THREE.Group; r: number }
export interface TrainRig {
  loco: THREE.Group
  cars: THREE.Group[]
  wheels: TrainWheel[]
}

function trainWheel(r: number, x: number, z: number, wheels: TrainWheel[]): THREE.Group {
  const g = new THREE.Group()
  g.position.set(x, r, z)
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, 0.12, 18),
    std(0x232830, { roughness: 0.7, metalness: 0.4 }),
  )
  tire.rotation.x = Math.PI / 2
  g.add(tire)
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.4, r * 0.4, 0.16, 12), std(0xd9a83c, { metalness: 0.8, roughness: 0.3 }))
  hub.rotation.x = Math.PI / 2
  g.add(hub)
  wheels.push({ group: g, r })
  return g
}

export function createTrain(tex: TextureSet): TrainRig {
  const wheels: TrainWheel[] = []
  const dark = std(0x232830, { roughness: 0.7, metalness: 0.3 })
  const winMat = std(0xffdca6, { emissive: 0xffbe6e, emissiveIntensity: 1.4, roughness: 0.3 })

  const loco = new THREE.Group()
  loco.add(box(3.3, 0.3, 1.5, dark, 0, 0.5, 0))
  const boiler = new THREE.Mesh(
    new THREE.CylinderGeometry(0.44, 0.44, 1.8, 18),
    std(0x1e6b3a, { roughness: 0.45, metalness: 0.3 }),
  )
  boiler.rotation.z = Math.PI / 2
  boiler.position.set(0.55, 1.08, 0)
  loco.add(boiler)
  loco.add(sphere(0.2, std(0xd9a83c, { metalness: 0.8, roughness: 0.3 }), 1.35, 1.18, 0, 12, 10))
  // Lokomotiv farasi: emissive ko'z + halo + nur konusi (mashinadagi kabi, yangi chiroq yo'q)
  loco.add(sphere(0.14, std(0xfff2c0, { emissive: 0xffe9a8, emissiveIntensity: 3.2, roughness: 0.2 }), 1.56, 1.18, 0, 12, 10))
  const locoHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex.snowSprite, color: 0xffe9a8, transparent: true, opacity: 0.5,
    depthWrite: false, blending: THREE.AdditiveBlending,
  }))
  locoHalo.position.set(1.62, 1.18, 0)
  locoHalo.scale.setScalar(1.1)
  loco.add(locoHalo)
  const locoCone = createLightCone(5.5, 0.75, 0xffe2a0, 0.12)
  locoCone.position.set(1.58, 1.18, 0)
  locoCone.rotation.z = Math.PI / 2 // -Y (past) -> +X (old)
  loco.add(locoCone)
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.55, 12), dark)
  stack.position.set(1.25, 1.62, 0)
  loco.add(stack)
  loco.add(box(1.15, 1.45, 1.5, std(0xb51f24, { roughness: 0.55 }), -0.95, 1.35, 0))
  loco.add(box(1.35, 0.14, 1.7, dark, -0.95, 2.14, 0))
  loco.add(box(0.7, 0.55, 0.04, winMat, -0.95, 1.6, 0.76))
  loco.add(box(0.7, 0.55, 0.04, winMat, -0.95, 1.6, -0.76))
  const catcher = box(0.55, 0.55, 1.4, std(0xb51f24, { roughness: 0.55 }), 1.78, 0.38, 0)
  catcher.rotation.z = 0.6
  loco.add(catcher)
  for (const z of [-0.62, 0.62]) {
    loco.add(trainWheel(0.44, -0.95, z, wheels))
    loco.add(trainWheel(0.28, 0.95, z, wheels))
  }
  const locoShadow = createContactShadow(1, 0.5, tex.contactShadow)
  locoShadow.scale.set(2.2, 1.1, 1)
  loco.add(locoShadow)

  const cars: THREE.Group[] = []
  const carColors = [0x2c5f9e, 0x3fae5a] as const
  for (const color of carColors) {
    const car = new THREE.Group()
    car.add(box(2.9, 0.28, 1.5, dark, 0, 0.48, 0))
    car.add(box(2.8, 1.2, 1.5, std(color, { roughness: 0.5, metalness: 0.15 }), 0, 1.2, 0))
    car.add(box(3.0, 0.18, 1.68, std(0xe8edf4, { roughness: 0.6 }), 0, 1.9, 0))
    for (const s of [-1, 1]) car.add(box(2.2, 0.45, 0.04, winMat, 0, 1.35, s * 0.76))
    for (const z of [-0.62, 0.62]) {
      car.add(trainWheel(0.3, -0.95, z, wheels))
      car.add(trainWheel(0.3, 0.95, z, wheels))
    }
    const sh = createContactShadow(1, 0.5, tex.contactShadow)
    sh.scale.set(2.0, 1.1, 1)
    car.add(sh)
    cars.push(car)
  }
  return { loco, cars, wheels }
}

// ---------- Muz shaharchasi (haykallar) ----------
export function createIceTown(): THREE.Group {
  const g = new THREE.Group()
  const iceMat = new THREE.MeshStandardMaterial({
    color: 0xbfe6f5, transparent: true, opacity: 0.62, roughness: 0.15,
    emissive: 0x1a4a66, emissiveIntensity: 0.35,
  })
  // Muz bug'u
  const deer = new THREE.Group()
  deer.position.set(-3, 0, 0)
  deer.rotation.y = 0.5
  deer.add(box(1.7, 0.95, 0.72, iceMat, 0, 1.15, 0))
  const neck = box(0.42, 1.0, 0.42, iceMat, 0.95, 1.65, 0)
  neck.rotation.z = -0.5
  deer.add(neck)
  deer.add(box(0.75, 0.4, 0.4, iceMat, 1.35, 2.05, 0))
  for (const s of [-1, 1]) {
    deer.add(tubeBetween(new THREE.Vector3(1.2, 2.2, s * 0.12), new THREE.Vector3(1.05, 2.85, s * 0.3), 0.04, iceMat))
    deer.add(tubeBetween(new THREE.Vector3(1.12, 2.55, s * 0.22), new THREE.Vector3(0.85, 2.9, s * 0.42), 0.03, iceMat))
  }
  for (const [lx, lz] of [[-0.6, 0.22], [-0.6, -0.22], [0.6, 0.22], [0.6, -0.22]] as const) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.95, 10), iceMat)
    leg.position.set(lx, 0.45, lz)
    deer.add(leg)
  }
  g.add(deer)
  // Muz archa
  const tree = new THREE.Group()
  tree.position.set(0.5, 0, 1.8)
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.8, 10), iceMat)
  trunk.position.y = 0.4
  tree.add(trunk)
  ;([[1.25, 1.5, 1.5], [0.95, 2.4, 1.2], [0.6, 3.3, 0.9]] as const).forEach(([r, y, h]) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 14), iceMat)
    cone.position.y = y
    tree.add(cone)
  })
  g.add(tree)
  // Muz arka
  const arch = new THREE.Group()
  arch.position.set(3.6, 0, -1.2)
  arch.rotation.y = -0.3
  for (const s of [-1, 1]) arch.add(box(0.5, 2.7, 0.5, iceMat, s * 1.4, 1.35, 0))
  arch.add(box(3.5, 0.55, 0.55, iceMat, 0, 2.85, 0))
  arch.add(box(3.6, 0.18, 0.65, SNOW_MAT, 0, 3.2, 0))
  g.add(arch)
  for (const [mx, mz] of [[-3, 0.6], [0.5, 2.6], [3.6, -0.4]] as const) {
    const mound = sphere(0.8, SNOW_MAT, mx, 0.02, mz, 14, 10)
    mound.scale.y = 0.3
    g.add(mound)
  }
  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.userData.noShadow = true
  })
  return g
}

// ---------- Bug'u qo'rag'i ----------
export interface ReindeerPenRig {
  group: THREE.Group
  reindeer: ReindeerRig[]
}

export function createReindeerPen(tex: TextureSet): ReindeerPenRig {
  const group = new THREE.Group()
  const ground = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.05, 6.2), std(0xd8e2ee, { roughness: 0.95 }))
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
    const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.9, 14), hayMat)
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

// ---------- Kirish arkasi + belgi ustuni ----------
export function createEntranceArch(): THREE.Group {
  const group = new THREE.Group()
  const stone = std(0x8a939e, { roughness: 0.85 })
  for (const s of [-1, 1]) {
    group.add(box(0.75, 5.2, 0.75, stone, s * 3.5, 2.6, 0))
    group.add(box(1.0, 0.35, 1.0, SNOW_MAT, s * 3.5, 5.35, 0))
    group.add(sphere(0.22, std(0xd9a83c, { metalness: 0.8, roughness: 0.3 }), s * 3.5, 5.75, 0, 12, 10))
  }
  group.add(box(8.4, 0.55, 0.55, WOOD_DARK, 0, 5.05, 0))
  const signTex = makeLabelTexture('YANGI YIL', '#b51f24')
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6 })
  for (const s of [-1, 1]) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.1), signMat)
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
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.1, 10), WOOD_DARK)
  pole.position.y = 1.55
  group.add(pole)
  group.add(sphere(0.13, std(0xd9a83c, { metalness: 0.8, roughness: 0.3 }), 0, 3.2, 0, 10, 8))
  const dirs = [0.5, Math.PI - 0.5, 0.5] as const
  texts.forEach((text, i) => {
    const board = new THREE.Group()
    board.position.y = 2.75 - i * 0.48
    board.rotation.y = dirs[i]!
    board.add(box(2.0, 0.4, 0.06, WOOD, 0.55, 0, 0))
    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(1.85, 0.34),
      new THREE.MeshStandardMaterial({ map: makeLabelTexture(text, i === 1 ? '#b51f24' : '#146b3a'), roughness: 0.7 }),
    )
    label.position.set(0.55, 0, 0.04)
    label.userData.noShadow = true
    board.add(label)
    group.add(board)
  })
  return group
}
