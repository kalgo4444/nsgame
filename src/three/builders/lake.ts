import * as THREE from 'three'
import {
  box, cachedCircleGeometry, cachedConeGeometry, cachedCylinderGeometry, cachedTorusGeometry,
  mergeStaticGroup, sphere, std, tubeBetween,
} from '../shared'
import { SNOW_MAT, WOOD, WOOD_DARK } from '../materials'
import { range, type Rng } from '../rng'

export interface FishRig {
  group: THREE.Group
  tail: THREE.Group
}

// ---------- Sakrab chiqadigan baliq (baliq tutish animatsiyasi) ----------
export function createFish(): FishRig {
  const group = new THREE.Group()
  const bodyMat = std(0xe8a33c, { roughness: 0.35, metalness: 0.35, emissive: 0x4a2a05, emissiveIntensity: 0.25 })
  const bellyMat = std(0xf6e3b0, { roughness: 0.45 })
  const finMat = std(0xd88a2a, { roughness: 0.4 })

  const body = sphere(1, bodyMat, 0, 0, 0, 14, 10)
  body.scale.set(0.34, 0.15, 0.1)
  group.add(body)
  const belly = sphere(1, bellyMat, 0.03, -0.045, 0, 12, 8)
  belly.scale.set(0.24, 0.08, 0.085)
  group.add(belly)
  const tail = new THREE.Group()
  tail.position.set(-0.3, 0, 0)
  group.add(tail)
  const upper = new THREE.Mesh(cachedConeGeometry(0.09, 0.24, 8), finMat)
  upper.rotation.z = Math.PI / 2 + 0.5
  upper.position.set(-0.08, 0.075, 0)
  tail.add(upper)
  const lower = new THREE.Mesh(cachedConeGeometry(0.09, 0.24, 8), finMat)
  lower.rotation.z = Math.PI / 2 - 0.5
  lower.position.set(-0.08, -0.075, 0)
  tail.add(lower)
  const eye = sphere(0.024, std(0x101010, { roughness: 0.2 }), 0.2, 0.04, 0.085, 6, 5)
  group.add(eye)

  group.traverse((o) => { o.userData.noShadow = true })
  return { group, tail }
}

