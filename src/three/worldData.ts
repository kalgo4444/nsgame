import * as THREE from 'three'
import type { ChristmasTreeRig } from './builders/tree'
import type { SleighRig } from './builders/sleigh'
import type { CarouselRig } from './builders/carousel'
import type { DogRig, DogTeamRig } from './builders/dog'
import type { SnowballRig } from './builders/snowman'
import type { FerrisRig } from './builders/ferris'
import type { SkiRig } from './builders/ski'
import type { TrafficLightRig } from './builders/street'
import type { FestiveRig } from './builders/attractions'
import type { ReindeerRig } from './builders/reindeer'
import type { BellRig } from './builders/bell'
import type { CircleCollider, IceZone } from './player'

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
  // G'arbiy "Muzlagan ko'l" tumani uylari
  { x: -70, z: -2, rotY: 0.2, w: 3.2, h: 2.2, d: 2.8, color: 0xc98d5a, colliderR: 2.0 },
  { x: -84, z: -2, rotY: -0.25, w: 3.1, h: 2.1, d: 2.7, color: 0xbd8752, colliderR: 1.9 },
  { x: -66, z: 13.2, rotY: Math.PI - 0.12, w: 3.0, h: 2.0, d: 2.7, color: 0xa8743f, colliderR: 1.9 },
  // Sharqiy "Qishki o'rmon" tumani uylari
  { x: 68, z: -2, rotY: 0.3, w: 3.2, h: 2.2, d: 2.8, color: 0xd29a66, colliderR: 2.0 },
  { x: 82, z: -2, rotY: -0.2, w: 3.1, h: 2.1, d: 2.7, color: 0xb87f4e, colliderR: 1.9 },
  { x: 70, z: 13.2, rotY: Math.PI + 0.15, w: 3.0, h: 2.0, d: 2.7, color: 0xc98d5a, colliderR: 1.9 },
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
  // G'arbiy "Muzlagan ko'l" tumani qarag'aylari
  { x: -90.5, z: 13.5, scale: 1.4 },
  { x: -66.8, z: 28.8, scale: 1.3 },
  { x: -89.8, z: 29, scale: 1.45 },
  { x: -79.5, z: 30.3, scale: 1.2 },
  { x: -76.8, z: 10.9, scale: 1.1 },
  { x: -86, z: -36, scale: 1.5 },
  { x: -72, z: -24, scale: 1.35 },
  // Sharqiy "Qishki o'rmon" tumani qarag'aylari
  { x: 66, z: 20.5, scale: 1.35 },
  { x: 65, z: 27.5, scale: 1.3 },
  { x: 75.5, z: 27.5, scale: 1.5 },
  { x: 83, z: 18, scale: 1.35 },
  { x: 88, z: 25.5, scale: 1.5 },
  { x: 78, z: -21, scale: 1.25 },
  { x: 66, z: -25, scale: 1.4 },
  { x: 72, z: -35, scale: 1.5 },
  { x: 84, z: -28, scale: 1.45 },
  { x: 88, z: -38.5, scale: 1.5 },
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
/** G'arbiy yangi tuman: "Muzlagan ko'l" markazi va ellips radiuslari */
export const LAKE_POS = new THREE.Vector3(-79, 0, 20.5)
export const LAKE_RX = 11
export const LAKE_RZ = 8
/** Markaz maydondagi katta qo'ng'iroq (E — chalish) */
export const BELL_POS = new THREE.Vector3(4.3, 0, -4.7)
/** Skameykadagi mushuk (E — silash) */
export const CAT_POS = new THREE.Vector3(-3.6, 0, -4.4)
/** Yangi yil inshootlari va interaktiv joylari */
export const CLOCK_POS = new THREE.Vector3(-66, 0, -8)
export const WISH_POS = new THREE.Vector3(-60, 0, -4.5)
export const WRAP_POS = new THREE.Vector3(-44, 0, 12.5)
export const GLOBE_POS = new THREE.Vector3(12, 0, 18)
export const SELFIE_POS = new THREE.Vector3(-60, 0, 11.5)
export const TARGET_POS = new THREE.Vector3(-14, 0, -32)
export const SLIDE_POS = new THREE.Vector3(58, 0, 25)
export const CASTLE_POS = new THREE.Vector3(60, 0, -29)
/** Ko'l muzidagi baliq teshiklari (E — baliq tutish); lake.ts dagi teshiklar bilan bir xil */
export const FISH_HOLES: ReadonlyArray<{ x: number; z: number }> = [
  { x: LAKE_POS.x - 5.2, z: LAKE_POS.z + 1.4 },
  { x: LAKE_POS.x + 3.8, z: LAKE_POS.z + 2.6 },
  { x: LAKE_POS.x - 1.4, z: LAKE_POS.z + 4.4 },
  { x: LAKE_POS.x + 5.4, z: LAKE_POS.z - 1.6 },
]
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
export const DELIVERY_CONFIG: ReadonlyArray<{ spot: number; sidewalkZ: number }> = [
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
  /** Markaz maydondagi katta qo'ng'iroq */
  bell: BellRig
  /** Sirpanish zonalari: katok + muzlagan ko'l */
  iceZones: IceZone[]
  /** Yangi yil inshootlari: soat minorasi, tilaklar devori, o'rash stansiyasi, qor globusi, selfi ramkasi, nishon, slayd, muz qal'a */
  festive: FestiveRig
}
