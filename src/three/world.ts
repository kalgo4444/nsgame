import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { foliageColor, freezeStatic, roughenGeometry, std } from './shared'
import { createGingerbreadHouse } from './builders/house'
import { createStreetLamp } from './builders/lamp'
import { createChristmasTree, createMountain, createPineTree, type ChristmasTreeRig } from './builders/tree'
import { createSleighTeam, type SleighRig } from './builders/sleigh'
import { createCar } from './builders/car'
import {
  createBench, createEntranceArch, createFence, createGarlandArch, createMailbox, createMarketStall,
  createSignpost, createStopSign, createStreetStringLights, createTrafficLight,
  type TrafficLightRig,
} from './builders/street'
import { createCookiePlate, createSnowball, createSnowman, createSnowmanAccessories, type SnowballRig } from './builders/snowman'
import { createCarousel, type CarouselRig } from './builders/carousel'
import { createFerrisWheel, type FerrisRig } from './builders/ferris'
import { createSkiHill, type SkiRig } from './builders/ski'
import { createIceRink, createIceTown } from './builders/ice'
import { createDog, createDogTeam, type DogRig, type DogTeamRig } from './builders/dog'
import { createReindeerPen } from './builders/reindeerPen'
import type { ReindeerRig } from './builders/reindeer'
import { createAsphaltTexture, createSnowGroundTexture, getTextures, type TextureSet } from './textures'
import { range, type Rng } from './rng'
import { PLAY_BOUNDS, type CircleCollider } from './player'

export interface HouseSpot {
  x: number
  z: number
  rotY: number
  w: number
  h: number
  d: number
  color: number
  colliderR: number
}

export const HOUSE_SPOTS: readonly HouseSpot[] = [
  // Asosiy ko'cha (z=6) shimoliy tomoni — eshiklar janubga (ko'chaga) qaragan
  { x: -38, z: -2, rotY: 0.1, w: 3.2, h: 2.2, d: 2.8, color: 0xa8743f, colliderR: 2.0 },
  { x: -10.6, z: -2, rotY: 0.45, w: 3.1, h: 2.1, d: 2.7, color: 0xc98d5a, colliderR: 1.9 },
  { x: 11, z: -2, rotY: -0.5, w: 2.9, h: 2.0, d: 2.6, color: 0xb87f4e, colliderR: 1.8 },
  { x: 38, z: -2, rotY: 0.4, w: 3.2, h: 2.2, d: 2.8, color: 0xbd8752, colliderR: 2.0 },
  // Shimoliy ko'cha (z=-16) janubiy tomoni — eshiklar shimolga qaragan
  { x: -19, z: -11.2, rotY: Math.PI - 0.3, w: 3.0, h: 2.0, d: 2.7, color: 0xc98d5a, colliderR: 1.9 },
  { x: 8, z: -11.2, rotY: Math.PI + 0.15, w: 3.3, h: 2.2, d: 2.8, color: 0xd29a66, colliderR: 2.0 },
  { x: 20, z: -11.2, rotY: Math.PI - 0.2, w: 3.0, h: 2.1, d: 2.7, color: 0xb87f4e, colliderR: 1.9 },
  // Shimoliy ko'cha shimoliy tomoni
  { x: -29.5, z: -21.5, rotY: 0.6, w: 3.2, h: 2.2, d: 2.8, color: 0xa8743f, colliderR: 2.0 },
  { x: -8, z: -20.5, rotY: 0.25, w: 3.4, h: 2.3, d: 2.9, color: 0xd29a66, colliderR: 2.1 },
  { x: 1, z: -23.5, rotY: 0.05, w: 3.6, h: 2.5, d: 3.1, color: 0xb57a47, colliderR: 2.3 },
  { x: 20, z: -20.5, rotY: -0.4, w: 3.2, h: 2.2, d: 2.8, color: 0xbd8752, colliderR: 2.0 },
  { x: 29, z: -21, rotY: -0.6, w: 3.0, h: 2.1, d: 2.6, color: 0xc98d5a, colliderR: 1.9 },
  // Asosiy ko'cha janubiy tomoni — eshiklar shimolga qaragan
  { x: -25, z: 13, rotY: Math.PI + 0.5, w: 3.2, h: 2.2, d: 2.8, color: 0xc98d5a, colliderR: 2.0 },
  { x: -9, z: 12.8, rotY: Math.PI - 0.15, w: 3.0, h: 2.0, d: 2.7, color: 0xb87f4e, colliderR: 1.9 },
  { x: 7, z: 13.5, rotY: Math.PI + 0.1, w: 3.4, h: 2.3, d: 2.9, color: 0xd29a66, colliderR: 2.1 },
  { x: 38, z: 13, rotY: Math.PI - 0.35, w: 3.1, h: 2.1, d: 2.7, color: 0xbd8752, colliderR: 1.9 },
  // Tashqi halqa uylari (kengaytirilgan hudud)
  { x: -52, z: -2, rotY: 0.15, w: 3.3, h: 2.2, d: 2.9, color: 0xc98d5a, colliderR: 2.0 },
  { x: 52, z: -2, rotY: -0.3, w: 3.1, h: 2.1, d: 2.7, color: 0xb87f4e, colliderR: 1.9 },
  { x: -52, z: 13, rotY: Math.PI + 0.2, w: 3.2, h: 2.2, d: 2.8, color: 0xd29a66, colliderR: 2.0 },
  { x: 52, z: 13, rotY: Math.PI - 0.25, w: 3.0, h: 2.0, d: 2.7, color: 0xa8743f, colliderR: 1.9 },
  { x: -38, z: -11.2, rotY: Math.PI + 0.1, w: 3.1, h: 2.1, d: 2.7, color: 0xbd8752, colliderR: 1.9 },
  { x: 38, z: -11.2, rotY: Math.PI - 0.15, w: 3.3, h: 2.2, d: 2.9, color: 0xc98d5a, colliderR: 2.0 },
  { x: -38, z: -21, rotY: 0.3, w: 3.0, h: 2.0, d: 2.6, color: 0xb57a47, colliderR: 1.9 },
  { x: 46, z: -20, rotY: -0.5, w: 3.1, h: 2.1, d: 2.7, color: 0xd29a66, colliderR: 1.9 },
]

export interface PineSpot {
  x: number
  z: number
  scale: number
}

// Qarag'aylar: ko'cha bloklari ichida, yo'llardan tashqarida
export const PINE_SPOTS: readonly PineSpot[] = [
  { x: -13.5, z: -3.5, scale: 1.25 },
  { x: -8.5, z: -10.5, scale: 1.1 },
  { x: -33, z: -26, scale: 1.65 },
  { x: 4, z: -9, scale: 1.2 },
  { x: 14.5, z: -2.5, scale: 1.0 },
  { x: -28, z: 1, scale: 1.3 },
  { x: 29, z: 0.8, scale: 1.35 },
  { x: -29, z: -5, scale: 1.5 },
  { x: 27, z: -4, scale: 1.2 },
  { x: -14, z: -20, scale: 1.5 },
  { x: 12, z: -24, scale: 1.3 },
  { x: -30, z: -11, scale: 1.7 },
  { x: 30, z: -12, scale: 1.6 },
  { x: -11, z: 1.2, scale: 0.9 },
  { x: 11.5, z: 1.0, scale: 0.95 },
  { x: -4, z: -19, scale: 1.5 },
  { x: 16, z: -21, scale: 1.4 },
  { x: 28, z: -8, scale: 1.4 },
  { x: -16, z: -21, scale: 1.3 },
  { x: -22, z: 10.8, scale: 1.4 },
  { x: 29, z: 10.5, scale: 1.5 },
  { x: -11, z: 18, scale: 1.3 },
  { x: 16, z: 15, scale: 1.35 },
  { x: 0, z: 15.8, scale: 1.2 },
  { x: -7, z: -25.5, scale: 1.45 },
  { x: 6, z: -19, scale: 1.1 },
  { x: -18, z: -6.5, scale: 1.2 },
  { x: -38, z: -8, scale: 1.5 },
  { x: 38, z: -6, scale: 1.35 },
  { x: -39, z: 15, scale: 1.5 },
  { x: 33, z: 21.5, scale: 1.35 },
  { x: -20, z: -30, scale: 1.6 },
  { x: 18, z: -30, scale: 1.5 },
  { x: -36, z: -28, scale: 1.4 },
  { x: 40, z: -10, scale: 1.3 },
  { x: -40, z: 18, scale: 1.4 },
  { x: 42, z: -4, scale: 1.3 },
  { x: -42, z: -10, scale: 1.5 },
  // Tashqi halqa
  { x: -52, z: -8, scale: 1.5 },
  { x: 52, z: -9, scale: 1.4 },
  { x: -52, z: 20, scale: 1.5 },
  { x: 52, z: 21, scale: 1.4 },
  { x: -48, z: -28, scale: 1.6 },
  { x: 50, z: -32, scale: 1.5 },
  { x: -20, z: -38, scale: 1.5 },
  { x: 16, z: -39, scale: 1.5 },
  { x: -44, z: 26, scale: 1.5 },
  { x: 30, z: 26, scale: 1.4 },
  { x: 56, z: -11, scale: 1.4 },
  { x: -56, z: -19, scale: 1.5 },
]