// ---------- Muzlagan ko'l (g'arbiy yangi tuman): muz, iskala, baliq teshiklari ----------
export function createFrozenLake(rx: number, rz: number, rng: Rng): THREE.Group {
  const g = new THREE.Group()

  // Muz qatlami (katok bilan bir xil ohang — ustida sirpanish mumkin)
  const ice = new THREE.Mesh(
    cachedCircleGeometry(1, 64),
    std(0xa8d4e8, { roughness: 0.16, metalness: 0.08, emissive: 0x14303e, emissiveIntensity: 0.5 }),
  )
  ice.rotation.x = -Math.PI / 2
  ice.scale.set(rx, rz, 1)
  ice.position.y = 0.055
  ice.userData.receiveOnly = true
  g.add(ice)

  // Muz yoriqlari (yupqa chiziqlar; arzon bezak)
  const crackMat = std(0xe4f4ff, { roughness: 0.35, emissive: 0x2a4a5e, emissiveIntensity: 0.4 })
  const cracks: ReadonlyArray<readonly [number, number, number, number]> = [
    [-6.2, -2.4, 0.35, 2.6],
    [-5.7, -1.1, 0.9, 1.1],
    [-5.4, 1.6, -0.6, 1.8],
    [3.4, 2.2, 0.9, 3.0],
    [4.1, 1.4, -0.3, 1.2],
    [6.4, -1.6, -0.4, 2.2],
    [1.0, 4.9, 0.15, 2.4],
  ]
  for (const [cx, cz, rot, len] of cracks) {
    const crack = box(0.055, 0.008, len, crackMat, cx, 0.062, cz)
    crack.rotation.y = rot
    crack.userData.noShadow = true
    g.add(crack)
  }

  // Qirg'oq bo'ylab qor uyumlari
  const pileCount = 26
  for (let i = 0; i < pileCount; i++) {
    const a = (i / pileCount) * Math.PI * 2 + range(rng, -0.06, 0.06)
    const s = range(rng, 0.45, 0.85)
    const pile = sphere(s, SNOW_MAT, Math.cos(a) * (rx + 0.15), 0.02, Math.sin(a) * (rz + 0.15), 12, 8)
    pile.scale.set(1.15, 0.42, 0.8)
    pile.rotation.y = -a
    pile.userData.noShadow = true
    g.add(pile)
  }

  // Yog'och iskala (shimoliy qirg'oqdan muz ustiga cho'zilgan)
  const dockStart = -rz - 1.3
  const dockEnd = -rz + 4.2
  const dockLen = dockEnd - dockStart
  const plankCount = 8
  for (let i = 0; i < plankCount; i++) {
    const z = dockStart + 0.45 + i * (dockLen / plankCount)
    const plank = box(2.4, 0.09, dockLen / plankCount - 0.07, WOOD, 0, 0.065, z)
    plank.userData.receiveOnly = true
    g.add(plank)
  }
  for (const sx of [-1.05, 1.05]) {
    g.add(box(0.14, 0.14, dockLen, WOOD_DARK, sx, 0.02, (dockStart + dockEnd) / 2))
    for (const pz of [dockStart + 0.4, dockStart + dockLen * 0.5, dockEnd - 0.5]) {
      const post = new THREE.Mesh(cachedCylinderGeometry(0.09, 0.11, 1.0, 8), WOOD_DARK)
      post.position.set(sx, 0.5, pz)
      g.add(post)
      const cap = sphere(0.13, SNOW_MAT, sx, 1.02, pz, 8, 6)
      cap.scale.y = 0.5
      cap.userData.noShadow = true
      g.add(cap)
    }
  }

  // Muz osti baliq teshiklari (qor halqasi bilan)
  const holeMat = std(0x0c2233, { roughness: 0.12, metalness: 0.25 })
  const holes: ReadonlyArray<readonly [number, number]> = [
    [-5.2, 1.4],
    [3.8, 2.6],
    [-1.4, 4.4],
    [5.4, -1.6],
  ]
  for (const [hx, hz] of holes) {
    const hole = new THREE.Mesh(cachedCircleGeometry(0.48, 20), holeMat)
    hole.rotation.x = -Math.PI / 2
    hole.position.set(hx, 0.061, hz)
    hole.userData.receiveOnly = true
    g.add(hole)
    const rim = new THREE.Mesh(cachedTorusGeometry(0.48, 0.085, 8, 20), SNOW_MAT)
    rim.rotation.x = Math.PI / 2
    rim.position.set(hx, 0.075, hz)
    rim.userData.noShadow = true
    g.add(rim)
  }

  // Birinchi teshik yonida qarmoq (qorga suyangan)
  g.add(tubeBetween(new THREE.Vector3(-5.75, 0.08, 1.2), new THREE.Vector3(-5.15, 1.28, 1.5), 0.025, WOOD_DARK))
  g.add(tubeBetween(
    new THREE.Vector3(-5.15, 1.28, 1.5),
    new THREE.Vector3(-4.85, 0.55, 1.9),
    0.01,
    std(0xe8eef8, { roughness: 0.4 }),
  ))
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + 0.4
    const tuft = new THREE.Mesh(cachedCylinderGeometry(0.02, 0.03, range(rng, 0.7, 1.1), 5), std(0x6b7a4a, { roughness: 0.9 }))
    tuft.position.set(-8.6 + Math.cos(a) * 0.5, 0.4, 6.6 + Math.sin(a) * 0.45)
    tuft.rotation.z = range(rng, -0.18, 0.18)
    tuft.userData.noShadow = true
    g.add(tuft)
  }

  mergeStaticGroup(g)
  return g
}
