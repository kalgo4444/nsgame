import * as THREE from 'three'
import { box, cachedCapsuleGeometry, cachedTorusGeometry, mergeStaticScene, sphere, std, tubeBetween } from '../shared'
import type { TextureSet } from '../textures'

export interface ReindeerRig {
  group: THREE.Group
  head: THREE.Group
  ears: THREE.Group[]
  legs: THREE.Group[]
  tail: THREE.Group
  headBaseY: number
}

/** Bug'u (+X ga qaraydi). Oyoqlar pivotli, quloq/dum pivotli. */
export function createReindeer(glowingNose: boolean, tex: TextureSet): ReindeerRig {
  const group = new THREE.Group()
  const fur = std(0x8a5f3d, { roughness: 0.95, bumpMap: tex.noiseBump, bumpScale: 0.35 })
  const furLight = std(0xb08a5f, { roughness: 0.95 })

  // Tana (kapsula, X o'qi bo'ylab)
  const bodyMesh = new THREE.Mesh(cachedCapsuleGeometry(0.34, 0.95, 6, 14), fur)
  bodyMesh.rotation.z = Math.PI / 2
  bodyMesh.position.y = 1.05
  group.add(bodyMesh)
  const belly = sphere(0.3, furLight, 0.1, 0.92, 0, 14, 10)
  belly.scale.set(1.9, 0.8, 0.95)
  group.add(belly)

  // Bo'yin + yoqacha + qo'ng'iroq
  const neckPos = new THREE.Vector3(0.78, 1.35, 0)
  const neck = tubeBetween(new THREE.Vector3(0.55, 1.1, 0), neckPos, 0.19, fur)
  group.add(neck)
  const collar = new THREE.Mesh(cachedTorusGeometry(0.22, 0.045, 8, 18), std(0xc22e2e, { roughness: 0.6 }))
  collar.position.copy(neckPos).add(new THREE.Vector3(-0.12, -0.08, 0))
  collar.rotation.y = Math.PI / 2
  collar.rotation.z = 0.5
  group.add(collar)
  group.add(sphere(0.07, std(0xd9a83c, { metalness: 0.85, roughness: 0.25 }), 0.72, 1.12, 0, 12, 10))

  // Bosh (pivot — tebranish uchun)
  const head = new THREE.Group()
  head.position.set(1.02, 1.58, 0)
  group.add(head)
  const skull = sphere(0.26, fur, 0, 0, 0, 16, 12)
  skull.scale.set(1.25, 1, 0.85)
  head.add(skull)
  const snout = box(0.34, 0.24, 0.26, furLight, 0.36, -0.06, 0)
  head.add(snout)
  const noseMat = glowingNose
    ? std(0xff3b30, { emissive: 0xff2a1e, emissiveIntensity: 3.4, roughness: 0.3 })
    : std(0x5a3a28, { roughness: 0.5 })
  head.add(sphere(0.085, noseMat, 0.56, -0.04, 0, 12, 10))
  head.add(sphere(0.045, std(0x14161a, { roughness: 0.35 }), 0.18, 0.08, 0.2, 8, 6))
  head.add(sphere(0.045, std(0x14161a, { roughness: 0.35 }), 0.18, 0.08, -0.2, 8, 6))

  // Quloqlar (pivotli)
  const ears: THREE.Group[] = []
  for (const side of [1, -1]) {
    const earPivot = new THREE.Group()
    earPivot.position.set(-0.08, 0.2, side * 0.16)
    const ear = sphere(0.11, fur, -0.1, 0.06, side * 0.1, 10, 8)
    ear.scale.set(1.2, 0.55, 0.8)
    earPivot.add(ear)
    head.add(earPivot)
    ears.push(earPivot)
  }

  // Muguzlar: asosiy + 2 bo'lak har tomonda
  const antlerMat = std(0x9a7a52, { roughness: 0.8 })
  for (const side of [1, -1]) {
    const base = new THREE.Vector3(-0.05, 0.22, side * 0.13)
    const mid = new THREE.Vector3(-0.28, 0.52, side * 0.2)
    const tip = new THREE.Vector3(-0.48, 0.78, side * 0.24)
    head.add(tubeBetween(base, mid, 0.035, antlerMat))
    head.add(tubeBetween(mid, tip, 0.025, antlerMat))
    head.add(tubeBetween(mid, new THREE.Vector3(-0.18, 0.72, side * 0.2), 0.022, antlerMat))
    head.add(tubeBetween(
      base.clone().lerp(mid, 0.5),
      new THREE.Vector3(0.05, 0.48, side * 0.16),
      0.02, antlerMat,
    ))
  }

  // Oyoqlar: [old-chap, old-o'ng, orqa-chap, orqa-o'ng]
  const legs: THREE.Group[] = []
  const hoofMat = std(0x2a211a, { roughness: 0.7 })
  for (const [lx, lz] of [[0.48, 0.19], [0.48, -0.19], [-0.48, 0.19], [-0.48, -0.19]] as const) {
    const pivot = new THREE.Group()
    pivot.position.set(lx, 0.92, lz)
    const leg = new THREE.Mesh(cachedCapsuleGeometry(0.085, 0.62, 4, 10), fur)
    leg.position.y = -0.42
    pivot.add(leg)
    pivot.add(box(0.17, 0.1, 0.14, hoofMat, 0.03, -0.86, 0))
    group.add(pivot)
    legs.push(pivot)
  }

  // Dum (pivotli)
  const tail = new THREE.Group()
  tail.position.set(-0.82, 1.22, 0)
  const tailMesh = sphere(0.12, furLight, -0.12, -0.05, 0, 10, 8)
  tailMesh.scale.set(1.4, 0.8, 0.8)
  tail.add(tailMesh)
  group.add(tail)

  // Bosh ichidagi statik qismlar (bosh suyagi, tumshuq, ko'z, shoxlar) birlashadi; quloq pivotlari alohida qoladi
  mergeStaticScene(head, ears)
  // Tana/oyoqlar statik qismlari birlashadi; bosh (quloqlar bilan) va dum alohida qoladi
  mergeStaticScene(group, [head, tail])
  return { group, head, ears, legs, tail, headBaseY: head.position.y }
}
