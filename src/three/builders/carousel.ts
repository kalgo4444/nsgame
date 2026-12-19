import * as THREE from 'three'
import {
  box, cachedCapsuleGeometry, cachedConeGeometry, cachedCylinderGeometry, cachedOctahedronGeometry,
  createContactShadow, mergeStaticGroup, mergeStaticScene, sphere, std,
} from '../shared'
import { GOLD, SNOW_MAT, bulb } from '../materials'
import type { TextureSet } from '../textures'

// ---------- Karusel ----------
export interface CarouselHorse {
  group: THREE.Group
  baseY: number
  phase: number
}
export interface CarouselRig {
  group: THREE.Group
  spinner: THREE.Group
  horses: CarouselHorse[]
}

export function createCarousel(tex: TextureSet): CarouselRig {
  const group = new THREE.Group()
  const red = std(0xb51f24, { roughness: 0.6 })
  const gold = GOLD
  const cream = std(0xf6ead2, { roughness: 0.7 })

  const baseDisc = new THREE.Mesh(cachedCylinderGeometry(3.5, 3.7, 0.22, 32), std(0x5a4230, { roughness: 0.9 }))
  baseDisc.position.y = 0.11
  group.add(baseDisc)
  group.add(createContactShadow(4.1, 0.5, tex.contactShadow))

  const spinner = new THREE.Group()
  group.add(spinner)
  const platform = new THREE.Mesh(cachedCylinderGeometry(3.15, 3.15, 0.16, 32), red)
  platform.position.y = 0.3
  spinner.add(platform)
  const column = new THREE.Mesh(cachedCylinderGeometry(0.42, 0.52, 2.7, 16), gold)
  column.position.y = 1.65
  spinner.add(column)
  spinner.add(box(0.9, 0.5, 0.9, cream, 0, 1.5, 0))

  const roofGroup = new THREE.Group()
  const roof = new THREE.Mesh(cachedConeGeometry(3.7, 1.5, 24), red)
  roof.position.y = 3.45
  roofGroup.add(roof)
  const roofSnow = new THREE.Mesh(cachedConeGeometry(2.2, 0.85, 24), SNOW_MAT)
  roofSnow.position.y = 3.95
  roofGroup.add(roofSnow)
  const crown = new THREE.Mesh(cachedOctahedronGeometry(0.3), gold)
  crown.scale.set(1, 1.5, 1)
  crown.position.y = 4.45
  roofGroup.add(crown)
  spinner.add(roofGroup)

  // Tom chetida lampochkalar
  const bulbMats = [bulb(0xf2b134), bulb(0xe8730c)]
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    const b = sphere(0.07, bulbMats[i % 2]!, Math.cos(a) * 3.55, 2.78, Math.sin(a) * 3.55, 8, 6)
    b.userData.noShadow = true
    spinner.add(b)
  }

  const horses: CarouselHorse[] = []
  const horseColors = [0xf6ead2, 0xd9b48a, 0xb08a5f, 0xf6ead2, 0x8a6a4a, 0xe8d8c8] as const
  const saddleColors = [0xc22e2e, 0x2c6b9e, 0x3fae5a, 0xf2b134, 0x7a4fd0, 0xe260b0] as const
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    const x = Math.cos(a) * 2.3
    const z = Math.sin(a) * 2.3
    const pole = new THREE.Mesh(cachedCylinderGeometry(0.035, 0.035, 2.5, 8), gold)
    pole.position.set(x, 1.6, z)
    spinner.add(pole)

    const horse = new THREE.Group()
    horse.position.set(x, 1.05, z)
    horse.rotation.y = -a - Math.PI / 2
    const coat = std(horseColors[i]!, { roughness: 0.85 })
    const body = new THREE.Mesh(cachedCapsuleGeometry(0.2, 0.5, 4, 10), coat)
    body.rotation.z = Math.PI / 2
    horse.add(body)
    const neck = box(0.34, 0.42, 0.2, coat, 0.38, 0.22, 0)
    neck.rotation.z = -0.6
    horse.add(neck)
    horse.add(box(0.34, 0.17, 0.17, coat, 0.58, 0.38, 0))
    horse.add(box(0.1, 0.26, 0.2, std(0x5a4230, { roughness: 0.9 }), 0.28, 0.34, 0))
    horse.add(box(0.3, 0.09, 0.34, std(saddleColors[i]!, { roughness: 0.7 }), -0.03, 0.22, 0))
    const tail = new THREE.Mesh(cachedCapsuleGeometry(0.06, 0.3, 4, 8), std(0x5a4230, { roughness: 0.9 }))
    tail.position.set(-0.5, 0.08, 0)
    tail.rotation.z = 0.7
    horse.add(tail)
    for (const [lx, lz, rz] of [[0.3, 0.11, -0.5], [0.3, -0.11, -0.2], [-0.3, 0.11, 0.4], [-0.3, -0.11, 0.65]] as const) {
      const leg = new THREE.Mesh(cachedCylinderGeometry(0.045, 0.035, 0.5, 8), coat)
      leg.position.set(lx, -0.32, lz)
      leg.rotation.z = rz
      horse.add(leg)
    }
    mergeStaticGroup(horse)
    spinner.add(horse)
    horses.push({ group: horse, baseY: 1.05, phase: (i / 6) * Math.PI * 2 })
  }

  // Spinner ichidagi statik qismlar (platforma, ustun, tom, lampochkalar, ustunlar) material bo'yicha birlashadi,
  // otlar esa alohida (yuqoriga-pastga harakatlanadi) qoladi.
  mergeStaticScene(spinner, horses.map((h) => h.group))

  const light = new THREE.PointLight(0xffd27a, 8, 11, 1.8)
  light.position.y = 2.5
  light.userData.qualityLight = 'detail'
  group.add(light)
  return { group, spinner, horses }
}
