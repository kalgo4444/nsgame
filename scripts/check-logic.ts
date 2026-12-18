import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRng, range } from '../src/three/rng.ts'
import { angleLerp, PLAY_BOUNDS, resolveCollisions } from '../src/three/player.ts'
import { buildStepMap, harmonyAt, STEP_SECONDS, TOTAL_STEPS } from '../src/three/audio.ts'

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
