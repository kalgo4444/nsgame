import * as THREE from 'three'
import {
  box, cachedCircleGeometry, cachedConeGeometry, cachedCylinderGeometry,
  createContactShadow, createLightCone, mergeStaticGroup, sphere, std,
} from '../shared'
import type { TextureSet } from '../textures'

const POLE = std(0x232830, { roughness: 0.6, metalness: 0.55 })

export function createStreetLamp(tex: TextureSet): THREE.Group {
  const group = new THREE.Group()

  const base = new THREE.Mesh(cachedCylinderGeometry(0.16, 0.22, 0.5, 12), POLE)
  base.position.y = 0.25
  group.add(base)

  const pole = new THREE.Mesh(cachedCylinderGeometry(0.055, 0.075, 3.1, 10), POLE)
  pole.position.y = 1.95
  group.add(pole)

  // Muzlatilgan shisha fonar
  const glassMat = std(0xffdca6, {
    emissive: 0xffbe6e, emissiveIntensity: 3.0, roughness: 0.4,
  })
  const glass = box(0.3, 0.42, 0.3, glassMat, 0, 3.05, 0)
  group.add(glass)
  // Faqar orasidagi ustunchalar
  for (const [x, z] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]] as const) {
    const post = box(0.035, 0.46, 0.035, POLE, x, 3.05, z)
    post.userData.noShadow = true
    group.add(post)
  }
  const cap = new THREE.Mesh(cachedConeGeometry(0.34, 0.24, 4), POLE)
  cap.rotation.y = Math.PI / 4
  cap.position.y = 3.38
  group.add(cap)
  const tip = sphere(0.05, POLE, 0, 3.54, 0)
  tip.userData.noShadow = true
  group.add(tip)
  // Qor qalpoqchasi
  const snowCap = new THREE.Mesh(cachedConeGeometry(0.3, 0.18, 4), std(0xf4f8ff, { roughness: 0.95 }))
  snowCap.rotation.y = Math.PI / 4
  snowCap.position.y = 3.44
  group.add(snowCap)

  const light = new THREE.PointLight(0xffc98a, 14, 13, 1.8)
  light.userData.lampFlicker = true
  light.position.set(0, 3.0, 0)
  group.add(light)

  const haloMat = new THREE.SpriteMaterial({
    map: tex.snowSprite, color: 0xffd9a0, transparent: true, opacity: 0.42,
    depthWrite: false, blending: THREE.AdditiveBlending,
  })
  const halo = new THREE.Sprite(haloMat)
  halo.position.set(0, 3.05, 0)
  halo.scale.setScalar(2.0)
  group.add(halo)

  const cone = createLightCone(3.0, 1.4, 0xffc98a, 0.18)
  cone.position.set(0, 2.95, 0)
  group.add(cone)

  // Yerga tushgan yorug'lik dog'i: konus asosidan muloyim tarqaladi (mavjud radial tekstura, yangi asset yo'q).
  // Trotuar usti (0.08) dan biroz balandda — ko'chada ham, yo'lakda ham tekis yotadi.
  const poolMat = new THREE.MeshBasicMaterial({
    map: tex.snowSprite, color: 0xffbe78, transparent: true, opacity: 0.3,
    depthWrite: false, blending: THREE.AdditiveBlending,
  })
  const pool = new THREE.Mesh(cachedCircleGeometry(1.7, 24), poolMat)
  pool.rotation.x = -Math.PI / 2
  pool.position.y = 0.085
  pool.renderOrder = 3
  pool.userData.noShadow = true
  group.add(pool)

  group.add(createContactShadow(0.55, 0.5, tex.contactShadow))
  mergeStaticGroup(group)
  return group
}
