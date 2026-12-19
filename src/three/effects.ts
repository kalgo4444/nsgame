import * as THREE from 'three'
import { disposeObject } from './shared'
import { range, type Rng } from './rng'

// ---------- Qor (ikki qatlam) ----------
export interface SnowLayer {
  points: THREE.Points
  positions: Float32Array
  speeds: Float32Array
  phases: Float32Array
  count: number
}

export function createSnowLayer(
  count: number, size: number, opacity: number,
  tex: THREE.Texture, rng: Rng,
): SnowLayer {
  const positions = new Float32Array(count * 3)
  const speeds = new Float32Array(count)
  const phases = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    positions[i * 3] = range(rng, -112, 112)
    positions[i * 3 + 1] = range(rng, 0, 14)
    positions[i * 3 + 2] = range(rng, -66, 48)
    speeds[i] = range(rng, 0.8, 2.0)
    phases[i] = rng() * Math.PI * 2
  }
  const geom = new THREE.BufferGeometry()
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const mat = new THREE.PointsMaterial({
    size, map: tex, transparent: true, opacity,
    depthWrite: false, sizeAttenuation: true, color: 0xffffff,
  })
  const points = new THREE.Points(geom, mat)
  points.frustumCulled = false
  points.renderOrder = 8
  return { points, positions, speeds, phases, count }
}

export function updateSnowLayer(layer: SnowLayer, t: number, dt: number): void {
  const { positions, speeds, phases, count } = layer
  const wind = 0.28
  for (let i = 0; i < count; i++) {
    const i3 = i * 3
    positions[i3 + 1]! -= speeds[i]! * dt
    positions[i3]! += (Math.sin(t * 0.9 + phases[i]!) * 0.35 + wind) * dt
    if (positions[i3 + 1]! < 0) positions[i3 + 1] = 14
    if (positions[i3]! > 112) positions[i3] = -112
    if (positions[i3]! < -112) positions[i3] = 112
  }
  const attr = layer.points.geometry.attributes.position as THREE.BufferAttribute
  attr.needsUpdate = true
}

// ---------- Mo'ri tutuni ----------
export interface SmokePuff {
  sprite: THREE.Sprite
  mat: THREE.SpriteMaterial
  source: THREE.Vector3
  offset: number
}

export function createSmoke(
  sources: THREE.Vector3[], tex: THREE.Texture, rng: Rng,
): { group: THREE.Group; puffs: SmokePuff[] } {
  const group = new THREE.Group()
  const puffs: SmokePuff[] = []
  for (const source of sources) {
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.SpriteMaterial({
        map: tex, color: 0xaebfd6, transparent: true, opacity: 0, depthWrite: false,
      })
      const sprite = new THREE.Sprite(mat)
      sprite.userData.noShadow = true
      group.add(sprite)
      puffs.push({ sprite, mat, source, offset: (i / 4 + rng() * 0.05) % 1 })
    }
  }
  return { group, puffs }
}

export function updateSmoke(puffs: SmokePuff[], t: number): void {
  for (const puff of puffs) {
    const life = (t * 0.125 + puff.offset) % 1
    puff.sprite.position.set(
      puff.source.x + life * 1.7,
      puff.source.y + life * 2.4,
      puff.source.z + life * 0.35,
    )
    const s = 0.35 + life * 1.6
    puff.sprite.scale.set(s, s, 1)
    const fadeIn = Math.min(life / 0.2, 1)
    const fadeOut = 1 - Math.max(0, (life - 0.2) / 0.8)
    puff.mat.opacity = 0.17 * Math.min(fadeIn, fadeOut)
  }
}

// ---------- Yer tuman banklari ----------
export interface FogBank {
  sprite: THREE.Sprite
  speed: number
  baseOpacity: number
}