export const LAMP_XS = [-36, -15, -6, 6, 15, 24, 36] as const
/** Asosiy ko'cha (E-W) markaz chizig'i */
export const ROAD_Z = 6
/** Shimoliy ko'cha (E-W) markaz chizig'i */
export const NORTH_ROAD_Z = -16
/** Kesishgan ko'chalar (N-S) x lari */
export const CROSS_XS = [-24, 24] as const
export const TREE_POS = new THREE.Vector3(0, 0, -1.3)
/** Karusel markazi (it chang'isi shu atrofida aylanadi) */
export const CAROUSEL_POS = new THREE.Vector3(-17, 0, 17)
/** Muz maydoni markazi (katta real katok) */
export const RINK_POS = new THREE.Vector3(38, 0, -30)
/** Katok radiusi (builder bilan bir xil) */
export const RINK_RADIUS = 9
/** Qor odam kvesti build nuqtasi */
export const SNOWMAN_SITE = new THREE.Vector3(13.5, 0, -8.5)
/** To'xtab turgan chana joyi (janubi-sharq chetroqda) */
export const SLEIGH_POS = new THREE.Vector3(43, 0, 18)
export interface DeliveryDoor {
  /** Qorbobo sovg'ani qo'yish uchun turadigan joy (eshik oldida) */
  stand: THREE.Vector3
  /** Ko'cha trotuaridagi yurish chizig'i nuqtasi */
  approach: THREE.Vector3
  /** Sovg'a qo'yiladigan joy (eshik tagida) */
  dropPos: THREE.Vector3
  houseYaw: number
  /** Eshik oldidagi pechenye (yeyilgach yashiriladi) */
  cookie: THREE.Group
  /** Eshik oldidagi dumaloq oltin belgi (sovg'a qo'yilgach yashiriladi) */
  marker: THREE.Mesh
  done: boolean
}

/** Yetkazish tartibi: HOUSE_SPOTS indeksi + trotuar chizig'i z si */
const DELIVERY_CONFIG: ReadonlyArray<{ spot: number; sidewalkZ: number }> = [
  { spot: 3, sidewalkZ: 2.0 },
  { spot: 6, sidewalkZ: -13.0 },
  { spot: 2, sidewalkZ: 2.0 },
  { spot: 10, sidewalkZ: -18.6 },
  { spot: 14, sidewalkZ: 9.8 },
  { spot: 9, sidewalkZ: -18.6 },
  { spot: 1, sidewalkZ: 2.0 },
]

export interface WorldRig {
  group: THREE.Group
  tree: ChristmasTreeRig
  gifts: THREE.Group[]
  colliders: CircleCollider[]
  smokeSources: THREE.Vector3[]
  sleigh: SleighRig
  doors: DeliveryDoor[]
  trafficLights: TrafficLightRig[]
  carousel: CarouselRig
  dogTeam: DogTeamRig
  cat: DogRig
  snowBalls: SnowballRig[]
  snowmanAccessories: THREE.Group
  ferris: FerrisRig
  ski: SkiRig
  penReindeer: ReindeerRig[]
}

