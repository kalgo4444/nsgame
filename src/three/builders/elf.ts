import * as THREE from 'three'
import {
  box, cachedCapsuleGeometry, cachedCircleGeometry, cachedConeGeometry, cachedRingGeometry,
  cachedTorusGeometry, sphere, std,
} from '../shared'
import { GOLD } from '../materials'
import type { TextureSet } from '../textures'
import type { CharacterRig } from './character'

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
  const gold = GOLD
  const red = std(0xc22227, { roughness: 0.75 })

  // Oyoqlar + bukilgan uchli etikchalar
  const makeLeg = (side: 1 | -1): THREE.Group => {
    const pivot = new THREE.Group()
    pivot.position.set(side * 0.15, 0.62, 0)
    const leg = new THREE.Mesh(cachedCapsuleGeometry(0.1, 0.34, 4, 10), tunicDark)
    leg.position.y = -0.24
    pivot.add(leg)
    pivot.add(box(0.18, 0.09, 0.3, red, 0, -0.5, 0.05))
    const toe = new THREE.Mesh(cachedConeGeometry(0.07, 0.2, 8), red)
    toe.rotation.x = Math.PI / 2.4
    toe.position.set(0, -0.48, 0.26)
    pivot.add(toe)
    body.add(pivot)
    return pivot
  }
  const leftLeg = makeLeg(-1)
  const rightLeg = makeLeg(1)

  // Tana: yashil tunika, oq etak, kamar, tugmalar
  const torso = new THREE.Mesh(cachedCapsuleGeometry(0.3, 0.4, 6, 14), tunic)
  torso.position.y = 0.95
  body.add(torso)
  const hem = new THREE.Mesh(cachedTorusGeometry(0.29, 0.055, 8, 20), white)
  hem.rotation.x = Math.PI / 2
  hem.position.y = 0.68
  body.add(hem)
  const belt = new THREE.Mesh(cachedTorusGeometry(0.315, 0.05, 8, 20), black)
  belt.rotation.x = Math.PI / 2
  belt.position.y = 0.88
  body.add(belt)
  body.add(box(0.15, 0.1, 0.04, gold, 0, 0.88, 0.31))
  for (const y of [1.02, 1.16]) body.add(sphere(0.032, gold, 0, y, 0.29, 8, 6))

  // Qo'llar
  const makeArm = (side: 1 | -1): THREE.Group => {
    const pivot = new THREE.Group()
    pivot.position.set(side * 0.38, 1.16, 0)
    const arm = new THREE.Mesh(cachedCapsuleGeometry(0.09, 0.32, 4, 10), tunic)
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
  const scarf = new THREE.Mesh(cachedTorusGeometry(0.2, 0.065, 8, 18), scarfMat)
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
    const ear = new THREE.Mesh(cachedConeGeometry(0.09, 0.34, 10), skin)
    ear.rotation.z = s * -1.25
    ear.position.set(s * 0.34, 0.05, 0)
    head.add(ear)
    head.add(sphere(0.04, black, s * 0.09, 0.04, 0.23, 8, 6))
    head.add(sphere(0.055, std(0xf3a3a3, { roughness: 0.85 }), s * 0.15, -0.07, 0.19, 10, 8))
  }
  head.add(sphere(0.055, std(0xefa08a, { roughness: 0.55 }), 0, -0.03, 0.25, 10, 8))
  const smile = new THREE.Mesh(cachedTorusGeometry(0.07, 0.014, 8, 18, Math.PI), std(0xc23a52, { roughness: 0.5 }))
  smile.position.set(0, -0.1, 0.21)
  smile.rotation.z = Math.PI
  head.add(smile)

  const hat = new THREE.Group()
  hat.position.set(0, 0.17, 0.01)
  hat.rotation.z = 0.22
  const brim = new THREE.Mesh(cachedTorusGeometry(0.235, 0.07, 10, 20), white)
  brim.rotation.x = Math.PI / 2
  hat.add(brim)
  const hatCone = new THREE.Mesh(cachedConeGeometry(0.24, 0.5, 16), red)
  hatCone.position.set(-0.1, 0.22, -0.02)
  hatCone.rotation.z = 0.85
  hat.add(hatCone)
  hat.add(sphere(0.09, white, -0.32, 0.38, -0.02, 12, 10))
  head.add(hat)

  // Tanlash halqasi (elflarda ko'rinmaydi)
  const ring = new THREE.Mesh(
    cachedRingGeometry(0.34, 0.44, 28),
    new THREE.MeshBasicMaterial({ color: 0xf2c14e, transparent: true, opacity: 0.9, depthWrite: false }),
  )
  ring.rotation.x = -Math.PI / 2
  ring.position.y = 0.03
  ring.renderOrder = 3
  ring.visible = false
  ring.userData.noShadow = true
  group.add(ring)

  const blobShadow = new THREE.Mesh(
    cachedCircleGeometry(0.4, 20),
    new THREE.MeshBasicMaterial({ map: tex.contactShadow, transparent: true, opacity: 0.4, depthWrite: false }),
  )
  blobShadow.rotation.x = -Math.PI / 2
  blobShadow.position.y = 0.025
  blobShadow.renderOrder = 2
  blobShadow.userData.noShadow = true

  return { group, body, head, leftLeg, rightLeg, leftArm, rightArm, ring, blobShadow }
}