export function createFogBanks(tex: THREE.Texture, rng: Rng): { group: THREE.Group; banks: FogBank[] } {
  const group = new THREE.Group()
  const banks: FogBank[] = []
  for (let i = 0; i < 4; i++) {
    const mat = new THREE.SpriteMaterial({
      map: tex, color: 0x9fb4d4, transparent: true, opacity: range(rng, 0.06, 0.11), depthWrite: false,
    })
    const sprite = new THREE.Sprite(mat)
    sprite.position.set(range(rng, -104, 104), range(rng, 0.5, 1.0), range(rng, -40, 28))
    sprite.scale.set(range(rng, 9, 15), range(rng, 2.2, 3.4), 1)
    sprite.userData.noShadow = true
    group.add(sprite)
    banks.push({ sprite, speed: range(rng, 0.15, 0.35) * (rng() > 0.5 ? 1 : -1), baseOpacity: mat.opacity })
  }
  return { group, banks }
}

export function updateFogBanks(banks: FogBank[], t: number, dt: number): void {
  for (const bank of banks) {
    bank.sprite.position.x += bank.speed * dt
    if (bank.sprite.position.x > 106) bank.sprite.position.x = -106
    if (bank.sprite.position.x < -106) bank.sprite.position.x = 106
    const mat = bank.sprite.material as THREE.SpriteMaterial
    mat.opacity = bank.baseOpacity * (0.8 + 0.2 * Math.sin(t * 0.25 + bank.sprite.position.z))
  }
}

// ---------- Fajerwerk ----------
interface Burst {
  points: THREE.Points
  velocities: Float32Array
  age: number
  life: number
  mat: THREE.PointsMaterial
}

export interface Fireworks {
  group: THREE.Group
  burst: (pos: THREE.Vector3, color: number) => void
  update: (dt: number) => void
}

export function createFireworks(tex: THREE.Texture, rng: Rng): Fireworks {
  const group = new THREE.Group()
  const bursts: Burst[] = []

  const burst = (pos: THREE.Vector3, color: number) => {
    const count = 90
    const positions = new Float32Array(count * 3)
    const velocities = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      positions[i * 3] = pos.x
      positions[i * 3 + 1] = pos.y
      positions[i * 3 + 2] = pos.z
      const theta = rng() * Math.PI * 2
      const phi = Math.acos(range(rng, -1, 1))
      const speed = range(rng, 1.6, 4.2)
      velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed
      velocities[i * 3 + 1] = Math.cos(phi) * speed + 0.8
      velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed
    }
    const geom = new THREE.BufferGeometry()
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    const mat = new THREE.PointsMaterial({
      size: 0.16, map: tex, color, transparent: true, opacity: 1,
      depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true,
    })
    const points = new THREE.Points(geom, mat)
    points.position.set(0, 0, 0)
    points.frustumCulled = false
    points.userData.noShadow = true
    group.add(points)
    bursts.push({ points, velocities, age: 0, life: 1.5, mat })
  }

  const update = (dt: number) => {
    for (let b = bursts.length - 1; b >= 0; b--) {
      const burst = bursts[b]!
      burst.age += dt
      const posAttr = burst.points.geometry.attributes.position as THREE.BufferAttribute
      const arr = posAttr.array as Float32Array
      const count = arr.length / 3
      for (let i = 0; i < count; i++) {
        const i3 = i * 3
        burst.velocities[i3 + 1] -= 2.2 * dt
        arr[i3] += burst.velocities[i3]! * dt
        arr[i3 + 1] += burst.velocities[i3 + 1]! * dt
        arr[i3 + 2] += burst.velocities[i3 + 2]! * dt
      }
      posAttr.needsUpdate = true
      const f = 1 - burst.age / burst.life
      burst.mat.opacity = Math.max(0, f)
      if (burst.age >= burst.life) {
        group.remove(burst.points)
        disposeObject(burst.points)
        bursts.splice(b, 1)
      }
    }
  }

  return { group, burst, update }
}

// ---------- Qor izlari (footprints) ----------
export interface FootprintTrail {
  group: THREE.Group
  addStep: (pos: { x: number; z: number }, yaw: number, side: number) => void
  update: (dt: number) => void
}

