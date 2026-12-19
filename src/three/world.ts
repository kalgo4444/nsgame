import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import {
  box, cachedBoxGeometry, cachedCircleGeometry, cachedConeGeometry, cachedCylinderGeometry,
  cachedIcosahedronGeometry, cachedOctahedronGeometry, cachedPlaneGeometry, cachedSphereGeometry,
  cachedTorusGeometry, foliageColor, freezeStatic, mergeStaticGroup, mergeStaticScene,
  roughenGeometry, sphere, std,
} from './shared'
import { createGingerbreadHouse } from './builders/house'
import { createRoadLamps, createStreetLamp } from './builders/lamp'
import { createChristmasTree, createMountain, createPineTree } from './builders/tree'
import { createSleighTeam } from './builders/sleigh'
import { createCar } from './builders/car'
import {
  createBench, createEntranceArch, createFence, createGarlandArch, createMailbox, createMarketStall,
  createSignpost, createStopSign, createStreetStringLights, createTrafficLight,
  type TrafficLightRig,
} from './builders/street'
import { createCookiePlate, createSnowball, createSnowman, createSnowmanAccessories, type SnowballRig } from './builders/snowman'
import { createCarousel } from './builders/carousel'
import { createFerrisWheel } from './builders/ferris'
import { createSkiHill } from './builders/ski'
import { createIceRink, createIceTown } from './builders/ice'
import { createFrozenLake } from './builders/lake'
import { createBell } from './builders/bell'
import { createDog, createDogTeam } from './builders/dog'
import { createReindeerPen } from './builders/reindeerPen'
import { createFestiveStructures } from './builders/attractions'
import { createAsphaltTexture, createSnowGroundTexture, getTextures, type TextureSet } from './textures'
import { range, type Rng } from './rng'
import { PLAY_BOUNDS, type CircleCollider, type IceZone } from './player'

import {
  BELL_POS, CAROUSEL_POS, CASTLE_POS, CAT_POS, CLOCK_POS, CROSS_XS, DELIVERY_CONFIG, GLOBE_POS,
  HOUSE_SPOTS, LAKE_POS, LAKE_RX, LAKE_RZ, LAMP_XS, NORTH_ROAD_Z, PINE_SPOTS, RINK_POS, RINK_RADIUS,
  ROAD_Z, SELFIE_POS, SLEIGH_POS, SLIDE_POS, SNOWMAN_SITE, TARGET_POS, TREE_POS, WISH_POS, WRAP_POS,
  type DeliveryDoor, type HouseSpot, type PineSpot, type WorldRig,
} from './worldData'

export {
  BELL_POS, CAROUSEL_POS, CAT_POS, CROSS_XS, FISH_HOLES, LAKE_POS, LAKE_RX, LAKE_RZ, LAMP_XS,
  NORTH_ROAD_Z, PINE_SPOTS, RINK_POS, RINK_RADIUS, ROAD_Z, SLEIGH_POS, SNOWMAN_SITE, TREE_POS,
  HOUSE_SPOTS,
  type DeliveryDoor, type HouseSpot, type PineSpot, type WorldRig,
} from './worldData'

/** Yo'l ustidagi girlanda arkalari (g'arbiy/sharqiy yangi tuman darvozalari bilan) */
const ARCH_XS = [-68, -16, 8, 16, 68] as const
/** Kengaytirilgan tumanlardagi qo'shimcha ko'cha chiroqlari x lari */
const EXTRA_LAMP_XS = [-86, -72, 72, 86] as const

