import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRng, range } from '../src/three/rng.ts'
import { angleLerp, isOnIce, PLAY_BOUNDS, resolveCollisions } from '../src/three/player.ts'
import { buildStepMap, harmonyAt, STEP_SECONDS, TOTAL_STEPS } from '../src/three/audio.ts'
import { nearestInteraction, type InteractSpot } from '../src/three/interactions.ts'

test('seeded rng deterministik', () => {
  const a = createRng(42)
  const b = createRng(42)
  const seqA = [a(), a(), a(), a()]
  const seqB = [b(), b(), b(), b()]
  assert.deepEqual(seqA, seqB)

  const c = createRng(43)
  assert.notDeepEqual(seqA, [c(), c(), c(), c()])

  const r = createRng(7)
  for (let i = 0; i < 200; i++) {
    const v = range(r, -3, 5)
    assert.ok(v >= -3 && v <= 5)
  }
})

test('to\'qnashuv: maydon clamp va push-out', () => {
  const pos = { x: 100, z: -100 }
  resolveCollisions(pos, [], PLAY_BOUNDS)
  assert.equal(pos.x, PLAY_BOUNDS.maxX)
  assert.equal(pos.z, PLAY_BOUNDS.minZ)

  const near = { x: 0, z: 0 }
  resolveCollisions(near, [{ x: 1, z: 0, r: 1.35 }], PLAY_BOUNDS)
  const d = Math.hypot(near.x - 1, near.z)
  assert.ok(Math.abs(d - (1.35 + 0.32)) < 1e-9, `masofa ${d}`)
})

test('kengaytirilgan maydon yangi tumanlarni qamraydi', () => {
  assert.ok(PLAY_BOUNDS.minX <= -92 && PLAY_BOUNDS.maxX >= 92)
  assert.ok(PLAY_BOUNDS.minZ <= -44 && PLAY_BOUNDS.maxZ >= 32)
})

test('muz zonalari: katok va muzlagan ko\'l ellipsi', () => {
  const zones = [
    { x: 38, z: -30, rx: 9, rz: 9 },
    { x: -79, z: 20.5, rx: 11, rz: 8 },
  ]
  assert.ok(isOnIce(38, -30, zones))
  assert.ok(isOnIce(-79, 20.5, zones))
  assert.ok(isOnIce(-70, 20.5, zones))
  assert.equal(isOnIce(0, 0, zones), false)
  assert.equal(isOnIce(-79, 30, zones), false)
})

test('o\'zaro ta\'sir: eng yaqin nuqta va halqa chegarasi', () => {
  const spots: InteractSpot[] = [
    { kind: 'bell', label: 'Qo\'ng\'iroq', x: 4, z: -5, r: 2 },
    { kind: 'cat', label: 'Mushuk', x: -3.6, z: -4.4, r: 1.8 },
    { kind: 'carousel', label: 'Karusel', x: -17, z: 17, r: 6.9, minR: 4.85 },
  ]
  assert.equal(nearestInteraction(4, -4, spots)?.kind, 'bell')
  assert.equal(nearestInteraction(-3, -4, spots)?.kind, 'cat')
  // Karusel: tashqarida ishlaydi, ichki doirada yo'q
  assert.equal(nearestInteraction(-17 + 5.8, 17, spots)?.kind, 'carousel')
  assert.equal(nearestInteraction(-17 + 4.5, 17, spots), null)
  assert.equal(nearestInteraction(-17 + 7.2, 17, spots), null)
  // Ikki nuqta yaqin bo'lsa — yaqinrog'i tanlanadi
  const near: InteractSpot[] = [
    { kind: 'bell', label: 'A', x: 0, z: 0, r: 5 },
    { kind: 'fish', label: 'B', x: 1, z: 0, r: 5 },
  ]
  assert.equal(nearestInteraction(0.8, 0, near)?.kind, 'fish')
  assert.equal(nearestInteraction(50, 50, spots), null)
})

test('angleLerp eng qisqa yo\'l bilan buriladi', () => {
  const halfway = angleLerp(Math.PI - 0.1, -Math.PI + 0.1, 0.5)
  assert.ok(Math.abs(Math.abs(halfway) - Math.PI) < 0.2)
  assert.equal(angleLerp(1, 2, 0), 1)
  assert.equal(angleLerp(1, 2, 1), 2)
})

test('audio step-xarita: Jingle Bells 128 step, garmoniya bor', () => {
  assert.ok(STEP_SECONDS > 0.25 && STEP_SECONDS < 0.27) // 116 BPM eighth
  const map = buildStepMap()
  assert.deepEqual(map.get(0), [64]) // E4 bilan boshlanadi
  assert.deepEqual(map.get(64), [64]) // ikkinchi fraza ham E4 dan
  assert.deepEqual(map.get(124), [60]) // final C4
  for (const step of map.keys()) {
    assert.ok(step >= 0 && step < TOTAL_STEPS)
  }
  assert.equal(harmonyAt(0).bass, 48) // C ildizi
  assert.ok((harmonyAt(4).chord ?? []).length === 3)
  assert.equal(harmonyAt(32).bass, 41) // 5-takt F
})
