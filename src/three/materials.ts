import type * as THREE from 'three'
import { std } from './shared'

// Umumiy materiallar — barcha builder'lar bitta kesh nusxasini ulashadi (VRAM tejaladi).
export const SNOW_MAT = std(0xf4f8ff, { roughness: 0.95 })
export const COAL = std(0x1c1e24, { roughness: 0.6 })
export const CARROT = std(0xe8730c, { roughness: 0.7 })
export const WOOD = std(0x7a5230, { roughness: 0.9 })
export const WOOD_DARK = std(0x54371f, { roughness: 0.9 })
export const GOLD = std(0xd9a83c, { metalness: 0.8, roughness: 0.3 })
export const IRON = std(0x232830, { roughness: 0.6, metalness: 0.5 })

export function bulb(color: number, intensity = 2.2): THREE.MeshStandardMaterial {
  return std(color, { emissive: color, emissiveIntensity: intensity, roughness: 0.35 })
}

// Garland lampochkalari rang bo'yicha bitta (keshdan kelgan) materialda — ularni miltillatish
// barcha arkalarda/yarmarka/karusel/g'ildirakda bir vaqtning o'zida, qo'shimcha draw-call siz ishlaydi.
const garlandMats = ([0xe02323, 0xf2b134, 0x3fae5a, 0x5aa2e2, 0xe8730c, 0xe260b0] as const)
  .map((c) => bulb(c))

export function updateGarlandGlow(t: number): void {
  for (let i = 0; i < garlandMats.length; i++) {
    garlandMats[i]!.emissiveIntensity = 2.0 + Math.sin(t * 2.6 + i * 1.7) * 0.8
  }
}