export function buildWorld(rng: Rng, seed: number, maxAnisotropy: number): WorldRig {
  const tex: TextureSet = getTextures(seed)
  const group = new THREE.Group()
  const colliders: CircleCollider[] = []
  const smokeSources: THREE.Vector3[] = []

  // ----- Yer -----
  const groundTex = createSnowGroundTexture(seed, maxAnisotropy)
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0xb9c9de,
    map: groundTex,
    bumpMap: tex.noiseBump, bumpScale: 0.3,
    roughness: 0.92,
  })
  const ground = new THREE.Mesh(new THREE.CircleGeometry(132, 64), groundMat)
  ground.rotation.x = -Math.PI / 2
  ground.userData.receiveOnly = true
  group.add(ground)

  // ----- Ko'chalar setkasi (ho'l asfalt): Main (z=6), North (z=-16), kesishgan (±24) -----
  const asphaltTex = createAsphaltTexture(seed, maxAnisotropy)
  const roadMat = new THREE.MeshStandardMaterial({
    map: asphaltTex,
    roughnessMap: tex.wetRoughness,
    bumpMap: tex.noiseBump, bumpScale: 0.25,
    roughness: 0.55, metalness: 0,
  })
  const dummy = new THREE.Object3D()
  const addRoad = (w: number, l: number, x: number, z: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), roadMat)
    m.rotation.x = -Math.PI / 2
    m.position.set(x, 0.02, z)
    m.userData.receiveOnly = true
    group.add(m)
  }
  addRoad(210, 5, 0, ROAD_Z)
  addRoad(210, 4.5, 0, NORTH_ROAD_Z)
  for (const cx of CROSS_XS) {
    addRoad(4.5, 17.5, cx, -5.1)
    addRoad(4.5, 11, cx, -23.8)
    addRoad(4.5, 11, cx, 14)
  }

  // Trotuarlar (ko'tarilgan beton yo'laklar)
  const walkMat = std(0x9aa3ae, { roughness: 0.95 })
  const addWalk = (w: number, d: number, x: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), walkMat)
    m.position.set(x, 0.04, z)
    m.userData.receiveOnly = true
    group.add(m)
  }
  addWalk(210, 1.7, 0, ROAD_Z - 3.35)
  addWalk(210, 1.7, 0, ROAD_Z + 3.35)
  addWalk(210, 1.5, 0, NORTH_ROAD_Z + 2.95)
  addWalk(210, 1.5, 0, NORTH_ROAD_Z - 2.95)
  for (const cx of CROSS_XS) {
    addWalk(1.4, 17.5, cx - 3.05, -5.1)
    addWalk(1.4, 17.5, cx + 3.05, -5.1)
  }

  // Markaziy chiziqlar (dashes) — Main sariq, kesishgan ko'chalar oq
  const dashGeom = new THREE.BoxGeometry(1.3, 0.02, 0.13)
  const dashMat = std(0xf2c14e, { roughness: 0.6, emissive: 0x8a6a14, emissiveIntensity: 0.35 })
  const dashCount = 70
  const dashes = new THREE.InstancedMesh(dashGeom, dashMat, dashCount)
  for (let i = 0; i < dashCount; i++) {
    dummy.position.set(-103.5 + i * 3, 0.035, ROAD_Z)
    dummy.rotation.set(0, 0, 0)
    dummy.scale.setScalar(1)
    dummy.updateMatrix()
    dashes.setMatrixAt(i, dummy.matrix)
  }
  dashes.instanceMatrix.needsUpdate = true
  dashes.userData.noShadow = true
  group.add(dashes)
  const whiteMat = std(0xeef2f8, { roughness: 0.6 })
  const crossDashes = new THREE.InstancedMesh(dashGeom, whiteMat, 12)
  {
    let idx = 0
    for (const cx of CROSS_XS) {
      for (let i = 0; i < 6; i++) {
        dummy.position.set(cx, 0.035, -12 + i * 2.8)
        dummy.rotation.set(0, Math.PI / 2, 0)
        dummy.scale.setScalar(1)
        dummy.updateMatrix()
        crossDashes.setMatrixAt(idx++, dummy.matrix)
      }
    }
  }
  crossDashes.instanceMatrix.needsUpdate = true
  crossDashes.userData.noShadow = true
  group.add(crossDashes)

  // Shimoliy ko'cha chet chiziqlari
  for (const dz of [-2.05, 2.05]) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(210, 0.02, 0.13), whiteMat)
    line.position.set(0, 0.032, NORTH_ROAD_Z + dz)
    line.userData.receiveOnly = true
    group.add(line)
  }

  // Piyodalar o'tish joylari (zebras) — Main da x=-24/0/24, North da x=±24
  const zebraX = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 0.02, 0.55), whiteMat, 25)
  {
    let idx = 0
    const put = (x: number, z: number, rotY: number) => {
      dummy.position.set(x, 0.033, z)
      dummy.rotation.set(0, rotY, 0)
      dummy.scale.setScalar(1)
      dummy.updateMatrix()
      zebraX.setMatrixAt(idx++, dummy.matrix)
    }
    for (const cx of [-24, 0, 24]) {
      for (let i = 0; i < 5; i++) put(cx, ROAD_Z - 1.9 + i * 0.95, 0)
    }
    for (const cx of CROSS_XS) {
      for (let i = 0; i < 5; i++) put(cx - 1.9 + i * 0.95, NORTH_ROAD_Z, Math.PI / 2)
    }
  }
  zebraX.instanceMatrix.needsUpdate = true
  zebraX.userData.noShadow = true
  group.add(zebraX)

  // Lyuklar (asfalt ustidagi dumaloq qopqoqlar)
  const manholeGeom = new THREE.CylinderGeometry(0.45, 0.45, 0.025, 16)
  const manholes = new THREE.InstancedMesh(manholeGeom, std(0x3a4048, { roughness: 0.7, metalness: 0.4 }), 8)
  for (let i = 0; i < 8; i++) {
    dummy.position.set(range(rng, -40, 40), 0.03, ROAD_Z + range(rng, -1.6, 1.6))
    dummy.rotation.set(0, 0, 0)
    dummy.scale.setScalar(1)
    dummy.updateMatrix()
    manholes.setMatrixAt(i, dummy.matrix)
  }
  manholes.instanceMatrix.needsUpdate = true
  manholes.userData.receiveOnly = true
  group.add(manholes)

  // Yo'l chetlaridagi qor bankalari — InstancedMesh
  const bankGeom = new THREE.SphereGeometry(1, 12, 8)
  const bankMat = std(0xf2f6fc, { roughness: 0.95 })
  const bankPositions: THREE.Vector3[] = []
  for (let x = -95; x <= 95; x += 2.1) {
    bankPositions.push(new THREE.Vector3(x + range(rng, -0.4, 0.4), 0, ROAD_Z - 2.75 + range(rng, -0.15, 0.15)))
    bankPositions.push(new THREE.Vector3(x + range(rng, -0.4, 0.4), 0, ROAD_Z + 2.75 + range(rng, -0.15, 0.15)))
  }
  for (let x = -75; x <= 75; x += 2.1) {
    if (CROSS_XS.some((cx) => Math.abs(x - cx) < 3.2)) continue
    bankPositions.push(new THREE.Vector3(x + range(rng, -0.4, 0.4), 0, NORTH_ROAD_Z - 2.45 + range(rng, -0.15, 0.15)))
    bankPositions.push(new THREE.Vector3(x + range(rng, -0.4, 0.4), 0, NORTH_ROAD_Z + 2.45 + range(rng, -0.15, 0.15)))
  }
  const banks = new THREE.InstancedMesh(bankGeom, bankMat, bankPositions.length)
  bankPositions.forEach((p, i) => {
    dummy.position.copy(p)
    dummy.scale.set(range(rng, 0.65, 1.05), range(rng, 0.16, 0.3), range(rng, 0.4, 0.6))
    dummy.rotation.set(0, rng() * Math.PI, 0)
    dummy.updateMatrix()
    banks.setMatrixAt(i, dummy.matrix)
  })
  dummy.scale.setScalar(1)
  dummy.rotation.set(0, 0, 0)
  banks.instanceMatrix.needsUpdate = true
  banks.userData.noShadow = true
  group.add(banks)

  // ----- Markaziy archa -----
  const tree = createChristmasTree(tex, rng)
  tree.group.position.copy(TREE_POS)
  group.add(tree.group)
  colliders.push({ x: TREE_POS.x, z: TREE_POS.z, r: 1.35 })

  // ----- To'xtab turgan chana (janubi-sharq chetroqda) + sovg'alar uyumi -----
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(13, 5.5), roadMat)
  pad.rotation.x = -Math.PI / 2
  pad.position.set(40.5, 0.018, SLEIGH_POS.z)
  pad.userData.receiveOnly = true
  group.add(pad)
  for (const lx of [36, 39, 42, 45]) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 5.1), whiteMat)
    line.position.set(lx, 0.03, SLEIGH_POS.z)
    line.userData.receiveOnly = true
    group.add(line)
  }
  const sleigh = createSleighTeam(tex)
  sleigh.group.position.copy(SLEIGH_POS)
  sleigh.group.rotation.y = Math.PI
  group.add(sleigh.group)
  colliders.push(
    { x: SLEIGH_POS.x, z: SLEIGH_POS.z, r: 1.8 },
    { x: 40, z: SLEIGH_POS.z, r: 1.7 },
    { x: 38.2, z: SLEIGH_POS.z, r: 1.3 },
  )
  const gifts: THREE.Group[] = [...sleigh.pileGifts]
  for (const g of gifts) {
    g.userData.homeParent = true
    g.userData.delivered = false
  }

  // ----- Pishiriq uylar -----
  for (const spot of HOUSE_SPOTS) {
    const house = createGingerbreadHouse(spot.w, spot.h, spot.d, spot.color, tex, rng)
    house.group.position.set(spot.x, 0, spot.z)
    house.group.rotation.y = spot.rotY
    group.add(house.group)
    colliders.push({ x: spot.x, z: spot.z, r: spot.colliderR })
    const world = house.smokeLocal.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), spot.rotY)
    world.x += spot.x
    world.z += spot.z
    smokeSources.push(world)
  }

  // ----- Yetkazish eshiklari + pechenye tarelkalari -----
  const doors: DeliveryDoor[] = []
  for (const cfg of DELIVERY_CONFIG) {
    const spot = HOUSE_SPOTS[cfg.spot]!
    const up = new THREE.Vector3(0, 1, 0)
    const toWorld = (lx: number, lz: number) => new THREE.Vector3(lx, 0, lz)
      .applyAxisAngle(up, spot.rotY)
      .add(new THREE.Vector3(spot.x, 0, spot.z))
    const doorLocalX = -spot.w * 0.22
    const stand = toWorld(doorLocalX, spot.d / 2 + 0.85)
    const dropPos = toWorld(doorLocalX, spot.d / 2 + 0.35)
    const plate = createCookiePlate()
    plate.group.position.copy(toWorld(doorLocalX + 0.95, spot.d / 2 + 0.8))
    plate.group.rotation.y = spot.rotY
    group.add(plate.group)
    const marker = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.05, 10, 36),
      new THREE.MeshStandardMaterial({
        color: 0xf2b134, emissive: 0xf2a21c, emissiveIntensity: 1.2, roughness: 0.35,
      }),
    )
    marker.rotation.x = Math.PI / 2
    marker.position.set(dropPos.x, 0.06, dropPos.z)
    marker.userData.noShadow = true
    group.add(marker)
    doors.push({
      stand,
      approach: new THREE.Vector3(stand.x, 0, cfg.sidewalkZ),
      dropPos,
      houseYaw: spot.rotY,
      cookie: plate.cookie,
      marker,
      done: false,
    })
  }

  // ----- Qarag'aylar -----
  for (const spot of PINE_SPOTS) {
    const pine = createPineTree(spot.scale, tex, rng)
    pine.position.set(spot.x, 0, spot.z)
    pine.rotation.y = rng() * Math.PI * 2
    group.add(pine)
    colliders.push({ x: spot.x, z: spot.z, r: 0.55 * spot.scale })
  }

  // ----- Ko'cha chiroqlari -----
  for (const x of LAMP_XS) {
    const lamp = createStreetLamp(tex)
    lamp.position.set(x, 0, ROAD_Z - 3.4)
    group.add(lamp)
    colliders.push({ x, z: ROAD_Z - 3.4, r: 0.3 })
  }
  for (const x of [-18, 0, 18]) {
    const lamp = createStreetLamp(tex)
    lamp.position.set(x, 0, NORTH_ROAD_Z + 2.6)
    lamp.traverse((o) => {
      if ((o as THREE.Light).isLight) o.userData.qualityLight = 'detail'
    })
    group.add(lamp)
    colliders.push({ x, z: NORTH_ROAD_Z + 2.6, r: 0.3 })
  }

  // Chiroq ustunlari orasidagi string-garlandlar (Main + North ko'chalari, instanced)
  {
    const spans: Array<{ x1: number; z1: number; x2: number; z2: number }> = []
    for (let i = 0; i < LAMP_XS.length - 1; i++) {
      spans.push({ x1: LAMP_XS[i]!, z1: ROAD_Z - 3.4, x2: LAMP_XS[i + 1]!, z2: ROAD_Z - 3.4 })
    }
    for (const [x1, x2] of [[-18, 0], [0, 18]] as const) {
      spans.push({ x1, z1: NORTH_ROAD_Z + 2.6, x2, z2: NORTH_ROAD_Z + 2.6 })
    }
    group.add(createStreetStringLights(spans))
  }

  // ----- Svetaforlar va "to'xtash" belgilari -----
  const trafficLights: TrafficLightRig[] = []
  for (const [x, z, phase] of [[-26.9, 1.3, 0], [26.9, 10.6, 6]] as const) {
    const tl = createTrafficLight(phase)
    tl.group.position.set(x, 0, z)
    group.add(tl.group)
    trafficLights.push(tl)
    colliders.push({ x, z, r: 0.3 })
  }
  for (const [x, z] of [[-21.1, 10.9], [21.1, 1.2]] as const) {
    const sign = createStopSign()
    sign.position.set(x, 0, z)
    group.add(sign)
    colliders.push({ x, z, r: 0.25 })
  }

  // ----- Turgan mashinalar (ko'cha chetida) -----
  for (const [x, z, rot] of [[-34, 4.35, 0], [36, 7.65, Math.PI]] as const) {
    const parked = createCar(tex)
    parked.group.position.set(x, 0, z)
    parked.group.rotation.y = rot
    group.add(parked.group)
    colliders.push({ x, z, r: 2.1 })
  }

  // ----- Qish yarmarkasi (janubi-g'arb, Main ko'chasi janubida) -----
  const stallColors = [0xb51f24, 0x2c6b3e, 0x2c5f9e] as const
  ;([[-36, 10.6], [-32, 10.7], [-28, 10.6]] as const).forEach(([x, z], i) => {
    const stall = createMarketStall(stallColors[i]!, tex, rng)
    stall.position.set(x, 0, z)
    stall.rotation.y = Math.PI + (i - 1) * 0.06
    group.add(stall)
    colliders.push({ x, z, r: 1.7 })
  })

  // ----- Muz maydoni (katok, ustida yurish mumkin) -----
  const rink = createIceRink(RINK_RADIUS, tex, rng)
  rink.position.copy(RINK_POS)
  group.add(rink)

  // ----- Qor odamlar oilasi (katok shimoli-sharqida) -----
  const snowmanA = createSnowman(tex, 0x232830)
  snowmanA.position.set(34, 0, -19.6)
  snowmanA.rotation.y = -0.7
  group.add(snowmanA)
  colliders.push({ x: 34, z: -19.6, r: 0.65 })
  const snowmanB = createSnowman(tex, 0xb51f24)
  snowmanB.position.set(32.8, 0, -19)
  snowmanB.rotation.y = -0.4
  snowmanB.scale.setScalar(0.58)
  group.add(snowmanB)
  colliders.push({ x: 32.8, z: -19, r: 0.4 })

  // ----- Karusel (janubi-g'arb) -----
  const carousel = createCarousel(tex)
  carousel.group.position.copy(CAROUSEL_POS)
  group.add(carousel.group)
  colliders.push({ x: CAROUSEL_POS.x, z: CAROUSEL_POS.z, r: 3.9 })

  // ----- Yo'l ustidagi girlanda arkalari -----
  for (const x of [-16, 8, 16]) {
    const arch = createGarlandArch(tex)
    arch.position.set(x, 0, ROAD_Z)
    arch.rotation.y = Math.PI / 2
    group.add(arch)
    colliders.push({ x, z: ROAD_Z - 2.8, r: 0.28 }, { x, z: ROAD_Z + 2.8, r: 0.28 })
  }

  // ----- Ko'rish g'ildiragi (shimoli-g'arb) -----
  const ferris = createFerrisWheel(tex)
  ferris.group.position.set(-44, 0, -30)
  group.add(ferris.group)
  colliders.push({ x: -44, z: -30, r: 4 })

  // ----- Chang'i tepaligi + lift (janubi-g'arb) -----
  const ski = createSkiHill(tex)
  ski.group.position.set(-50, 0, 26)
  group.add(ski.group)
  colliders.push({ x: -50, z: 26, r: 11 })

  // ----- Muz shaharchasi (katok g'arbida) -----
  const iceTown = createIceTown()
  iceTown.position.set(16, 0, -25)
  group.add(iceTown)
  colliders.push(
    { x: 13, z: -25, r: 1.3 },
    { x: 16.5, z: -23.5, r: 1.1 },
    { x: 19.6, z: -26.2, r: 1.6 },
  )

  // ----- Bug'u qo'rag'i (chana yonida) -----
  const pen = createReindeerPen(tex)
  pen.group.position.set(32, 0, 10)
  group.add(pen.group)
  for (let px = 28.5; px <= 35.5; px += 1.75) {
    colliders.push({ x: px, z: 7, r: 0.3 })
    if (Math.abs(px - 32) > 1.2) colliders.push({ x: px, z: 13, r: 0.3 })
  }
  for (const pz of [8.5, 10.5, 12.5]) {
    colliders.push({ x: 28, z: pz, r: 0.3 }, { x: 36, z: pz, r: 0.3 })
  }

  // ----- Kirish arkasi (asosiy ko'cha g'arb boshi) + belgi ustuni -----
  const entrance = createEntranceArch()
  entrance.position.set(-56, 0, ROAD_Z)
  entrance.rotation.y = Math.PI / 2
  group.add(entrance)
  colliders.push({ x: -56, z: ROAD_Z - 3.5, r: 0.55 }, { x: -56, z: ROAD_Z + 3.5, r: 0.55 })
  const signpost = createSignpost(['CHANAGA', 'KATOK', 'YARMARKA'])
  signpost.position.set(27, 0, 10.8)
  signpost.rotation.y = -0.4
  group.add(signpost)
  colliders.push({ x: 27, z: 10.8, r: 0.25 })

  // ----- Pochta qutisi va skameykalar -----
  const mailbox = createMailbox(tex)
  mailbox.position.set(6.6, 0, 1.1)
  mailbox.rotation.y = 0.5
  group.add(mailbox)
  colliders.push({ x: 6.6, z: 1.1, r: 0.35 })
  const benchA = createBench(tex)
  benchA.position.set(-3.6, 0, -4.4)
  benchA.rotation.y = 0.85
  group.add(benchA)
  colliders.push({ x: -3.6, z: -4.4, r: 0.7 })
  const benchB = createBench(tex)
  benchB.position.set(15.5, 0, -11)
  benchB.rotation.y = Math.PI
  group.add(benchB)
  colliders.push({ x: 15.5, z: -11, r: 0.7 })

  // ----- Chegaradagi panjaralar (bezak) -----
  for (const [x, z, rot] of [[-14, -43.2, 0], [14, -43.2, 0], [-14, 31.2, 0], [14, 31.2, 0]] as const) {
    const fence = createFence(11)
    fence.position.set(x, 0, z)
    fence.rotation.y = rot
    group.add(fence)
  }

  // ----- It chang'isi va skameykadagi mushuk -----
  const dogTeam = createDogTeam(tex)
  group.add(dogTeam.group)
  const cat = createDog(tex, 0x3a3f4a)
  cat.group.position.set(-3.6, 0.62, -4.4)
  cat.group.rotation.y = 0.85 - Math.PI / 2
  cat.group.scale.setScalar(0.42)
  group.add(cat.group)

  // ----- Qor odam kvesti: itariladigan sharlar + build halqasi -----
  const siteRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.78, 0.06, 10, 36),
    std(0x9fd4e8, { emissive: 0x3a7ca8, emissiveIntensity: 0.9, roughness: 0.4 }),
  )
  siteRing.rotation.x = Math.PI / 2
  siteRing.position.set(SNOWMAN_SITE.x, 0.06, SNOWMAN_SITE.z)
  siteRing.userData.noShadow = true
  group.add(siteRing)
  const snowBalls: SnowballRig[] = [
    createSnowball(0.55, tex, new THREE.Vector3(-13, 0, -0.5),
      new THREE.Vector3(SNOWMAN_SITE.x, 0, SNOWMAN_SITE.z)),
    createSnowball(0.42, tex, new THREE.Vector3(24, 0, 11),
      new THREE.Vector3(SNOWMAN_SITE.x, 0.95, SNOWMAN_SITE.z)),
    createSnowball(0.32, tex, new THREE.Vector3(-2, 0, -26.5),
      new THREE.Vector3(SNOWMAN_SITE.x, 1.72, SNOWMAN_SITE.z)),
  ]
  for (const b of snowBalls) group.add(b.group)
  const snowmanAccessories = createSnowmanAccessories()
  snowmanAccessories.position.copy(SNOWMAN_SITE)
  snowmanAccessories.rotation.y = 0.5
  group.add(snowmanAccessories)

  // ----- Qor uyumlari (instanced, joylarni colliders'dan uzoq tanlaymiz) -----
  const pileSpots: Array<{ x: number; z: number; s: number }> = []
  let guard = 0
  while (pileSpots.length < 30 && guard++ < 800) {
    const a = rng() * Math.PI * 2
    const r = range(rng, 3.5, 62)
    const x = Math.cos(a) * r
    const z = Math.sin(a) * r * 0.75 - 2
    if (Math.abs(z - ROAD_Z) < 3.2) continue
    if (Math.abs(z - NORTH_ROAD_Z) < 2.9) continue
    if (CROSS_XS.some((cx) => Math.abs(x - cx) < 2.9) && z > -15 && z < 4.5) continue
    if (Math.hypot(x - TREE_POS.x, z - TREE_POS.z) < 3) continue
    if (Math.hypot(x - RINK_POS.x, z - RINK_POS.z) < 7) continue
    if (Math.hypot(x - SNOWMAN_SITE.x, z - SNOWMAN_SITE.z) < 2.5) continue
    if (Math.abs(x) > 61 || z < -43 || z > 31) continue
    if (colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 1.2)) continue
    pileSpots.push({ x, z, s: range(rng, 0.7, 1.6) })
  }
  const piles = new THREE.InstancedMesh(bankGeom, bankMat, pileSpots.length)
  pileSpots.forEach((p, i) => {
    dummy.position.set(p.x, 0, p.z)
    dummy.scale.set(p.s, p.s * 0.35, p.s * 0.8)
    dummy.rotation.set(0, rng() * Math.PI, 0)
    dummy.updateMatrix()
    piles.setMatrixAt(i, dummy.matrix)
  })
  dummy.scale.setScalar(1)
  dummy.rotation.set(0, 0, 0)
  piles.instanceMatrix.needsUpdate = true
  piles.userData.noShadow = true
  group.add(piles)

  // ----- Tog'lar (shimol + janub ufqi, 360°) -----
  const mountainSpots: Array<[number, number, number, number]> = [
    [-70, -82, 28, 24],
    [-26, -92, 32, 26],
    [16, -90, 30, 25],
    [58, -78, 26, 21],
    [84, -58, 22, 18],
    [-86, -52, 24, 20],
    [-40, 76, 26, 21],
    [36, 80, 28, 23],
    // Chegarani to'liq o'rash uchun: shimol/janub markazi, sharq/g'arb janubi, janubi-sharq/g'arb burchaklari
    [0, -98, 30, 24],
    [0, 88, 28, 22],
    [-92, 24, 24, 20],
    [92, 20, 25, 21],
    [-64, 64, 24, 19],
    [64, 64, 24, 19],
  ]
  for (const [x, z, w, h] of mountainSpots) {
    const m = createMountain(w, h, tex, rng)
    m.position.set(x, 0, z)
    m.rotation.y = rng() * Math.PI
    group.add(m)
  }
  // Yon tog'lar (chuqurlik)
  const side1 = createMountain(24, 20, tex, rng)
  side1.position.set(-88, 0, -24)
  group.add(side1)
  const side2 = createMountain(25, 21, tex, rng)
  side2.position.set(90, 0, -26)
  group.add(side2)

  // ----- Chegara halqasi: instanced archalar + toshlar (2 draw-call; alohida daraxtlar bo'lsa ~46×3 bo'lardi) -----
  // Maydon (PLAY_BOUNDS) tashqarisi: o'yinchi yetib bormaydi, to'siq (collider) kerak emas.
  const perimeterPines: PineSpot[] = []
  {
    const margin = 9
    const jitter = (a: number) => range(rng, -a, a)
    const pineScale = () => range(rng, 1.5, 2.3)
    for (let x = PLAY_BOUNDS.minX - margin; x <= PLAY_BOUNDS.maxX + margin; x += 10) {
      perimeterPines.push({ x: x + jitter(2), z: PLAY_BOUNDS.minZ - margin + jitter(2), scale: pineScale() })
      perimeterPines.push({ x: x + jitter(2), z: PLAY_BOUNDS.maxZ + margin + jitter(2), scale: pineScale() })
    }
    for (let z = PLAY_BOUNDS.minZ - margin + 10; z <= PLAY_BOUNDS.maxZ + margin - 10; z += 10) {
      perimeterPines.push({ x: PLAY_BOUNDS.minX - margin + jitter(2), z: z + jitter(2), scale: pineScale() })
      perimeterPines.push({ x: PLAY_BOUNDS.maxX + margin + jitter(2), z: z + jitter(2), scale: pineScale() })
    }

    // Bitta pine shabloni: 4 konus (createPineTree bilan bir xil qatlamlar) + tanasi + qor uchi, vertex ranglarda
    const colored = (geom: THREE.BufferGeometry, hex: number): THREE.BufferGeometry => {
      const c = new THREE.Color(hex)
      const n = geom.attributes.position!.count
      const arr = new Float32Array(n * 3)
      for (let i = 0; i < n; i++) {
        arr[i * 3] = c.r
        arr[i * 3 + 1] = c.g
        arr[i * 3 + 2] = c.b
      }
      geom.setAttribute('color', new THREE.BufferAttribute(arr, 3))
      return geom
    }
    const pineLayers = [
      { r: 1.25, y: 1.55, h: 1.7, snow: 0.22 },
      { r: 0.95, y: 2.45, h: 1.5, snow: 0.22 },
      { r: 0.62, y: 3.25, h: 1.35, snow: 0.22 },
      { r: 0.3, y: 3.95, h: 1.0, snow: 0.5 },
    ] as const
    const parts: THREE.BufferGeometry[] = []
    const trunkGeom = new THREE.CylinderGeometry(0.13, 0.19, 1.1, 8)
    trunkGeom.translate(0, 0.55, 0)
    parts.push(colored(trunkGeom, 0x6b4a33))
    for (const l of pineLayers) {
      const cone = new THREE.ConeGeometry(l.r, l.h, 16, 4)
      roughenGeometry(cone, 0.16, rng, foliageColor(rng, l.snow))
      cone.translate(0, l.y, 0)
      parts.push(cone)
    }
    const tipGeom = new THREE.SphereGeometry(0.16, 10, 8)
    tipGeom.scale(1, 0.55, 1)
    tipGeom.translate(0, 4.42, 0)
    parts.push(colored(tipGeom, 0xf4f8ff))
    const merged = mergeGeometries(parts.map((g) => g.index ? g.toNonIndexed() : g), false)
    if (merged) {
      const pineMat = std(0xffffff, { vertexColors: true, roughness: 0.95, bumpMap: tex.needleBump, bumpScale: 0.5 })
      const pinesMesh = new THREE.InstancedMesh(merged, pineMat, perimeterPines.length)
      perimeterPines.forEach((spot, i) => {
        dummy.position.set(spot.x, 0, spot.z)
        dummy.rotation.set(0, rng() * Math.PI * 2, 0)
        dummy.scale.setScalar(spot.scale)
        dummy.updateMatrix()
        pinesMesh.setMatrixAt(i, dummy.matrix)
      })
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(1)
      pinesMesh.instanceMatrix.needsUpdate = true
      pinesMesh.userData.noShadow = true
      pinesMesh.frustumCulled = false
      group.add(pinesMesh)
    }

    // Toshlardan ichki halqa (archalardan biroz ichkarida, maydon tashqarisida)
    const rockSpots: Array<{ x: number; z: number }> = []
    const rockMargin = 5
    for (let x = PLAY_BOUNDS.minX - rockMargin; x <= PLAY_BOUNDS.maxX + rockMargin; x += 13) {
      rockSpots.push({ x: x + jitter(2.5), z: PLAY_BOUNDS.minZ - rockMargin + jitter(1.5) })
      rockSpots.push({ x: x + jitter(2.5), z: PLAY_BOUNDS.maxZ + rockMargin + jitter(1.5) })
    }
    for (let z = PLAY_BOUNDS.minZ - rockMargin + 13; z <= PLAY_BOUNDS.maxZ + rockMargin - 13; z += 13) {
      rockSpots.push({ x: PLAY_BOUNDS.minX - rockMargin + jitter(1.5), z: z + jitter(2.5) })
      rockSpots.push({ x: PLAY_BOUNDS.maxX + rockMargin + jitter(1.5), z: z + jitter(2.5) })
    }
    const rockMesh = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 0),
      std(0x8a939e, { roughness: 0.95 }),
      rockSpots.length,
    )
    rockSpots.forEach((spot, i) => {
      const s = range(rng, 0.8, 2.2)
      dummy.position.set(spot.x, s * 0.3, spot.z)
      dummy.rotation.set(0, rng() * Math.PI * 2, 0)
      dummy.scale.set(s, s * range(rng, 0.5, 0.75), s * range(rng, 0.8, 1.1))
      dummy.updateMatrix()
      rockMesh.setMatrixAt(i, dummy.matrix)
    })
    dummy.rotation.set(0, 0, 0)
    dummy.scale.setScalar(1)
    rockMesh.instanceMatrix.needsUpdate = true
    rockMesh.userData.noShadow = true
    rockMesh.frustumCulled = false
    group.add(rockMesh)
  }

  // ----- Qo'shimcha yorug'lik dog'lari + o'yinchoqlar (arzon: 0 ta yangi chiroq, 2 ta InstancedMesh) -----
  // Real PointLight qo'shilmadi — har biri har pikselga qo'shimcha hisob beradi. Dog'lar mavjud
  // radial tekstura (tex.snowSprite) + bitta additive material bilan, o'yinchoqlar bitta instanced
  // sfera bilan beriladi: jami +2 draw-call, yangi tekstura/geometriya/material deyarli yo'q.
  {
    interface Pool { x: number; y: number; z: number; sx: number; sz: number; rotY: number; color: number; dim: number }
    const pools: Pool[] = []
    const warm = 0xffbe78
    // Uy derazalari oldidagi iliq yorug'lik (real chiroq 'detail' sifatida o'chirilgan edi — endi soxta dog')
    for (const spot of HOUSE_SPOTS) {
      const fx = spot.x + Math.sin(spot.rotY) * (spot.d / 2 + 0.9)
      const fz = spot.z + Math.cos(spot.rotY) * (spot.d / 2 + 0.9)
      pools.push({ x: fx, y: 0.09, z: fz, sx: spot.w * 0.8, sz: 1.6, rotY: spot.rotY, color: warm, dim: 0.4 })
    }
    pools.push(
      { x: TREE_POS.x, y: 0.09, z: TREE_POS.z, sx: 3.0, sz: 3.0, rotY: 0, color: warm, dim: 0.5 },
      { x: CAROUSEL_POS.x, y: 0.09, z: CAROUSEL_POS.z, sx: 4.6, sz: 4.6, rotY: 0, color: warm, dim: 0.42 },
      { x: RINK_POS.x, y: 0.115, z: RINK_POS.z, sx: 7.6, sz: 7.6, rotY: 0, color: 0xaaccee, dim: 0.3 },
      { x: -44, y: 0.09, z: -30, sx: 5.5, sz: 5.5, rotY: 0, color: 0xffd9a0, dim: 0.28 },
      { x: -56, y: 0.09, z: ROAD_Z, sx: 3.8, sz: 2.0, rotY: Math.PI / 2, color: warm, dim: 0.38 },
      { x: SLEIGH_POS.x, y: 0.09, z: SLEIGH_POS.z, sx: 3.2, sz: 3.2, rotY: 0, color: warm, dim: 0.38 },
    )
    // Yarmarka do'konlari oldi (ko'chaga qarab)
    for (const [x, z] of [[-36, 9.3], [-32, 9.4], [-28, 9.3]] as const) {
      pools.push({ x, y: 0.09, z, sx: 2.2, sz: 1.6, rotY: 0, color: warm, dim: 0.42 })
    }
    const poolGeom = new THREE.CircleGeometry(1, 24)
    poolGeom.rotateX(-Math.PI / 2)
    const poolMat = new THREE.MeshBasicMaterial({
      map: tex.snowSprite, transparent: true, opacity: 0.22,
      depthWrite: false, blending: THREE.AdditiveBlending,
    })
    const poolMesh = new THREE.InstancedMesh(poolGeom, poolMat, pools.length)
    const poolColor = new THREE.Color()
    pools.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z)
      dummy.rotation.set(0, p.rotY, 0)
      dummy.scale.set(p.sx, 1, p.sz)
      dummy.updateMatrix()
      poolMesh.setMatrixAt(i, dummy.matrix)
      poolMesh.setColorAt(i, poolColor.setHex(p.color).multiplyScalar(p.dim))
    })
    dummy.scale.setScalar(1)
    dummy.rotation.set(0, 0, 0)
    poolMesh.instanceMatrix.needsUpdate = true
    if (poolMesh.instanceColor) poolMesh.instanceColor.needsUpdate = true
    poolMesh.renderOrder = 3
    poolMesh.userData.noShadow = true
    poolMesh.frustumCulled = false
    group.add(poolMesh)

    // O'yinchoqlar (sharlar): girlanda arkalari, chiroq stringlari, kirish arkasi va markaziy qarag'aylar
    const baubles: Array<{ pos: THREE.Vector3; s: number }> = []
    const addBauble = (x: number, y: number, z: number, s = 1) => {
      baubles.push({ pos: new THREE.Vector3(x, y, z), s })
    }
    for (const ax of [-16, 8, 16]) {
      for (const f of [0.28, 0.5, 0.72]) {
        addBauble(ax, 3.95 - Math.sin(f * Math.PI) * 0.95 - 0.24, ROAD_Z - 2.8 + f * 5.6)
      }
    }
    const strandMid = (x1: number, x2: number, z: number) => {
      const sag = THREE.MathUtils.clamp(Math.abs(x2 - x1) * 0.08, 0.35, 1.15)
      addBauble((x1 + x2) / 2, 3.38 - sag - 0.2, z)
    }
    for (let i = 0; i < LAMP_XS.length - 1; i++) strandMid(LAMP_XS[i]!, LAMP_XS[i + 1]!, ROAD_Z - 3.4)
    for (const [x1, x2] of [[-18, 0], [0, 18]] as const) strandMid(x1, x2, NORTH_ROAD_Z + 2.6)
    for (const dz of [-2, 0, 2]) addBauble(-56, 4.5, ROAD_Z + dz)
    // Faqat markazga eng yaqin 8 ta qarag'ay bezatiladi (hammasi emas — me'yorida)
    const pineLevels = [[1.35, 1.08], [2.15, 0.88], [2.95, 0.64], [3.65, 0.4]] as const
    const nearPines = [...PINE_SPOTS]
      .sort((a, b) => Math.hypot(a.x - TREE_POS.x, a.z - TREE_POS.z) - Math.hypot(b.x - TREE_POS.x, b.z - TREE_POS.z))
      .slice(0, 8)
    nearPines.forEach((spot, pi) => {
      for (let i = 0; i < 6; i++) {
        const [ly, lr] = pineLevels[i % pineLevels.length]!
        const a = i * 2.4 + pi * 1.7
        const r = lr * spot.scale * 0.95
        addBauble(spot.x + Math.cos(a) * r, ly * spot.scale, spot.z + Math.sin(a) * r, spot.scale)
      }
    })
    const baubleMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.09, 10, 8),
      std(0xffffff, { roughness: 0.22, metalness: 0.35 }),
      baubles.length,
    )
    const baubleColors = [0xd92b2b, 0xf2b134, 0x3f8fe2, 0xe260b0, 0xc0c8d8] as const
    baubles.forEach((b, i) => {
      dummy.position.copy(b.pos)
      dummy.scale.setScalar(b.s)
      dummy.updateMatrix()
      baubleMesh.setMatrixAt(i, dummy.matrix)
      baubleMesh.setColorAt(i, poolColor.setHex(baubleColors[i % baubleColors.length]!))
    })
    dummy.scale.setScalar(1)
    baubleMesh.instanceMatrix.needsUpdate = true
    if (baubleMesh.instanceColor) baubleMesh.instanceColor.needsUpdate = true
    baubleMesh.userData.noShadow = true
    baubleMesh.frustumCulled = false
    group.add(baubleMesh)
  }

  // ----- Barcha daraxtlar + elementlar chiroqlari: bitta InstancedMesh (1 draw-call, 0 ta yangi chiroq) -----
  // MeshBasicMaterial ranglari (instanceColor) — yoritish hisobisiz, shu sabab jonli ko'rinadi va bepul.
  {
    const bulbs: Array<{ x: number; y: number; z: number; s: number }> = []
    const add = (x: number, y: number, z: number, s = 1) => { bulbs.push({ x, y, z, s }) }
    // Lokal (lx,lz) nuqtani rotY+ofset bilan dunyoga o'tkazish (uylar, do'konlar, muz arka)
    const addRotated = (lx: number, y: number, lz: number, rotY: number, ox: number, oz: number, s = 1) => {
      const c = Math.cos(rotY)
      const sn = Math.sin(rotY)
      add(ox + lx * c + lz * sn, y, oz - lx * sn + lz * c, s)
    }

    // Qarag'aylar (hammasi: PINE_SPOTS + chegara halqasi): konus sirtiga spiral — 2.25 aylana, radius torayadi
    const pineLayers = [[1.25, 1.55, 1.7], [0.95, 2.45, 1.5], [0.62, 3.35, 1.45], [0.3, 3.95, 1.0]] as const
    const pineRadius = (y: number): number => {
      let r = 0
      for (const [lr, cy, h] of pineLayers) {
        const base = cy - h / 2
        const top = cy + h / 2
        if (y >= base && y <= top) r = Math.max(r, lr * (top - y) / h)
      }
      return r * 1.04
    }
    for (const spot of [...PINE_SPOTS, ...perimeterPines]) {
      const n = Math.round(12 * spot.scale)
      const a0 = spot.x * 1.37 + spot.z * 2.11
      for (let i = 0; i < n; i++) {
        const f = n > 1 ? i / (n - 1) : 0
        const ly = 1.0 + f * 3.1
        const a = a0 + f * Math.PI * 4.5
        const r = pineRadius(ly) * spot.scale
        add(spot.x + Math.cos(a) * r, ly * spot.scale, spot.z + Math.sin(a) * r, spot.scale)
      }
    }

    // Uylar: tom etagi (glazur chiziq) bo'ylab qator
    for (const spot of HOUSE_SPOTS) {
      for (let i = 0; i < 7; i++) {
        const lx = -spot.w / 2 + 0.35 + i * ((spot.w - 0.7) / 6)
        addRotated(lx, spot.h + 0.08, spot.d / 2 + 0.36, spot.rotY, spot.x, spot.z, 1.1)
      }
    }

    // Girlanda arkalari: ustunlar atrofida spiral (gorizontal qatorlar allaqachon bor edi)
    for (const ax of [-16, 8, 16]) {
      for (const dz of [-2.8, 2.8]) {
        for (let y = 0.7; y <= 3.9; y += 0.4) {
          const a = y * 2.2
          add(ax + Math.cos(a) * 0.17, y, ROAD_Z + dz + Math.sin(a) * 0.17)
        }
      }
    }
    // Kirish arkasi ustunlari: yo'lga qaragan yuzida ustun bo'ylab
    for (const dz of [-3.5, 3.5]) {
      for (let y = 0.8; y <= 4.8; y += 0.5) add(-56, y, ROAD_Z + dz - Math.sign(dz) * 0.42)
    }
    // Muz arka (IceTown): ustunlar + to'sin osti
    for (const lx of [-1.4, 1.4]) {
      for (let y = 0.5; y <= 2.5; y += 0.5) addRotated(lx, y, 0.28, -0.3, 19.6, -26.2)
    }
    for (let lx = -1.4; lx <= 1.41; lx += 0.7) addRotated(lx, 2.5, 0.28, -0.3, 19.6, -26.2)
    // Muz archa (IceTown): kichik spiral
    for (let i = 0; i < 8; i++) {
      const f = i / 7
      const a = i * 2.4 + 0.8
      const r = (1.25 - f * 0.75) * 1.04
      add(16.5 + Math.cos(a) * r, 1.0 + f * 2.6, -23.2 + Math.sin(a) * r)
    }

    // Karusel asos halqasi va ko'rish g'ildiragi asos halqasi (statik qismlar; tom/g'ildirak lampalari allaqachon bor)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2
      add(CAROUSEL_POS.x + Math.cos(a) * 3.65, 0.32, CAROUSEL_POS.z + Math.sin(a) * 3.65)
      add(-44 + Math.cos(a) * 5.3, 0.32, -30 + Math.sin(a) * 5.3)
    }
    // Katok borti relsi bo'ylab (janubiy kirish bo'shlig'isiz)
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2
      let diff = Math.abs(a - Math.PI / 2)
      diff = Math.min(diff, Math.PI * 2 - diff)
      if (diff < 0.3) continue
      add(RINK_POS.x + Math.cos(a) * RINK_RADIUS, 0.78, RINK_POS.z + Math.sin(a) * RINK_RADIUS)
    }
    // Yarmarka do'konlari: tom tizmagida qator
    ;([[-36, 10.6], [-32, 10.7], [-28, 10.6]] as const).forEach(([x, z], i) => {
      const rotY = Math.PI + (i - 1) * 0.06
      for (let k = 0; k < 5; k++) addRotated(-1.1 + k * 0.55, 3.12, 0.2, rotY, x, z, 1.1)
    })
    // Chang'i kulbalari tizmalari (hillY formulasi bilan: asos + tom tepasi)
    for (const lx of [-0.9, -0.3, 0.3, 0.9]) add(-37.7 + lx, 3.0, 27.2, 1.1)
    for (const lx of [-0.9, -0.3, 0.3, 0.9]) add(-49.8 + lx, 5.8, 28.2, 1.1)
    // Bosh archa taglik halqasi
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      add(TREE_POS.x + Math.cos(a) * 0.64, 0.36, TREE_POS.z + Math.sin(a) * 0.64, 1.1)
    }

    const bulbMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.055, 8, 6),
      new THREE.MeshBasicMaterial(),
      bulbs.length,
    )
    const palette = [0xe02323, 0xf2b134, 0x3fae5a, 0x5aa2e2, 0xe8730c, 0xe260b0] as const
    const bulbColor = new THREE.Color()
    bulbs.forEach((b, i) => {
      dummy.position.set(b.x, b.y, b.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(b.s)
      dummy.updateMatrix()
      bulbMesh.setMatrixAt(i, dummy.matrix)
      bulbMesh.setColorAt(i, bulbColor.setHex(palette[i % palette.length]!).multiplyScalar(1.35))
    })
    dummy.scale.setScalar(1)
    bulbMesh.instanceMatrix.needsUpdate = true
    if (bulbMesh.instanceColor) bulbMesh.instanceColor.needsUpdate = true
    bulbMesh.userData.noShadow = true
    bulbMesh.frustumCulled = false
    group.add(bulbMesh)
  }

  // ----- Uy detallari + yer sochilmasi: icicle, devor driftlari, buta/tosh/novda (instanced, +5 draw-call) -----
  {
    const toWorldFlat = (lx: number, lz: number, rotY: number, ox: number, oz: number) => {
      const c = Math.cos(rotY)
      const sn = Math.sin(rotY)
      return { x: ox + lx * c + lz * sn, z: oz - lx * sn + lz * c }
    }
    // Tom etagida muz kozlari (uchi pastga, uzunligi tasodifiy)
    const iceGeom = new THREE.ConeGeometry(0.055, 0.4, 6)
    iceGeom.rotateX(Math.PI)
    iceGeom.translate(0, -0.2, 0)
    const iceMesh = new THREE.InstancedMesh(
      iceGeom,
      std(0xcfe8f5, { roughness: 0.15, metalness: 0.05, transparent: true, opacity: 0.8, emissive: 0x1a3a4a, emissiveIntensity: 0.3 }),
      HOUSE_SPOTS.length * 7,
    )
    let iceIdx = 0
    for (const spot of HOUSE_SPOTS) {
      for (let i = 0; i < 7; i++) {
        const lx = -spot.w / 2 + 0.35 + i * ((spot.w - 0.7) / 6)
        const p = toWorldFlat(lx, spot.d / 2 + 0.4, spot.rotY, spot.x, spot.z)
        dummy.position.set(p.x, spot.h + 0.04, p.z)
        dummy.rotation.set(0, spot.rotY, 0)
        dummy.scale.set(1, range(rng, 0.6, 1.7), 1)
        dummy.updateMatrix()
        iceMesh.setMatrixAt(iceIdx++, dummy.matrix)
      }
    }
    dummy.scale.setScalar(1)
    dummy.rotation.set(0, 0, 0)
    iceMesh.instanceMatrix.needsUpdate = true
    iceMesh.userData.noShadow = true
    iceMesh.frustumCulled = false
    group.add(iceMesh)

    // Devor tagidagi qor driftlari: old ikki burchak + yon devor (mavjud bank geometriyasi/materiali)
    const driftMesh = new THREE.InstancedMesh(bankGeom, bankMat, HOUSE_SPOTS.length * 3)
    let driftIdx = 0
    const addDrift = (lx: number, lz: number, spot: HouseSpot, alongWall: boolean) => {
      const p = toWorldFlat(lx, lz, spot.rotY, spot.x, spot.z)
      dummy.position.set(p.x, 0.02, p.z)
      dummy.rotation.set(0, spot.rotY, 0)
      if (alongWall) dummy.scale.set(0.65, 0.3, 1.4)
      else dummy.scale.set(1.4, 0.32, 0.65)
      dummy.updateMatrix()
      driftMesh.setMatrixAt(driftIdx++, dummy.matrix)
    }
    for (const spot of HOUSE_SPOTS) {
      addDrift(-spot.w / 2 + 0.4, spot.d / 2 + 0.12, spot, false)
      addDrift(spot.w / 2 - 0.4, spot.d / 2 + 0.12, spot, false)
      addDrift(spot.w / 2 + 0.15, 0.3, spot, true)
    }
    dummy.scale.setScalar(1)
    dummy.rotation.set(0, 0, 0)
    driftMesh.instanceMatrix.needsUpdate = true
    driftMesh.userData.noShadow = true
    driftMesh.frustumCulled = false
    group.add(driftMesh)

    // Yer sochilmasi: yo'llar/to'siqlardan tashqarida buta, tosh, novda
    const scatter: Array<{ x: number; z: number }> = []
    let guard = 0
    while (scatter.length < 120 && guard++ < 1500) {
      const x = range(rng, PLAY_BOUNDS.minX + 2, PLAY_BOUNDS.maxX - 2)
      const z = range(rng, PLAY_BOUNDS.minZ + 2, PLAY_BOUNDS.maxZ - 2)
      if (Math.abs(z - ROAD_Z) < 4.6) continue
      if (Math.abs(z - NORTH_ROAD_Z) < 4.2) continue
      if (CROSS_XS.some((cx) => Math.abs(x - cx) < 4) && z > -28 && z < 20) continue
      if (Math.hypot(x - RINK_POS.x, z - RINK_POS.z) < RINK_RADIUS + 2) continue
      if (Math.hypot(x - TREE_POS.x, z - TREE_POS.z) < 3) continue
      if (Math.hypot(x - SNOWMAN_SITE.x, z - SNOWMAN_SITE.z) < 2.5) continue
      if (colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 1.1)) continue
      scatter.push({ x, z })
    }
    const finishInstanced = (mesh: THREE.InstancedMesh) => {
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(1)
      mesh.instanceMatrix.needsUpdate = true
      mesh.userData.noShadow = true
      mesh.frustumCulled = false
      group.add(mesh)
    }
    // Buta: tepasi qor, tagi yashil — vertex ranglar bilan bitta geometriya
    const bushGeom = new THREE.SphereGeometry(0.55, 10, 8)
    bushGeom.scale(1, 0.65, 1)
    {
      const green = new THREE.Color(0x24513a)
      const snow = new THREE.Color(0xf2f6fc)
      const pos = bushGeom.attributes.position as THREE.BufferAttribute
      const colors = new Float32Array(pos.count * 3)
      const cc = new THREE.Color()
      for (let i = 0; i < pos.count; i++) {
        const ny = THREE.MathUtils.clamp(pos.getY(i) / 0.36, -1, 1)
        const snowF = Math.pow(Math.max(0, ny), 1.5) * 0.92
        cc.copy(green).lerp(snow, snowF)
        colors[i * 3] = cc.r
        colors[i * 3 + 1] = cc.g
        colors[i * 3 + 2] = cc.b
      }
      bushGeom.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    }
    const bushMesh = new THREE.InstancedMesh(bushGeom, std(0xffffff, { vertexColors: true, roughness: 0.95 }), 40)
    scatter.slice(0, 40).forEach((p, i) => {
      const s = range(rng, 0.8, 1.7)
      dummy.position.set(p.x, s * 0.3, p.z)
      dummy.rotation.set(0, rng() * Math.PI * 2, 0)
      dummy.scale.set(s, s * range(rng, 0.8, 1.1), s)
      dummy.updateMatrix()
      bushMesh.setMatrixAt(i, dummy.matrix)
    })
    finishInstanced(bushMesh)
    // Novdalar (valashgan o'qish — geometriya yonboshga burilgan, instanceda faqat yaw)
    const twigGeom = new THREE.CylinderGeometry(0.025, 0.045, 0.8, 5)
    twigGeom.rotateZ(Math.PI / 2)
    const twigMesh = new THREE.InstancedMesh(twigGeom, std(0x5a4230, { roughness: 0.95 }), 45)
    scatter.slice(40, 85).forEach((p, i) => {
      dummy.position.set(p.x, 0.05, p.z)
      dummy.rotation.set(0, rng() * Math.PI * 2, 0)
      dummy.scale.setScalar(range(rng, 0.7, 1.6))
      dummy.updateMatrix()
      twigMesh.setMatrixAt(i, dummy.matrix)
    })
    finishInstanced(twigMesh)
    // Mayda toshlar
    const pebbleMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), std(0x8a939e, { roughness: 0.95 }), 35)
    scatter.slice(85, 120).forEach((p, i) => {
      const s = range(rng, 0.12, 0.4)
      dummy.position.set(p.x, s * 0.3, p.z)
      dummy.rotation.set(0, rng() * Math.PI * 2, 0)
      dummy.scale.set(s, s * range(rng, 0.5, 0.75), s)
      dummy.updateMatrix()
      pebbleMesh.setMatrixAt(i, dummy.matrix)
    })
    finishInstanced(pebbleMesh)
  }

  // Statik dunyo muzlatiladi; harakatlanadiganlar (yulduz, sovg‘alar, bug‘ular) qayta yoqiladi
  freezeStatic(group)
  tree.star.matrixAutoUpdate = true
  for (const gift of gifts) gift.matrixAutoUpdate = true
  for (const r of sleigh.reindeer) r.group.traverse((o) => { o.matrixAutoUpdate = true })
  carousel.spinner.matrixAutoUpdate = true
  for (const h of carousel.horses) h.group.matrixAutoUpdate = true
  dogTeam.group.traverse((o) => { o.matrixAutoUpdate = true })
  cat.group.traverse((o) => { o.matrixAutoUpdate = true })
  for (const b of snowBalls) {
    b.group.matrixAutoUpdate = true
    b.rolling.matrixAutoUpdate = true
  }
  snowmanAccessories.visible = false
  ferris.wheel.matrixAutoUpdate = true
  for (const c of ferris.cabins) c.matrixAutoUpdate = true
  for (const ch of ski.chairs) ch.group.matrixAutoUpdate = true
  for (const sk of ski.skiers) sk.group.matrixAutoUpdate = true
  for (const r of pen.reindeer) r.group.traverse((o) => { o.matrixAutoUpdate = true })

  return {
    group, tree, gifts, colliders, smokeSources, sleigh, doors, trafficLights,
    carousel, dogTeam, cat, snowBalls, snowmanAccessories,
    ferris, ski, penReindeer: pen.reindeer,
  }
}
