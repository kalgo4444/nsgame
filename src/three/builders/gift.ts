import * as THREE from 'three'
import { box, cachedSphereGeometry, cachedTorusGeometry, mergeStaticGroup, std } from '../shared'
import type { TextureSet } from '../textures'

/** Sovg'a: quti + qopqoq, ikki yo'nalishda lenta, 2 halqali kamalak (bow). */
export function createGift(color: number, ribbon: number, size: number, tex: TextureSet): THREE.Group {
  const group = new THREE.Group()
  const bodyMat = std(color, { map: tex.wrapping, roughness: 0.55 })
  const lidMat = bodyMat
  const ribbonMat = std(ribbon, { roughness: 0.35, metalness: 0.25 })

  const body = box(size, size * 0.82, size, bodyMat, 0, size * 0.41, 0)
  group.add(body)
  const lid = box(size * 1.08, size * 0.18, size * 1.08, lidMat, 0, size * 0.88, 0)
  group.add(lid)

  // Lenta: ikki yo'nalishda qutini o'rab oladi
  group.add(box(size * 0.22, size * 1.0, size * 1.1, ribbonMat, 0, size * 0.46, 0))
  group.add(box(size * 1.1, size * 1.0, size * 0.22, ribbonMat, 0, size * 0.46, 0))
  group.add(box(size * 1.12, size * 0.2, size * 0.24, ribbonMat, 0, size * 0.89, 0))
  group.add(box(size * 0.24, size * 0.2, size * 1.12, ribbonMat, 0, size * 0.89, 0))

  // Bow: ikki torus halqa
  for (const s of [-1, 1]) {
    const loop = new THREE.Mesh(cachedTorusGeometry(size * 0.2, size * 0.07, 8, 18), ribbonMat)
    loop.position.set(s * size * 0.18, size * 1.12, 0)
    loop.rotation.set(Math.PI / 5, 0, s * 0.7)
    group.add(loop)
  }
  const knot = new THREE.Mesh(cachedSphereGeometry(size * 0.11, 12, 10), ribbonMat)
  knot.position.y = size * 1.04
  group.add(knot)

  // Bir xil materialli qismlar (lenta + bant) bitta meshga birlashadi
  mergeStaticGroup(group)
  return group
}
