export type InteractKind =
  | 'bell' | 'fish' | 'cat' | 'carousel'
  | 'wish' | 'wrap' | 'globe' | 'selfie' | 'target'

export interface InteractSpot {
  kind: InteractKind
  /** HUDda ko'rsatiladigan amal nomi */
  label: string
  x: number
  z: number
  /** Amal ishlaydigan maksimal masofa */
  r: number
  /** Minimal masofa (masalan, halqa shaklidagi zona uchun) */
  minR?: number
}

/** Yaqin atrofdagi eng mos o'zaro ta'sir nuqtasini qaytaradi. Sof funksiya — testlanadigan. */
export function nearestInteraction(
  x: number,
  z: number,
  spots: readonly InteractSpot[],
): InteractSpot | null {
  let best: InteractSpot | null = null
  let bestD = Infinity
  for (const spot of spots) {
    const d = Math.hypot(x - spot.x, z - spot.z)
    if (d > spot.r) continue
    if (spot.minR !== undefined && d < spot.minR) continue
    if (d < bestD) {
      best = spot
      bestD = d
    }
  }
  return best
}
