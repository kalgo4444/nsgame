import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createSkyDome, createMoon } from '../three/builders/sky'
import { createCar } from '../three/builders/car'
import { createCharacter, type CharacterRig } from '../three/builders/character'
import { createCookieProp, type SnowballRig } from '../three/builders/snowman'
import { createElf } from '../three/builders/elf'
import { createAnimatedDecorations } from '../three/builders/decorations'
import { createTrain } from '../three/builders/train'
import { createFish } from '../three/builders/lake'
import { updateGarlandGlow } from '../three/materials'
import {
  buildWorld, BELL_POS, CAROUSEL_POS, CAT_POS, CROSS_XS, FISH_HOLES, NORTH_ROAD_Z, RINK_POS,
  RINK_RADIUS, ROAD_Z, SLEIGH_POS, SNOWMAN_SITE, TREE_POS,
} from '../three/world'
import { GLOBE_POS, SELFIE_POS, TARGET_POS, WISH_POS, WRAP_POS } from '../three/worldData'
import { nearestInteraction, type InteractKind, type InteractSpot } from '../three/interactions'
import {
  createBreathPuffs, createFootprints, createShootingStars,
  createFogBanks, createFireworks, createSmoke, createSnowLayer, updateFogBanks, updateSmoke, updateSnowLayer,
  type SnowLayer,
} from '../three/effects'
import { createSnowMaiden } from '../three/builders/snowmaiden'
import { createSantaAudio } from '../three/audio'
import {
  angleLerp, isOnIce, PLAY_BOUNDS, resolveCollisions, updateCharacterAnim,
  type CharacterAnimState,
} from '../three/player'
import { createRng, pick, range, seedFromUrl } from '../three/rng'
import { getTextures } from '../three/textures'
import { cachedSphereGeometry, disposeObject, std } from '../three/shared'
import './ThreeScene.css'

type CameraMode = 'third' | 'first'

interface ElfState {
  rig: CharacterRig
  anim: CharacterAnimState
  vel: THREE.Vector3
  vy: number
  y: number
  yaw: number
  isChaser: boolean
  waypoint: THREE.Vector3
  throwT: number
  throwPause: number
  pendingElf: number
  pendingHero: boolean
  pendingPos: THREE.Vector3
  squashT: number
  /** Qorboboga qor otgach / u yaqinlashganda shu vaqtgacha qochadi */
  fleeHeroUntil: number
  /** Muzdagi (0.09) / qordagi (0) balandlik — silliq o'tish uchun */
  baseY: number
  /** Muzda aylanish (spin) tugash vaqti va yo'nalishi */
  spinUntil: number
  spinAmt: number
}

interface SnowballProj {
  mesh: THREE.Mesh
  active: boolean
  t: number
  dur: number
  from: THREE.Vector3
  to: THREE.Vector3
  elfIdx: number
  hero: boolean
}

interface MobileInput {
  /** -1..1: chap/o'ng */
  x: number
  /** -1..1: oldinga (joystick yuqorida +1) */
  y: number
  jump: boolean
  drop: boolean
  throwBall: boolean
}

interface SceneCallbacks {
  toggleMode?: () => void
  toggleMusic?: () => void
}

// Sifat tugmasi yo'q: boshlang'ich sifat o'rtacha-yuqori, FPS tushsa pixel-ratio avtomatik pasayadi (pastda).
// Post-processing yo'q — chiroq/garland yorug'ligi halo sprite + emissive bilan beriladi (arzon).
const PIXEL_RATIO_CAP = 1.75
const SHADOW_MAP_SIZE = 1024
const SNOW_SMALL = 1300
const SNOW_LARGE = 220
/** Shu radiusdan kichik meshlar soya tashlamaydi (shadow xaritada soyasi ko'rinmaydi). */
const SHADOW_MIN_RADIUS = 0.45
/** FPS tushsa — pixel-ratio shuni ko'paytiradi (faqat pastga, qotishlar bo'lmasligi uchun). */
const PERF_SCALES = [1, 0.85, 0.7, 0.55] as const

const FIREWORK_COLORS = [0xf2b134, 0xe23b3b, 0x5aa2e2, 0x3fae5a, 0xe260b0, 0xffffff] as const

/** Keyingi Yangi yil (mahalliy 1-yanvar 00:00). Bayramdan keyingi 15s ichida ham o'tganini qaytaradi. */
function nextNewYearTimestamp(now: number): number {
  const d = new Date(now)
  const thisYearStart = new Date(d.getFullYear(), 0, 1, 0, 0, 0).getTime()
  if (now - thisYearStart < 15_000) return thisYearStart
  return new Date(d.getFullYear() + 1, 0, 1, 0, 0, 0).getTime()
}

function formatCountdown(now: number): string {
  const diff = nextNewYearTimestamp(now) - now
  if (diff <= 0) return 'Bayram muborak!'
  const totalSec = Math.floor(diff / 1000)
  const days = Math.floor(totalSec / 86400)
  const hh = String(Math.floor((totalSec % 86400) / 3600)).padStart(2, '0')
  const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0')
  const ss = String(totalSec % 60).padStart(2, '0')
  return days > 0 ? `${days} kun ${hh}:${mm}:${ss}` : `${hh}:${mm}:${ss}`
}