interface Foot {
  mesh: THREE.Mesh
  age: number
  active: boolean
}

export function createFootprints(tex: THREE.Texture): FootprintTrail {
  const group = new THREE.Group()
  const geom = new THREE.CircleGeometry(1, 14)
  geom.rotateX(-Math.PI / 2)
  const mat = new THREE.MeshBasicMaterial({
    map: tex, color: 0x8fa5c4, transparent: true, opacity: 0.5, depthWrite: false,
  })
  const feet: Foot[] = []
  for (let i = 0; i < 90; i++) {
    const mesh = new THREE.Mesh(geom, mat)
    mesh.visible = false
    mesh.renderOrder = 2
    mesh.userData.noShadow = true
    mesh.position.y = 0.032
    group.add(mesh)
    feet.push({ mesh, age: 0, active: false })
  }
  let cursor = 0
  const LIFE = 28
  const BASE_SX = 0.115
  const BASE_SZ = 0.2

  const addStep = (pos: { x: number; z: number }, yaw: number, side: number) => {
    const foot = feet[cursor]!
    cursor = (cursor + 1) % feet.length
    // O'ng vektor: forward=(sin yaw, cos yaw) -> right=(-cos yaw, sin yaw) (XZ)
    const rx = -Math.cos(yaw)
    const rz = Math.sin(yaw)
    foot.mesh.position.set(pos.x + rx * side * 0.14, 0.032, pos.z + rz * side * 0.14)
    foot.mesh.rotation.y = yaw
    foot.mesh.scale.set(BASE_SX, 1, BASE_SZ)
    foot.mesh.visible = true
    foot.age = 0
    foot.active = true
  }

  const update = (dt: number) => {
    for (const foot of feet) {
      if (!foot.active) continue
      foot.age += dt
      if (foot.age >= LIFE) {
        foot.active = false
        foot.mesh.visible = false
        continue
      }
      // Vaqt o'tishi bilan iz qor bilan «to'lib» kichrayadi
      const s = 1 - (foot.age / LIFE) * 0.35
      foot.mesh.scale.set(BASE_SX * s, 1, BASE_SZ * s)
    }
  }

  return { group, addStep, update }
}

// ---------- Sovuq nafas bug'i ----------
export interface BreathPuffs {
  group: THREE.Group
  emit: (pos: THREE.Vector3, dir: THREE.Vector3) => void
  update: (dt: number) => void
}

interface BreathPuff {
  sprite: THREE.Sprite
  mat: THREE.SpriteMaterial
  vel: THREE.Vector3
  age: number
  life: number
  active: boolean
}

export function createBreathPuffs(tex: THREE.Texture, rng: Rng): BreathPuffs {
  const group = new THREE.Group()
  const puffs: BreathPuff[] = []
  for (let i = 0; i < 10; i++) {
    const mat = new THREE.SpriteMaterial({
      map: tex, color: 0xdcebfc, transparent: true, opacity: 0, depthWrite: false,
    })
    const sprite = new THREE.Sprite(mat)
    sprite.visible = false
    sprite.userData.noShadow = true
    group.add(sprite)
    puffs.push({ sprite, mat, vel: new THREE.Vector3(), age: 0, life: 0.95, active: false })
  }
  let cursor = 0

  const emit = (pos: THREE.Vector3, dir: THREE.Vector3) => {
    const puff = puffs[cursor]!
    cursor = (cursor + 1) % puffs.length
    puff.sprite.position.copy(pos)
    puff.sprite.position.x += range(rng, -0.03, 0.03)
    puff.sprite.position.z += range(rng, -0.03, 0.03)
    puff.vel.copy(dir).multiplyScalar(0.35)
    puff.vel.y = 0.22
    puff.age = 0
    puff.active = true
    puff.sprite.visible = true
  }

  const update = (dt: number) => {
    for (const puff of puffs) {
      if (!puff.active) continue
      puff.age += dt
      if (puff.age >= puff.life) {
        puff.active = false
        puff.sprite.visible = false
        puff.mat.opacity = 0
        continue
      }
      puff.sprite.position.addScaledVector(puff.vel, dt)
      puff.vel.y += 0.12 * dt
      const s = 0.12 + (puff.age / puff.life) * 0.45
      puff.sprite.scale.set(s, s, 1)
      puff.mat.opacity = 0.3 * Math.sin((puff.age / puff.life) * Math.PI)
    }
  }

  return { group, emit, update }
}

