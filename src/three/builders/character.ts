import * as THREE from 'three'
import {
  box, cachedCapsuleGeometry, cachedCircleGeometry, cachedConeGeometry, cachedRingGeometry,
  cachedTorusGeometry, sphere, std,
} from '../shared'
import type { TextureSet } from '../textures'

export interface CharacterRig {
  group: THREE.Group
  body: THREE.Group
  head: THREE.Group
  leftLeg: THREE.Group
  rightLeg: THREE.Group
  leftArm: THREE.Group
  rightArm: THREE.Group
  ring: THREE.Mesh
  /** Oyoq ostidagi blob-soya (sahna alohida joylashtiradi) */
  blobShadow: THREE.Mesh
}

/**
 * Santa yordamchisi (old tomoni +Z).
 * body — bob/lean uchun guruh; qo'llar yelka, oyoqlar son pivotida.
 */
export function createCharacter(tex: TextureSet): CharacterRig {
  const group = new THREE.Group()
  const body = new THREE.Group()
  group.add(body)

  const red = std(0xc22e2e, { roughness: 0.75, bumpMap: tex.noiseBump, bumpScale: 0.25 })
  const redDark = std(0x9e2222, { roughness: 0.8 })
  const white = std(0xf6f1e7, { roughness: 0.9 })
  const skin = std(0xf2c9a0, { roughness: 0.65 })
  const black = std(0x1c1e24, { roughness: 0.7 })
  const gold = std(0xd9a83c, { metalness: 0.8, roughness: 0.3 })

  // Torso — kapsula
  const torso = new THREE.Mesh(cachedCapsuleGeometry(0.31, 0.42, 6, 14), red)
  torso.position.y = 1.12
  body.add(torso)
  // Pastki trim + kamar
  const trim = new THREE.Mesh(cachedTorusGeometry(0.3, 0.06, 8, 20), white)
  trim.rotation.x = Math.PI / 2
  trim.position.y = 0.82
  body.add(trim)
  const belt = new THREE.Mesh(cachedTorusGeometry(0.325, 0.055, 8, 20), black)
  belt.rotation.x = Math.PI / 2
  belt.position.y = 1.02
  body.add(belt)
  body.add(box(0.16, 0.11, 0.04, gold, 0, 1.02, 0.32))
  // Tugmalar
  for (const y of [1.18, 1.34]) {
    body.add(sphere(0.035, white, 0, y, 0.3, 8, 6))
  }

  // Sharf
  const scarfMat = std(0x2c6b3e, { roughness: 0.85 })
  const scarf = new THREE.Mesh(cachedTorusGeometry(0.21, 0.075, 8, 18), scarfMat)
  scarf.rotation.x = Math.PI / 2
  scarf.position.y = 1.44
  body.add(scarf)
  const scarfTail = box(0.13, 0.34, 0.05, scarfMat, 0.14, 1.24, 0.26)
  scarfTail.rotation.x = 0.18
  body.add(scarfTail)
  body.add(box(0.13, 0.07, 0.055, red, 0.14, 1.1, 0.29))

  // Qo'llar (yelka pivotida)
  const makeArm = (side: 1 | -1): THREE.Group => {
    const pivot = new THREE.Group()
    pivot.position.set(side * 0.4, 1.34, 0)
    const arm = new THREE.Mesh(cachedCapsuleGeometry(0.1, 0.34, 4, 10), red)
    arm.position.y = -0.26
    pivot.add(arm)
    pivot.add(box(0.2, 0.12, 0.2, white, 0, -0.5, 0))
    pivot.add(sphere(0.09, skin, 0, -0.62, 0, 10, 8))
    body.add(pivot)
    return pivot
  }
  const leftArm = makeArm(-1)
  const rightArm = makeArm(1)

  // Oyoqlar (son pivotida)
  const makeLeg = (side: 1 | -1): THREE.Group => {
    const pivot = new THREE.Group()
    pivot.position.set(side * 0.16, 0.84, 0)
    const leg = new THREE.Mesh(cachedCapsuleGeometry(0.115, 0.44, 4, 10), redDark)
    leg.position.y = -0.32
    pivot.add(leg)
    pivot.add(box(0.2, 0.13, 0.3, black, 0, -0.68, 0.05))
    pivot.add(box(0.22, 0.09, 0.32, white, 0, -0.6, 0.04))
    body.add(pivot)
    return pivot
  }
  const leftLeg = makeLeg(-1)
  const rightLeg = makeLeg(1)

  // Bosh
  const head = new THREE.Group()
  head.position.y = 1.62
  body.add(head)
  const skull = sphere(0.27, skin, 0, 0, 0, 20, 16)
  head.add(skull)
  head.add(sphere(0.065, std(0xe88a7a, { roughness: 0.5 }), 0, -0.02, 0.26, 10, 8))
  head.add(sphere(0.045, black, -0.1, 0.06, 0.23, 8, 6))
  head.add(sphere(0.045, black, 0.1, 0.06, 0.23, 8, 6))
  head.add(sphere(0.07, std(0xe8907a, { roughness: 0.8 }), -0.17, -0.09, 0.18, 10, 8))
  head.add(sphere(0.07, std(0xe8907a, { roughness: 0.8 }), 0.17, -0.09, 0.18, 10, 8))
  // Qoshlari
  head.add(box(0.11, 0.035, 0.03, white, -0.1, 0.15, 0.24))
  head.add(box(0.11, 0.035, 0.03, white, 0.1, 0.15, 0.24))
  // Soqol
  const beard = sphere(0.24, white, 0, -0.17, 0.09, 16, 12)
  beard.scale.set(1, 1.25, 0.8)
  head.add(beard)
  // Shapka
  const brim = new THREE.Mesh(cachedTorusGeometry(0.24, 0.07, 8, 18), white)
  brim.rotation.x = Math.PI / 2
  brim.position.y = 0.16
  head.add(brim)
  const capCone = new THREE.Mesh(cachedConeGeometry(0.25, 0.52, 14), red)
  capCone.position.set(0.06, 0.42, -0.02)
  capCone.rotation.z = -0.35
  head.add(capCone)
  head.add(sphere(0.09, white, 0.2, 0.58, -0.02, 12, 10))

  // Tanlash halqasi (oltin, pulse qilinadi)
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf2c14e, transparent: true, opacity: 0.9, depthWrite: false,
  })
  const ring = new THREE.Mesh(cachedRingGeometry(0.44, 0.58, 36), ringMat)
  ring.rotation.x = -Math.PI / 2
  ring.position.y = 0.03
  ring.renderOrder = 3
  ring.visible = false
  ring.userData.noShadow = true
  group.add(ring)

  // Blob soya (alohida — sakrashda kichrayadi)
  const blobMat = new THREE.MeshBasicMaterial({
    map: tex.contactShadow, transparent: true, opacity: 0.4, depthWrite: false,
  })
  const blobShadow = new THREE.Mesh(cachedCircleGeometry(0.52, 24), blobMat)
  blobShadow.rotation.x = -Math.PI / 2
  blobShadow.position.y = 0.025
  blobShadow.renderOrder = 2
  blobShadow.userData.noShadow = true

  return { group, body, head, leftLeg, rightLeg, leftArm, rightArm, ring, blobShadow }
}
