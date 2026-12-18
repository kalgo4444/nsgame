import * as THREE from 'three'
import { box, cachedTorusGeometry, sphere, std, tubeBetween } from '../shared'
import { createGift } from './gift'
import { createReindeer, type ReindeerRig } from './reindeer'
import type { TextureSet } from '../textures'

export interface SleighRig {
  group: THREE.Group
  /** Yaw qo'llanadigan ichki guruh; bank (roll) shu guruhda */
  tilt: THREE.Group
  reindeer: ReindeerRig[]
  /** Chanadagi sovg'alar uyumi (o'yin sovg'alari) */
  pileGifts: THREE.Group[]
}

const PILE_COLORS: Array<[number, number]> = [
  [0xc22e2e, 0xf2b134], [0x2c6b9e, 0xffffff], [0x3fae5a, 0xf2b134],
  [0xf2b134, 0xc22e2e], [0x7a4fd0, 0xf2c14e], [0xe260b0, 0xffffff], [0x2c8a9e, 0xf2b134],
]
const PILE_SLOTS: Array<[number, number, number]> = [
  [-1.2, 1.12, -0.27], [-1.2, 1.12, 0.27], [-0.55, 1.14, -0.25], [-0.55, 1.14, 0.25],
  [0.1, 1.12, 0], [-0.85, 1.58, 0], [-0.25, 1.58, 0.05],
]

export function createSleighTeam(tex: TextureSet): SleighRig {
  const group = new THREE.Group()
  const tilt = new THREE.Group()
  group.add(tilt)

  const redWood = std(0xa8232a, { roughness: 0.6, bumpMap: tex.noiseBump, bumpScale: 0.25 })
  const gold = std(0xd9a83c, { metalness: 0.8, roughness: 0.3 })
  const darkWood = std(0x5a3a22, { roughness: 0.85 })

  // Chang'i korpusi — yon profil extrude (+X old)
  const profile = new THREE.Shape()
  profile.moveTo(-1.5, 0.55)
  profile.lineTo(1.15, 0.55)
  profile.quadraticCurveTo(1.62, 0.78, 1.55, 1.05) // old burun ko'tarilishi
  profile.lineTo(1.35, 1.12)
  profile.lineTo(-1.5, 1.12)
  profile.closePath()
  const hullGeom = new THREE.ExtrudeGeometry(profile, { depth: 1.05, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1 })
  hullGeom.translate(0, 0, -0.525)
  const hull = new THREE.Mesh(hullGeom, redWood)
  tilt.add(hull)

  // Oltin bezak chiziq + yuqori qirra
  tilt.add(box(3.0, 0.09, 1.16, gold, -0.1, 1.1, 0))
  // Runnerlar (chap/o'ng) + oldingi burilish
  for (const z of [-0.48, 0.48]) {
    tilt.add(box(3.3, 0.09, 0.09, darkWood, 0, 0.18, z))
    const curl = new THREE.Mesh(cachedTorusGeometry(0.3, 0.045, 8, 16, Math.PI * 0.8), darkWood)
    curl.position.set(1.68, 0.38, z)
    curl.rotation.z = -0.5
    tilt.add(curl)
    for (const x of [-1.2, 0, 1.1]) {
      tilt.add(box(0.09, 0.35, 0.09, darkWood, x, 0.38, z))
    }
  }
  // O'tirg'ich + suyanchiq + dashboard
  tilt.add(box(1.0, 0.16, 0.95, std(0x7a2e22, { roughness: 0.7 }), -0.55, 1.18, 0))
  tilt.add(box(0.16, 0.62, 0.95, std(0x7a2e22, { roughness: 0.7 }), -1.02, 1.45, 0))
  tilt.add(box(0.35, 0.3, 1.0, darkWood, 0.95, 1.2, 0))
  // Yon panjara ustunchalari
  for (const z of [-0.54, 0.54]) {
    for (let i = 0; i < 5; i++) {
      tilt.add(box(0.06, 0.34, 0.06, gold, -1.2 + i * 0.6, 1.28, z))
    }
  }

  // Orqa o'rindiqdagi sovg'alar uyumi (7 ta — o'yin sovg'alari shular)
  const pileGifts: THREE.Group[] = []
  PILE_SLOTS.forEach(([x, y, z], i) => {
    const [color, ribbon] = PILE_COLORS[i]!
    const gift = createGift(color, ribbon, 0.46, tex)
    gift.position.set(x, y, z)
    gift.rotation.y = i * 0.45
    tilt.add(gift)
    pileGifts.push(gift)
  })

  // Old fonarlar + yorug'lik
  const lanternMat = std(0xffdca6, { emissive: 0xffbe6e, emissiveIntensity: 2.6, roughness: 0.4 })
  for (const z of [-0.55, 0.55]) {
    tilt.add(box(0.16, 0.24, 0.16, lanternMat, 1.42, 1.28, z))
    tilt.add(sphere(0.05, gold, 1.42, 1.45, z, 8, 6))
  }
  const sleighLight = new THREE.PointLight(0xffc98a, 7, 10, 1.8)
  sleighLight.position.set(1.3, 1.5, 0)
  sleighLight.userData.qualityLight = 'detail'
  tilt.add(sleighLight)
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex.snowSprite, color: 0xffd9a0, transparent: true, opacity: 0.4,
    depthWrite: false, blending: THREE.AdditiveBlending,
  }))
  halo.position.set(1.6, 1.3, 0)
  halo.scale.setScalar(1.4)
  tilt.add(halo)

  // Bug'ular: 2x2, old juftlik burni yonadi
  const reindeer: ReindeerRig[] = []
  const spots: Array<[number, number, boolean]> = [
    [3.0, 0.62, false], [3.0, -0.62, false],
    [4.85, 0.62, true], [4.85, -0.62, true],
  ]
  for (const [x, z, glowing] of spots) {
    const r = createReindeer(glowing, tex)
    r.group.position.set(x, 0.15, z)
    tilt.add(r.group)
    reindeer.push(r)
  }

  // Shaftlar: chang'i oldi -> orqa bug'ular
  const shaftMat = std(0x5a3a22, { roughness: 0.8 })
  for (const z of [-0.5, 0.5]) {
    tilt.add(tubeBetween(new THREE.Vector3(1.2, 0.75, z), new THREE.Vector3(2.5, 0.95, z * 1.15), 0.04, shaftMat))
  }
  // Jilovlar: Santa qo'lidan old bug'ular boshiga
  const reinMat = std(0x3a2a1c, { roughness: 0.85 })
  tilt.add(tubeBetween(new THREE.Vector3(0.1, 1.75, 0.25), new THREE.Vector3(5.6, 1.7, 0.55), 0.018, reinMat))
  tilt.add(tubeBetween(new THREE.Vector3(0.1, 1.75, -0.25), new THREE.Vector3(5.6, 1.7, -0.55), 0.018, reinMat))
  tilt.add(tubeBetween(new THREE.Vector3(0.1, 1.75, 0.25), new THREE.Vector3(3.75, 1.7, 0.6), 0.018, reinMat))

  return { group, tilt, reindeer, pileGifts }
}
