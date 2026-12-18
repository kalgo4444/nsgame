import * as THREE from 'three'
import {
  box, cachedBoxGeometry, cachedConeGeometry, cachedCylinderGeometry, cachedTorusGeometry,
  sphere, std, tubeBetween,
} from '../shared'
import { IRON, SNOW_MAT, WOOD_DARK } from '../materials'
import type { TextureSet } from '../textures'
import { range, type Rng } from '../rng'

// ---------- Muz maydoni (katok): real o'yin maydoni — bortlar, darvozalar, yorug'lik ----------
export function createIceRink(radius: number, tex: TextureSet, rng: Rng): THREE.Group {
  const g = new THREE.Group()
  const ice = new THREE.Mesh(
    cachedCylinderGeometry(radius, radius, 0.09, 48),
    std(0xa8d4e8, { roughness: 0.16, metalness: 0.08, emissive: 0x14303e, emissiveIntensity: 0.5 }),
  )
  ice.position.y = 0.045
  ice.userData.receiveOnly = true
  g.add(ice)
  const rim = new THREE.Mesh(cachedTorusGeometry(radius, 0.13, 10, 56), SNOW_MAT)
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
    const cone = new THREE.Mesh(cachedConeGeometry(0.22, 0.55, 12), coneMat)
    cone.position.set(x, 0.36, z)
    cone.userData.noShadow = true
    g.add(cone)
  }

  // Bortlar (janubda kirish joyi qoldirilgan: theta 0 = +Z)
  const GAP = 0.7
  const boards = new THREE.Mesh(
    cachedCylinderGeometry(radius, radius, 0.55, 56, 1, true, GAP / 2, Math.PI * 2 - GAP),
    std(0xf2f6fc, { roughness: 0.55, side: THREE.DoubleSide }),
  )
  boards.position.y = 0.36
  boards.userData.noShadow = true
  g.add(boards)
  const kick = new THREE.Mesh(cachedTorusGeometry(radius, 0.05, 8, 56), std(0xf2b134, { roughness: 0.6 }))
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
  const faceoff = new THREE.Mesh(cachedTorusGeometry(1.3, 0.05, 8, 36), std(0xc22227, { roughness: 0.5 }))
  faceoff.rotation.x = Math.PI / 2
  faceoff.position.y = 0.1
  faceoff.userData.noShadow = true
  g.add(faceoff)
  const centerDot = new THREE.Mesh(cachedCylinderGeometry(0.2, 0.2, 0.025, 16), std(0x2c5f9e, { roughness: 0.5 }))
  centerDot.position.y = 0.1
  centerDot.userData.receiveOnly = true
  g.add(centerDot)
  for (const s of [-1, 1]) {
    const line = new THREE.Mesh(cachedBoxGeometry(radius * 1.84, 0.02, 0.35), std(0x2c5f9e, { roughness: 0.5 }))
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
      const post = new THREE.Mesh(cachedCylinderGeometry(0.05, 0.05, 1.15, 10), goalRed)
      post.position.set(0, 0.57, gz)
      goal.add(post)
    }
    const bar = new THREE.Mesh(cachedCylinderGeometry(0.05, 0.05, 1.5, 10), goalRed)
    bar.rotation.x = Math.PI / 2
    bar.position.y = 1.15
    goal.add(bar)
    const net = new THREE.Mesh(cachedBoxGeometry(0.55, 1.1, 1.5), netMat)
    net.position.set(s * 0.3, 0.57, 0)
    net.userData.noShadow = true
    goal.add(net)
    g.add(goal)
  }

  // Yorug'lik minoralari (ikki burchakda)
  const towerMat = IRON
  const lampGlow = std(0xfff2c0, { emissive: 0xffe9a8, emissiveIntensity: 2.6, roughness: 0.3 })
  for (const [tx, tz] of [[-(radius + 2), -(radius + 2)], [radius + 2, radius + 2]] as const) {
    const tower = new THREE.Group()
    tower.position.set(tx, 0, tz)
    const pole = new THREE.Mesh(cachedCylinderGeometry(0.09, 0.14, 7, 10), towerMat)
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
    const leg = new THREE.Mesh(cachedCylinderGeometry(0.09, 0.11, 0.95, 10), iceMat)
    leg.position.set(lx, 0.45, lz)
    deer.add(leg)
  }
  g.add(deer)
  // Muz archa
  const tree = new THREE.Group()
  tree.position.set(0.5, 0, 1.8)
  const trunk = new THREE.Mesh(cachedCylinderGeometry(0.16, 0.2, 0.8, 10), iceMat)
  trunk.position.y = 0.4
  tree.add(trunk)
  ;([[1.25, 1.5, 1.5], [0.95, 2.4, 1.2], [0.6, 3.3, 0.9]] as const).forEach(([r, y, h]) => {
    const cone = new THREE.Mesh(cachedConeGeometry(r, h, 14), iceMat)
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
