import * as THREE from 'three'
import {
  box, cachedCapsuleGeometry, cachedConeGeometry, cachedCylinderGeometry, cachedLatheGeometry,
  cachedTorusGeometry, createContactShadow, sphere, std,
} from '../shared'
import { createGift } from './gift'
import type { TextureSet } from '../textures'

export interface SnowMaidenRig {
  group: THREE.Group
  body: THREE.Group
  head: THREE.Group
  leftArm: THREE.Group
  rightArm: THREE.Group
  /** Qalpoq uchi (pompom bilan) — sway animatsiyasi uchun */
  hatTip: THREE.Group
}

/**
 * Qorqiz — kichkina qizaloq uslubida: keng plisse yubka oq pastki yubka bilan,
 * tor kamar, egilgan Santa qalpoq, jingalak soch, qo'lida sovg'alar.
 * Bo'yi Qorbobodan pastro bo'lishi uchun ThreeScene'da masshtab kichraytiriladi.
 * Old tomoni +Z.
 */
export function createSnowMaiden(tex: TextureSet): SnowMaidenRig {
  const group = new THREE.Group()
  const body = new THREE.Group()
  group.add(body)

  const dressRed = std(0xc22227, { roughness: 0.62, bumpMap: tex.noiseBump, bumpScale: 0.15, side: THREE.DoubleSide })
  const furWhite = std(0xf8f4ec, { roughness: 0.95 })
  const skin = std(0xf8d9bd, { roughness: 0.65 })
  const hairMat = std(0xb57f4a, { roughness: 0.7 })
  const black = std(0x1c1e24, { roughness: 0.55 })
  const gold = std(0xd9a83c, { metalness: 0.8, roughness: 0.3 })

  // ----- Oyoqlar (teri) + qora etiklar -----
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(cachedCapsuleGeometry(0.07, 0.3, 4, 10), skin)
    leg.position.set(s * 0.11, 0.42, 0)
    body.add(leg)
    const shaft = new THREE.Mesh(cachedCylinderGeometry(0.085, 0.1, 0.3, 12), black)
    shaft.position.set(s * 0.11, 0.2, 0.01)
    body.add(shaft)
    body.add(box(0.13, 0.07, 0.26, black, s * 0.11, 0.04, 0.07))
    body.add(box(0.09, 0.1, 0.06, black, s * 0.11, 0.05, -0.08))
  }

  // ----- Yubka: lathe, kengroq va tizza usti + plisse to'lqin -----
  const skirtPts = [
    new THREE.Vector2(0.5, 0.7),
    new THREE.Vector2(0.47, 0.8),
    new THREE.Vector2(0.38, 0.92),
    new THREE.Vector2(0.27, 1.02),
    new THREE.Vector2(0.215, 1.08),
  ]
  // Geometriya vertexlari o'zgartiriladi (etak to'lqini) — keshdan emas, alohida nusxa.
  const skirt = new THREE.Mesh(new THREE.LatheGeometry(skirtPts, 48), dressRed)
  const skirtPos = skirt.geometry.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < skirtPos.count; i++) {
    const x = skirtPos.getX(i)
    const y = skirtPos.getY(i)
    const z = skirtPos.getZ(i)
    const flare = THREE.MathUtils.clamp((1.08 - y) / 0.38, 0, 1)
    const wave = 1 + Math.sin(Math.atan2(z, x) * 12) * 0.055 * flare
    skirtPos.setX(i, x * wave)
    skirtPos.setZ(i, z * wave)
  }
  skirt.geometry.computeVertexNormals()
  body.add(skirt)
  // Oq pastki yubka — qizil etak ostidan ko'rinib turadi
  const petticoatPts = [
    new THREE.Vector2(0.455, 0.64),
    new THREE.Vector2(0.45, 0.72),
    new THREE.Vector2(0.4, 0.82),
    new THREE.Vector2(0.31, 0.94),
    new THREE.Vector2(0.24, 1.02),
  ]
  const petticoat = new THREE.Mesh(
    cachedLatheGeometry(petticoatPts, 26),
    std(0xf8f4ec, { roughness: 0.95, side: THREE.DoubleSide }),
  )
  body.add(petticoat)
  const hemTrim = new THREE.Mesh(cachedTorusGeometry(0.5, 0.035, 8, 28), furWhite)
  hemTrim.rotation.x = Math.PI / 2
  hemTrim.position.y = 0.71
  body.add(hemTrim)

  // ----- Tor qora kamar + kichkina oltin to'qa -----
  const belt = new THREE.Mesh(cachedCylinderGeometry(0.228, 0.238, 0.08, 22, 1, true), black)
  belt.position.y = 1.1
  body.add(belt)
  body.add(box(0.09, 0.055, 0.03, gold, 0, 1.1, 0.238))

  // ----- Torso: lathe (bel -> yelka) -----
  const torsoPts = [
    new THREE.Vector2(0.21, 1.08),
    new THREE.Vector2(0.215, 1.22),
    new THREE.Vector2(0.24, 1.36),
    new THREE.Vector2(0.225, 1.48),
    new THREE.Vector2(0.175, 1.56),
    new THREE.Vector2(0.1, 1.6),
  ]
  const torso = new THREE.Mesh(cachedLatheGeometry(torsoPts, 22), dressRed)
  body.add(torso)

  // Oq mo'yna yoqa: bo'yin halqasi + ko'krakka tushuvchi V trim
  const collar = new THREE.Mesh(cachedTorusGeometry(0.135, 0.055, 8, 20), furWhite)
  collar.rotation.x = Math.PI / 2 - 0.25
  collar.position.set(0, 1.58, 0)
  body.add(collar)
  for (const s of [-1, 1]) {
    const trim = box(0.07, 0.3, 0.045, furWhite, s * 0.09, 1.42, 0.19)
    trim.rotation.x = 0.18
    trim.rotation.z = s * -0.35
    body.add(trim)
  }

  // Bo'yin
  const neck = new THREE.Mesh(cachedCylinderGeometry(0.065, 0.07, 0.13, 10), skin)
  neck.position.y = 1.64
  body.add(neck)

  // ----- Qo'llar: qizil uzun yeng, dumaloq yelka boshi, oq manjet -----
  const makeArm = (side: 1 | -1): THREE.Group => {
    const pivot = new THREE.Group()
    pivot.position.set(side * 0.26, 1.5, 0)
    const arm = new THREE.Mesh(cachedCapsuleGeometry(0.062, 0.34, 4, 10), dressRed)
    arm.position.y = -0.25
    pivot.add(arm)
    pivot.add(sphere(0.085, dressRed, 0, -0.02, 0, 10, 8))
    pivot.add(box(0.13, 0.09, 0.13, furWhite, 0, -0.47, 0))
    pivot.add(sphere(0.065, skin, 0, -0.56, 0, 10, 8))
    // Sovg'alarni ushlab turadigan boshlang'ich holat (keyin loopda ushlab turiladi)
    pivot.rotation.x = -0.5
    pivot.rotation.z = -side * 0.28
    body.add(pivot)
    return pivot
  }
  const leftArm = makeArm(-1)
  const rightArm = makeArm(1)

  // ----- Qo'ldagi sovg'alar stacki (oq quti, qizil lenta) — pastda, yuz ochiq qoladi -----
  const giftBottom = createGift(0xf2ede2, 0xc22227, 0.38, tex)
  giftBottom.position.set(0, 0.58, 0.38)
  giftBottom.rotation.y = 0.12
  body.add(giftBottom)
  const giftMid = createGift(0xf2ede2, 0xc22227, 0.3, tex)
  giftMid.position.set(0.02, 0.98, 0.36)
  giftMid.rotation.y = -0.25
  body.add(giftMid)
  const giftTop = createGift(0xc22227, 0xf2ede2, 0.22, tex)
  giftTop.position.set(-0.02, 1.3, 0.34)
  giftTop.rotation.y = 0.35
  body.add(giftTop)

  // ----- Bosh: chiroyli qiz yuzi (oval bosh, katta ko'zlar, tabassum) -----
  const head = new THREE.Group()
  head.position.y = 1.78
  body.add(head)
  const skull = sphere(0.215, skin, 0, 0, 0, 20, 16)
  skull.scale.set(0.98, 1.06, 0.96)
  head.add(skull)
  const eyeWhite = std(0xffffff, { roughness: 0.35 })
  const irisMat = std(0x4a2c1a, { roughness: 0.3 })
  const lashMat = std(0x2a1c10, { roughness: 0.6 })
  const browMat = std(0x7a5230, { roughness: 0.7 })
  const blushMat = std(0xf3a3a3, { roughness: 0.85 })
  // Ko'zlar: oq asos + jigar rang iris + yaltiroq, ingichka qosh va kiprik
  for (const s of [-1, 1]) {
    const white = sphere(0.047, eyeWhite, s * 0.082, 0.045, 0.182, 12, 10)
    white.scale.set(0.9, 1.2, 0.45)
    head.add(white)
    const iris = sphere(0.034, irisMat, s * 0.082, 0.045, 0.196, 12, 10)
    iris.scale.set(0.9, 1.25, 0.5)
    head.add(iris)
    head.add(sphere(0.011, eyeWhite, s * 0.082 + 0.011, 0.062, 0.212, 6, 5))
    const lash = box(0.045, 0.015, 0.015, lashMat, s * 0.115, 0.098, 0.168)
    lash.rotation.z = s * 0.5
    lash.rotation.y = s * 0.35
    head.add(lash)
    const brow = box(0.07, 0.018, 0.015, browMat, s * 0.082, 0.125, 0.165)
    brow.rotation.z = s * 0.12
    brow.rotation.y = s * 0.3
    head.add(brow)
    // Yonoq rumyansi: yassi disk, bo'rtib chiqmaydi
    const blush = sphere(0.042, blushMat, s * 0.125, -0.06, 0.152, 10, 8)
    blush.scale.set(1.25, 0.8, 0.3)
    blush.rotation.y = s * 0.5
    head.add(blush)
  }
  // Burun: kichkina va yassi
  const nose = sphere(0.03, std(0xefa08a, { roughness: 0.55 }), 0, -0.018, 0.2, 10, 8)
  nose.scale.set(0.9, 0.75, 0.55)
  head.add(nose)
  // Tabassum: yoy shaklidagi og'iz
  const smile = new THREE.Mesh(
    cachedTorusGeometry(0.052, 0.012, 8, 20, Math.PI),
    std(0xc23a52, { roughness: 0.5 }),
  )
  smile.position.set(0, -0.072, 0.188)
  smile.rotation.z = Math.PI
  smile.scale.set(1.15, 0.9, 1)
  head.add(smile)

  // ----- Jingalak malla soch (orqa massa + yelkadagi buklalar) -----
  const hairBack = sphere(0.235, hairMat, 0, -0.01, -0.07, 18, 14)
  hairBack.scale.set(1, 1.3, 0.95)
  head.add(hairBack)
  for (const s of [-1, 1]) {
    const lock = new THREE.Mesh(cachedCapsuleGeometry(0.075, 0.26, 4, 10), hairMat)
    lock.position.set(s * 0.2, -0.18, 0.05)
    lock.rotation.z = s * -0.1
    head.add(lock)
    // Bukla (curl) sharlar qatori
    const curls: Array<[number, number, number, number]> = [
      [s * 0.21, 0.02, 0.1, 0.085],
      [s * 0.225, -0.12, 0.12, 0.08],
      [s * 0.21, -0.26, 0.1, 0.072],
      [s * 0.18, -0.38, 0.07, 0.06],
    ]
    for (const [x, y, z, r] of curls) {
      head.add(sphere(r, hairMat, x, y, z, 10, 8))
    }
  }
  const backTip = sphere(0.16, hairMat, 0, -0.36, -0.17, 12, 10)
  backTip.scale.set(1.15, 1.35, 0.7)
  head.add(backTip)

  // ----- Egilgan Santa qalpoq: oq mo'yna jiyaki + osilib tushuvchi konussimon uchi + pompom -----
  const hat = new THREE.Group()
  hat.position.set(0, 0.16, 0.01)
  hat.rotation.z = 0.18
  head.add(hat)
  const brim = new THREE.Mesh(cachedTorusGeometry(0.215, 0.07, 10, 22), furWhite)
  brim.rotation.x = Math.PI / 2
  hat.add(brim)
  const hatMat = std(0xb51f24, { roughness: 0.7, bumpMap: tex.noiseBump, bumpScale: 0.15 })
  const hatBase = new THREE.Mesh(cachedConeGeometry(0.215, 0.34, 18), hatMat)
  hatBase.position.set(-0.05, 0.18, -0.03)
  hatBase.rotation.z = 0.55
  hat.add(hatBase)
  // Uch (pivot — sway animatsiyasi uchun): egilib pushti tomonga tushadi
  const hatTip = new THREE.Group()
  hatTip.position.set(-0.16, 0.32, -0.05)
  hat.add(hatTip)
  const tipCone = new THREE.Mesh(cachedConeGeometry(0.13, 0.42, 14), hatMat)
  tipCone.position.set(-0.1, -0.14, -0.02)
  tipCone.rotation.z = 2.35
  hatTip.add(tipCone)
  const pompom = sphere(0.085, furWhite, -0.24, -0.3, -0.03, 12, 10)
  hatTip.add(pompom)

  group.add(createContactShadow(0.7, 0.5, tex.contactShadow))
  return { group, body, head, leftArm, rightArm, hatTip }
}