export default function ThreeScene() {
  const containerRef = useRef<HTMLDivElement>(null)
  const callbacksRef = useRef<SceneCallbacks>({})
  const mobileRef = useRef<MobileInput>({ x: 0, y: 0, jump: false, drop: false, throwBall: false })
  const dayRef = useRef(false)
  const joystickIdRef = useRef<number | null>(null)
  const joystickBaseRef = useRef<HTMLDivElement>(null)

  const [modeLabel, setModeLabel] = useState('3-shaxs')
  const [musicOn, setMusicOn] = useState(false)
  const [hudText, setHudText] = useState('Personajni tanlash uchun uni bosing yoki WASD bosing')
  const [delivered, setDelivered] = useState(0)
  const [snowBuilt, setSnowBuilt] = useState(0)
  const [cookiesEaten, setCookiesEaten] = useState(0)
  const [placePrompt, setPlacePrompt] = useState(false)
  const [snowPrompt, setSnowPrompt] = useState<'grab' | 'release' | null>(null)
  const [interactLabel, setInteractLabel] = useState<string | null>(null)
  const [fishCaught, setFishCaught] = useState(0)
  const [snowHits, setSnowHits] = useState(0)
  const [countdownText, setCountdownText] = useState(() => formatCountdown(Date.now()))
  const [newYearCelebrating, setNewYearCelebrating] = useState(false)
  const [day, setDay] = useState(false)
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const [isTouch] = useState(
    () => typeof window !== 'undefined'
      && (window.matchMedia?.('(pointer: coarse)').matches ?? 'ontouchstart' in window),
  )

  useEffect(() => {
    const tick = () => setCountdownText(formatCountdown(Date.now()))
    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [])

  const updateJoystick = (clientX: number, clientY: number) => {
    const base = joystickBaseRef.current
    if (!base) return
    const rect = base.getBoundingClientRect()
    let dx = clientX - (rect.left + rect.width / 2)
    let dy = clientY - (rect.top + rect.height / 2)
    const max = 42
    const len = Math.hypot(dx, dy)
    if (len > max) {
      dx = (dx / len) * max
      dy = (dy / len) * max
    }
    mobileRef.current.x = dx / max
    mobileRef.current.y = -dy / max
    setKnob({ x: dx, y: dy })
  }

  const resetJoystick = () => {
    joystickIdRef.current = null
    mobileRef.current.x = 0
    mobileRef.current.y = 0
    setKnob({ x: 0, y: 0 })
  }

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const canvasHost = container
    const seed = seedFromUrl()
    const rng = createRng(seed)
    const tex = getTextures(seed)
    let disposed = false

    const basePixelRatio = Math.min(window.devicePixelRatio || 1, PIXEL_RATIO_CAP)

    // ---------- Renderer / sahna / kamera ----------
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', stencil: false })
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.35
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap // r187da PCFSoft olib tashlangan
    renderer.shadowMap.autoUpdate = false // har 2-kadrda yangilanadi (animate'da)
    renderer.setPixelRatio(basePixelRatio)
    canvasHost.appendChild(renderer.domElement)
    const canvas = renderer.domElement

    const scene = new THREE.Scene()
    const NIGHT_BG = new THREE.Color(0x0b1226)
    const DAY_BG = new THREE.Color(0x9fc4e8)
    const NIGHT_FOG = new THREE.Color(0x141f38)
    const DAY_FOG = new THREE.Color(0xcfe0f2)
    scene.background = NIGHT_BG.clone()
    scene.fog = new THREE.FogExp2(NIGHT_FOG.clone(), 0.0072)

    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 500)
    camera.position.set(0, 3.4, 12)

    const moonDir = new THREE.Vector3(-0.42, 0.55, -0.62).normalize()
    const sky = createSkyDome(300, moonDir)
    scene.add(sky.dome)

    // Atrof-muhit akslari: osmon kubidan PMREM (bir marta) — muz/metall/asfalt aks etadi, kadrga narxi yo'q
    {
      const pmrem = new THREE.PMREMGenerator(renderer)
      const envScene = new THREE.Scene()
      const envDome = createSkyDome(50, moonDir)
      envScene.add(envDome.dome)
      scene.environment = pmrem.fromScene(envScene, 0.04).texture
      scene.environmentIntensity = 0.32
      envDome.dome.geometry.dispose()
      envDome.material.dispose()
      pmrem.dispose()
    }

    // ---------- Yorug'lik ----------
    const hemi = new THREE.HemisphereLight(0xbdd3ff, 0x2a3242, 0.34)
    scene.add(hemi)
    const moonLight = new THREE.DirectionalLight(0xbfd4ff, 1.3)
    const SHADOW_LIGHT_OFFSET = new THREE.Vector3(-20, 34, 20)
    moonLight.position.copy(SHADOW_LIGHT_OFFSET)
    moonLight.castShadow = true
    moonLight.shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE)
    moonLight.shadow.camera.left = -36
    moonLight.shadow.camera.right = 36
    moonLight.shadow.camera.top = 36
    moonLight.shadow.camera.bottom = -36
    moonLight.shadow.camera.near = 1
    moonLight.shadow.camera.far = 110
    moonLight.shadow.camera.updateProjectionMatrix()
    moonLight.shadow.bias = -0.0004
    moonLight.shadow.normalBias = 0.03
    scene.add(moonLight)
    scene.add(moonLight.target)
    // Soya kamerasi qahramonni kuzatadi: katta dunyoda ham soyalar yaqin va aniq qoladi
    const shadowCenter = new THREE.Vector3()

    // ---------- Dunyo ----------
    const world = buildWorld(rng, seed, Math.min(renderer.capabilities.getMaxAnisotropy(), 8))
    scene.add(world.group)
    scene.add(createMoon(moonDir, tex))
    // Animatsiyali bezaklar: qor parchalari, fonarlar, projektor nurlari, archa atrofidagi chiroqlar
    const decorations = createAnimatedDecorations(tex, createRng(seed + 3131))
    scene.add(decorations.group)

    const car = createCar(tex)
    scene.add(car.group)
    const train = createTrain(tex)
    scene.add(train.loco, ...train.cars)
    const trainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(CROSS_XS[0], 0, ROAD_Z - 1.4),
      new THREE.Vector3(CROSS_XS[1], 0, ROAD_Z - 1.4),
      new THREE.Vector3(CROSS_XS[1], 0, NORTH_ROAD_Z - 1.4),
      new THREE.Vector3(CROSS_XS[0], 0, NORTH_ROAD_Z - 1.4),
    ], true, 'catmullrom', 0.08)
    const trainLen = trainCurve.getLength()
    let trainU = 0.15
    // Chana endi dunyoda (world.sleigh) janubi-sharq chetroqda turadi

    // Qorqiz — archa yonida turadi, qo'llaydi, yetkazishda sakraydi
    const snowMaiden = createSnowMaiden(tex)
    snowMaiden.group.position.set(2.15, 0, 2.15)
    snowMaiden.group.rotation.y = -1.0
    snowMaiden.group.scale.setScalar(0.83)
    scene.add(snowMaiden.group)
    world.colliders.push({ x: 2.15, z: 2.15, r: 0.45 })

    // Yarmarka oldidagi kichkina qiz (qo'l silkitadi)
    const marketChild = createSnowMaiden(tex)
    marketChild.group.position.set(-32, 0, 9.0)
    marketChild.group.rotation.y = Math.PI + 0.3
    marketChild.group.scale.setScalar(0.55)
    scene.add(marketChild.group)
    world.colliders.push({ x: -32, z: 9.0, r: 0.4 })

    const hero = createCharacter(tex)
    hero.group.position.set(0.8, 0, 2.6)
    scene.add(hero.group)
    scene.add(hero.blobShadow)
    hero.ring.raycast = () => undefined
    // Bosh qahramon (Qorbobo) qo'lidagi pechenye — eshikda yeyish animatsiyasi uchun
    const cookieProp = createCookieProp()
    cookieProp.visible = false
    cookieProp.position.set(0.34, 1.3, 0.32)
    hero.body.add(cookieProp)

    // O'zaro ta'sir nuqtalari: qo'ng'iroq, mushuk, karusel, baliq teshiklari
    const interactSpots: InteractSpot[] = [
      { kind: 'bell', label: "Qo'ng'iroqni chalish", x: BELL_POS.x, z: BELL_POS.z, r: 2.1 },
      { kind: 'cat', label: 'Mushukni silash', x: CAT_POS.x, z: CAT_POS.z, r: 1.8 },
      {
        kind: 'carousel', label: 'Karuselni aylantirish',
        x: CAROUSEL_POS.x, z: CAROUSEL_POS.z, r: 6.9, minR: 4.85,
      },
      ...FISH_HOLES.map((hole): InteractSpot => ({
        kind: 'fish', label: 'Baliq tutish', x: hole.x, z: hole.z, r: 1.7,
      })),
      { kind: 'wish', label: 'Tilak yozish', x: WISH_POS.x, z: WISH_POS.z, r: 3.3 },
      { kind: 'wrap', label: "Sovg'ani o'rash", x: WRAP_POS.x, z: WRAP_POS.z, r: 3.0 },
      { kind: 'globe', label: 'Qor globusini silkitish', x: GLOBE_POS.x, z: GLOBE_POS.z, r: 2.8 },
      { kind: 'selfie', label: 'Selfi tushish', x: SELFIE_POS.x, z: SELFIE_POS.z, r: 3.0 },
      { kind: 'target', label: 'Nishonga qor otish', x: TARGET_POS.x, z: TARGET_POS.z, r: 3.5 },
    ]
    // Sakrab chiqadigan baliq (baliq tutilganda ko'rinadi)
    const fishRig = createFish()
    fishRig.group.visible = false
    scene.add(fishRig.group)

    // Yashil elflar (Qorbobo shapkasida) — butun shahar bo'ylab yuguradi, quvlashadi, qor otishadi
    const elfRng = createRng(seed + 4242)
    const elves: ElfState[] = []
    const elfStyles = [
      [0x35a653, 0xc22227], [0x2e8b57, 0xf2b134], [0x46b96b, 0x2c6b9e], [0x27794a, 0xe260b0],
      [0x7a4fd0, 0x35a653], [0xe8730c, 0xf2b134],
    ] as const
    elfStyles.forEach(([tunic, scarf], i) => {
      const rig = createElf(tex, tunic, scarf)
      const a = (i / elfStyles.length) * Math.PI * 2 + 0.4
      const px = RINK_POS.x + Math.cos(a) * 4.5
      const pz = RINK_POS.z + Math.sin(a) * 4.5
      rig.group.position.set(px, 0.09, pz)
      rig.group.scale.setScalar(0.62)
      rig.blobShadow.scale.set(0.65, 0.65, 1)
      scene.add(rig.group)
      scene.add(rig.blobShadow)
      elves.push({
        rig,
        anim: { walkPhase: elfRng() * 6 },
        vel: new THREE.Vector3(-Math.sin(a) * 3, 0, Math.cos(a) * 3),
        vy: 0, y: 0, yaw: 0,
        isChaser: i === 0,
        waypoint: new THREE.Vector3(px, 0, pz),
        throwT: range(elfRng, 4, 9),
        throwPause: 0,
        pendingElf: -1, pendingHero: false,
        pendingPos: new THREE.Vector3(),
        squashT: 0,
        fleeHeroUntil: 0,
        baseY: 0.09,
        spinUntil: 0,
        spinAmt: 13,
      })
    })
    const snowballMat = std(0xffffff, { roughness: 0.9 })
    const snowballGeom = cachedSphereGeometry(0.1, 10, 8)
    const playerBallGeom = cachedSphereGeometry(0.11, 10, 8)
    const snowballs: SnowballProj[] = Array.from({ length: 12 }, () => {
      const mesh = new THREE.Mesh(snowballGeom, snowballMat)
      mesh.visible = false
      mesh.userData.noShadow = true
      scene.add(mesh)
      return {
        mesh, active: false, t: 0, dur: 0.75,
        from: new THREE.Vector3(), to: new THREE.Vector3(), elfIdx: -1, hero: false,
      }
    })
    // O'yinchi (Qorbobo) otadigan qor sharlari
    const playerBalls: SnowballProj[] = Array.from({ length: 5 }, () => {
      const mesh = new THREE.Mesh(playerBallGeom, snowballMat)
      mesh.visible = false
      mesh.userData.noShadow = true
      scene.add(mesh)
      return {
        mesh, active: false, t: 0, dur: 0.7,
        from: new THREE.Vector3(), to: new THREE.Vector3(), elfIdx: -1, hero: false,
      }
    })

    const controls = new OrbitControls(camera, canvas)
    controls.enableDamping = true
    controls.dampingFactor = 0.06
    controls.enablePan = false
    controls.minDistance = 4
    controls.maxDistance = 72
    controls.maxPolarAngle = Math.PI / 1.95
    controls.target.set(0, 1.9, -0.6)

    // Soyalar: deyarli barcha meshlar; belgilangan istisnolar (noShadow / receiveOnly)
    // noShadow ota-guruhdan ham meroslanadi (masalan chang'i jamoasi).
    const tmpScale = new THREE.Vector3()
    scene.traverse((obj) => {
      // low: detail chiroqlar (uylar/chang'i/delivery) doim o'chirilgan
      if ((obj as THREE.Light).isLight && obj.userData.qualityLight === 'detail') {
        ;(obj as THREE.Light).visible = false
        return
      }
      const mesh = obj as THREE.Mesh
      if (!mesh.isMesh) return
      let noShadow = mesh.userData.noShadow === true
      for (let p = mesh.parent; !noShadow && p; p = p.parent) {
        noShadow = p.userData.noShadow === true
      }
      if (noShadow) return
      if (mesh.userData.receiveOnly) {
        mesh.receiveShadow = true
        mesh.castShadow = false
        return
      }
      mesh.receiveShadow = true
      mesh.geometry.boundingSphere ?? mesh.geometry.computeBoundingSphere()
      mesh.getWorldScale(tmpScale)
      const radius = (mesh.geometry.boundingSphere?.radius ?? 0)
        * Math.max(tmpScale.x, tmpScale.y, tmpScale.z)
      mesh.castShadow = radius >= SHADOW_MIN_RADIUS
    })

    // Ko'cha chiroqlari: faqat qahramonga eng yaqin 2 tasi yoqiladi (qolganlari o'chirilgan —
    // nur soni kamayadi, lekin doimiy 2 ta bo'lgani uchun shader qayta kompilyatsiya bo'lmaydi).
    scene.updateMatrixWorld(true)
    const lampLights: THREE.PointLight[] = []
    const lampPositions: THREE.Vector3[] = []
    scene.traverse((o) => {
      if ((o as THREE.PointLight).isPointLight && o.userData.lampFlicker === true) {
        const light = o as THREE.PointLight
        lampLights.push(light)
        lampPositions.push(light.getWorldPosition(new THREE.Vector3()))
      }
    })
    const LAMP_LIGHT_COUNT = Math.min(2, lampLights.length)
    let lampCullTimer = 0
    const updateLampLights = () => {
      if (lampLights.length <= LAMP_LIGHT_COUNT) {
        for (const light of lampLights) light.visible = true
        return
      }
      const nearest: number[] = []
      for (let i = 0; i < lampLights.length; i++) {
        const p = lampPositions[i]!
        const d = (p.x - hero.group.position.x) ** 2 + (p.z - hero.group.position.z) ** 2
        if (nearest.length < LAMP_LIGHT_COUNT) {
          nearest.push(i)
          nearest.sort((a, b) => {
            const pa = lampPositions[a]!
            const pb = lampPositions[b]!
            return ((pa.x - hero.group.position.x) ** 2 + (pa.z - hero.group.position.z) ** 2)
              - ((pb.x - hero.group.position.x) ** 2 + (pb.z - hero.group.position.z) ** 2)
          })
        } else {
          const worst = nearest[nearest.length - 1]!
          const pw = lampPositions[worst]!
          const wd = (pw.x - hero.group.position.x) ** 2 + (pw.z - hero.group.position.z) ** 2
          if (d < wd) {
            nearest[nearest.length - 1] = i
            nearest.sort((a, b) => {
              const pa = lampPositions[a]!
              const pb = lampPositions[b]!
              return ((pa.x - hero.group.position.x) ** 2 + (pa.z - hero.group.position.z) ** 2)
                - ((pb.x - hero.group.position.x) ** 2 + (pb.z - hero.group.position.z) ** 2)
            })
          }
        }
      }
      const active = new Set(nearest)
      for (let i = 0; i < lampLights.length; i++) lampLights[i]!.visible = active.has(i)
    }
    updateLampLights()

    // ---------- Qor / tutun / tuman / fajerwerk ----------
    const snowRng = createRng(seed + 5000)
    const snowLayers: SnowLayer[] = [
      createSnowLayer(SNOW_SMALL, 0.11, 0.85, tex.snowSprite, snowRng),
      createSnowLayer(SNOW_LARGE, 0.3, 0.65, tex.snowSprite, snowRng),
    ]
    scene.add(snowLayers[0]!.points, snowLayers[1]!.points)

    const smoke = createSmoke(world.smokeSources, tex.snowSprite, rng)
    scene.add(smoke.group)
    const fogBanks = createFogBanks(tex.snowSprite, rng)
    scene.add(fogBanks.group)
    const fireworks = createFireworks(tex.snowSprite, createRng(seed + 777))
    scene.add(fireworks.group)
    const footprints = createFootprints(tex.contactShadow)
    scene.add(footprints.group)
    const breathPuffs = createBreathPuffs(tex.snowSprite, createRng(seed + 888))
    scene.add(breathPuffs.group)
    const shootingStars = createShootingStars(createRng(seed + 999))
    scene.add(shootingStars.group)

    // ---------- Audio ----------
    const audio = createSantaAudio()

    // ---------- O'yin holati ----------
    let cameraMode: CameraMode = 'third'
    let selected = false
    let prevSelected = false
    let carrying: THREE.Group | null = null
    let deliveredCount = 0
    let snowCount = 0
    let cookiesEatenCount = 0
    // Eshik oldida sovg'a qo'yish + pechenye yeyish holati
    let placeDoorIdx = -1
    // E ni bosib turib itarilayotgan qor shari
    let pushedBall: SnowballRig | null = null
    let eating = false
    let eatTimer = 0
    let eatDoorIdx = -1
    let tagCooldown = 0
    let heroHitUntil = 0
    let snowHitsCount = 0
    let lastThrowAt = -99
    let throwAnimT = 0
    let finale = false
    let finaleLastBurst = 0
    let cooldownUntil = 0
    let elapsed = 0
    let snowCheerUntil = 0
    let celebrateUntil = 0
    let lastCelebBurst = 0
    let celebrating = false
    let lastMidnightCheck = 0
    let stepAcc = 0
    let stepSide = 1
    let breathTimer = 1
    let vy = 0
    let grounded = true
    let jumpQueued = false
    let heroYaw = Math.PI
    let fpYaw = Math.PI
    let fpPitch = 0
    let audioStarted = false
    let musicMuted = false
    let dayFactor = 0
    let perfLevel = 0
    const animState: CharacterAnimState = { walkPhase: 0 }
    const keys = new Set<string>()
    // O'zaro ta'sir holati (qo'ng'iroq, baliq, mushuk, karusel)
    let interactKind: InteractKind | null = null
    let fishCount = 0
    let fishAnimT = -1
    const fishFrom = new THREE.Vector3()
    let fishCooldownUntil = 0
    let bellCooldownUntil = 0
    let bellSwingUntil = -1
    let catCooldownUntil = 0
    let catPurrUntil = -1
    let carouselCooldownUntil = 0
    let carouselBoostUntil = -1
    let carouselAngle = 0
    let carouselBoost = 0
    let funCooldownUntil = 0
    let noticeText = ''
    let noticeUntil = -1

    // Mashina holati
    let carX = -12
    let carDir = 1
    let carSpeed = 0
    let carYaw = 0
    let carZ = ROAD_Z + 0.82
    // Fizika: itarilish (transport) va sirpanish (muz) tezliklari, urilish cooldownlari
    let vehicleCdUntil = 0
    let bounceCdUntil = 0
    const heroKnock = new THREE.Vector3()
    const heroSlide = new THREE.Vector3()
    const heroWish = new THREE.Vector3()
    const bounceSpots = [
      { x: -34, z: 4.35, r: 2.1 },
      { x: 36, z: 7.65, r: 2.1 },
      { x: -44, z: -30, r: 4 },
      { x: SLEIGH_POS.x, z: SLEIGH_POS.z, r: 1.8 },
    ] as const

    let lastHud = ''
    let lastSnowPrompt: 'grab' | 'release' | null = null
    let lastInteractLabel: string | null = null
    let lastDeliveredShown = -1
    let lastSnowShown = -1
    let lastCookiesShown = -1
    let lastHitsShown = -1
    let lastFishShown = -1
    const refreshHud = () => {
      if (disposed) return
      let text: string
      if (finale) {
        text = 'Bayram muborak! Barcha sovg\'alar yetkazildi!'
      } else {
        const parts: string[] = []
        if (deliveredCount > 0) parts.push(`Yetkazildi: ${deliveredCount}/7`)
        if (cookiesEatenCount > 0) parts.push(`Pechenye: ${cookiesEatenCount}/7`)
        if (snowCount > 0) parts.push(`Qor odam: ${snowCount}/3`)
        const prefix = parts.length > 0 ? `${parts.join(' · ')} · ` : ''
        if (carrying) text = `${prefix}Sovg'a qo'lda! Uyning eshigi oldidagi oltin halqaga boring`
        else if (eating) text = `${prefix}Pechenye yeyilmoqda...`
        else if (elapsed < heroHitUntil) text = `${prefix}Elflar sizga qor otti!`
        else if (elapsed < noticeUntil) text = `${prefix}${noticeText}`
        else if (cameraMode === 'first') text = `${prefix}1-shaxs: sichqoncha — qarash · WASD — harakat · Space — sakrash · T — 3-shaxs`
        else if (!selected) text = 'Personajni tanlash uchun uni bosing yoki WASD bosing · Sovg\'alar janubi-sharq chetroqdagi chanada · Bonus: qor shari yonida E ni bosib turib itaring'
        else text = `${prefix}WASD — yurish · Shift — yugurish · Space — sakrash · T — kamera · E — amal`
      }
      if (text !== lastHud) {
        lastHud = text
        setHudText(text)
      }
      if (deliveredCount !== lastDeliveredShown) {
        lastDeliveredShown = deliveredCount
        setDelivered(deliveredCount)
      }
      if (snowCount !== lastSnowShown) {
        lastSnowShown = snowCount
        setSnowBuilt(snowCount)
      }
      if (cookiesEatenCount !== lastCookiesShown) {
        lastCookiesShown = cookiesEatenCount
        setCookiesEaten(cookiesEatenCount)
      }
      if (snowHitsCount !== lastHitsShown) {
        lastHitsShown = snowHitsCount
        setSnowHits(snowHitsCount)
      }
      if (fishCount !== lastFishShown) {
        lastFishShown = fishCount
        setFishCaught(fishCount)
      }
    }

    const ensureAudio = () => {
      if (!audioStarted) {
        audio.start()
        if (audio.started) {
          audioStarted = true
          musicMuted = false
          setMusicOn(true)
        }
      } else {
        audio.start() // suspended bo'lsa resume qiladi
      }
    }

    const toggleMusic = () => {
      if (!audioStarted) {
        ensureAudio()
        return
      }
      musicMuted = !musicMuted
      audio.setMuted(musicMuted)
      setMusicOn(!musicMuted)
    }

    const carryToBody = (gift: THREE.Group) => {
      hero.body.add(gift)
      gift.position.set(0.58, 0.62, 0.18)
      gift.rotation.set(0, 0.25, 0)
      gift.scale.setScalar(0.85)
    }

    const pickupGift = (gift: THREE.Group) => {
      carrying = gift
      if (cameraMode === 'first') {
        world.group.add(gift)
        gift.scale.setScalar(0.8)
      } else {
        carryToBody(gift)
      }
      refreshHud()
    }

    const dropGift = () => {
      if (!carrying) return
      const gift = carrying
      carrying = null
      world.group.add(gift)
      gift.position.set(
        hero.group.position.x + Math.sin(heroYaw) * 1.05,
        0,
        hero.group.position.z + Math.cos(heroYaw) * 1.05,
      )
      gift.rotation.set(0, heroYaw, 0)
      gift.scale.setScalar(1)
      cooldownUntil = elapsed + 0.7
      refreshHud()
    }

    // Sovg'ani eshik oldidagi dumaloq belgiga qo'yish (E) + pechenyeni olish/yeyish
    const placeGiftAtDoor = () => {
      if (!carrying || placeDoorIdx < 0 || eating) return
      const door = world.doors[placeDoorIdx]!
      const gift = carrying
      carrying = null
      world.group.add(gift)
      gift.position.copy(door.dropPos)
      gift.rotation.set(0, door.houseYaw, 0)
      gift.scale.setScalar(1)
      gift.userData.delivered = true
      door.done = true
      door.marker.visible = false
      deliveredCount++
      snowCheerUntil = elapsed + 1.8
      fireworks.burst(new THREE.Vector3(door.dropPos.x, 1.6, door.dropPos.z), 0xf2b134)
      if (deliveredCount >= 7) {
        finale = true
        finaleLastBurst = 0
      }
      placeDoorIdx = -1
      setPlacePrompt(false)
      eating = true
      eatTimer = 0
      eatDoorIdx = world.doors.indexOf(door)
      cookieProp.visible = true
      cookieProp.scale.setScalar(1)
      refreshHud()
    }

    // Qor shari kvesti: E ni bosib turib sharni oldinda itarib yurish
    const SNOW_PUSH_REACH = 1.15

    const nearestPushableBall = (): SnowballRig | null => {
      if (carrying || eating) return null
      const hp = hero.group.position
      let best: SnowballRig | null = null
      let bestD = Infinity
      for (const ball of world.snowBalls) {
        if (ball.done) continue
        const d = Math.hypot(hp.x - ball.group.position.x, hp.z - ball.group.position.z)
        if (d < ball.r + SNOW_PUSH_REACH && d < bestD) {
          best = ball
          bestD = d
        }
      }
      return best
    }

    const releaseSnowPush = () => {
      if (!pushedBall) return
      pushedBall = null
      setSnowPrompt(null)
    }

    const startSnowPush = (): boolean => {
      if (pushedBall) return true
      const ball = nearestPushableBall()
      if (!ball) return false
      pushedBall = ball
      selected = true
      setSnowPrompt('release')
      return true
    }

    // Qor otish (F): eng yaqin elfaqqa, bo'lmasa oldinga
    const throwPlayerSnowball = () => {
      if (eating || elapsed - lastThrowAt < 0.5) return
      const proj = playerBalls.find((b) => !b.active)
      if (!proj) return
      const hp = hero.group.position
      let bestIdx = -1
      let bestD = 18
      elves.forEach((e, i) => {
        const d = Math.hypot(e.rig.group.position.x - hp.x, e.rig.group.position.z - hp.z)
        if (d < bestD) { bestD = d; bestIdx = i }
      })
      proj.active = true
      proj.t = 0
      proj.elfIdx = bestIdx
      proj.hero = false
      proj.from.set(hp.x, hp.y + 1.5, hp.z)
      if (bestIdx >= 0) {
        const e = elves[bestIdx]!
        const ep = e.rig.group.position
        proj.dur = THREE.MathUtils.clamp(bestD / 16, 0.35, 0.9)
        proj.to.set(ep.x + e.vel.x * proj.dur * 0.8, ep.y + 0.8, ep.z + e.vel.z * proj.dur * 0.8)
      } else {
        proj.dur = 0.7
        proj.to.set(hp.x + Math.sin(heroYaw) * 11, 1.2, hp.z + Math.cos(heroYaw) * 11)
      }
      proj.mesh.visible = true
      lastThrowAt = elapsed
      throwAnimT = 0.35
    }

    // Qisqa HUD xabari (masalan, "Baliq tutildi!")
    const showNotice = (text: string, seconds = 2.4) => {
      noticeText = text
      noticeUntil = elapsed + seconds
      refreshHud()
    }

    // E — qo'shimcha o'zaro ta'sirlar: qo'ng'iroq, baliq tutish, mushuk, karusel
    const runInteract = (kind: InteractKind) => {
      if (eating || carrying) return
      if (kind === 'bell') {
        if (elapsed < bellCooldownUntil) return
        bellCooldownUntil = elapsed + 0.7
        bellSwingUntil = elapsed + 2.4
        audio.chime(880)
        fireworks.burst(tmpGift.set(BELL_POS.x, 2.6, BELL_POS.z), 0xf2b134)
        snowCheerUntil = elapsed + 1.6
        showNotice("Qo'ng'iroq chalingan — Yangi yil yaqinlashmoqda!")
      } else if (kind === 'fish') {
        if (elapsed < fishCooldownUntil) return
        const hp = hero.group.position
        let bestHole: { x: number; z: number } | null = null
        let bestD = Infinity
        for (const hole of FISH_HOLES) {
          const d = Math.hypot(hp.x - hole.x, hp.z - hole.z)
          if (d < bestD) { bestD = d; bestHole = hole }
        }
        if (!bestHole) return
        fishCooldownUntil = elapsed + 1.1
        fishCount++
        fishFrom.set(bestHole.x, 0, bestHole.z)
        fishAnimT = 0
        fishRig.group.visible = true
        fishRig.group.position.set(bestHole.x, 0.08, bestHole.z)
        audio.chime(1320)
        fireworks.burst(tmpGift.set(bestHole.x, 1.2, bestHole.z), 0x9fd4e8)
        showNotice(`Baliq tutildi! Jami: ${fishCount} ta`)
      } else if (kind === 'cat') {
        if (elapsed < catCooldownUntil) return
        catCooldownUntil = elapsed + 0.6
        catPurrUntil = elapsed + 2.6
        audio.chime(1046)
        fireworks.burst(tmpGift.set(CAT_POS.x, 1.25, CAT_POS.z), 0xe260b0)
        showNotice('Mushuk xurilladi — rahmat!')
      } else if (kind === 'carousel') {
        if (elapsed < carouselCooldownUntil) return
        carouselCooldownUntil = elapsed + 1.2
        carouselBoostUntil = elapsed + 5
        audio.chime(587)
        fireworks.burst(tmpGift.set(CAROUSEL_POS.x, 3.4, CAROUSEL_POS.z), 0xf2b134)
        showNotice('Karusel tez aylandi!')
      } else if (kind === 'wish') {
        if (elapsed < funCooldownUntil) return
        funCooldownUntil = elapsed + 0.7
        world.festive.pulseWish()
        audio.chime(784)
        fireworks.burst(tmpGift.set(WISH_POS.x, 3.0, WISH_POS.z), 0xffd27a)
        showNotice("Tilak yozildi — Yangi yil orzularingiz ushaladi!")
      } else if (kind === 'wrap') {
        if (elapsed < funCooldownUntil) return
        funCooldownUntil = elapsed + 0.7
        audio.chime(660)
        fireworks.burst(tmpGift.set(WRAP_POS.x, 2.4, WRAP_POS.z), 0xff8a7a)
        showNotice("Sovg'a chiroyli o'raldi!")
      } else if (kind === 'globe') {
        if (elapsed < funCooldownUntil) return
        funCooldownUntil = elapsed + 0.7
        world.festive.spinGlobe()
        audio.chime(988)
        fireworks.burst(tmpGift.set(GLOBE_POS.x, 2.4, GLOBE_POS.z), 0x8fd0ff)
        showNotice("Qor globusi silkindidi — qor yog'adi!")
      } else if (kind === 'selfie') {
        if (elapsed < funCooldownUntil) return
        funCooldownUntil = elapsed + 0.7
        world.festive.pulseSelfie()
        audio.chime(1174)
        fireworks.burst(tmpGift.set(SELFIE_POS.x, 3.6, SELFIE_POS.z), 0xffe0a0)
        showNotice('Selfi tayyor! Tabriklar!')
      } else if (kind === 'target') {
        if (elapsed < funCooldownUntil) return
        funCooldownUntil = elapsed + 0.7
        world.festive.flipTargets()
        audio.chime(523)
        fireworks.burst(tmpGift.set(TARGET_POS.x, 3.0, TARGET_POS.z), 0xff6b6b)
        showNotice('Nishonga urildi — 3/3!')
      }
    }

    const switchCameraMode = (mode: CameraMode) => {
      if (mode === cameraMode) return
      cameraMode = mode
      setModeLabel(mode === 'third' ? '3-shaxs' : '1-shaxs')
      if (mode === 'first') {
        fpYaw = heroYaw
        fpPitch = 0
        controls.enabled = false
        hero.group.visible = false
        if (carrying) {
          world.group.add(carrying)
          carrying.scale.setScalar(0.8)
        }
        camera.fov = 72
        camera.updateProjectionMatrix()
        try {
          const result = canvas.requestPointerLock() as unknown as Promise<void> | undefined
          result?.catch?.(() => undefined)
        } catch {
          // Pointer lock brauzerda rad qilinsa — A/D bilan burilish qoladi
        }
      } else {
        controls.enabled = true
        if (document.pointerLockElement === canvas) document.exitPointerLock()
        hero.group.visible = true
        hero.blobShadow.visible = true
        if (carrying) carryToBody(carrying)
        camera.fov = 45
        camera.updateProjectionMatrix()
        const back = new THREE.Vector3(-Math.sin(heroYaw), 0, -Math.cos(heroYaw))
        camera.position.copy(hero.group.position).addScaledVector(back, 7).add(new THREE.Vector3(0, 3.2, 0))
        controls.target.copy(hero.group.position).add(new THREE.Vector3(0, 1.9, 0))
        camera.lookAt(controls.target)
      }
      refreshHud()
    }

    const toggleMode = () => switchCameraMode(cameraMode === 'third' ? 'first' : 'third')

    callbacksRef.current = { toggleMode, toggleMusic }
    ;(window as unknown as Record<string, unknown>).__debugScene = { scene, camera, controls, world, hero }

    // ---------- Hodisalar ----------
    const ac = new AbortController()
    const signal = ac.signal

    const onKeyDown = (e: KeyboardEvent) => {
      ensureAudio()
      keys.add(e.code)
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
      if (e.repeat) return
      if (e.code === 'Space') {
        jumpQueued = true
        selected = true
      }
      if (e.code === 'KeyT') toggleMode()
      if (e.code === 'KeyE') {
        if (startSnowPush()) return
        if (placeDoorIdx >= 0) placeGiftAtDoor()
        else if (carrying) dropGift()
        else if (interactKind) runInteract(interactKind)
      }
      if (e.code === 'KeyF') throwPlayerSnowball()
    }
    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code)
      if (e.code === 'KeyE') releaseSnowPush()
    }
    const onBlur = () => {
      keys.clear()
      releaseSnowPush()
    }
    const onVisibility = () => {
      if (document.hidden) {
        keys.clear()
        releaseSnowPush()
      }
    }
    window.addEventListener('keydown', onKeyDown, { signal })
    window.addEventListener('keyup', onKeyUp, { signal })
    window.addEventListener('blur', onBlur, { signal })
    document.addEventListener('visibilitychange', onVisibility, { signal })

    const raycaster = new THREE.Raycaster()
    let downInfo: { x: number; y: number; t: number } | null = null
    const onPointerDown = (e: PointerEvent) => {
      ensureAudio()
      downInfo = { x: e.clientX, y: e.clientY, t: performance.now() }
      if (cameraMode === 'first' && document.pointerLockElement !== canvas) {
        try {
          const result = canvas.requestPointerLock() as unknown as Promise<void> | undefined
          result?.catch?.(() => undefined)
        } catch {
          //Pointer lock rad qilindi
        }
      }
    }
    const onPointerUp = (e: PointerEvent) => {
      if (!downInfo || cameraMode !== 'third') return
      const moved = Math.hypot(e.clientX - downInfo.x, e.clientY - downInfo.y)
      const dtMs = performance.now() - downInfo.t
      downInfo = null
      if (moved > 6 || dtMs > 600) return
      const rect = canvas.getBoundingClientRect()
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -(((e.clientY - rect.top) / rect.height) * 2 - 1),
      )
      raycaster.setFromCamera(ndc, camera)
      const hits = raycaster.intersectObject(hero.group, true)
      selected = hits.length > 0
      refreshHud()
    }
    const onPointerMove = (e: PointerEvent) => {
      if (cameraMode !== 'first' || document.pointerLockElement !== canvas) return
      fpYaw -= e.movementX * 0.0022
      fpPitch = THREE.MathUtils.clamp(fpPitch - e.movementY * 0.0022, -1.2, 1.2)
    }
    canvas.addEventListener('pointerdown', onPointerDown, { signal })
    window.addEventListener('pointerup', onPointerUp, { signal })
    window.addEventListener('pointermove', onPointerMove, { signal })

    // ---------- Resize ----------
    const resize = () => {
      const w = container.clientWidth
      const h = container.clientHeight
      if (w === 0 || h === 0) return
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h, false)
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(container)

    // ---------- Vaqtinchalik vektorlar ----------
    const tmpDir = new THREE.Vector3()
    const tmpRight = new THREE.Vector3()
    const tmpMove = new THREE.Vector3()
    const tmpGift = new THREE.Vector3()
    const tmpTarget = new THREE.Vector3()
    const tmpDelta = new THREE.Vector3()
    const tmpLook = new THREE.Vector3()
    const tmpBreathPos = new THREE.Vector3()
    const tmpBreathDir = new THREE.Vector3()
    const rollAxis = new THREE.Vector3()
    const UP = new THREE.Vector3(0, 1, 0)
    // Katok borti fizikasi: faqat janubiy kirishdan (+Z) kirish/chiqish, baland sakrashda bortdan oshib o'tiladi
    const applyRinkBoards = (pos: { x: number; z: number; y: number }, prevX: number, prevZ: number) => {
      const dx = pos.x - RINK_POS.x
      const dz = pos.z - RINK_POS.z
      const d = Math.hypot(dx, dz)
      if (d < 1e-4) return
      const wasInside = Math.hypot(prevX - RINK_POS.x, prevZ - RINK_POS.z) < RINK_RADIUS
      const isInside = d < RINK_RADIUS
      if (wasInside === isInside) return
      if (pos.y >= 0.55) return
      if (Math.abs(Math.atan2(dx, dz)) < 0.35) return // kirish bo'shlig'i (builder GAP bilan bir xil)
      const targetR = wasInside ? RINK_RADIUS - 0.32 : RINK_RADIUS + 0.32
      pos.x = RINK_POS.x + (dx / d) * targetR
      pos.z = RINK_POS.z + (dz / d) * targetR
    }
    const DAY_DIR_COLOR = new THREE.Color(0xfff0d0)
    const NIGHT_DIR_COLOR = new THREE.Color(0xbfd4ff)

    const timer = new THREE.Timer()
    timer.connect(document)
    let frameId = 0
    let frameNo = 0
    let perfFrames = 0
    let perfAccum = 0
    refreshHud()

    const animate = () => {
      frameId = requestAnimationFrame(animate)
      timer.update()
      if (document.hidden) return
      const dt = Math.min(timer.getDelta(), 0.05)
      const t = timer.getElapsed()
      elapsed = t

      // Eng yaqin ko'cha chiroqlarini tanlash (yarim sekundda bir marta)
      lampCullTimer -= dt
      if (lampCullTimer <= 0) {
        lampCullTimer = 0.5
        updateLampLights()
      }

      // Avtomatik degradatsiya: FPS past bo'lsa pixel-ratio faqat pastga tushadi
      perfFrames++
      perfAccum += dt
      if (perfAccum >= 2.5) {
        const fps = perfFrames / perfAccum
        perfFrames = 0
        perfAccum = 0
        if (fps < 30 && perfLevel < PERF_SCALES.length - 1 && t > 3) {
          perfLevel++
          renderer.setPixelRatio(basePixelRatio * (PERF_SCALES[perfLevel] ?? 1))
          resize()
        }
      }

      // Kun/tun silliq o'tish
      const dayTarget = dayRef.current ? 1 : 0
      dayFactor += (dayTarget - dayFactor) * Math.min(1, dt * 1.6)
      if (Math.abs(dayTarget - dayFactor) < 0.001) dayFactor = dayTarget
      sky.material.uniforms.uTime!.value = t
      sky.material.uniforms.uDay!.value = dayFactor
      sky.material.uniforms.uAurora!.value =
        (0.72 + 0.55 * (0.5 + 0.5 * Math.sin(t * 0.11 + Math.sin(t * 0.043) * 2))) * (1 - dayFactor)
      ;(scene.background as THREE.Color).lerpColors(NIGHT_BG, DAY_BG, dayFactor)
      const fog = scene.fog as THREE.FogExp2
      fog.color.lerpColors(NIGHT_FOG, DAY_FOG, dayFactor)
      fog.density = THREE.MathUtils.lerp(0.0062, 0.0044, dayFactor)
      moonLight.intensity = THREE.MathUtils.lerp(2.1, 2.95, dayFactor)
      moonLight.color.lerpColors(NIGHT_DIR_COLOR, DAY_DIR_COLOR, dayFactor)
      // Tungi osmon yoritilishi ko'tarildi (0.56→0.82): bepul (yangi chiroq yo'q), kun qiymati ham biroz yorug'
      hemi.intensity = THREE.MathUtils.lerp(0.82, 1.15, dayFactor)
      scene.environmentIntensity = THREE.MathUtils.lerp(0.32, 0.65, dayFactor)

      // ---------- Kirish o'qlari ----------
      let fwdIn = 0
      let strafeIn = 0
      if (keys.has('KeyW') || keys.has('ArrowUp')) fwdIn += 1
      if (keys.has('KeyS') || keys.has('ArrowDown')) fwdIn -= 1
      if (keys.has('KeyD') || keys.has('ArrowRight')) strafeIn += 1
      if (keys.has('KeyA') || keys.has('ArrowLeft')) strafeIn -= 1
      const mobile = mobileRef.current
      fwdIn = THREE.MathUtils.clamp(fwdIn + mobile.y, -1, 1)
      strafeIn = THREE.MathUtils.clamp(strafeIn + mobile.x, -1, 1)
      const mobileMag = Math.hypot(mobile.x, mobile.y)
      const running = keys.has('ShiftLeft') || keys.has('ShiftRight') || mobileMag > 0.92
      if (mobile.jump) {
        mobile.jump = false
        jumpQueued = true
        selected = true
        ensureAudio()
      }
      if (mobile.drop) {
        mobile.drop = false
        if (placeDoorIdx >= 0) placeGiftAtDoor()
        else if (carrying) dropGift()
        else if (interactKind) runInteract(interactKind)
      }
      if (mobile.throwBall) {
        mobile.throwBall = false
        ensureAudio()
        throwPlayerSnowball()
      }

      const heroPos = hero.group.position
      const prevHeroX = heroPos.x
      const prevHeroZ = heroPos.z
      const heroOnIcePre = heroPos.y < 0.3 && isOnIce(heroPos.x, heroPos.z, world.iceZones)
      heroWish.set(0, 0, 0)
      let moving = false
      let speedNorm = 0

      if (cameraMode === 'third') {
        camera.getWorldDirection(tmpDir)
        tmpDir.y = 0
        if (tmpDir.lengthSq() < 1e-6) tmpDir.set(0, 0, -1)
        tmpDir.normalize()
        tmpRight.crossVectors(tmpDir, UP).normalize()
        tmpMove.set(0, 0, 0).addScaledVector(tmpDir, fwdIn).addScaledVector(tmpRight, strafeIn)
        const len = tmpMove.length()
        if (len > 0.01) {
          tmpMove.normalize().multiplyScalar(Math.min(len, 1))
          const speed = (running ? 6.4 : 3.4) * Math.min(len, 1)
          heroWish.copy(tmpMove).multiplyScalar(speed)
          if (!heroOnIcePre) heroPos.addScaledVector(tmpMove, speed * dt)
          const targetYaw = Math.atan2(tmpMove.x, tmpMove.z)
          heroYaw = angleLerp(heroYaw, targetYaw, dt * 10)
          moving = true
          speedNorm = speed / 3.4
          selected = true
        }
        // Orbit target personajni kuzatadi (kamera ofseti saqlanadi)
        tmpTarget.set(heroPos.x, heroPos.y + 1.9, heroPos.z)
        tmpDelta.subVectors(tmpTarget, controls.target)
        camera.position.add(tmpDelta)
        controls.target.copy(tmpTarget)
        controls.update()
        if (camera.position.y < 0.6) camera.position.y = 0.6
      } else {
        if (strafeIn !== 0) fpYaw -= strafeIn * 2.4 * dt
        heroYaw = fpYaw
        const fwdVec = tmpMove.set(Math.sin(fpYaw), 0, Math.cos(fpYaw))
        const len = Math.abs(fwdIn)
        if (len > 0.01) {
          const speed = (running ? 6.4 : 3.4) * len
          heroWish.copy(fwdVec).multiplyScalar(fwdIn * speed)
          if (!heroOnIcePre) heroPos.addScaledVector(fwdVec, fwdIn * speed * dt)
          moving = true
          speedNorm = speed / 3.4
          selected = true
        }
        const bob = moving ? Math.abs(Math.sin(animState.walkPhase)) * 0.035 : 0
        camera.position.set(heroPos.x, heroPos.y + 1.45 + bob, heroPos.z)
        tmpLook.set(
          Math.sin(fpYaw) * Math.cos(fpPitch),
          Math.sin(fpPitch),
          Math.cos(fpYaw) * Math.cos(fpPitch),
        )
        camera.lookAt(
          camera.position.x + tmpLook.x * 6,
          camera.position.y + tmpLook.y * 6,
          camera.position.z + tmpLook.z * 6,
        )
        const targetFov = moving && running ? 82 : 72
        const newFov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 8))
        if (Math.abs(newFov - camera.fov) > 0.01) {
          camera.fov = newFov
          camera.updateProjectionMatrix()
        }
        if (carrying) {
          const rightVec = tmpRight.crossVectors(tmpLook, UP).normalize()
          carrying.position.copy(camera.position)
            .addScaledVector(tmpLook, 0.72)
            .addScaledVector(rightVec, 0.34)
          carrying.position.y -= 0.28
          carrying.quaternion.copy(camera.quaternion)
        }
      }
      if (selected !== prevSelected) {
        prevSelected = selected
        refreshHud()
      }

      // Muz sirpanishi: tezlik kechikib yetadi, qo'yib yuborsa ham sirpanib davom etadi
      if (heroOnIcePre) {
        heroSlide.lerp(heroWish, 1 - Math.exp(-dt * (moving ? 2.2 : 0.8)))
        heroPos.addScaledVector(heroSlide, dt)
      } else {
        heroSlide.copy(heroWish)
      }
      // Itarilish tezligi (mashina/poyezd/karusel urishi) — eksponensial so'nadi
      if (heroKnock.lengthSq() > 0.001) {
        heroPos.addScaledVector(heroKnock, dt)
        heroKnock.multiplyScalar(Math.exp(-dt * 2.2))
        if (heroKnock.lengthSq() < 0.01) heroKnock.set(0, 0, 0)
      }

      // Sakrash + fizika
      if (jumpQueued) {
        jumpQueued = false
        if (grounded) {
          vy = 7.4
          grounded = false
        }
      }
      if (!grounded) {
        vy -= 21 * dt
        heroPos.y += vy * dt
        if (heroPos.y <= 0) {
          heroPos.y = 0
          vy = 0
          grounded = true
        }
      }
      resolveCollisions(heroPos, world.colliders, PLAY_BOUNDS)
      // Chegara: Qorbobo maydon chetiga tegsa — Qorqiz oldiga qayta spawn (u -1.0 yaw bilan shu nuqtaga qaraydi)
      if (heroPos.x <= PLAY_BOUNDS.minX + 0.05 || heroPos.x >= PLAY_BOUNDS.maxX - 0.05
        || heroPos.z <= PLAY_BOUNDS.minZ + 0.05 || heroPos.z >= PLAY_BOUNDS.maxZ - 0.05) {
        heroPos.set(0.9, 0, 3.0)
        vy = 0
        grounded = true
        heroYaw = Math.atan2(2.15 - heroPos.x, 2.15 - heroPos.z)
      }
      applyRinkBoards(heroPos, prevHeroX, prevHeroZ)
      // Transport fizikasi: tegilsa uchirib yuboradi (mashina oldidan tormozlaydi — adolatsiz urish bo'lmaydi)
      if (elapsed > vehicleCdUntil) {
        const carDx = heroPos.x - carX
        const carDz = heroPos.z - carZ
        const carDist = Math.hypot(carDx, carDz)
        if (carDist < 1.95 && heroPos.y < 1.6) {
          heroKnock.set(carDir * 8, 0, (carDist > 1e-3 ? carDz / carDist : 0) * 4)
          vy = 10.5
          grounded = false
          vehicleCdUntil = elapsed + 1.4
        } else {
          for (const veh of [train.loco, ...train.cars]) {
            const vp = veh.position
            const dx = heroPos.x - vp.x
            const dz = heroPos.z - vp.z
            const d = Math.hypot(dx, dz)
            if (d < 2.0 && heroPos.y < 1.8) {
              trainCurve.getTangentAt(trainU, tmpDir)
              const inv = d > 1e-3 ? 1 / d : 0
              heroKnock.set(tmpDir.x * 9 + dx * inv * 3, 0, tmpDir.z * 9 + dz * inv * 3)
              vy = 11
              grounded = false
              vehicleCdUntil = elapsed + 1.4
              break
            }
          }
        }
      }
      // Element fizikasi: to'xtagan mashina / g'ildirak tagi / chana — tegilsa sakrab qaytaradi
      if (moving && elapsed > bounceCdUntil) {
        for (const spot of bounceSpots) {
          const dx = heroPos.x - spot.x
          const dz = heroPos.z - spot.z
          const d = Math.hypot(dx, dz)
          if (d < spot.r + 0.55 && d > 1e-3) {
            heroKnock.set((dx / d) * 5, 0, (dz / d) * 5)
            vy = 4.8
            grounded = false
            bounceCdUntil = elapsed + 1.0
            break
          }
        }
      }
      // Karusel fizikasi: platformaga tegsa aylanish yo'nalishida uloqtirib tashlaydi
      if (elapsed > bounceCdUntil) {
        const cdx = heroPos.x - CAROUSEL_POS.x
        const cdz = heroPos.z - CAROUSEL_POS.z
        const cd = Math.hypot(cdx, cdz)
        if (cd > 3.9 && cd < 4.7) {
          const tx = cdz / cd
          const tz = -cdx / cd
          heroKnock.set(tx * 4.5 + (cdx / cd) * 2, 0, tz * 4.5 + (cdz / cd) * 2)
          vy = 5
          grounded = false
          bounceCdUntil = elapsed + 1.0
        }
      }
      hero.group.rotation.y = heroYaw
      hero.ring.visible = selected && cameraMode === 'third' ? true : selected
      hero.blobShadow.visible = cameraMode === 'third'
      hero.blobShadow.position.set(heroPos.x, 0.025, heroPos.z)
      const hFrac = Math.min(heroPos.y / 1.4, 1)
      const blobScale = 1 - hFrac * 0.45
      hero.blobShadow.scale.set(blobScale, blobScale, 1)
      ;(hero.blobShadow.material as THREE.MeshBasicMaterial).opacity = 0.4 * (1 - hFrac * 0.5)

      updateCharacterAnim(hero, animState, {
        t, dt,
        speedNorm,
        moving: moving && grounded,
        grounded,
        carrying: carrying !== null,
      })

      // Eshikdagi pechenyeni olish va yeyish
      if (eating) {
        eatTimer += dt
        hero.head.rotation.x = 0.28 + Math.sin(t * 9) * 0.07
        hero.rightArm.rotation.x = -0.9
        if (eatTimer > 1.3) {
          cookieProp.scale.setScalar(Math.max(0.05, 1 - (eatTimer - 1.3) / 0.5))
        }
        if (eatTimer >= 1.8) {
          eating = false
          cookieProp.visible = false
          if (eatDoorIdx >= 0) world.doors[eatDoorIdx]!.cookie.visible = false
          cookiesEatenCount++
          refreshHud()
        }
      }

      if (throwAnimT > 0) {
        throwAnimT -= dt
        hero.rightArm.rotation.x = -2.2
      }

      // Qor izlari + sovuq nafas
      if (moving && grounded) {
        stepAcc += speedNorm * 3.4 * dt
        const stride = running ? 0.85 : 0.6
        if (stepAcc >= stride) {
          stepAcc %= stride
          stepSide *= -1
          footprints.addStep(heroPos, heroYaw, stepSide)
        }
      }
      breathTimer -= dt
      if (breathTimer <= 0) {
        breathTimer = moving && speedNorm > 1.3 ? 1.4 : 2.6
        hero.head.getWorldPosition(tmpBreathPos)
        tmpBreathDir.set(Math.sin(heroYaw), 0, Math.cos(heroYaw))
        tmpBreathPos.addScaledVector(tmpBreathDir, 0.3)
        tmpBreathPos.y -= 0.05
        breathPuffs.emit(tmpBreathPos, tmpBreathDir)
      }

      // Sovg'a: chanadan olish -> eshik oldidagi halqaga qo'yish (E)
      if (!carrying && !eating && t >= cooldownUntil) {
        const pileGift = world.gifts.find((g) => !g.userData.delivered && g.parent === world.sleigh.tilt)
        if (pileGift && Math.hypot(heroPos.x - SLEIGH_POS.x, heroPos.z - SLEIGH_POS.z) < 2.3) {
          pickupGift(pileGift)
        } else {
          for (const gift of world.gifts) {
            if (gift.userData.delivered || gift.parent === hero.body) continue
            gift.getWorldPosition(tmpGift)
            if (Math.hypot(heroPos.x - tmpGift.x, heroPos.z - tmpGift.z) < 0.85) {
              pickupGift(gift)
              break
            }
          }
        }
      }
      // Eshik oldidagi belgi: qo'yish imkoniyatida E ko'rsatiladi
      {
        let foundDoor = -1
        if (carrying && !eating) {
          for (let i = 0; i < world.doors.length; i++) {
            const door = world.doors[i]!
            if (door.done) continue
            if (Math.hypot(heroPos.x - door.dropPos.x, heroPos.z - door.dropPos.z) < 1.7) {
              foundDoor = i
              break
            }
          }
        }
        if (foundDoor !== placeDoorIdx) {
          if (placeDoorIdx >= 0) world.doors[placeDoorIdx]!.marker.scale.setScalar(1)
          placeDoorIdx = foundDoor
          setPlacePrompt(foundDoor >= 0)
        }
        if (placeDoorIdx >= 0) {
          const s = 1 + Math.sin(t * 5) * 0.12
          world.doors[placeDoorIdx]!.marker.scale.set(s, s, 1)
        }
      }

      // ---------- Qor odam kvesti: E ni bosib turib sharni itarish ----------
      if (pushedBall && (pushedBall.done || carrying || eating)) releaseSnowPush()
      if (pushedBall) {
        const ball = pushedBall
        const bp = ball.group.position
        const oldX = bp.x
        const oldZ = bp.z
        const hold = ball.r + 0.62
        const targetX = THREE.MathUtils.clamp(
          heroPos.x + Math.sin(heroYaw) * hold, PLAY_BOUNDS.minX + ball.r, PLAY_BOUNDS.maxX - ball.r,
        )
        const targetZ = THREE.MathUtils.clamp(
          heroPos.z + Math.cos(heroYaw) * hold, PLAY_BOUNDS.minZ + ball.r, PLAY_BOUNDS.maxZ - ball.r,
        )
        const k = 1 - Math.exp(-dt * 14)
        bp.x += (targetX - bp.x) * k
        bp.z += (targetZ - bp.z) * k
        const mx = bp.x - oldX
        const mz = bp.z - oldZ
        const moved = Math.hypot(mx, mz)
        if (moved > 1e-5) {
          rollAxis.set(mz, 0, -mx).normalize()
          ball.rolling.rotateOnWorldAxis(rollAxis, moved / ball.r)
        }
      } else {
        // E bosilmaganda: yengil turtki (mobil qurilmalarda ham ishlaydi)
        for (const ball of world.snowBalls) {
          if (ball.done) continue
          const bp = ball.group.position
          const dx = bp.x - heroPos.x
          const dz = bp.z - heroPos.z
          const dist = Math.hypot(dx, dz)
          const minDist = ball.r + 0.45
          if (dist < minDist && dist > 1e-4) {
            const nx = dx / dist
            const nz = dz / dist
            const oldX = bp.x
            const oldZ = bp.z
            bp.x = THREE.MathUtils.clamp(heroPos.x + nx * minDist, PLAY_BOUNDS.minX + ball.r, PLAY_BOUNDS.maxX - ball.r)
            bp.z = THREE.MathUtils.clamp(heroPos.z + nz * minDist, PLAY_BOUNDS.minZ + ball.r, PLAY_BOUNDS.maxZ - ball.r)
            const moved = Math.hypot(bp.x - oldX, bp.z - oldZ)
            if (moved > 1e-5) {
              rollAxis.set(nz, 0, -nx).normalize()
              ball.rolling.rotateOnWorldAxis(rollAxis, moved / ball.r)
            }
          }
        }
      }
      let dockedBall: SnowballRig | null = null
      for (const b of world.snowBalls) {
        if (b.done) continue
        if (Math.hypot(b.group.position.x - SNOWMAN_SITE.x, b.group.position.z - SNOWMAN_SITE.z) < 0.8) {
          dockedBall = b
          break
        }
      }
      if (dockedBall) {
        if (pushedBall === dockedBall) releaseSnowPush()
        dockedBall.done = true
        dockedBall.group.position.set(dockedBall.target.x, dockedBall.target.y, dockedBall.target.z)
        dockedBall.rolling.rotation.set(0, 0, 0)
        if (dockedBall.target.y > 0) dockedBall.shadow.visible = false
        snowCount++
        fireworks.burst(
          tmpGift.set(SNOWMAN_SITE.x, 1.8, SNOWMAN_SITE.z),
          snowCount >= 3 ? 0xf2b134 : 0x9fd4e8,
        )
        if (snowCount >= 3) {
          world.snowmanAccessories.visible = true
          world.colliders.push({ x: SNOWMAN_SITE.x, z: SNOWMAN_SITE.z, r: 0.75 })
        }
        refreshHud()
      }
      {
        const pushable = pushedBall ? null : nearestPushableBall()
        const next = pushedBall ? 'release' : pushable ? 'grab' : null
        if (next !== lastSnowPrompt) {
          lastSnowPrompt = next
          setSnowPrompt(next)
        }
        // Yaqin atrofdagi o'zaro ta'sir nuqtasi (qo'ng'iroq, baliq, mushuk, karusel)
        let spot: InteractSpot | null = null
        if (!carrying && !eating && !pushedBall && !pushable) {
          spot = nearestInteraction(heroPos.x, heroPos.z, interactSpots)
        }
        interactKind = spot ? spot.kind : null
        const label = spot ? spot.label : null
        if (label !== lastInteractLabel) {
          lastInteractLabel = label
          setInteractLabel(label)
        }
      }

      // ---------- Mashina (xavfsizlik bilan) ----------
      let carTargetSpeed = 3.4
      if (Math.abs(heroPos.z - carZ) < 2.0) {
        const ahead = (heroPos.x - carX) * carDir
        if (ahead > -1 && ahead < 3.6) carTargetSpeed = 0
        else if (ahead < 7) carTargetSpeed = 1.1
      }
      carSpeed = THREE.MathUtils.lerp(carSpeed, carTargetSpeed, 1 - Math.exp(-dt * 2.5))
      carX += carDir * carSpeed * dt
      if (carX > 80) { carX = 80; carDir = -1 }
      if (carX < -80) { carX = -80; carDir = 1 }
      // Yo'lak (lane): yo'nalishga qarab qarama-qarshi qatnov chizig'i (burilishda silliq o'tadi)
      carZ += ((carDir > 0 ? ROAD_Z + 0.82 : ROAD_Z - 0.82) - carZ) * Math.min(1, dt * 1.8)
      car.group.position.set(carX, Math.sin(t * 9) * 0.015, carZ)
      carYaw = angleLerp(carYaw, carDir > 0 ? 0 : Math.PI, dt * 2.2)
      car.group.rotation.y = carYaw
      for (const wheel of car.wheels) wheel.rotation.z -= (carSpeed * dt) / 0.34

      // ---------- To'xtab turgan chana bug'ulari (tinch turadi, bosh/dum qo'zg'aladi) ----------
      world.sleigh.reindeer.forEach((r, i) => {
        r.head.rotation.z = Math.sin(t * 0.9 + i * 1.7) * 0.07 - 0.03
        r.head.position.y = r.headBaseY + Math.sin(t * 1.3 + i * 2.1) * 0.025
        r.ears[0]!.rotation.x = 0.12 + Math.sin(t * 2.3 + i * 1.3) * 0.18
        r.ears[1]!.rotation.x = -0.12 - Math.sin(t * 2.3 + i * 1.3) * 0.18
        r.tail.rotation.y = Math.sin(t * 1.8 + i) * 0.3
        r.tail.rotation.z = Math.sin(t * 1.5 + i) * 0.12
        r.group.position.y = 0.15 + Math.sin(t * 1.1 + i * 1.9) * 0.015
      })

      // ---------- Svetaforlar ----------
      for (const tl of world.trafficLights) {
        const cycle = (t + tl.phase) % 12
        tl.red.emissiveIntensity = cycle < 5 ? 2.6 : 0.12
        tl.yellow.emissiveIntensity = cycle >= 5 && cycle < 6.5 ? 2.6 : 0.12
        tl.green.emissiveIntensity = cycle >= 6.5 ? 2.6 : 0.12
      }

      // Qorqiz: sovg'alarni ushlab turadi, bosh bilan personajni kuzatadi, yetkazishda sakraydi
      snowMaiden.body.position.y = Math.sin(t * 1.8) * 0.015
      if (t < snowCheerUntil) {
        snowMaiden.group.position.y = Math.abs(Math.sin(t * 10)) * 0.13
        snowMaiden.rightArm.rotation.x = -0.62
        snowMaiden.leftArm.rotation.x = -0.62
        snowMaiden.rightArm.rotation.z = -0.36
        snowMaiden.leftArm.rotation.z = 0.36
      } else {
        snowMaiden.group.position.y = 0
        snowMaiden.rightArm.rotation.x = -0.52 + Math.sin(t * 1.8) * 0.04
        snowMaiden.leftArm.rotation.x = -0.52 + Math.sin(t * 1.8 + 0.5) * 0.04
        snowMaiden.rightArm.rotation.z = -0.28 + Math.sin(t * 1.8) * 0.05
        snowMaiden.leftArm.rotation.z = 0.28 + Math.sin(t * 1.8 + 0.5) * 0.05
      }
      snowMaiden.hatTip.rotation.z = Math.sin(t * (t < snowCheerUntil ? 9 : 2.2)) * 0.1
      const toHeroYaw = Math.atan2(
        heroPos.x - snowMaiden.group.position.x,
        heroPos.z - snowMaiden.group.position.z,
      )
      let relYaw = ((toHeroYaw - snowMaiden.group.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI
      relYaw = THREE.MathUtils.clamp(relYaw, -0.75, 0.75)
      snowMaiden.head.rotation.y = THREE.MathUtils.lerp(
        snowMaiden.head.rotation.y, relYaw, Math.min(1, dt * 5),
      )
      snowMaiden.head.rotation.z = 0.1 + Math.sin(t * 1.3) * 0.05
        + (t < snowCheerUntil ? Math.sin(t * 9) * 0.07 : 0)

      // ---------- Qo'ng'iroq, karusel, it chang'isi, mushuk, baliq ----------
      if (t < bellSwingUntil) {
        const rem = bellSwingUntil - t
        world.bell.swing.rotation.z = Math.sin(rem * 13) * Math.exp(-rem * 1.6) * 0.55
      } else if (world.bell.swing.rotation.z !== 0) {
        world.bell.swing.rotation.z = 0
      }
      carouselBoost += ((t < carouselBoostUntil ? 1 : 0) - carouselBoost) * Math.min(1, dt * 2.5)
      carouselAngle += dt * (0.35 + carouselBoost * 1.25)
      world.carousel.spinner.rotation.y = carouselAngle
      for (const h of world.carousel.horses) {
        h.group.position.y = h.baseY + Math.sin(t * (2.2 + carouselBoost * 2.6) + h.phase) * 0.16
      }
      if (fishAnimT >= 0) {
        fishAnimT += dt / 0.95
        if (fishAnimT >= 1) {
          fishAnimT = -1
          fishRig.group.visible = false
        } else {
          const a = fishAnimT
          fishRig.group.position.set(fishFrom.x, 0.08 + Math.sin(a * Math.PI) * 1.5, fishFrom.z)
          fishRig.group.rotation.z = a * Math.PI * 2
          fishRig.group.rotation.y = 0.6
          fishRig.tail.rotation.y = Math.sin(t * 24) * 0.6
        }
      }
      const dogAngle = t * 0.32
      world.dogTeam.group.position.set(
        CAROUSEL_POS.x + Math.cos(dogAngle) * 5.6, 0,
        CAROUSEL_POS.z + Math.sin(dogAngle) * 5.6,
      )
      world.dogTeam.group.rotation.y = Math.atan2(-Math.cos(dogAngle), -Math.sin(dogAngle))
      const dogLegs = world.dogTeam.dog.legs
      const dogPhase = Math.sin(t * 7) * 0.55
      dogLegs[0]!.rotation.z = dogPhase
      dogLegs[3]!.rotation.z = dogPhase
      dogLegs[1]!.rotation.z = -dogPhase
      dogLegs[2]!.rotation.z = -dogPhase
      world.dogTeam.dog.head.position.y = world.dogTeam.dog.headBaseY + Math.sin(t * 7) * 0.03
      world.dogTeam.dog.tail.rotation.y = Math.sin(t * 6) * 0.4
      const catPurr = t < catPurrUntil
      world.cat.tail.rotation.y = Math.sin(t * (catPurr ? 9 : 2.4)) * (catPurr ? 0.85 : 0.5)
      world.cat.head.rotation.y = Math.sin(t * (catPurr ? 5.5 : 0.7)) * (catPurr ? 0.55 : 0.4)

      // ---------- Elflar: butun shahar bo'ylab yugurish + quvlashmachoq + qor otish ----------
      // Bir-biriga va Qorboboga qor otadi; Qorbobo yaqinlashsa — otib qochadi (fleeHeroUntil).
      {
        const pickRoamSpot = (elf: ElfState) => {
          for (let tries = 0; tries < 12; tries++) {
            const x = range(elfRng, PLAY_BOUNDS.minX + 6, PLAY_BOUNDS.maxX - 6)
            const z = range(elfRng, PLAY_BOUNDS.minZ + 8, PLAY_BOUNDS.maxZ - 5)
            if (!world.colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.9)) {
              elf.waypoint.set(x, 0, z)
              return
            }
          }
          elf.waypoint.copy(elf.rig.group.position)
        }
        let chaser: ElfState | null = null
        for (const e of elves) if (e.isChaser) chaser = e
        if (tagCooldown > 0) tagCooldown -= dt
        elves.forEach((elf, idx) => {
          const pos = elf.rig.group.position
          const prevElfX = pos.x
          const prevElfZ = pos.z
          const onIce = isOnIce(pos.x, pos.z, world.iceZones)
          const heroDx = pos.x - heroPos.x
          const heroDz = pos.z - heroPos.z
          const heroDist = Math.hypot(heroDx, heroDz)
          // Qorbobo oldiga bordi / yaqinlashdi: qor otishga shoshiladi va qochishga tayyorlanadi
          if (heroDist < 3.2 && elf.throwPause <= 0) {
            elf.throwT = Math.min(elf.throwT, 0.15)
            if (t >= elf.fleeHeroUntil) elf.fleeHeroUntil = t + 3
          }
          // Elfga tegsa: elf sakraydi, Qorbobo biroz itariladi (o'yinchoq to'qnashuv)
          if (heroDist < 0.75 && heroDist > 1e-3 && elf.y === 0 && t >= bounceCdUntil) {
            elf.vy = 5
            heroKnock.set((-heroDx / heroDist) * 4, 0, (-heroDz / heroDist) * 4)
            vy = 4
            grounded = false
            bounceCdUntil = t + 0.8
          }
          let tx = elf.waypoint.x
          let tz = elf.waypoint.z
          let maxSpeed = onIce ? 5.2 : 4.4
          if (elf.throwPause > 0) {
            tx = pos.x
            tz = pos.z
            maxSpeed = 0
          } else if (t < elf.fleeHeroUntil && heroDist < 14) {
            // Qorbobodan qochish: uzoqlashish + yoniga burilish (to'siqqa tiqilib qolmasligi uchun)
            const hd = heroDist || 1
            const side = Math.sin(t * 2.2 + idx * 2.1) * 0.7
            tx = pos.x + (heroDx / hd) * 6 + (-heroDz / hd) * side * 6
            tz = pos.z + (heroDz / hd) * 6 + (heroDx / hd) * side * 6
            maxSpeed = 6.8
          } else if (elf.isChaser) {
            let best: ElfState | null = null
            let bestD = Infinity
            for (let oi = 0; oi < elves.length; oi++) {
              if (oi === idx) continue
              const o = elves[oi]!
              const d = Math.hypot(o.rig.group.position.x - pos.x, o.rig.group.position.z - pos.z)
              if (d < bestD) { bestD = d; best = o }
            }
            if (best) {
              const bp = best.rig.group.position
              tx = bp.x + best.vel.x * 0.22
              tz = bp.z + best.vel.z * 0.22
            }
            maxSpeed = 6.0
          } else {
            const cp = chaser && chaser !== elf ? chaser.rig.group.position : null
            const awayD = cp ? Math.hypot(pos.x - cp.x, pos.z - cp.z) : Infinity
            if (cp && awayD < 7) {
              // Quvlayotgan elfaqdan qochish (hero qochishidagi kabi yon burilish bilan)
              const ad = awayD || 1
              const ax = (pos.x - cp.x) / ad
              const az = (pos.z - cp.z) / ad
              const side = Math.sin(t * 1.9 + idx * 1.7) * 0.8
              tx = pos.x + ax * 5 + -az * side * 4
              tz = pos.z + az * 5 + ax * side * 4
              if (awayD < 4) maxSpeed += 0.7
            } else {
              if (Math.hypot(elf.waypoint.x - pos.x, elf.waypoint.z - pos.z) < 1.2) pickRoamSpot(elf)
              tx = elf.waypoint.x
              tz = elf.waypoint.z
            }
          }
          tx = THREE.MathUtils.clamp(tx, PLAY_BOUNDS.minX + 1, PLAY_BOUNDS.maxX - 1)
          tz = THREE.MathUtils.clamp(tz, PLAY_BOUNDS.minZ + 1, PLAY_BOUNDS.maxZ - 1)
          const dx = tx - pos.x
          const dz = tz - pos.z
          const dLen = Math.hypot(dx, dz)
          const desiredX = dLen > 0.01 ? (dx / dLen) * maxSpeed : 0
          const desiredZ = dLen > 0.01 ? (dz / dLen) * maxSpeed : 0
          const blend = Math.min(1, dt * (onIce ? 1.5 : 5))
          elf.vel.x += (desiredX - elf.vel.x) * blend
          elf.vel.z += (desiredZ - elf.vel.z) * blend
          pos.x += elf.vel.x * dt
          pos.z += elf.vel.z * dt
          // Butun shahar: uylar/daraxtlar/chiroqlar to'siqlaridan push-out (katok chegarasi endi yo'q)
          resolveCollisions(pos, world.colliders, PLAY_BOUNDS, 0.3)
          applyRinkBoards(pos, prevElfX, prevElfZ)
          const speed = Math.hypot(elf.vel.x, elf.vel.z)
          if (speed > 0.4) {
            elf.yaw = angleLerp(elf.yaw, Math.atan2(elf.vel.x, elf.vel.z), Math.min(1, dt * 7))
          }
          elf.rig.group.rotation.y = elf.yaw
          // Muzda/qochayotganda vaqti-vaqti bilan sakrab "uchadi"
          if (elf.y === 0 && elf.vy === 0 && (onIce || t < elf.fleeHeroUntil)
            && elfRng() < dt * 0.35) {
            elf.vy = range(elfRng, 4.5, 6.5)
          }
          if (elf.y > 0 || elf.vy > 0) {
            elf.vy -= 20 * dt
            elf.y += elf.vy * dt
            if (elf.y <= 0) { elf.y = 0; elf.vy = 0; elf.squashT = 0.18 }
          }
          // Muzda biroz balandda turadi, qorda — yerga tushadi (silliq o'tish)
          const baseTarget = onIce ? 0.09 : 0
          elf.baseY += (baseTarget - elf.baseY) * Math.min(1, dt * 8)
          pos.y = elf.baseY + elf.y
          elf.rig.blobShadow.position.set(pos.x, elf.baseY + 0.02, pos.z)
          // Tegish: quvlashmachoqda aloqa almashadi
          if (elf.isChaser && tagCooldown <= 0) {
            elves.forEach((o, oi) => {
              if (oi === idx || !elf.isChaser) return
              const op = o.rig.group.position
              if (Math.hypot(op.x - pos.x, op.z - pos.z) < 0.85) {
                elf.isChaser = false
                o.isChaser = true
                tagCooldown = 1.2
                if (o.y === 0) o.vy = 5.2
                o.spinUntil = t + 0.5
                o.spinAmt = 13
                o.vel.x += elf.vel.x * 0.4
                o.vel.z += elf.vel.z * 0.4
                elf.vel.multiplyScalar(0.45)
                fireworks.burst(tmpGift.set(op.x, op.y + 1.0, op.z), 0xf2b134)
              }
            })
          }
          // Qor otish: tayyorlanish (to'xtab nishan oladi), keyin otadi; Qorboboga otsa — darhol qochadi
          if (elf.throwPause > 0) {
            elf.throwPause -= dt
            if (elf.throwPause <= 0 && (elf.pendingElf >= 0 || elf.pendingHero)) {
              const wasHero = elf.pendingHero
              const proj = snowballs.find((s) => !s.active)
              if (proj) {
                proj.active = true
                proj.t = 0
                proj.dur = 0.75
                proj.elfIdx = elf.pendingElf
                proj.hero = elf.pendingHero
                proj.from.set(pos.x, pos.y + 1.0, pos.z)
                proj.to.copy(elf.pendingPos)
                proj.mesh.visible = true
              }
              if (wasHero) elf.fleeHeroUntil = t + 3.2
              elf.pendingElf = -1
              elf.pendingHero = false
            }
          } else {
            elf.throwT -= dt
            if (elf.throwT <= 0) {
              elf.throwT = range(elfRng, 4, 8)
              if (heroDist < 15 && (heroDist < 6 || elfRng() < 0.45)) {
                elf.pendingHero = true
                elf.pendingElf = -1
                elf.pendingPos.set(heroPos.x, heroPos.y + 1.3, heroPos.z)
                elf.throwPause = 0.45
                elf.yaw = Math.atan2(heroPos.x - pos.x, heroPos.z - pos.z)
              } else {
                let bestIdx = -1
                let bestD2 = Infinity
                elves.forEach((o, oi) => {
                  if (oi === idx) return
                  const d = Math.hypot(o.rig.group.position.x - pos.x, o.rig.group.position.z - pos.z)
                  if (d < bestD2) { bestD2 = d; bestIdx = oi }
                })
                if (bestIdx >= 0 && bestD2 < 14) {
                  const bp = elves[bestIdx]!.rig.group.position
                  elf.pendingElf = bestIdx
                  elf.pendingHero = false
                  elf.pendingPos.set(bp.x, bp.y + 0.8, bp.z)
                  elf.throwPause = 0.45
                  elf.yaw = Math.atan2(bp.x - pos.x, bp.z - pos.z)
                }
              }
            }
          }
          updateCharacterAnim(elf.rig, elf.anim, {
            t, dt,
            speedNorm: Math.min(speed / 3.4, 1.9),
            moving: speed > 0.5 && elf.y === 0,
            grounded: elf.y === 0,
            carrying: false,
          })
          if (elf.throwPause > 0) elf.rig.rightArm.rotation.x = -2.2
          // Muzda vaqti-vaqti bilan aylanib (spin) sirpanadi
          if (onIce && elf.y === 0 && t >= elf.spinUntil && elfRng() < dt * 0.12) {
            elf.spinUntil = t + 0.55
            elf.spinAmt = elfRng() < 0.5 ? -13 : 13
          }
          if (t < elf.spinUntil) elf.rig.body.rotation.y += elf.spinAmt * dt
          else elf.rig.body.rotation.y = angleLerp(elf.rig.body.rotation.y, 0, Math.min(1, dt * 6))
          if (elf.squashT > 0) {
            elf.squashT -= dt
            elf.rig.body.scale.set(1.14, 0.82, 1.14)
          }
          if (elf.isChaser) elf.rig.body.rotation.z = Math.sin(t * 9 + idx * 2) * 0.06
        })
        // Uchayotgan qor sharlari
        for (const p of snowballs) {
          if (!p.active) continue
          p.t += dt / p.dur
          if (p.t >= 1) {
            p.active = false
            p.mesh.visible = false
            fireworks.burst(tmpGift.set(p.to.x, p.to.y, p.to.z), 0xffffff)
            if (p.hero) {
              if (Math.hypot(heroPos.x - p.to.x, heroPos.z - p.to.z) < 1.3) {
                if (grounded && !eating) { vy = 4.2; grounded = false; heroYaw += 1.2 }
                heroHitUntil = t + 2.2
                refreshHud()
              }
            } else if (p.elfIdx >= 0) {
              const e2 = elves[p.elfIdx]!
              const ep = e2.rig.group.position
              if (Math.hypot(ep.x - p.to.x, ep.z - p.to.z) < 1.3) {
                if (e2.y === 0) e2.vy = 5
                e2.squashT = 0.18
              }
            }
            continue
          }
          const px = THREE.MathUtils.lerp(p.from.x, p.to.x, p.t)
          const pz = THREE.MathUtils.lerp(p.from.z, p.to.z, p.t)
          const py = THREE.MathUtils.lerp(p.from.y, p.to.y, p.t) + Math.sin(p.t * Math.PI) * 1.1
          p.mesh.position.set(px, py, pz)
        }
        if (heroHitUntil > 0 && t >= heroHitUntil) {
          heroHitUntil = 0
          refreshHud()
        }
        if (noticeUntil > 0 && t >= noticeUntil) {
          noticeUntil = -1
          noticeText = ''
          refreshHud()
        }
      }

      // ---------- O'yinchi qor sharlari ----------
      for (const p of playerBalls) {
        if (!p.active) continue
        p.t += dt / p.dur
        if (p.t >= 1) {
          p.active = false
          p.mesh.visible = false
          fireworks.burst(tmpGift.set(p.to.x, p.to.y, p.to.z), 0xffffff)
          if (p.elfIdx >= 0) {
            const e2 = elves[p.elfIdx]!
            const ep = e2.rig.group.position
            if (Math.hypot(ep.x - p.to.x, ep.z - p.to.z) < 1.3) {
              if (e2.y === 0) e2.vy = 5
              e2.squashT = 0.18
              snowHitsCount++
              refreshHud()
            }
          }
          continue
        }
        p.mesh.position.set(
          THREE.MathUtils.lerp(p.from.x, p.to.x, p.t),
          THREE.MathUtils.lerp(p.from.y, p.to.y, p.t) + Math.sin(p.t * Math.PI) * 1.0,
          THREE.MathUtils.lerp(p.from.z, p.to.z, p.t),
        )
      }

      // ---------- G'ildirak, lift, chang'ichilar, poyezd, qo'ra bug'ulari ----------
      world.ferris.wheel.rotation.z = t * 0.09
      for (const c of world.ferris.cabins) c.rotation.z = -world.ferris.wheel.rotation.z
      for (const ch of world.ski.chairs) {
        const u = 0.5 + 0.5 * Math.sin(t * 0.16 + ch.phase)
        ch.group.position.set(
          THREE.MathUtils.lerp(world.ski.cableA.x, world.ski.cableB.x, u),
          THREE.MathUtils.lerp(world.ski.cableA.y, world.ski.cableB.y, u),
          THREE.MathUtils.lerp(world.ski.cableA.z, world.ski.cableB.z, u),
        )
      }
      for (const sk of world.ski.skiers) {
        const u = (t * 0.05 + sk.phase) % 1
        sk.group.position.set(
          THREE.MathUtils.lerp(sk.a.x, sk.b.x, u),
          THREE.MathUtils.lerp(sk.a.y, sk.b.y, u) + Math.abs(Math.sin(t * 6 + sk.phase * 9)) * 0.04,
          THREE.MathUtils.lerp(sk.a.z, sk.b.z, u),
        )
      }
      trainU = (trainU + (dt * 4.2) / trainLen) % 1
      {
        const placeVehicle = (obj: THREE.Group, u: number) => {
          trainCurve.getPointAt(((u % 1) + 1) % 1, tmpGift)
          trainCurve.getTangentAt(((u % 1) + 1) % 1, tmpDir)
          obj.position.set(tmpGift.x, 0, tmpGift.z)
          obj.rotation.y = Math.atan2(-tmpDir.z, tmpDir.x)
        }
        placeVehicle(train.loco, trainU)
        train.cars.forEach((c, i) => placeVehicle(c, trainU - (i + 1) * 0.024))
        for (const w of train.wheels) w.group.rotation.z -= (dt * 4.2) / w.r
      }
      world.penReindeer.forEach((r, i) => {
        r.head.rotation.z = Math.sin(t * 0.8 + i * 2.3) * 0.08 - 0.05
        r.head.position.y = r.headBaseY + Math.sin(t * 1.1 + i * 1.7) * 0.03
        r.ears[0]!.rotation.x = 0.12 + Math.sin(t * 2 + i) * 0.15
        r.ears[1]!.rotation.x = -0.12 - Math.sin(t * 2 + i) * 0.15
        r.tail.rotation.y = Math.sin(t * 1.6 + i * 2) * 0.3
      })

      // Yarmarka qizi qo'l silkitadi
      marketChild.group.position.y = Math.abs(Math.sin(t * 3)) * 0.05
      marketChild.rightArm.rotation.z = -2.0 + Math.sin(t * 5) * 0.3
      marketChild.rightArm.rotation.x = 0
      marketChild.leftArm.rotation.z = 0.3
      marketChild.leftArm.rotation.x = -0.5
      marketChild.head.rotation.y = Math.sin(t * 0.8) * 0.3

      // ---------- Archa / girova ----------
      world.tree.star.rotation.y = t * 0.8
      world.tree.starLight.intensity = finale ? 46 + Math.sin(t * 6) * 10 : 32 + Math.sin(t * 2.4) * 5
      // Girova: silliq puls (qattiq kesilishsiz), ikki rang qarama-qarshi fazada
      const pulse = 0.5 + 0.5 * Math.sin(t * 3)
      world.tree.garlandMats[0]!.emissiveIntensity = 0.7 + Math.pow(pulse, 1.5) * 2.4
      world.tree.garlandMats[1]!.emissiveIntensity = 0.7 + Math.pow(1 - pulse, 1.5) * 2.4
      updateGarlandGlow(t)
      // Ko'cha chiroqlari nozik miltillashi (faqat yoqilgan 2 tasi)
      for (let i = 0; i < lampLights.length; i++) {
        const light = lampLights[i]!
        if (!light.visible) continue
        light.intensity = 18 * (1 + 0.09 * Math.sin(t * 11 + i * 2.3) * Math.sin(t * 5.7 + i * 1.3))
      }

      // ---------- Yangi yil inshootlari va animatsiyali bezaklar ----------
      world.festive.update(t, dt)
      decorations.update(t, dayFactor)

      // ---------- Atmosfera ----------
      for (const layer of snowLayers) updateSnowLayer(layer, t, dt)
      updateSmoke(smoke.puffs, t)
      updateFogBanks(fogBanks.banks, t, dt)
      fireworks.update(dt)
      footprints.update(dt)
      breathPuffs.update(dt)
      shootingStars.update(dt)

      // Yangi yil 00:00 — avtomatik bayram fajerwerki
      if (t - lastMidnightCheck > 1) {
        lastMidnightCheck = t
        if (Date.now() >= nextNewYearTimestamp(Date.now()) && t >= celebrateUntil) {
          celebrateUntil = t + 12
          celebrating = true
          setNewYearCelebrating(true)
        }
      }
      if (celebrating && t >= celebrateUntil) {
        celebrating = false
        setNewYearCelebrating(false)
      }
      if (celebrating && t - lastCelebBurst > 0.45) {
        lastCelebBurst = t
        fireworks.burst(tmpGift.set(
          (rng() - 0.5) * 22,
          6 + rng() * 5,
          -6 + (rng() - 0.5) * 10,
        ), pick(rng, FIREWORK_COLORS))
      }

      if (finale && t - finaleLastBurst > 0.75) {
        finaleLastBurst = t
        fireworks.burst(tmpGift.set(
          TREE_POS.x + (rng() - 0.5) * 10,
          6.5 + rng() * 3,
          TREE_POS.z + (rng() - 0.5) * 8,
        ), pick(rng, FIREWORK_COLORS))
      }

      // Soya kamerasi qahramon yaqinida qoladi; 12 birlikdan uzoqlashganda markazni ko'chiradi
      if (Math.hypot(heroPos.x - shadowCenter.x, heroPos.z - shadowCenter.z) > 12) {
        shadowCenter.set(heroPos.x, 0, heroPos.z)
        moonLight.target.position.copy(shadowCenter)
        moonLight.position.set(
          heroPos.x + SHADOW_LIGHT_OFFSET.x,
          SHADOW_LIGHT_OFFSET.y,
          heroPos.z + SHADOW_LIGHT_OFFSET.z,
        )
      }
      // Shadow xaritasi har 3-kadrda (~20 Hz) yangilanadi — xarajat 3 barobar kamayadi
      if (frameNo++ % 3 === 0) renderer.shadowMap.needsUpdate = true
      renderer.render(scene, camera)
    }
    animate()

    return () => {
      disposed = true
      cancelAnimationFrame(frameId)
      ac.abort()
      observer.disconnect()
      if (callbacksRef.current.toggleMode === toggleMode) {
        callbacksRef.current = {}
      }
      if (document.pointerLockElement === canvas) document.exitPointerLock()
      audio.dispose()
      timer.disconnect()
      timer.dispose()
      controls.dispose()
      disposeObject(scene)
      renderer.dispose()
      canvas.remove()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const toggleDay = () => {
    const next = !day
    setDay(next)
    dayRef.current = next
  }

  return (
    <div className="three-scene">
      <div ref={containerRef} className="three-scene__canvas" aria-label="3D Yangi yil sahnasi" />

      <div className="hud-top">
        <div className="hud-left">
          <h1 className="hud-title">Yangi yilingiz bilan!</h1>
          <div className="hud-counter" aria-live="polite">
            Sovg'alar yetkazildi: {delivered}/7
          </div>
          <div className="hud-counter" aria-live="polite" aria-label={`Yeyilgan pechenye: ${cookiesEaten}/7`}>
            <span className="cookie-row" aria-hidden="true">
              {Array.from({ length: 7 }, (_, i) => (
                <svg key={i} viewBox="0 0 24 24" className={i < cookiesEaten ? 'cookie-icon cookie-icon--eaten' : 'cookie-icon'}>
                  <circle cx="12" cy="12" r="10" fill="#c68a4a" stroke="#8a5a2e" strokeWidth="1.6" />
                  <circle cx="8" cy="9" r="1.7" fill="#4a2c18" />
                  <circle cx="15" cy="8" r="1.4" fill="#4a2c18" />
                  <circle cx="13" cy="14" r="1.8" fill="#4a2c18" />
                  <circle cx="8.5" cy="15.5" r="1.3" fill="#4a2c18" />
                  <circle cx="16.5" cy="15" r="1.2" fill="#4a2c18" />
                </svg>
              ))}
            </span>
            {cookiesEaten}/7
          </div>
          <div className="hud-counter" aria-live="polite">
            Elflar: {snowHits}
          </div>
          <div className="hud-counter" aria-live="polite">
            Qor odam: {snowBuilt}/3
          </div>
          {fishCaught > 0 && (
            <div className="hud-counter" aria-live="polite">
              Baliq: {fishCaught}
            </div>
          )}
          <div className="hud-counter hud-countdown" aria-label="Yangi yilga qolgan vaqt">
            {countdownText.startsWith('Bayram') ? countdownText : `Yangi yilga: ${countdownText}`}
          </div>
        </div>
        <div className="hud-actions">
          <button
            type="button"
            className="hud-btn"
            onClick={() => callbacksRef.current.toggleMode?.()}
          >
            Ko'rinish: {modeLabel}
          </button>
          <button
            type="button"
            className="hud-btn"
            onClick={() => callbacksRef.current.toggleMusic?.()}
          >
            Musiqa: {musicOn ? 'yoqilgan' : "o'chirilgan"}
          </button>
          <button type="button" className="hud-btn" onClick={toggleDay}>
            {day ? 'Kecha' : 'Kunduz'}
          </button>
        </div>
      </div>

      {delivered >= 7 && !newYearCelebrating && (
        <div className="hud-finale" role="status">
          Bayram muborak!
        </div>
      )}
      {newYearCelebrating && (
        <div className="hud-finale" role="status">
          Bayram muborak!
        </div>
      )}

      {placePrompt && (
        <div className="hud-prompt" role="status">
          <span className="hud-prompt__key">E</span>
          Sovg'ani qo'yish
        </div>
      )}
      {snowPrompt && (
        <div className="hud-prompt" role="status">
          <span className="hud-prompt__key">E</span>
          {snowPrompt === 'grab' ? 'Qor sharini itarish — E ni bosib turing' : 'Qor sharini qo\'yib yuborish — E'}
        </div>
      )}
      {interactLabel && !placePrompt && !snowPrompt && (
        <div className="hud-prompt" role="status">
          <span className="hud-prompt__key">E</span>
          {interactLabel}
        </div>
      )}

      <p className="hud-hint" aria-live="polite">{hudText}</p>

      {isTouch && (
        <div className="touch-controls">
          <div
            ref={joystickBaseRef}
            className="joystick"
            role="application"
            aria-label="Harakat joystigi"
            onPointerDown={(e) => {
              joystickIdRef.current = e.pointerId
              ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
              updateJoystick(e.clientX, e.clientY)
            }}
            onPointerMove={(e) => {
              if (joystickIdRef.current === e.pointerId) updateJoystick(e.clientX, e.clientY)
            }}
            onPointerUp={(e) => {
              if (joystickIdRef.current === e.pointerId) resetJoystick()
            }}
            onPointerCancel={resetJoystick}
          >
            <div
              className="joystick__knob"
              style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
            />
          </div>
          <div className="touch-buttons">
            <button
              type="button"
              className="touch-btn"
              aria-label="Sakrash"
              onPointerDown={(e) => {
                e.preventDefault()
                mobileRef.current.jump = true
              }}
            >
              Sakrash
            </button>
            <button
              type="button"
              className="touch-btn"
              aria-label="Qor otish"
              onPointerDown={(e) => {
                e.preventDefault()
                mobileRef.current.throwBall = true
              }}
            >
              Otish
            </button>
            <button
              type="button"
              className="touch-btn"
              aria-label={interactLabel && !placePrompt && !snowPrompt ? interactLabel : "Sovg'ani qo'yib yuborish"}
              onPointerDown={(e) => {
                e.preventDefault()
                mobileRef.current.drop = true
              }}
            >
              {interactLabel && !placePrompt && !snowPrompt ? 'Amal' : "Sovg'a"}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
