import * as THREE from 'three'
import type { CharacterRig } from './builders/character'

export interface CircleCollider {
  x: number
  z: number
  r: number
}

export interface PlayBounds {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export const PLAY_BOUNDS: PlayBounds = { minX: -92, maxX: 92, minZ: -44, maxZ: 32 }

/** Muzli zona (ellips): ustida personaj sirpanib harakatlanadi. */
export interface IceZone {
  x: number
  z: number
  rx: number
  rz: number
}

export function isOnIce(x: number, z: number, zones: readonly IceZone[]): boolean {
  for (const zone of zones) {
    const dx = (x - zone.x) / zone.rx
    const dz = (z - zone.z) / zone.rz
    if (dx * dx + dz * dz < 1) return true
  }
  return false
}

/**
 * Maydon clamp + doiraviy to'siqlardan push-out.
 * Sof funksiya (vektor emas, {x,z} oladi) — unit-test qilinadigan.
 */
export function resolveCollisions(
  pos: { x: number; z: number },
  colliders: readonly CircleCollider[],
  bounds: PlayBounds,
  radius = 0.32,
): void {
  pos.x = THREE.MathUtils.clamp(pos.x, bounds.minX, bounds.maxX)
  pos.z = THREE.MathUtils.clamp(pos.z, bounds.minZ, bounds.maxZ)
  for (const c of colliders) {
    const dx = pos.x - c.x
    const dz = pos.z - c.z
    const minDist = c.r + radius
    const d2 = dx * dx + dz * dz
    if (d2 < minDist * minDist) {
      if (d2 < 1e-8) {
        pos.x = c.x + minDist
        continue
      }
      const d = Math.sqrt(d2)
      pos.x = c.x + (dx / d) * minDist
      pos.z = c.z + (dz / d) * minDist
    }
  }
}

/** Eng qisqa burchak orqali silliq burilish (rad). */
export function angleLerp(a: number, b: number, t: number): number {
  let diff = (b - a) % (Math.PI * 2)
  if (diff > Math.PI) diff -= Math.PI * 2
  if (diff < -Math.PI) diff += Math.PI * 2
  return a + diff * THREE.MathUtils.clamp(t, 0, 1)
}

export interface CharacterAnimParams {
  t: number
  dt: number
  /** 0 = joyida, ~1 = yurish, ~1.9 = yugurish */
  speedNorm: number
  moving: boolean
  grounded: boolean
  carrying: boolean
}

export interface CharacterAnimState {
  walkPhase: number
}

/**
 * Personaj animatsiyasi: yurish sikli, havoda cho'zilish.
 * Hammasi dt-ga bog'liq silliq lerp bilan.
 */
export function updateCharacterAnim(
  rig: CharacterRig,
  state: CharacterAnimState,
  p: CharacterAnimParams,
): void {
  const { dt, t } = p
  const smooth = 1 - Math.exp(-dt * 14)
  const lerpTo = (obj: THREE.Object3D, prop: 'x' | 'y' | 'z', target: number) => {
    obj.rotation[prop] = THREE.MathUtils.lerp(obj.rotation[prop], target, smooth)
  }

  if (!p.grounded) {
    // Havoda: oyoqlar yoyilgan, qo'llar yuqoriga, tana cho'zilgan
    lerpTo(rig.leftLeg, 'x', -0.55)
    lerpTo(rig.rightLeg, 'x', 0.4)
    lerpTo(rig.leftArm, 'x', -2.35)
    if (!p.carrying) lerpTo(rig.rightArm, 'x', -2.35)
    rig.body.scale.set(0.94, 1.06, 0.94)
    rig.body.position.y = 0
    rig.body.rotation.x = THREE.MathUtils.lerp(rig.body.rotation.x, 0.05, smooth)
    rig.body.rotation.z = THREE.MathUtils.lerp(rig.body.rotation.z, 0, smooth)
  } else if (p.moving) {
    const running = p.speedNorm > 1.35
    state.walkPhase += dt * 10 * Math.max(p.speedNorm, 0.01)
    const phase = state.walkPhase
    const swing = running ? 0.95 : 0.65
    rig.leftLeg.rotation.x = Math.sin(phase) * swing
    rig.rightLeg.rotation.x = Math.sin(phase + Math.PI) * swing
    rig.leftArm.rotation.x = Math.sin(phase + Math.PI) * swing * 0.8
    if (p.carrying) {
      rig.rightArm.rotation.x = -0.85
      rig.rightArm.rotation.z = -0.25
    } else {
      rig.rightArm.rotation.x = Math.sin(phase) * swing * 0.8
      rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, 0.08, smooth)
    }
    rig.body.position.y = Math.abs(Math.sin(phase)) * 0.07
    rig.body.rotation.x = running ? 0.18 : 0.08
    rig.body.rotation.z = Math.sin(phase) * 0.05
    rig.body.scale.set(1, 1, 1)
  } else {
    // Joyida: nafas olish
    lerpTo(rig.leftLeg, 'x', 0)
    lerpTo(rig.rightLeg, 'x', 0)
    lerpTo(rig.leftArm, 'x', Math.sin(t * 1.8) * 0.06)
    if (p.carrying) {
      rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -0.85, smooth)
    } else {
      lerpTo(rig.rightArm, 'x', Math.sin(t * 1.8 + 0.4) * 0.06)
    }
    rig.body.position.y = Math.sin(t * 2) * 0.02
    rig.body.rotation.x = THREE.MathUtils.lerp(rig.body.rotation.x, 0, smooth)
    rig.body.rotation.z = THREE.MathUtils.lerp(rig.body.rotation.z, 0, smooth)
    rig.body.scale.set(1, 1, 1)
  }

  // Bosh: yengil tabiiy harakat
  rig.head.rotation.x = THREE.MathUtils.lerp(rig.head.rotation.x, 0, smooth)
  rig.head.rotation.y = THREE.MathUtils.lerp(
    rig.head.rotation.y, Math.sin(t * 0.5) * 0.12, smooth * 0.4,
  )

  // Tanlash halqasi pulsatsiyasi
  if (rig.ring.visible) {
    const s = 1 + Math.sin(t * 4) * 0.08
    rig.ring.scale.set(s, s, 1)
  }
}
