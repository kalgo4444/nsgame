import * as THREE from 'three'
import { createRng, range, type Rng } from './rng'

export interface TextureSet {
  noiseBump: THREE.CanvasTexture
  needleBump: THREE.CanvasTexture
  bark: THREE.CanvasTexture
  cookie: THREE.CanvasTexture
  rock: THREE.CanvasTexture
  wetRoughness: THREE.CanvasTexture
  wrapping: THREE.CanvasTexture
  moon: THREE.CanvasTexture
  snowSprite: THREE.CanvasTexture
  contactShadow: THREE.CanvasTexture
}

type DrawFn = (ctx: CanvasRenderingContext2D, size: number, rng: Rng) => void

export function makeSurfaceTexture(
  size: number,
  draw: DrawFn,
  rng: Rng,
  opts: { repeatX?: number; repeatY?: number; srgb?: boolean; anisotropy?: number } = {},
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D
  draw(ctx, size, rng)
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(opts.repeatX ?? 1, opts.repeatY ?? 1)
  if (opts.srgb) tex.colorSpace = THREE.SRGBColorSpace
  if (opts.anisotropy) tex.anisotropy = opts.anisotropy
  return tex
}

function speckle(ctx: CanvasRenderingContext2D, size: number, rng: Rng, count: number, alpha: number, light: boolean) {
  for (let i = 0; i < count; i++) {
    const v = light ? 200 + Math.floor(rng() * 55) : Math.floor(rng() * 70)
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha * (0.4 + rng() * 0.6)})`
    const s = 1 + rng() * 3
    ctx.fillRect(rng() * size, rng() * size, s, s)
  }
}

let cached: TextureSet | null = null

export function getTextures(seed: number): TextureSet {
  if (cached) return cached
  const mk = (n: number) => createRng(seed + n * 7919)

  const noiseBump = makeSurfaceTexture(512, (ctx, size, rng) => {
    ctx.fillStyle = '#808080'
    ctx.fillRect(0, 0, size, size)
    speckle(ctx, size, rng, 9000, 0.5, true)
    speckle(ctx, size, rng, 9000, 0.5, false)
  }, mk(1))

  const needleBump = makeSurfaceTexture(512, (ctx, size, rng) => {
    ctx.fillStyle = '#7a7a7a'
    ctx.fillRect(0, 0, size, size)
    ctx.lineWidth = 1.4
    for (let i = 0; i < 2600; i++) {
      const x = rng() * size
      const y = rng() * size
      const a = rng() * Math.PI
      const shade = 90 + Math.floor(rng() * 110)
      ctx.strokeStyle = `rgb(${shade},${shade},${shade})`
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9)
      ctx.stroke()
    }
  }, mk(2), { repeatX: 6, repeatY: 3 })

  const bark = makeSurfaceTexture(512, (ctx, size, rng) => {
    ctx.fillStyle = '#6b4a33'
    ctx.fillRect(0, 0, size, size)
    for (let i = 0; i < 90; i++) {
      const x = rng() * size
      const shade = 60 + Math.floor(rng() * 70)
      ctx.strokeStyle = `rgba(${shade},${shade * 0.72},${shade * 0.5},0.85)`
      ctx.lineWidth = 1 + rng() * 3
      ctx.beginPath()
      ctx.moveTo(x, -5)
      ctx.bezierCurveTo(x + range(rng, -8, 8), size * 0.33, x + range(rng, -8, 8), size * 0.66, x + range(rng, -6, 6), size + 5)
      ctx.stroke()
    }
  }, mk(3), { srgb: true })

  const cookie = makeSurfaceTexture(512, (ctx, size, rng) => {
    ctx.fillStyle = '#b07a45'
    ctx.fillRect(0, 0, size, size)
    for (let i = 0; i < 500; i++) {
      ctx.fillStyle = `rgba(${130 + rng() * 60},${85 + rng() * 40},${40 + rng() * 25},0.25)`
      ctx.beginPath()
      ctx.arc(rng() * size, rng() * size, 2 + rng() * 9, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = 'rgba(60,32,14,0.8)'
    for (let i = 0; i < 260; i++) {
      ctx.beginPath()
      ctx.arc(rng() * size, rng() * size, 1 + rng() * 2.2, 0, Math.PI * 2)
      ctx.fill()
    }
  }, mk(4), { srgb: true })

  const rock = makeSurfaceTexture(512, (ctx, size, rng) => {
    ctx.fillStyle = '#6d7683'
    ctx.fillRect(0, 0, size, size)
    speckle(ctx, size, rng, 7000, 0.4, true)
    speckle(ctx, size, rng, 7000, 0.4, false)
    ctx.strokeStyle = 'rgba(40,45,55,0.5)'
    for (let i = 0; i < 40; i++) {
      ctx.lineWidth = 1 + rng() * 2
      ctx.beginPath()
      let x = rng() * size
      let y = rng() * size
      ctx.moveTo(x, y)
      for (let j = 0; j < 4; j++) {
        x += range(rng, -30, 30)
        y += range(rng, -30, 30)
        ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
  }, mk(5), { srgb: true })

  const wetRoughness = makeSurfaceTexture(512, (ctx, size, rng) => {
    ctx.fillStyle = '#c8c8c8'
    ctx.fillRect(0, 0, size, size)
    // Qorong'u dog'lar = silliq/nam joylar (roughness past)
    for (let i = 0; i < 90; i++) {
      const g = ctx.createRadialGradient(rng() * size, rng() * size, 0, rng() * size, rng() * size, 20 + rng() * 55)
      g.addColorStop(0, 'rgba(30,30,30,0.75)')
      g.addColorStop(1, 'rgba(30,30,30,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, size, size)
    }
    speckle(ctx, size, rng, 3000, 0.35, false)
  }, mk(6), { repeatX: 12, repeatY: 2 })

  const wrapping = makeSurfaceTexture(512, (ctx, size, rng) => {
    ctx.fillStyle = '#e8e2d8'
    ctx.fillRect(0, 0, size, size)
    ctx.strokeStyle = 'rgba(120,110,95,0.55)'
    ctx.lineWidth = 2
    for (let i = -size; i < size * 2; i += 18) {
      ctx.beginPath()
      ctx.moveTo(i, 0)
      ctx.lineTo(i + size, size)
      ctx.stroke()
    }
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = `rgba(150,135,110,${0.15 + rng() * 0.25})`
      ctx.fillRect(rng() * size, rng() * size, 2, 2)
    }
  }, mk(7), { srgb: true })

  const moon = makeSurfaceTexture(256, (ctx, size, rng) => {
    ctx.fillStyle = '#d9dde2'
    ctx.fillRect(0, 0, size, size)
    // Maria dog'lari
    for (let i = 0; i < 14; i++) {
      const x = rng() * size
      const y = size * 0.25 + rng() * size * 0.5
      const r = 12 + rng() * 34
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, 'rgba(130,138,150,0.55)')
      g.addColorStop(1, 'rgba(130,138,150,0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
    // Kraterlar
    for (let i = 0; i < 90; i++) {
      const x = rng() * size
      const y = rng() * size
      const r = 1.5 + rng() * 5
      ctx.fillStyle = 'rgba(105,112,125,0.6)'
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = 'rgba(240,244,250,0.5)'
      ctx.beginPath()
      ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.55, 0, Math.PI * 2)
      ctx.fill()
    }
    speckle(ctx, size, rng, 2500, 0.18, false)
  }, mk(8), { srgb: true })

  const snowSprite = makeSurfaceTexture(64, (ctx, size) => {
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.4, 'rgba(255,255,255,0.85)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, size, size)
  }, mk(9), { srgb: true })
  snowSprite.wrapS = THREE.ClampToEdgeWrapping
  snowSprite.wrapT = THREE.ClampToEdgeWrapping

  const contactShadow = makeSurfaceTexture(128, (ctx, size) => {
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    g.addColorStop(0, 'rgba(8,12,24,0.85)')
    g.addColorStop(0.6, 'rgba(8,12,24,0.45)')
    g.addColorStop(1, 'rgba(8,12,24,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, size, size)
  }, mk(10))
  contactShadow.wrapS = THREE.ClampToEdgeWrapping
  contactShadow.wrapT = THREE.ClampToEdgeWrapping

  cached = {
    noiseBump, needleBump, bark, cookie, rock,
    wetRoughness, wrapping, moon, snowSprite, contactShadow,
  }
  return cached
}

/** Qor yeri teksturasi (512, repeat 72×72 — kengaygan yer uchun). */
export function createSnowGroundTexture(seed: number, anisotropy: number): THREE.CanvasTexture {
  return makeSurfaceTexture(512, (ctx, size, rng) => {
    ctx.fillStyle = '#e9eff8'
    ctx.fillRect(0, 0, size, size)
    for (let i = 0; i < 300; i++) {
      const x = rng() * size
      const y = rng() * size
      const r = 8 + rng() * 40
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      const bluish = rng() > 0.5
      g.addColorStop(0, bluish ? 'rgba(190,205,230,0.20)' : 'rgba(255,255,255,0.22)')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
    speckle(ctx, size, rng, 8000, 0.25, false)
    // Yaltirash nuqtalari
    ctx.fillStyle = 'rgba(255,255,255,0.9)'
    for (let i = 0; i < 700; i++) ctx.fillRect(rng() * size, rng() * size, 1.4, 1.4)
  }, createRng(seed + 101), { repeatX: 72, repeatY: 72, srgb: true, anisotropy })
}

/** Asfalt teksturasi (512, repeat 24×2). */
export function createAsphaltTexture(seed: number, anisotropy: number): THREE.CanvasTexture {
  return makeSurfaceTexture(512, (ctx, size, rng) => {
    ctx.fillStyle = '#33383f'
    ctx.fillRect(0, 0, size, size)
    speckle(ctx, size, rng, 7000, 0.5, true)
    speckle(ctx, size, rng, 7000, 0.5, false)
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = `rgba(190,200,215,${0.05 + rng() * 0.12})`
      ctx.beginPath()
      ctx.arc(rng() * size, rng() * size, 3 + rng() * 14, 0, Math.PI * 2)
      ctx.fill()
    }
  }, createRng(seed + 202), { repeatX: 24, repeatY: 2, srgb: true, anisotropy })
}