// ---------- Oqar yulduzlar ----------
export interface ShootingStars {
  group: THREE.Group
  update: (dt: number) => void
}

interface Meteor {
  head: THREE.Mesh
  headMat: THREE.MeshBasicMaterial
  trail: THREE.Line
  trailMat: THREE.LineBasicMaterial
  history: THREE.Vector3[]
  vel: THREE.Vector3
  age: number
  life: number
}

const TRAIL_POINTS = 20

export function createShootingStars(rng: Rng): ShootingStars {
  const group = new THREE.Group()
  const meteors: Meteor[] = []
  let spawnTimer = 3

  const spawn = () => {
    const el = range(rng, 0.35, 0.85)
    const az = Math.PI + range(rng, -1.2, 1.2)
    const pos = new THREE.Vector3(
      Math.sin(az) * Math.cos(el),
      Math.sin(el),
      Math.cos(az) * Math.cos(el),
    ).multiplyScalar(76)
    const tangent = new THREE.Vector3().crossVectors(pos, new THREE.Vector3(0, 1, 0)).normalize()
    if (rng() > 0.5) tangent.negate()
    const vel = tangent.multiplyScalar(range(rng, 18, 30))
    vel.y -= range(rng, 2, 6)

    const headMat = new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    })
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), headMat)
    head.scale.set(0.4, 0.4, 3)
    head.position.copy(pos)
    head.frustumCulled = false
    head.userData.noShadow = true
    group.add(head)

    const positions = new Float32Array(TRAIL_POINTS * 3)
    for (let i = 0; i < TRAIL_POINTS; i++) {
      positions[i * 3] = pos.x
      positions[i * 3 + 1] = pos.y
      positions[i * 3 + 2] = pos.z
    }
    const trailGeom = new THREE.BufferGeometry()
    trailGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    const trailMat = new THREE.LineBasicMaterial({
      color: 0xcfe4ff, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    })
    const trail = new THREE.Line(trailGeom, trailMat)
    trail.frustumCulled = false
    trail.userData.noShadow = true
    group.add(trail)

    meteors.push({
      head, headMat, trail, trailMat,
      history: [pos.clone()],
      vel, age: 0, life: range(rng, 0.9, 1.5),
    })
  }

  const update = (dt: number) => {
    spawnTimer -= dt
    if (spawnTimer <= 0 && meteors.length < 2) {
      spawn()
      spawnTimer = range(rng, 6, 14)
    }
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i]!
      m.age += dt
      if (m.age >= m.life) {
        group.remove(m.head, m.trail)
        disposeObject(m.head)
        disposeObject(m.trail)
        meteors.splice(i, 1)
        continue
      }
      m.vel.y -= 2 * dt
      m.head.position.addScaledVector(m.vel, dt)
      m.head.lookAt(m.head.position.clone().add(m.vel))
      m.history.unshift(m.head.position.clone())
      if (m.history.length > TRAIL_POINTS) m.history.length = TRAIL_POINTS
      const attr = m.trail.geometry.attributes.position as THREE.BufferAttribute
      const arr = attr.array as Float32Array
      for (let j = 0; j < TRAIL_POINTS; j++) {
        const p = m.history[Math.min(j, m.history.length - 1)]!
        arr[j * 3] = p.x
        arr[j * 3 + 1] = p.y
        arr[j * 3 + 2] = p.z
      }
      attr.needsUpdate = true
      const fade = Math.sin((m.age / m.life) * Math.PI)
      m.headMat.opacity = 0.9 * fade
      m.trailMat.opacity = 0.5 * fade
    }
  }

  return { group, update }
}
