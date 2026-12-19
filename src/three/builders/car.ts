import * as THREE from 'three'
import {
  box, cachedCircleGeometry, cachedCylinderGeometry, createContactShadow, createLightCone,
  mergeStaticScene, sphere, std,
} from '../shared'
import { createGift } from './gift'
import type { TextureSet } from '../textures'

export interface CarRig {
  group: THREE.Group
  wheels: THREE.Group[]
}

function createWheel(tex: TextureSet): THREE.Group {
  const wheel = new THREE.Group()
  const tireMat = std(0x14161a, { roughness: 0.92, bumpMap: tex.noiseBump, bumpScale: 0.3 })
  const tire = new THREE.Mesh(cachedCylinderGeometry(0.34, 0.34, 0.22, 20), tireMat)
  tire.rotation.x = Math.PI / 2
  wheel.add(tire)
  const hubMat = std(0xb9c2cf, { metalness: 0.85, roughness: 0.3 })
  const hub = new THREE.Mesh(cachedCylinderGeometry(0.17, 0.17, 0.26, 14), hubMat)
  hub.rotation.x = Math.PI / 2
  wheel.add(hub)
  // Spitsalar (3 ta kesishgan tayoq — aylanish ko'rinadi)
  for (let i = 0; i < 3; i++) {
    const spoke = box(0.52, 0.07, 0.05, hubMat, 0, 0, 0.12)
    spoke.rotation.z = (i * Math.PI) / 3
    wheel.add(spoke)
    const spoke2 = box(0.52, 0.07, 0.05, hubMat, 0, 0, -0.12)
    spoke2.rotation.z = (i * Math.PI) / 3
    wheel.add(spoke2)
  }
  return wheel
}

export function createCar(tex: TextureSet): CarRig {
  const group = new THREE.Group()
  const paint = std(0xb02020, { metalness: 0.15, roughness: 0.32 })
  const glassMat = std(0x1a2738, { metalness: 0.65, roughness: 0.16 })
  const chrome = std(0xaeb8c6, { metalness: 0.9, roughness: 0.28 })

  // Kuzov (+X = oldinga)
  group.add(box(3.6, 0.58, 1.6, paint, 0, 0.52, 0))
  group.add(box(3.7, 0.16, 1.66, paint, 0, 0.34, 0))
  const cabin = box(1.85, 0.52, 1.44, glassMat, -0.15, 1.0, 0)
  group.add(cabin)
  group.add(box(1.95, 0.12, 1.5, paint, -0.15, 1.3, 0))
  // Bamperlar va reshetka
  group.add(box(0.22, 0.2, 1.66, chrome, 1.88, 0.42, 0))
  group.add(box(0.22, 0.2, 1.66, chrome, -1.88, 0.42, 0))
  group.add(box(0.08, 0.22, 0.9, std(0x14181f, { roughness: 0.6 }), 1.83, 0.62, 0))
  // Eshik chiziqlari (yengil)
  for (const z of [-0.81, 0.81]) {
    group.add(box(0.03, 0.44, 0.02, std(0x6e1414, { roughness: 0.5 }), 0.35, 0.55, z))
    group.add(box(0.03, 0.44, 0.02, std(0x6e1414, { roughness: 0.5 }), -0.45, 0.55, z))
  }

  // Faralar + halo + nur konuslari
  const headMat = std(0xfff2c0, { emissive: 0xffe9a8, emissiveIntensity: 3.2, roughness: 0.2 })
  const tailMat = std(0x8a0f0f, { emissive: 0xd92222, emissiveIntensity: 1.6, roughness: 0.3 })
  for (const z of [-0.52, 0.52]) {
    group.add(sphere(0.11, headMat, 1.84, 0.64, z, 12, 10))
    group.add(sphere(0.09, tailMat, -1.84, 0.64, z, 12, 10))
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex.snowSprite, color: 0xffe9a8, transparent: true, opacity: 0.55,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }))
    halo.position.set(1.95, 0.64, z)
    halo.scale.setScalar(0.85)
    group.add(halo)

    const cone = createLightCone(4.2, 0.62, 0xffe2a0, 0.13)
    cone.position.set(1.9, 0.64, z)
    cone.rotation.z = Math.PI / 2 // -Y (past) -> +X (old)
    group.add(cone)
  }

  // Faralar yerga tushgan dog'i (cho'zilgan radial tekstura, mavjud sprite)
  const headPool = new THREE.Mesh(
    cachedCircleGeometry(1, 24),
    new THREE.MeshBasicMaterial({
      map: tex.snowSprite, color: 0xffe2a0, transparent: true, opacity: 0.3,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }),
  )
  headPool.rotation.x = -Math.PI / 2
  headPool.position.set(4.3, 0.045, 0)
  headPool.scale.set(2.5, 1.1, 1)
  headPool.renderOrder = 3
  headPool.userData.noShadow = true
  group.add(headPool)

  // G'ildiraklar
  const wheels: THREE.Group[] = []
  for (const x of [1.22, -1.22]) {
    for (const z of [-0.82, 0.82]) {
      const w = createWheel(tex)
      w.position.set(x, 0.34, z)
      wheels.push(w)
      group.add(w)
    }
  }

  // Tomida sovg'a
  const roofGift = createGift(0x2c6b9e, 0xf2b134, 0.55, tex)
  roofGift.position.set(-0.15, 1.36, 0)
  roofGift.rotation.y = 0.4
  group.add(roofGift)

  const shadow = createContactShadow(1, 0.5, tex.contactShadow)
  shadow.scale.set(2.3, 1.15, 1)
  shadow.position.y = 0.02
  group.add(shadow)

  mergeStaticScene(group, wheels)
  return { group, wheels }
}