export function buildWorld(rng: Rng, seed: number, maxAnisotropy: number): WorldRig {
  const tex: TextureSet = getTextures(seed)
  const group = new THREE.Group()
  const colliders: CircleCollider[] = []
  const smokeSources: THREE.Vector3[] = []
  const lakeContains = (x: number, z: number, scale = 1): boolean => {
    const dx = (x - LAKE_POS.x) / (LAKE_RX * scale)
    const dz = (z - LAKE_POS.z) / (LAKE_RZ * scale)
    return dx * dx + dz * dz < 1
  }

  // ----- Yer -----
  const groundTex = createSnowGroundTexture(seed, maxAnisotropy)
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0xb9c9de,
    map: groundTex,
    bumpMap: tex.noiseBump, bumpScale: 0.3,
    roughness: 0.92,
  })
  const ground = new THREE.Mesh(cachedCircleGeometry(150, 64), groundMat)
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
    const m = new THREE.Mesh(cachedPlaneGeometry(w, l), roadMat)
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
    const m = new THREE.Mesh(cachedBoxGeometry(w, 0.08, d), walkMat)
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
  const dashGeom = cachedBoxGeometry(1.3, 0.02, 0.13)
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
    const line = new THREE.Mesh(cachedBoxGeometry(210, 0.02, 0.13), whiteMat)
    line.position.set(0, 0.032, NORTH_ROAD_Z + dz)
    line.userData.receiveOnly = true
    group.add(line)
  }

  // Piyodalar o'tish joylari (zebras) — Main da x=-24/0/24, North da x=±24
  const zebraX = new THREE.InstancedMesh(cachedBoxGeometry(2.4, 0.02, 0.55), whiteMat, 25)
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
  const manholeGeom = cachedCylinderGeometry(0.45, 0.45, 0.025, 16)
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
  const bankGeom = cachedSphereGeometry(1, 12, 8)
  const bankMat = std(0xf2f6fc, { roughness: 0.95 })
  const bankPositions: THREE.Vector3[] = []
  for (let x = -103; x <= 103; x += 2.1) {
    bankPositions.push(new THREE.Vector3(x + range(rng, -0.4, 0.4), 0, ROAD_Z - 2.75 + range(rng, -0.15, 0.15)))
    bankPositions.push(new THREE.Vector3(x + range(rng, -0.4, 0.4), 0, ROAD_Z + 2.75 + range(rng, -0.15, 0.15)))
  }
  for (let x = -101; x <= 101; x += 2.1) {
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
  const pad = new THREE.Mesh(cachedPlaneGeometry(13, 5.5), roadMat)
  pad.rotation.x = -Math.PI / 2
  pad.position.set(40.5, 0.018, SLEIGH_POS.z)
  pad.userData.receiveOnly = true
  group.add(pad)
  for (const lx of [36, 39, 42, 45]) {
    const line = new THREE.Mesh(cachedBoxGeometry(0.12, 0.02, 5.1), whiteMat)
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
      cachedTorusGeometry(0.55, 0.05, 10, 36),
      std(0xf2b134, { emissive: 0xf2a21c, emissiveIntensity: 1.2, roughness: 0.35 }),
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
  const addDetailLamp = (x: number, z: number) => {
    const lamp = createStreetLamp(tex, true)
    lamp.position.set(x, 0, z)
    group.add(lamp)
    colliders.push({ x, z, r: 0.3 })
  }
  for (const x of [-18, 0, 18]) addDetailLamp(x, NORTH_ROAD_Z + 2.6)
  // Kengaytirilgan tumanlar chiroqlari (yangi hududlarda ham yorug' ko'rinadi)
  for (const x of EXTRA_LAMP_XS) addDetailLamp(x, ROAD_Z - 3.4)
  addDetailLamp(-71.8, 11.0) // Muzlagan ko'l bo'yi
  addDetailLamp(75.5, 10.0) // Qishki o'rmon xiyoboni

  // Chiroq ustunlari orasidagi string-garlandlar (Main + North ko'chalari, instanced)
  {
    const spans: Array<{ x1: number; z1: number; x2: number; z2: number }> = []
    for (let i = 0; i < LAMP_XS.length - 1; i++) {
      spans.push({ x1: LAMP_XS[i]!, z1: ROAD_Z - 3.4, x2: LAMP_XS[i + 1]!, z2: ROAD_Z - 3.4 })
    }
    for (const [x1, x2] of [[-86, -72], [72, 86]] as const) {
      spans.push({ x1, z1: ROAD_Z - 3.4, x2, z2: ROAD_Z - 3.4 })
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

  // ----- G'arbiy yangi tuman: "Muzlagan ko'l" -----
  const lake = createFrozenLake(LAKE_RX, LAKE_RZ, rng)
  lake.position.copy(LAKE_POS)
  group.add(lake)
  // Iskala kirish ustunlari (to'siq)
  for (const sx of [-1.05, 1.05]) {
    colliders.push({ x: LAKE_POS.x + sx, z: LAKE_POS.z - LAKE_RZ - 0.9, r: 0.2 })
  }
  // Ko'l bo'yidagi skameykalar
  const benchLakeA = createBench(tex)
  benchLakeA.position.set(-74.2, 0, 11.3)
  group.add(benchLakeA)
  colliders.push({ x: -74.2, z: 11.3, r: 0.7 })
  const benchLakeB = createBench(tex)
  benchLakeB.position.set(-65.6, 0, 21.5)
  benchLakeB.rotation.y = -Math.PI / 2
  group.add(benchLakeB)
  colliders.push({ x: -65.6, z: 21.5, r: 0.7 })
  // Yo'l ko'rsatkichi
  const lakeSign = createSignpost(["MUZLOQ KO'L", 'YARMARKA', 'KATOK'])
  lakeSign.position.set(-63.2, 0, 10.2)
  lakeSign.rotation.y = 0.35
  group.add(lakeSign)
  colliders.push({ x: -63.2, z: 10.2, r: 0.25 })

  // ----- Sharqiy yangi tuman: "Qishki o'rmon" xiyoboni -----
  const groveSign = createSignpost(["QISHKI O'RMON", 'KATOK', 'CHANA'])
  groveSign.position.set(63.8, 0, 10.6)
  groveSign.rotation.y = -0.35
  group.add(groveSign)
  colliders.push({ x: 63.8, z: 10.6, r: 0.25 })
  const benchGrove = createBench(tex)
  benchGrove.position.set(72.5, 0, 20.5)
  benchGrove.rotation.y = 2.6
  group.add(benchGrove)
  colliders.push({ x: 72.5, z: 20.5, r: 0.7 })
  const groveSnowmanA = createSnowman(tex, 0x2c6b9e)
  groveSnowmanA.position.set(76, 0, 17)
  groveSnowmanA.rotation.y = -0.5
  group.add(groveSnowmanA)
  colliders.push({ x: 76, z: 17, r: 0.65 })
  const groveSnowmanB = createSnowman(tex, 0xb51f24)
  groveSnowmanB.position.set(77.8, 0, 17.6)
  groveSnowmanB.rotation.y = -0.15
  groveSnowmanB.scale.setScalar(0.58)
  group.add(groveSnowmanB)
  colliders.push({ x: 77.8, z: 17.6, r: 0.4 })

  // ----- Yo'l ustidagi girlanda arkalari -----
  for (const x of ARCH_XS) {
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

  // ----- Bug'u qo'rag'i (chana yonida, trotuar ortida — yo'lga chiqmaydi) -----
  const penPos = { x: 29.5, z: 15.5 }
  const pen = createReindeerPen(tex)
  pen.group.position.set(penPos.x, 0, penPos.z)
  group.add(pen.group)
  for (let px = penPos.x - 3.5; px <= penPos.x + 3.5; px += 1.75) {
    colliders.push({ x: px, z: penPos.z - 3, r: 0.3 })
    if (Math.abs(px - penPos.x) > 1.2) colliders.push({ x: px, z: penPos.z + 3, r: 0.3 })
  }
  for (const pz of [penPos.z - 1.75, penPos.z, penPos.z + 1.75]) {
    colliders.push({ x: penPos.x - 4, z: pz, r: 0.3 }, { x: penPos.x + 4, z: pz, r: 0.3 })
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

  // ----- Katta qo'ng'iroq (markaz maydon, E — chalish) -----
  const bell = createBell()
  bell.group.position.copy(BELL_POS)
  bell.group.rotation.y = -0.35
  group.add(bell.group)
  colliders.push({ x: BELL_POS.x, z: BELL_POS.z, r: 0.75 })

  // ----- It chang'isi va skameykadagi mushuk -----
  const dogTeam = createDogTeam(tex)
  group.add(dogTeam.group)
  const cat = createDog(tex, 0x3a3f4a)
  cat.group.position.set(CAT_POS.x, 0.62, CAT_POS.z)
  cat.group.rotation.y = 0.85 - Math.PI / 2
  cat.group.scale.setScalar(0.42)
  group.add(cat.group)

  // ----- Qor odam kvesti: itariladigan sharlar + build halqasi -----
  const siteRing = new THREE.Mesh(
    cachedTorusGeometry(0.78, 0.06, 10, 36),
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

  // ----- Butun sahna bo'ylab yo'l chetlaridagi stolbali chiroqlar -----
  {
    const existing: Array<{ x: number; z: number }> = [
      ...LAMP_XS.map((x) => ({ x, z: ROAD_Z - 3.4 })),
      ...[-18, 0, 18].map((x) => ({ x, z: NORTH_ROAD_Z + 2.6 })),
      ...EXTRA_LAMP_XS.map((x) => ({ x, z: ROAD_Z - 3.4 })),
      { x: -71.8, z: 11.0 },
      { x: 75.5, z: 10.0 },
    ]
    const spots: Array<{ x: number; z: number }> = []
    const canPlace = (x: number, z: number): boolean => {
      if (x <= PLAY_BOUNDS.minX + 1.5 || x >= PLAY_BOUNDS.maxX - 1.5) return false
      if (z <= PLAY_BOUNDS.minZ + 1.5 || z >= PLAY_BOUNDS.maxZ - 1.5) return false
      if (Math.abs(z - ROAD_Z) < 2.4 || Math.abs(z - NORTH_ROAD_Z) < 2.2) return false
      if (colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.55)) return false
      if (existing.some((p) => Math.hypot(x - p.x, z - p.z) < 4.2)) return false
      if (spots.some((p) => Math.hypot(x - p.x, z - p.z) < 4.2)) return false
      return true
    }
    const add = (x: number, z: number) => {
      if (canPlace(x, z)) spots.push({ x, z })
    }
    // Asosiy ko'cha (z=6) — ikki tomon bo'ylab
    for (let x = -96; x <= 96; x += 8) {
      add(x, ROAD_Z - 3.4)
      add(x, ROAD_Z + 3.4)
    }
    // Shimoliy ko'cha (z=-16) — ikki tomon bo'ylab
    for (let x = -96; x <= 96; x += 8) {
      add(x, NORTH_ROAD_Z - 2.6)
      add(x, NORTH_ROAD_Z + 2.6)
    }
    // Kesishgan ko'chalar (x=±24) — chetlar bo'ylab
    for (const cx of CROSS_XS) {
      for (const z of [-28, -23, -10, -5, 0, 12, 17]) {
        add(cx - 3.05, z)
        add(cx + 3.05, z)
      }
    }
    // Muzlagan ko'l qirg'og'i bo'ylab (muz ustiga emas)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      add(LAKE_POS.x + Math.cos(a) * (LAKE_RX + 2.4), LAKE_POS.z + Math.sin(a) * (LAKE_RZ + 2.4))
    }
    // Qishki o'rmon xiyoboni bo'ylab
    for (const [x, z] of [[64, 13], [70, 13], [78, 13], [86, 13], [86, 20], [78, 24], [68, 22]] as const) {
      add(x, z)
    }
    if (spots.length) {
      group.add(createRoadLamps(tex, spots))
      for (const p of spots) colliders.push({ x: p.x, z: p.z, r: 0.3 })
    }
  }

  // ----- Yangi yil inshootlari va interaktiv joylari -----
  const festive = createFestiveStructures(tex, rng)
  group.add(festive.group)
  colliders.push(...festive.colliders)

  // ----- Yangi yil o'yinchoqlari: xarita bo'ylab tasodifiy joylarda (hammasi yorug'/emissive) -----
  const toyGlowPools: Array<{ x: number; z: number; sx: number; sz: number; color: number; dim: number }> = []
  {
    const toyMats = [
      std(0xd92b2b, { emissive: 0xe02323, emissiveIntensity: 1.4, roughness: 0.3, metalness: 0.1 }),
      std(0xf2b134, { emissive: 0xffc33e, emissiveIntensity: 1.5, roughness: 0.3, metalness: 0.25 }),
      std(0x3fae5a, { emissive: 0x2fd06a, emissiveIntensity: 1.25, roughness: 0.35, metalness: 0.1 }),
      std(0x3f8fe2, { emissive: 0x3fa8ff, emissiveIntensity: 1.35, roughness: 0.3, metalness: 0.15 }),
      std(0xe260b0, { emissive: 0xff4fb8, emissiveIntensity: 1.25, roughness: 0.3, metalness: 0.15 }),
    ] as const
    const toyGlowColors = [0xff8a7a, 0xffd27a, 0x7ff0a0, 0x8fd0ff, 0xff9be0] as const
    const toyGold = std(0xffd27a, { emissive: 0xffb347, emissiveIntensity: 0.9, roughness: 0.35, metalness: 0.8 })
    const toyRibbon = std(0xfff3d6, { emissive: 0xffe2a8, emissiveIntensity: 1.2, roughness: 0.4 })
    const spots: Array<{ x: number; z: number; s: number; kind: number; rot: number }> = []
    let toyGuard = 0
    while (spots.length < 42 && toyGuard++ < 4000) {
      const x = range(rng, PLAY_BOUNDS.minX + 3, PLAY_BOUNDS.maxX - 3)
      const z = range(rng, PLAY_BOUNDS.minZ + 3, PLAY_BOUNDS.maxZ - 3)
      if (Math.abs(z - ROAD_Z) < 4.8) continue
      if (Math.abs(z - NORTH_ROAD_Z) < 4.6) continue
      if (CROSS_XS.some((cx) => Math.abs(x - cx) < 4.2) && z > -30 && z < 20) continue
      if (Math.hypot(x - TREE_POS.x, z - TREE_POS.z) < 3.2) continue
      if (Math.hypot(x - RINK_POS.x, z - RINK_POS.z) < RINK_RADIUS + 2) continue
      if (Math.hypot(x - SNOWMAN_SITE.x, z - SNOWMAN_SITE.z) < 2.8) continue
      if (lakeContains(x, z, 1.22)) continue
      if (colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 1.1)) continue
      if (spots.some((p) => Math.hypot(x - p.x, z - p.z) < 4.0)) continue
      spots.push({
        x, z,
        s: range(rng, 0.85, 1.3),
        kind: Math.floor(rng() * 3),
        rot: rng() * Math.PI * 2,
      })
    }
    const toyGroup = new THREE.Group()
    spots.forEach((spot, i) => {
      const toy = new THREE.Group()
      toy.position.set(spot.x, 0, spot.z)
      toy.rotation.y = spot.rot
      toy.scale.setScalar(spot.s)
      const mat = toyMats[i % toyMats.length]!
      if (spot.kind === 0) {
        // Katta yorug' Rojdestvo shari
        toy.add(sphere(0.34, mat, 0, 0.34, 0, 16, 12))
        const cap = new THREE.Mesh(cachedCylinderGeometry(0.09, 0.11, 0.12, 10), toyGold)
        cap.position.y = 0.72
        toy.add(cap)
        const loop = new THREE.Mesh(cachedTorusGeometry(0.07, 0.025, 8, 16), toyGold)
        loop.position.y = 0.82
        toy.add(loop)
      } else if (spot.kind === 1) {
        // Yorug' sovg'a qutisi (lenta va bank bilan)
        toy.add(box(0.6, 0.5, 0.6, mat, 0, 0.25, 0))
        toy.add(box(0.64, 0.52, 0.12, toyRibbon, 0, 0.25, 0))
        toy.add(box(0.12, 0.52, 0.64, toyRibbon, 0, 0.25, 0))
        const bow = new THREE.Mesh(cachedTorusGeometry(0.11, 0.035, 8, 16), toyRibbon)
        bow.rotation.x = Math.PI / 2
        bow.position.y = 0.56
        toy.add(bow)
      } else {
        // Yorug' yulduzcha ustunchada
        const star = new THREE.Mesh(cachedOctahedronGeometry(0.32), mat)
        star.scale.set(1, 1.35, 0.55)
        star.position.y = 0.5
        toy.add(star)
        const post = new THREE.Mesh(cachedCylinderGeometry(0.04, 0.06, 0.28, 8), toyGold)
        post.position.y = 0.14
        toy.add(post)
      }
      toyGroup.add(toy)
      toyGlowPools.push({
        x: spot.x, z: spot.z,
        sx: 1.5 * spot.s, sz: 1.5 * spot.s,
        color: toyGlowColors[i % toyGlowColors.length]!, dim: 0.42,
      })
      colliders.push({ x: spot.x, z: spot.z, r: 0.42 * spot.s })
    })
    mergeStaticGroup(toyGroup)
    group.add(toyGroup)
  }

  // ----- Qor uyumlari (instanced, joylarni colliders'dan uzoq tanlaymiz) -----
  const pileSpots: Array<{ x: number; z: number; s: number }> = []
  let guard = 0
  while (pileSpots.length < 42 && guard++ < 1200) {
    const a = rng() * Math.PI * 2
    const r = range(rng, 3.5, 96)
    const x = Math.cos(a) * r
    const z = Math.sin(a) * r * 0.75 - 2
    if (Math.abs(z - ROAD_Z) < 3.2) continue
    if (Math.abs(z - NORTH_ROAD_Z) < 2.9) continue
    if (CROSS_XS.some((cx) => Math.abs(x - cx) < 2.9) && z > -15 && z < 4.5) continue
    if (Math.hypot(x - TREE_POS.x, z - TREE_POS.z) < 3) continue
    if (Math.hypot(x - RINK_POS.x, z - RINK_POS.z) < 7) continue
    if (Math.hypot(x - SNOWMAN_SITE.x, z - SNOWMAN_SITE.z) < 2.5) continue
    if (lakeContains(x, z, 1.18)) continue
    if (x < PLAY_BOUNDS.minX + 1 || x > PLAY_BOUNDS.maxX - 1
      || z < PLAY_BOUNDS.minZ + 1 || z > PLAY_BOUNDS.maxZ - 1) continue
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
  // Kengaytirilgan maydon (x ±92, z -44..32) tashqarisidagi halqa — yangi tumanlar va chegara daraxtlari ortida
  const mountainSpots: Array<[number, number, number, number]> = [
    // Shimoliy yoy
    [-122, -72, 28, 24],
    [-88, -100, 32, 26],
    [-44, -114, 32, 27],
    [0, -118, 32, 26],
    [44, -114, 32, 27],
    [88, -100, 32, 26],
    [122, -72, 28, 24],
    // G'arbiy va sharqiy yonlar
    [-134, -34, 26, 22],
    [134, -34, 26, 22],
    [-134, 12, 26, 21],
    [134, 12, 26, 21],
    [-124, 54, 28, 23],
    [124, 54, 28, 23],
    // Janubiy yoy
    [-86, 84, 28, 23],
    [-42, 94, 30, 24],
    [0, 98, 30, 24],
    [42, 94, 30, 24],
    [86, 84, 28, 23],
  ]
  for (const [x, z, w, h] of mountainSpots) {
    const m = createMountain(w, h, tex, rng)
    m.position.set(x, 0, z)
    m.rotation.y = rng() * Math.PI
    group.add(m)
  }
  // Yon tog'lar (chuqurlik)
  const side1 = createMountain(24, 20, tex, rng)
  side1.position.set(-138, 0, 32)
  group.add(side1)
  const side2 = createMountain(25, 21, tex, rng)
  side2.position.set(138, 0, 32)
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
      cachedIcosahedronGeometry(1, 0),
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
      { x: LAKE_POS.x, y: 0.115, z: LAKE_POS.z, sx: LAKE_RX * 0.9, sz: LAKE_RZ * 0.9, rotY: 0, color: 0xaaccee, dim: 0.24 },
      { x: -44, y: 0.09, z: -30, sx: 5.5, sz: 5.5, rotY: 0, color: 0xffd9a0, dim: 0.28 },
      { x: -56, y: 0.09, z: ROAD_Z, sx: 3.8, sz: 2.0, rotY: Math.PI / 2, color: warm, dim: 0.38 },
      { x: SLEIGH_POS.x, y: 0.09, z: SLEIGH_POS.z, sx: 3.2, sz: 3.2, rotY: 0, color: warm, dim: 0.38 },
    )
    // Yarmarka do'konlari oldi (ko'chaga qarab)
    for (const [x, z] of [[-36, 9.3], [-32, 9.4], [-28, 9.3]] as const) {
      pools.push({ x, y: 0.09, z, sx: 2.2, sz: 1.6, rotY: 0, color: warm, dim: 0.42 })
    }
    // Girlanda arkalari ostidagi yorug'lik (har bir arka atrofida iliq dog')
    for (const ax of ARCH_XS) {
      pools.push({ x: ax, y: 0.09, z: ROAD_Z, sx: 4.4, sz: 3.2, rotY: Math.PI / 2, color: warm, dim: 0.34 })
    }
    // Chegara halqasidagi archalar (perimetr qarag'aylari): har birida rangli yorug'lik dog'i
    const edgeColors = [0xffbe78, 0xe02323, 0x3fae5a, 0x5aa2e2, 0xe260b0] as const
    perimeterPines.forEach((spot, i) => {
      pools.push({
        x: spot.x, y: 0.085, z: spot.z,
        sx: spot.scale * 2.3, sz: spot.scale * 2.3, rotY: 0,
        color: edgeColors[i % edgeColors.length]!, dim: 0.32,
      })
    })
    // Chang'i tepaligi atrofi (qo'shimcha sovuq yorug'lik)
    pools.push({ x: -50, y: 0.09, z: 26, sx: 8, sz: 8, rotY: 0, color: 0xaaccee, dim: 0.22 })
    // Tasodifiy Yangi yil o'yinchoqlari ostidagi yorug'lik dog'lari
    for (const tp of toyGlowPools) {
      pools.push({ x: tp.x, y: 0.09, z: tp.z, sx: tp.sx, sz: tp.sz, rotY: 0, color: tp.color, dim: tp.dim })
    }
    // Yangi inshootlar atrofidagi yorug'lik dog'lari
    pools.push(
      { x: CLOCK_POS.x, y: 0.09, z: CLOCK_POS.z, sx: 4.0, sz: 4.0, rotY: 0, color: 0xffd27a, dim: 0.34 },
      { x: WISH_POS.x, y: 0.09, z: WISH_POS.z, sx: 3.6, sz: 2.2, rotY: 0.18, color: 0xffc66e, dim: 0.32 },
      { x: WRAP_POS.x, y: 0.09, z: WRAP_POS.z, sx: 3.2, sz: 2.4, rotY: Math.PI - 0.2, color: 0xff9d8a, dim: 0.34 },
      { x: GLOBE_POS.x, y: 0.09, z: GLOBE_POS.z, sx: 3.2, sz: 3.2, rotY: 0, color: 0x8fd0ff, dim: 0.36 },
      { x: SELFIE_POS.x, y: 0.09, z: SELFIE_POS.z, sx: 4.2, sz: 2.6, rotY: 0, color: 0xffc66e, dim: 0.32 },
      { x: TARGET_POS.x, y: 0.09, z: TARGET_POS.z, sx: 4.4, sz: 2.6, rotY: 0, color: 0xff8a7a, dim: 0.32 },
      { x: SLIDE_POS.x, y: 0.09, z: SLIDE_POS.z, sx: 4.8, sz: 6.2, rotY: 0, color: 0x8fd8ff, dim: 0.32 },
      { x: CASTLE_POS.x, y: 0.09, z: CASTLE_POS.z, sx: 6.4, sz: 5.6, rotY: 0, color: 0x8fc8ff, dim: 0.34 },
    )
    const poolGeom = cachedCircleGeometry(1, 24).clone()
    poolGeom.rotateX(-Math.PI / 2)
    const poolMat = new THREE.MeshBasicMaterial({
      map: tex.snowSprite, transparent: true, opacity: 0.3,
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
    for (const ax of ARCH_XS) {
      for (const f of [0.28, 0.5, 0.72]) {
        addBauble(ax, 3.95 - Math.sin(f * Math.PI) * 0.95 - 0.24, ROAD_Z - 2.8 + f * 5.6)
      }
    }
    const strandMid = (x1: number, x2: number, z: number) => {
      const sag = THREE.MathUtils.clamp(Math.abs(x2 - x1) * 0.08, 0.35, 1.15)
      addBauble((x1 + x2) / 2, 3.38 - sag - 0.2, z)
    }
    for (let i = 0; i < LAMP_XS.length - 1; i++) strandMid(LAMP_XS[i]!, LAMP_XS[i + 1]!, ROAD_Z - 3.4)
    for (const [x1, x2] of [[-86, -72], [72, 86]] as const) strandMid(x1, x2, ROAD_Z - 3.4)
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
      cachedSphereGeometry(0.09, 10, 8),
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
    const addPineSpiral = (spot: PineSpot, edge: boolean) => {
      const n = Math.round(12 * spot.scale)
      const a0 = spot.x * 1.37 + spot.z * 2.11
      const size = spot.scale * (edge ? 1.7 : 1)
      for (let i = 0; i < n; i++) {
        const f = n > 1 ? i / (n - 1) : 0
        const ly = 1.0 + f * 3.1
        const a = a0 + f * Math.PI * 4.5
        const r = pineRadius(ly) * spot.scale
        add(spot.x + Math.cos(a) * r, ly * spot.scale, spot.z + Math.sin(a) * r, size)
      }
      // Chetidagi har bir archa uchida yorqin chiroq (yulduz) — uzoqdan ham ko'rinadi
      if (edge) add(spot.x, 4.55 * spot.scale, spot.z, 2.3)
    }
    for (const spot of PINE_SPOTS) addPineSpiral(spot, false)
    for (const spot of perimeterPines) addPineSpiral(spot, true)

    // Uylar: tom etagi (glazur chiziq) bo'ylab qator
    for (const spot of HOUSE_SPOTS) {
      for (let i = 0; i < 7; i++) {
        const lx = -spot.w / 2 + 0.35 + i * ((spot.w - 0.7) / 6)
        addRotated(lx, spot.h + 0.08, spot.d / 2 + 0.36, spot.rotY, spot.x, spot.z, 1.1)
      }
    }

    // Girlanda arkalari: ustunlar atrofida spiral (gorizontal qatorlar allaqachon bor edi)
    for (const ax of ARCH_XS) {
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
      cachedSphereGeometry(0.055, 8, 6),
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
      bulbMesh.setColorAt(i, bulbColor.setHex(palette[i % palette.length]!).multiplyScalar(1.5))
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
    const iceGeom = cachedConeGeometry(0.055, 0.4, 6).clone()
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
    while (scatter.length < 160 && guard++ < 2200) {
      const x = range(rng, PLAY_BOUNDS.minX + 2, PLAY_BOUNDS.maxX - 2)
      const z = range(rng, PLAY_BOUNDS.minZ + 2, PLAY_BOUNDS.maxZ - 2)
      if (Math.abs(z - ROAD_Z) < 4.6) continue
      if (Math.abs(z - NORTH_ROAD_Z) < 4.2) continue
      if (CROSS_XS.some((cx) => Math.abs(x - cx) < 4) && z > -28 && z < 20) continue
      if (Math.hypot(x - RINK_POS.x, z - RINK_POS.z) < RINK_RADIUS + 2) continue
      if (Math.hypot(x - TREE_POS.x, z - TREE_POS.z) < 3) continue
      if (Math.hypot(x - SNOWMAN_SITE.x, z - SNOWMAN_SITE.z) < 2.5) continue
      if (lakeContains(x, z, 1.18)) continue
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
    const bushGeom = cachedSphereGeometry(0.55, 10, 8).clone()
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
    const bushMesh = new THREE.InstancedMesh(bushGeom, std(0xffffff, { vertexColors: true, roughness: 0.95 }), 50)
    scatter.slice(0, 50).forEach((p, i) => {
      const s = range(rng, 0.8, 1.7)
      dummy.position.set(p.x, s * 0.3, p.z)
      dummy.rotation.set(0, rng() * Math.PI * 2, 0)
      dummy.scale.set(s, s * range(rng, 0.8, 1.1), s)
      dummy.updateMatrix()
      bushMesh.setMatrixAt(i, dummy.matrix)
    })
    finishInstanced(bushMesh)
    // Novdalar (valashgan o'qish — geometriya yonboshga burilgan, instanceda faqat yaw)
    const twigGeom = cachedCylinderGeometry(0.025, 0.045, 0.8, 5).clone()
    twigGeom.rotateZ(Math.PI / 2)
    const twigMesh = new THREE.InstancedMesh(twigGeom, std(0x5a4230, { roughness: 0.95 }), 55)
    scatter.slice(50, 105).forEach((p, i) => {
      dummy.position.set(p.x, 0.05, p.z)
      dummy.rotation.set(0, rng() * Math.PI * 2, 0)
      dummy.scale.setScalar(range(rng, 0.7, 1.6))
      dummy.updateMatrix()
      twigMesh.setMatrixAt(i, dummy.matrix)
    })
    finishInstanced(twigMesh)
    // Mayda toshlar
    const pebbleMesh = new THREE.InstancedMesh(cachedIcosahedronGeometry(1, 0), std(0x8a939e, { roughness: 0.95 }), 55)
    scatter.slice(105, 160).forEach((p, i) => {
      const s = range(rng, 0.12, 0.4)
      dummy.position.set(p.x, s * 0.3, p.z)
      dummy.rotation.set(0, rng() * Math.PI * 2, 0)
      dummy.scale.set(s, s * range(rng, 0.5, 0.75), s)
      dummy.updateMatrix()
      pebbleMesh.setMatrixAt(i, dummy.matrix)
    })
    finishInstanced(pebbleMesh)
  }

  // Butun dunyo statik meshlari material bo‘yicha birlashtiriladi (draw-call keskin kamayadi);
  // harakatlanadigan/ko‘rinishi o‘zgaradigan guruhlar tegilmaydi.
  const dynamicRoots: THREE.Object3D[] = [
    tree.star,
    ...gifts,
    ...doors.flatMap((d) => [d.marker, d.cookie]),
    ...sleigh.reindeer.map((r) => r.group),
    carousel.spinner,
    ...carousel.horses.map((h) => h.group),
    dogTeam.group,
    cat.group,
    bell.swing,
    ...snowBalls.map((b) => b.group),
    snowmanAccessories,
    ferris.wheel,
    ...ferris.cabins,
    ...ski.chairs.map((c) => c.group),
    ...ski.skiers.map((s) => s.group),
    ...pen.reindeer.map((r) => r.group),
    ...festive.dynamicRoots,
  ]
  mergeStaticScene(group, dynamicRoots)

  // Statik dunyo muzlatiladi; harakatlanadiganlar (yulduz, sovg‘alar, bug‘ular) qayta yoqiladi
  freezeStatic(group)
  tree.star.matrixAutoUpdate = true
  for (const gift of gifts) gift.matrixAutoUpdate = true
  for (const r of sleigh.reindeer) r.group.traverse((o) => { o.matrixAutoUpdate = true })
  carousel.spinner.matrixAutoUpdate = true
  for (const h of carousel.horses) h.group.matrixAutoUpdate = true
  dogTeam.group.traverse((o) => { o.matrixAutoUpdate = true })
  cat.group.traverse((o) => { o.matrixAutoUpdate = true })
  bell.swing.traverse((o) => { o.matrixAutoUpdate = true })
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
  for (const root of festive.dynamicRoots) root.traverse((o) => { o.matrixAutoUpdate = true })

  const iceZones: IceZone[] = [
    { x: RINK_POS.x, z: RINK_POS.z, rx: RINK_RADIUS, rz: RINK_RADIUS },
    { x: LAKE_POS.x, z: LAKE_POS.z, rx: LAKE_RX * 0.98, rz: LAKE_RZ * 0.98 },
  ]

  return {
    group, tree, gifts, colliders, smokeSources, sleigh, doors, trafficLights,
    carousel, dogTeam, cat, snowBalls, snowmanAccessories,
    ferris, ski, penReindeer: pen.reindeer, bell, iceZones, festive,
  }
}
