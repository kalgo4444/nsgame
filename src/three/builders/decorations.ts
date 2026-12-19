import * as THREE from 'three'
import {
  cachedBoxGeometry, cachedCylinderGeometry, cachedOctahedronGeometry,
  cachedSphereGeometry, createLightCone, mergeStaticGroup, std,
} from '../shared'
import type { TextureSet } from '../textures'
import type { Rng } from '../rng'
import { range } from '../rng'
import { CAROUSEL_POS, LAKE_POS, RINK_POS, SLEIGH_POS, TREE_POS } from '../worldData'

export interface AnimatedDecorationsRig {
  group: THREE.Group
  update(t: number, dayFactor: number): void
}

/** Animatsiyali yangi yil bezaklari: aylanuvchi qor parchalari, osmonga ko'tarilayotgan fonarlar,
 *  rangli projektor nurlari va archa atrofidagi aylanuvchi chiroqlar halqasi (yangi PointLight yo'q). */
export function createAnimatedDecorations(tex: TextureSet, rng: Rng): AnimatedDecorationsRig {
  const group = new THREE.Group()

  // ---------- 1. Osmonda aylanuvchi ulkan qor parchalari ----------
  const snowflakeMat = std(0xcfe8ff, {
    roughness: 0.25, metalness: 0.2, emissive: 0x7fc8ff, emissiveIntensity: 1.35,
  })
  const flakeSpots: Array<[number, number, number]> = [
    [0, 9.5, -1.3],
    [-32, 8.2, 12],
    [38, 9.0, -30],
    [-79, 8.0, 20.5],
    [-44, 12.0, -30],
    [-50, 11.0, 26],
    [76, 8.6, 18],
    [-60, 9.2, 11.5],
  ]
  const snowflakes: Array<{ obj: THREE.Object3D; baseY: number; phase: number; speed: number }> = []
  flakeSpots.forEach(([x, y, z], i) => {
    const flake = new THREE.Group()
    for (let k = 0; k < 3; k++) {
      const arm = new THREE.Mesh(cachedBoxGeometry(2.5, 0.12, 0.12), snowflakeMat)
      arm.rotation.z = (k / 3) * Math.PI
      flake.add(arm)
    }
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2
      const branch = new THREE.Mesh(cachedBoxGeometry(0.6, 0.1, 0.1), snowflakeMat)
      branch.position.set(Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0)
      branch.rotation.z = a + Math.PI / 4
      flake.add(branch)
    }
    const core = new THREE.Mesh(cachedOctahedronGeometry(0.3), snowflakeMat)
    flake.add(core)
    mergeStaticGroup(flake)
    flake.position.set(x, y, z)
    flake.scale.setScalar(i === 0 ? 1.25 : range(rng, 0.75, 1.05))
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex.snowSprite, color: 0x9fd8ff, transparent: true, opacity: 0.32,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }))
    halo.scale.setScalar(5.0)
    halo.userData.noShadow = true
    flake.add(halo)
    group.add(flake)
    snowflakes.push({ obj: flake, baseY: y, phase: i * 1.7, speed: 0.28 + (i % 3) * 0.08 })
  })

  // ---------- 2. Osmonga ko'tarilayotgan yorug' fonarlar ----------
  const lanternCount = 22
  const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffffff })
  const lanternMesh = new THREE.InstancedMesh(
    cachedCylinderGeometry(0.16, 0.24, 0.42, 8),
    lanternMat,
    lanternCount,
  )
  const lanterns: Array<{ x: number; z: number; phase: number; speed: number; drift: number }> = []
  const lanternColor = new THREE.Color()
  const lanternPalette = [0xffc66e, 0xff9d5c, 0xffe0a0, 0xffb37a] as const
  for (let i = 0; i < lanternCount; i++) {
    lanterns.push({
      x: range(rng, -88, 88),
      z: range(rng, -38, 28),
      phase: rng() * 24,
      speed: range(rng, 0.45, 0.85),
      drift: range(rng, 0.6, 1.8),
    })
    lanternMesh.setColorAt(i, lanternColor.setHex(lanternPalette[i % lanternPalette.length]!))
  }
  if (lanternMesh.instanceColor) lanternMesh.instanceColor.needsUpdate = true
  lanternMesh.userData.noShadow = true
  lanternMesh.frustumCulled = false
  group.add(lanternMesh)
  const lanternDummy = new THREE.Object3D()

  // ---------- 3. Rangli projektor nurlari ----------
  const beamColors = [0x5aa2e2, 0xe260b0, 0x3fae5a, 0xf2b134, 0x9b7bff, 0x5ad8e2] as const
  const beamSpots: Array<[number, number, number]> = [
    [TREE_POS.x - 3.2, 0, TREE_POS.z + 2.8],
    [CAROUSEL_POS.x + 3, 0, CAROUSEL_POS.z],
    [RINK_POS.x - 8, 0, RINK_POS.z + 7],
    [LAKE_POS.x + 9, 0, LAKE_POS.z - 6],
    [SLEIGH_POS.x - 4, 0, SLEIGH_POS.z + 2],
    [-14, 0, -27],
  ]
  const beams: Array<{ pivot: THREE.Group; phase: number; dir: number }> = []
  beamSpots.forEach(([x, , z], i) => {
    const pivot = new THREE.Group()
    pivot.position.set(x, 0.1, z)
    const cone = createLightCone(24, 2.2, beamColors[i % beamColors.length]!, 0.085)
    cone.rotation.x = Math.PI
    pivot.add(cone)
    group.add(pivot)
    beams.push({ pivot, phase: i * 1.1, dir: i % 2 === 0 ? 1 : -1 })
  })

  // ---------- 4. Archa atrofidagi aylanuvchi chiroqlar halqasi ----------
  const orbitCount = 18
  const orbitMat = new THREE.MeshBasicMaterial()
  const orbitMesh = new THREE.InstancedMesh(cachedSphereGeometry(0.075, 8, 6), orbitMat, orbitCount)
  const orbitColor = new THREE.Color()
  const orbitPalette = [0xffd27a, 0xff6b6b, 0x7ff0a0, 0x8fd0ff, 0xff9be0] as const
  for (let i = 0; i < orbitCount; i++) {
    orbitMesh.setColorAt(i, orbitColor.setHex(orbitPalette[i % orbitPalette.length]!).multiplyScalar(1.35))
  }
  if (orbitMesh.instanceColor) orbitMesh.instanceColor.needsUpdate = true
  orbitMesh.userData.noShadow = true
  orbitMesh.frustumCulled = false
  const orbitGroup = new THREE.Group()
  orbitGroup.position.set(TREE_POS.x, 0, TREE_POS.z)
  const orbitDummy = new THREE.Object3D()
  for (let i = 0; i < orbitCount; i++) {
    const ring = i % 2
    const a = (i / (orbitCount / 2)) * Math.PI * 2
    const r = ring === 0 ? 2.75 : 2.0
    orbitDummy.position.set(Math.cos(a) * r, ring === 0 ? 2.4 : 3.9, Math.sin(a) * r)
    orbitDummy.scale.setScalar(1)
    orbitDummy.updateMatrix()
    orbitMesh.setMatrixAt(i, orbitDummy.matrix)
  }
  orbitMesh.instanceMatrix.needsUpdate = true
  orbitGroup.add(orbitMesh)
  group.add(orbitGroup)

  const update = (t: number, dayFactor: number) => {
    for (const f of snowflakes) {
      f.obj.rotation.y = t * f.speed + f.phase
      f.obj.rotation.z = Math.sin(t * 0.5 + f.phase) * 0.16
      f.obj.position.y = f.baseY + Math.sin(t * 0.7 + f.phase) * 0.35
    }
    for (let i = 0; i < lanterns.length; i++) {
      const l = lanterns[i]!
      const life = (t * l.speed + l.phase) % 24
      const y = 3.5 + life
      const fade = Math.min(1, life / 2) * Math.min(1, (24 - life) / 4)
      lanternDummy.position.set(
        l.x + Math.sin(t * 0.25 + l.phase) * l.drift,
        y,
        l.z + Math.cos(t * 0.2 + l.phase * 1.3) * l.drift,
      )
      lanternDummy.rotation.y = t * 0.4 + l.phase
      lanternDummy.scale.setScalar(0.75 + fade * 0.45)
      lanternDummy.updateMatrix()
      lanternMesh.setMatrixAt(i, lanternDummy.matrix)
    }
    lanternMesh.instanceMatrix.needsUpdate = true
    lanternMesh.visible = dayFactor < 0.85

    const beamsOn = dayFactor < 0.8
    for (const b of beams) {
      b.pivot.visible = beamsOn
      b.pivot.rotation.y = t * 0.32 * b.dir + b.phase
      b.pivot.rotation.z = 0.34 + Math.sin(t * 0.55 + b.phase) * 0.14
    }
    orbitGroup.rotation.y = t * 0.55
    orbitMesh.visible = dayFactor < 0.9
  }

  return { group, update }
}
