import * as THREE from 'three'
import {
  box, cachedCircleGeometry, cachedConeGeometry, cachedCylinderGeometry, cachedOctahedronGeometry,
  cachedPlaneGeometry, cachedSphereGeometry, cachedTorusGeometry, mergeStaticGroup, prismGeometry,
  sphere, std,
} from '../shared'
import type { TextureSet } from '../textures'
import type { Rng } from '../rng'
import {
  CLOCK_POS, GLOBE_POS, SELFIE_POS, TARGET_POS, WRAP_POS, WISH_POS, SLIDE_POS, CASTLE_POS,
} from '../worldData'

export interface FestiveRig {
  group: THREE.Group
  colliders: Array<{ x: number; z: number; r: number }>
  dynamicRoots: THREE.Object3D[]
  update(t: number, dt: number): void
  spinGlobe(): void
  flipTargets(): void
  pulseWish(): void
  pulseSelfie(): void
}

function makeClockTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')!
  const c = 256
  const bg = ctx.createRadialGradient(c, c, 20, c, c, 250)
  bg.addColorStop(0, '#fff4cf')
  bg.addColorStop(0.78, '#ffe39b')
  bg.addColorStop(1, '#e8b64d')
  ctx.fillStyle = bg
  ctx.beginPath()
  ctx.arc(c, c, 250, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#3a2a14'
  ctx.lineWidth = 14
  ctx.stroke()
  ctx.fillStyle = '#2a2016'
  ctx.font = 'bold 48px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2
    ctx.fillText(String(i), c + Math.cos(a) * 198, c + Math.sin(a) * 198)
  }
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2
    const major = i % 5 === 0
    ctx.strokeStyle = major ? '#3a2a14' : 'rgba(58,42,20,0.45)'
    ctx.lineWidth = major ? 6 : 2
    ctx.beginPath()
    ctx.moveTo(c + Math.cos(a) * (major ? 214 : 228), c + Math.sin(a) * (major ? 214 : 228))
    ctx.lineTo(c + Math.cos(a) * 242, c + Math.sin(a) * 242)
    ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function makeSignTexture(text: string, bg = '#b51f24'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 192
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'
  ctx.lineWidth = 10
  ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24)
  ctx.fillStyle = '#fff5dc'
  ctx.font = 'bold 108px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 6)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

