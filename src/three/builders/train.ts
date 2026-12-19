import * as THREE from 'three'
import {
  box, cachedCylinderGeometry, createContactShadow, createLightCone, mergeStaticScene, sphere, std,
} from '../shared'
import { GOLD } from '../materials'
import type { TextureSet } from '../textures'

// ---------- Kichkina poyezd (tramvay) ----------
export interface TrainWheel { group: THREE.Group; r: number }
export interface TrainRig {
  loco: THREE.Group
  cars: THREE.Group[]
  wheels: TrainWheel[]
}

function trainWheel(r: number, x: number, z: number, wheels: TrainWheel[]): THREE.Group {
  const g = new THREE.Group()
  g.position.set(x, r, z)
  const tire = new THREE.Mesh(
    cachedCylinderGeometry(r, r, 0.12, 18),
    std(0x232830, { roughness: 0.7, metalness: 0.4 }),
  )
  tire.rotation.x = Math.PI / 2
  g.add(tire)
  const hub = new THREE.Mesh(cachedCylinderGeometry(r * 0.4, r * 0.4, 0.16, 12), GOLD)
  hub.rotation.x = Math.PI / 2
  g.add(hub)
  wheels.push({ group: g, r })
  return g
}

export function createTrain(tex: TextureSet): TrainRig {
  const wheels: TrainWheel[] = []
  const dark = std(0x232830, { roughness: 0.7, metalness: 0.3 })
  const winMat = std(0xffdca6, { emissive: 0xffbe6e, emissiveIntensity: 1.4, roughness: 0.3 })

  const loco = new THREE.Group()
  loco.add(box(3.3, 0.3, 1.5, dark, 0, 0.5, 0))
  const boiler = new THREE.Mesh(
    cachedCylinderGeometry(0.44, 0.44, 1.8, 18),
    std(0x1e6b3a, { roughness: 0.45, metalness: 0.3 }),
  )
  boiler.rotation.z = Math.PI / 2
  boiler.position.set(0.55, 1.08, 0)
  loco.add(boiler)
  loco.add(sphere(0.2, GOLD, 1.35, 1.18, 0, 12, 10))
  // Lokomotiv farasi: emissive ko'z + halo + nur konusi (mashinadagi kabi, yangi chiroq yo'q)
  loco.add(sphere(0.14, std(0xfff2c0, { emissive: 0xffe9a8, emissiveIntensity: 3.2, roughness: 0.2 }), 1.56, 1.18, 0, 12, 10))
  const locoHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex.snowSprite, color: 0xffe9a8, transparent: true, opacity: 0.5,
    depthWrite: false, blending: THREE.AdditiveBlending,
  }))
  locoHalo.position.set(1.62, 1.18, 0)
  locoHalo.scale.setScalar(1.1)
  loco.add(locoHalo)
  const locoCone = createLightCone(5.5, 0.75, 0xffe2a0, 0.12)
  locoCone.position.set(1.58, 1.18, 0)
  locoCone.rotation.z = Math.PI / 2 // -Y (past) -> +X (old)
  loco.add(locoCone)
  const stack = new THREE.Mesh(cachedCylinderGeometry(0.13, 0.09, 0.55, 12), dark)
  stack.position.set(1.25, 1.62, 0)
  loco.add(stack)
  loco.add(box(1.15, 1.45, 1.5, std(0xb51f24, { roughness: 0.55 }), -0.95, 1.35, 0))
  loco.add(box(1.35, 0.14, 1.7, dark, -0.95, 2.14, 0))
  loco.add(box(0.7, 0.55, 0.04, winMat, -0.95, 1.6, 0.76))
  loco.add(box(0.7, 0.55, 0.04, winMat, -0.95, 1.6, -0.76))
  const catcher = box(0.55, 0.55, 1.4, std(0xb51f24, { roughness: 0.55 }), 1.78, 0.38, 0)
  catcher.rotation.z = 0.6
  loco.add(catcher)
  for (const z of [-0.62, 0.62]) {
    loco.add(trainWheel(0.44, -0.95, z, wheels))
    loco.add(trainWheel(0.28, 0.95, z, wheels))
  }
  const locoShadow = createContactShadow(1, 0.5, tex.contactShadow)
  locoShadow.scale.set(2.2, 1.1, 1)
  loco.add(locoShadow)

  const cars: THREE.Group[] = []
  const carColors = [0x2c5f9e, 0x3fae5a] as const
  for (const color of carColors) {
    const car = new THREE.Group()
    car.add(box(2.9, 0.28, 1.5, dark, 0, 0.48, 0))
    car.add(box(2.8, 1.2, 1.5, std(color, { roughness: 0.5, metalness: 0.15 }), 0, 1.2, 0))
    car.add(box(3.0, 0.18, 1.68, std(0xe8edf4, { roughness: 0.6 }), 0, 1.9, 0))
    for (const s of [-1, 1]) car.add(box(2.2, 0.45, 0.04, winMat, 0, 1.35, s * 0.76))
    for (const z of [-0.62, 0.62]) {
      car.add(trainWheel(0.3, -0.95, z, wheels))
      car.add(trainWheel(0.3, 0.95, z, wheels))
    }
    const sh = createContactShadow(1, 0.5, tex.contactShadow)
    sh.scale.set(2.0, 1.1, 1)
    car.add(sh)
    cars.push(car)
  }
  const wheelGroups = wheels.map((w) => w.group)
  mergeStaticScene(loco, wheelGroups)
  for (const car of cars) mergeStaticScene(car, wheelGroups)
  return { loco, cars, wheels }
}