export function createFestiveStructures(tex: TextureSet, rng: Rng): FestiveRig {
  const group = new THREE.Group()
  const colliders: Array<{ x: number; z: number; r: number }> = []
  const dynamicRoots: THREE.Object3D[] = []
  let clockPivots: { hour: THREE.Group; minute: THREE.Group; second: THREE.Group } | null = null

  const snow = std(0xf4f8ff, { roughness: 0.95 })
  const wood = std(0x7a5230, { roughness: 0.9 })
  const woodDark = std(0x4e341e, { roughness: 0.9 })
  const stone = std(0x7a8394, { roughness: 0.85 })
  const cream = std(0xd9b97a, { roughness: 0.8 })
  const red = std(0xb51f24, { roughness: 0.55, emissive: 0x3a0a0a, emissiveIntensity: 0.35 })
  const gold = std(0xf2c14e, { roughness: 0.3, metalness: 0.75, emissive: 0xffb347, emissiveIntensity: 0.55 })
  const goldGlow = std(0xffd27a, { roughness: 0.3, metalness: 0.3, emissive: 0xffb347, emissiveIntensity: 1.6 })
  const ice = std(0xa8ddf2, {
    roughness: 0.16, metalness: 0.1, transparent: true, opacity: 0.78,
    emissive: 0x3a8fc0, emissiveIntensity: 0.55,
  })
  const iceGlow = std(0xcfefff, { roughness: 0.2, emissive: 0x6fd0ff, emissiveIntensity: 1.4 })
  const glass = std(0xcfe8ff, {
    roughness: 0.05, metalness: 0.08, transparent: true, opacity: 0.26,
    emissive: 0x2a5a80, emissiveIntensity: 0.35,
  })
  const windowMat = std(0xffd98a, { emissive: 0xffc66e, emissiveIntensity: 1.8, roughness: 0.3 })
  const noteMats = [
    std(0xff6b6b, { emissive: 0xe02323, emissiveIntensity: 1.1, roughness: 0.5 }),
    std(0xffd166, { emissive: 0xffb347, emissiveIntensity: 1.2, roughness: 0.5 }),
    std(0x6ee7a8, { emissive: 0x2fd06a, emissiveIntensity: 1.0, roughness: 0.5 }),
    std(0x7cc4ff, { emissive: 0x3fa8ff, emissiveIntensity: 1.1, roughness: 0.5 }),
    std(0xf49be0, { emissive: 0xff4fb8, emissiveIntensity: 1.0, roughness: 0.5 }),
  ] as const
  const bulbMats = [
    std(0xe02323, { emissive: 0xe02323, emissiveIntensity: 2.6, roughness: 0.35 }),
    std(0xf2b134, { emissive: 0xf2b134, emissiveIntensity: 2.6, roughness: 0.35 }),
    std(0x3fae5a, { emissive: 0x3fae5a, emissiveIntensity: 2.4, roughness: 0.35 }),
    std(0x5aa2e2, { emissive: 0x5aa2e2, emissiveIntensity: 2.4, roughness: 0.35 }),
  ] as const

  const addBulb = (parent: THREE.Object3D, x: number, y: number, z: number, i: number, s = 1) => {
    const b = sphere(0.07 * s, bulbMats[i % bulbMats.length]!, x, y, z, 8, 6)
    b.userData.noShadow = true
    parent.add(b)
  }

  // ---------- 1. Countdown soat minorasi ----------
  const clock = new THREE.Group()
  clock.position.copy(CLOCK_POS)
  clock.rotation.y = Math.PI / 2
  {
    const t = new THREE.Group()
    t.add(box(3.2, 0.25, 3.2, stone, 0, 0.125, 0))
    t.add(box(2.7, 1.0, 2.7, stone, 0, 0.75, 0))
    t.add(box(1.9, 5.8, 1.9, cream, 0, 4.15, 0))
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
      t.add(box(0.22, 5.8, 0.22, woodDark, sx * 0.98, 4.15, sz * 0.98))
    }
    t.add(box(0.56, 0.92, 0.08, windowMat, 0, 2.6, 0.97))
    t.add(box(0.56, 0.92, 0.08, windowMat, 0, 4.3, 0.97))
    t.add(box(0.08, 0.92, 0.56, windowMat, 0.97, 4.3, 0))
    t.add(box(2.45, 2.45, 2.05, cream, 0, 8.35, 0))
    t.add(box(2.7, 0.22, 2.3, woodDark, 0, 7.15, 0))
    t.add(box(2.7, 0.22, 2.3, woodDark, 0, 9.55, 0))
    // Parchin tomlar
    const roof = new THREE.Mesh(cachedConeGeometry(2.0, 2.6, 4), red)
    roof.rotation.y = Math.PI / 4
    roof.position.y = 11.0
    t.add(roof)
    const roofSnow = new THREE.Mesh(cachedConeGeometry(1.55, 0.75, 4), snow)
    roofSnow.rotation.y = Math.PI / 4
    roofSnow.position.y = 11.55
    t.add(roofSnow)
    const spire = new THREE.Mesh(cachedCylinderGeometry(0.08, 0.11, 1.6, 8), gold)
    spire.position.y = 12.5
    t.add(spire)
    const topStar = new THREE.Mesh(cachedOctahedronGeometry(0.34), goldGlow)
    topStar.scale.set(1, 1.3, 0.6)
    topStar.position.y = 13.5
    t.add(topStar)
    // Soat siferblatlari (old + orqa)
    const clockTex = makeClockTexture()
    const faceMat = new THREE.MeshBasicMaterial({ map: clockTex })
    const faceFront = new THREE.Mesh(cachedCircleGeometry(0.92, 32), faceMat)
    faceFront.position.set(0, 8.35, 1.04)
    t.add(faceFront)
    const faceBack = new THREE.Mesh(cachedCircleGeometry(0.92, 32), faceMat)
    faceBack.rotation.y = Math.PI
    faceBack.position.set(0, 8.35, -1.04)
    t.add(faceBack)
    addBulb(t, -1.2, 9.55, 1.15, 0, 1.1)
    addBulb(t, 1.2, 9.55, 1.15, 1, 1.1)
    mergeStaticGroup(t)
    clock.add(t)

    const hourPivot = new THREE.Group()
    const minutePivot = new THREE.Group()
    const secondPivot = new THREE.Group()
    hourPivot.position.set(0, 8.35, 1.1)
    minutePivot.position.set(0, 8.35, 1.12)
    secondPivot.position.set(0, 8.35, 1.14)
    const handMat = std(0x2a2016, { roughness: 0.4 })
    const hourHand = box(0.1, 0.5, 0.04, handMat, 0, 0.22, 0)
    const minuteHand = box(0.07, 0.72, 0.04, handMat, 0, 0.32, 0)
    const secondHand = box(0.035, 0.86, 0.03, goldGlow, 0, 0.38, 0)
    hourPivot.add(hourHand)
    minutePivot.add(minuteHand)
    secondPivot.add(secondHand)
    const hub = new THREE.Mesh(cachedSphereGeometry(0.09, 10, 8), gold)
    hub.position.set(0, 8.35, 1.16)
    clock.add(hub, hourPivot, minutePivot, secondPivot)
    clockPivots = { hour: hourPivot, minute: minutePivot, second: secondPivot }
    dynamicRoots.push(hourPivot, minutePivot, secondPivot)

    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex.snowSprite, color: 0xffdf8f, transparent: true, opacity: 0.5,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }))
    halo.position.set(0, 8.35, 1.3)
    halo.scale.setScalar(4.2)
    clock.add(halo)
    group.add(clock)
    colliders.push({ x: CLOCK_POS.x, z: CLOCK_POS.z, r: 2.0 })
  }

  // ---------- 2. Tilaklar devori ----------
  const wishStar = new THREE.Mesh(cachedOctahedronGeometry(0.34), goldGlow)
  {
    const wall = new THREE.Group()
    wall.position.copy(WISH_POS)
    wall.rotation.y = 0.18
    wall.add(box(4.0, 2.1, 0.16, woodDark, 0, 1.85, 0))
    wall.add(box(0.24, 2.9, 0.24, wood, -2.1, 1.45, 0))
    wall.add(box(0.24, 2.9, 0.24, wood, 2.1, 1.45, 0))
    wall.add(box(4.7, 0.28, 0.36, wood, 0, 2.92, 0))
    wall.add(box(4.72, 0.12, 0.42, snow, 0, 3.11, 0))
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 5; col++) {
        if (rng() < 0.12) continue
        const note = box(
          0.58, 0.42, 0.05,
          noteMats[Math.floor(rng() * noteMats.length)]!,
          -1.6 + col * 0.8, 1.15 + row * 0.68, 0.11 + (rng() - 0.5) * 0.02,
        )
        note.rotation.z = (rng() - 0.5) * 0.12
        wall.add(note)
        const pin = sphere(0.045, gold, note.position.x, note.position.y + 0.14, 0.16, 8, 6)
        pin.userData.noShadow = true
        wall.add(pin)
      }
    }
    mergeStaticGroup(wall)
    wishStar.position.set(0, 3.55, 0)
    wishStar.scale.set(1, 1.3, 0.6)
    wall.add(wishStar)
    dynamicRoots.push(wishStar)
    group.add(wall)
    colliders.push({ x: WISH_POS.x, z: WISH_POS.z, r: 2.0 })
  }

  // ---------- 3. Sovg'a o'rash stansiyasi ----------
  {
    const st = new THREE.Group()
    st.position.copy(WRAP_POS)
    st.rotation.y = Math.PI - 0.2
    st.add(box(2.6, 0.86, 1.15, wood, 0, 0.5, 0))
    st.add(box(2.85, 0.12, 1.35, woodDark, 0, 1.0, 0))
    for (const sx of [-1.25, 1.25]) {
      for (const sz of [-0.5, 0.5]) {
        st.add(box(0.1, 2.45, 0.1, woodDark, sx, 1.25, sz))
      }
    }
    const canopy = new THREE.Mesh(prismGeometry(3.1, 0.75, 1.8), red)
    canopy.position.y = 2.42
    st.add(canopy)
    st.add(box(3.15, 0.14, 1.86, snow, 0, 2.86, 0))
    const rollColors = [noteMats[0]!, noteMats[1]!, noteMats[3]!] as const
    for (let i = 0; i < 3; i++) {
      const roll = new THREE.Mesh(cachedCylinderGeometry(0.15, 0.15, 1.0, 12), rollColors[i]!)
      roll.rotation.x = Math.PI / 2
      roll.position.set(-0.8 + i * 0.8, 1.22, 0.1)
      st.add(roll)
    }
    st.add(box(0.46, 0.4, 0.46, noteMats[2]!, -0.95, 1.26, -0.28))
    st.add(box(0.5, 0.1, 0.1, goldGlow, -0.95, 1.26, -0.28))
    st.add(box(0.4, 0.34, 0.4, noteMats[4]!, 0.95, 1.23, -0.25))
    for (let i = 0; i < 9; i++) addBulb(st, -1.45 + i * 0.36, 2.42, 0.92, i)
    mergeStaticGroup(st)
    group.add(st)
    colliders.push({ x: WRAP_POS.x, z: WRAP_POS.z, r: 1.75 })
  }

  // ---------- 4. Qor globusi ----------
  const globeSpin = new THREE.Group()
  {
    const gl = new THREE.Group()
    gl.position.copy(GLOBE_POS)
    const glStatic = new THREE.Group()
    const base = new THREE.Mesh(cachedCylinderGeometry(0.85, 1.1, 0.7, 14), stone)
    base.position.y = 0.35
    glStatic.add(base)
    const ring = new THREE.Mesh(cachedTorusGeometry(0.92, 0.09, 10, 28), gold)
    ring.rotation.x = Math.PI / 2
    ring.position.y = 0.74
    glStatic.add(ring)
    const capTop = new THREE.Mesh(cachedCylinderGeometry(0.24, 0.3, 0.18, 12), gold)
    capTop.position.y = 3.0
    glStatic.add(capTop)
    mergeStaticGroup(glStatic)
    gl.add(glStatic)
    // Ichki qor kompozitsiyasi (aylanadi)
    globeSpin.position.set(0, 1.86, 0)
    const mound = sphere(0.72, snow, 0, -0.55, 0, 14, 10)
    mound.scale.y = 0.38
    globeSpin.add(mound)
    const miniTree = new THREE.Mesh(cachedConeGeometry(0.34, 0.85, 12), std(0x1e5b3a, { roughness: 0.85 }))
    miniTree.position.set(-0.22, 0.05, 0.05)
    globeSpin.add(miniTree)
    const miniTip = sphere(0.09, goldGlow, -0.22, 0.5, 0.05, 8, 6)
    globeSpin.add(miniTip)
    globeSpin.add(sphere(0.16, snow, 0.28, -0.26, -0.08, 10, 8))
    globeSpin.add(sphere(0.12, snow, 0.28, -0.02, -0.08, 10, 8))
    globeSpin.add(sphere(0.02, bulbMats[0]!, 0.32, -0.03, -0.08, 6, 4))
    const miniGift = box(0.22, 0.18, 0.22, noteMats[0]!, 0.25, -0.32, 0.28)
    globeSpin.add(miniGift)
    for (let i = 0; i < 12; i++) {
      const a = i * 1.7
      const flake = new THREE.Mesh(cachedOctahedronGeometry(0.045), iceGlow)
      flake.position.set(Math.cos(a) * (0.35 + (i % 3) * 0.18), -0.15 + (i % 4) * 0.17, Math.sin(a) * (0.35 + (i % 2) * 0.2))
      globeSpin.add(flake)
    }
    const glassBall = new THREE.Mesh(cachedSphereGeometry(1.05, 20, 14), glass)
    glassBall.position.y = 1.86
    glassBall.userData.noShadow = true
    gl.add(globeSpin, glassBall)
    group.add(gl)
    dynamicRoots.push(globeSpin)
    colliders.push({ x: GLOBE_POS.x, z: GLOBE_POS.z, r: 1.45 })
  }

  // ---------- 5. Selfi ramkasi ----------
  {
    const sf = new THREE.Group()
    sf.position.copy(SELFIE_POS)
    sf.rotation.y = Math.PI
    sf.add(box(3.9, 0.22, 0.4, snow, 0, 0.11, 0))
    for (const sx of [-1.65, 1.65]) {
      sf.add(box(0.28, 4.1, 0.28, red, sx, 2.15, 0))
      sf.add(box(0.4, 0.3, 0.4, gold, sx, 4.35, 0))
      sf.add(box(0.34, 0.12, 0.36, snow, sx, 0.3, 0))
    }
    sf.add(box(3.8, 0.34, 0.3, red, 0, 4.1, 0))
    sf.add(box(3.84, 0.12, 0.36, snow, 0, 4.33, 0))
    const sign = new THREE.Mesh(
      cachedPlaneGeometry(2.5, 0.56),
      new THREE.MeshStandardMaterial({ map: makeSignTexture('YANGI YIL 2027'), roughness: 0.5, emissive: 0x3a1010, emissiveIntensity: 0.4 }),
    )
    sign.position.set(0, 4.95, 0)
    sign.userData.noShadow = true
    sf.add(sign)
    for (let i = 0; i < 15; i++) {
      const f = i / 14
      addBulb(sf, -1.65 + f * 3.3, 3.86 - Math.sin(f * Math.PI) * 0.22, 0.18, i, 1.15)
      if (i % 2 === 0) addBulb(sf, -1.8, 0.6 + f * 3.0, 0.18, i + 1)
    }
    mergeStaticGroup(sf)
    group.add(sf)
    colliders.push(
      { x: SELFIE_POS.x - 1.65, z: SELFIE_POS.z, r: 0.4 },
      { x: SELFIE_POS.x + 1.65, z: SELFIE_POS.z, r: 0.4 },
    )
  }

  // ---------- 6. Qor otish nishoni ----------
  const targetSpinners: THREE.Group[] = []
  {
    const tg = new THREE.Group()
    tg.position.copy(TARGET_POS)
    const tgStatic = new THREE.Group()
    tgStatic.add(box(4.4, 0.22, 0.5, snow, 0, 0.11, 0.1))
    tgStatic.add(box(0.24, 3.0, 0.24, woodDark, -1.9, 1.5, 0))
    tgStatic.add(box(0.24, 3.0, 0.24, woodDark, 1.9, 1.5, 0))
    tgStatic.add(box(4.25, 2.3, 0.2, woodDark, 0, 1.7, -0.12))
    tgStatic.add(box(4.6, 0.24, 0.42, wood, 0, 2.95, 0))
    tgStatic.add(box(4.62, 0.12, 0.46, snow, 0, 3.12, 0))
    for (let i = 0; i < 7; i++) addBulb(tgStatic, -1.7 + i * 0.57, 2.95, 0.24, i)
    mergeStaticGroup(tgStatic)
    tg.add(tgStatic)
    for (const sx of [-1.2, 0, 1.2]) {
      const sp = new THREE.Group()
      sp.position.set(sx, 2.66, 0.1)
      const rings = [
        [0.55, 0xf6f1e7], [0.4, 0xc22227], [0.26, 0xf6f1e7], [0.13, 0xf2b134],
      ] as const
      rings.forEach(([r, c], i) => {
        const disc = new THREE.Mesh(
          cachedCircleGeometry(r, 24),
          std(c, { roughness: 0.45, emissive: c, emissiveIntensity: i === 3 ? 1.4 : 0.35 }),
        )
        disc.position.z = i * 0.01
        disc.userData.noShadow = true
        sp.add(disc)
      })
      const arm = box(0.08, 1.0, 0.08, wood, 0, -0.5, -0.04)
      sp.add(arm)
      tg.add(sp)
      targetSpinners.push(sp)
      dynamicRoots.push(sp)
    }
    group.add(tg)
    colliders.push({ x: TARGET_POS.x, z: TARGET_POS.z, r: 2.1 })
  }

  // ---------- 7. Muzli slayd ----------
  {
    const sl = new THREE.Group()
    sl.position.copy(SLIDE_POS)
    sl.rotation.y = Math.PI
    sl.add(box(4.2, 1.5, 6.0, snow, 0, 0.75, 0))
    sl.add(box(3.6, 2.9, 3.2, ice, 0, 1.45, -1.6))
    sl.add(box(3.9, 0.24, 3.5, snow, 0, 3.0, -1.6))
    // Slayd nishabligi
    const ramp = box(1.9, 0.16, 6.1, ice, 0, 1.7, 1.0)
    ramp.rotation.x = 0.485
    sl.add(ramp)
    for (const sx of [-1.0, 1.0]) {
      const rail = box(0.14, 0.34, 6.2, iceGlow, sx, 1.92, 1.0)
      rail.rotation.x = 0.485
      sl.add(rail)
    }
    // Zinapoyalar
    for (let i = 0; i < 6; i++) {
      sl.add(box(1.0, 0.32, 0.5, ice, -1.45, 0.35 + i * 0.46, -2.5 + i * 0.45))
    }
    // Tepadagi darvoza va chiroqlar
    for (const sx of [-1.3, 1.3]) {
      sl.add(box(0.16, 1.8, 0.16, gold, sx, 4.0, -2.7))
    }
    sl.add(box(2.9, 0.18, 0.2, gold, 0, 4.85, -2.7))
    const topStar = new THREE.Mesh(cachedOctahedronGeometry(0.25), goldGlow)
    topStar.position.set(0, 5.2, -2.7)
    sl.add(topStar)
    for (let i = 0; i < 7; i++) {
      const f = i / 6
      const y = 3.05 - f * 2.65
      const z = -1.45 + f * 4.8
      addBulb(sl, -1.0, y + 0.28, z, i, 1.15)
      addBulb(sl, 1.0, y + 0.28, z, i + 2, 1.15)
    }
    mergeStaticGroup(sl)
    group.add(sl)
    colliders.push(
      { x: SLIDE_POS.x, z: SLIDE_POS.z - 2.0, r: 2.1 },
      { x: SLIDE_POS.x, z: SLIDE_POS.z + 0.5, r: 2.0 },
      { x: SLIDE_POS.x, z: SLIDE_POS.z + 3.3, r: 1.6 },
    )
  }

  // ---------- 8. Muzli qal'a ----------
  {
    const ca = new THREE.Group()
    ca.position.copy(CASTLE_POS)
    ca.rotation.y = 0.25
    ca.add(box(4.0, 2.8, 3.4, ice, 0, 1.4, 0))
    ca.add(box(4.2, 0.28, 3.6, snow, 0, 2.92, 0))
    // Darvozalar
    ca.add(box(1.4, 2.0, 0.5, std(0x0e2233, { roughness: 0.6 }), 0, 1.0, 1.65))
    ca.add(box(0.5, 2.4, 0.6, iceGlow, -0.95, 1.2, 1.7))
    ca.add(box(0.5, 2.4, 0.6, iceGlow, 0.95, 1.2, 1.7))
    const towerSpots: Array<[number, number, number, number]> = [
      [-2.5, 0, 1.4, 4.6], [2.5, 0, 1.4, 4.6], [-2.5, 0, -1.4, 5.4], [2.5, 0, -1.4, 5.4], [0, 0, -1.8, 6.2],
    ]
    towerSpots.forEach(([tx, , tz, th], i) => {
      const tower = new THREE.Mesh(cachedCylinderGeometry(0.82, 1.02, th, 12), ice)
      tower.position.set(tx, th / 2, tz)
      ca.add(tower)
      const roof = new THREE.Mesh(cachedConeGeometry(1.15, 1.6, 10), i % 2 === 0 ? iceGlow : red)
      roof.position.set(tx, th + 0.78, tz)
      ca.add(roof)
      const cap = new THREE.Mesh(cachedConeGeometry(0.9, 0.5, 10), snow)
      cap.position.set(tx, th + 1.28, tz)
      ca.add(cap)
      const gem = new THREE.Mesh(cachedOctahedronGeometry(0.22), i % 2 === 0 ? goldGlow : iceGlow)
      gem.position.set(tx, th + 1.85, tz)
      ca.add(gem)
      const win = box(0.3, 0.52, 0.08, windowMat, tx, th * 0.62, tz + 0.95)
      ca.add(win)
    })
    for (let i = 0; i < 11; i++) {
      const f = i / 10
      addBulb(ca, -2.4 + f * 4.8, 3.25 + Math.sin(f * Math.PI) * 0.45, 1.85, i, 1.15)
    }
    mergeStaticGroup(ca)
    group.add(ca)
    colliders.push(
      { x: CASTLE_POS.x, z: CASTLE_POS.z, r: 2.3 },
      { x: CASTLE_POS.x - 2.3, z: CASTLE_POS.z + 1.3, r: 1.0 },
      { x: CASTLE_POS.x + 2.3, z: CASTLE_POS.z + 1.3, r: 1.0 },
      { x: CASTLE_POS.x - 2.3, z: CASTLE_POS.z - 1.5, r: 1.0 },
      { x: CASTLE_POS.x + 2.3, z: CASTLE_POS.z - 1.5, r: 1.0 },
    )
  }

  // ---------- Animatsiya holati ----------
  let globeBoost = 0
  let targetSpin = 0
  let wishPulse = 0
  let selfiePulse = 0
  const wishBaseScale = wishStar.scale.clone()

  const update = (t: number, dt: number) => {
    const now = new Date()
    const sec = now.getSeconds() + now.getMilliseconds() / 1000
    const min = now.getMinutes() + sec / 60
    const hr = (now.getHours() % 12) + min / 60
    if (clockPivots) {
      clockPivots.hour.rotation.z = -(hr / 12) * Math.PI * 2
      clockPivots.minute.rotation.z = -(min / 60) * Math.PI * 2
      clockPivots.second.rotation.z = -(sec / 60) * Math.PI * 2
    }

    globeSpin.rotation.y += dt * (0.55 + globeBoost)
    globeBoost = Math.max(0, globeBoost - dt * 0.8)

    if (targetSpin > 0) {
      targetSpinners.forEach((sp, i) => {
        sp.rotation.z += dt * targetSpin * (i % 2 === 0 ? 5 : -5)
      })
      targetSpin = Math.max(0, targetSpin - dt * 0.7)
    }
    if (wishPulse > 0) {
      wishPulse = Math.max(0, wishPulse - dt * 0.8)
      const k = 1 + wishPulse * 0.5 + Math.sin(t * 9) * wishPulse * 0.1
      wishStar.scale.copy(wishBaseScale).multiplyScalar(k)
      wishStar.rotation.y = t * (0.8 + wishPulse * 5)
    } else {
      wishStar.scale.copy(wishBaseScale)
      wishStar.rotation.y = t * 0.6
    }
    if (selfiePulse > 0) selfiePulse = Math.max(0, selfiePulse - dt * 1.2)
  }

  return {
    group,
    colliders,
    dynamicRoots,
    update,
    spinGlobe: () => { globeBoost = 4.5 },
    flipTargets: () => { targetSpin = 3.2 },
    pulseWish: () => { wishPulse = 1.4 },
    pulseSelfie: () => { selfiePulse = 1 },
  }
}
