import * as THREE from 'three'
import { cachedSphereGeometry } from '../shared'
import type { TextureSet } from '../textures'

const SKY_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
  }
`

const SKY_FRAG = /* glsl */ `
  varying vec3 vDir;
  uniform float uTime;
  uniform float uDay;
  uniform float uAurora;
  uniform vec3 uMoonDir;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(vec3(i, 1.0));
    float b = hash(vec3(i + vec2(1.0, 0.0), 1.0));
    float c = hash(vec3(i + vec2(0.0, 1.0), 1.0));
    float d = hash(vec3(i + vec2(1.0, 1.0), 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 3; i++) {
      v += amp * noise(p);
      p *= 2.03;
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vDir);

    // Qiymatlar linear HDRda — sRGBga ko'tarilishini hisobga olib qorong'u tanlanadi
    vec3 nightTop = vec3(0.004, 0.008, 0.028);
    vec3 nightHorizon = vec3(0.016, 0.035, 0.09);
    vec3 dayTop = vec3(0.32, 0.56, 0.88);
    vec3 dayHorizon = vec3(0.85, 0.91, 0.97);

    float h = clamp(dir.y, 0.0, 1.0);
    vec3 nightCol = mix(nightHorizon, nightTop, pow(h, 0.62));
    vec3 dayCol = mix(dayHorizon, dayTop, pow(h, 0.7));
    vec3 col = mix(nightCol, dayCol, uDay);

    // Ufqda uzoq qishloqning iliq nuri (-Z)
    float village = pow(clamp(-dir.z, 0.0, 1.0), 5.0) * pow(1.0 - clamp(dir.y, 0.0, 1.0), 3.5);
    col += vec3(0.5, 0.28, 0.1) * village * 0.4 * (1.0 - uDay);

    // Yulduzlar (hash grid, miltillaydi)
    vec3 cell = floor(dir * 160.0);
    float star = step(0.9985, hash(cell));
    float twinkle = 0.65 + 0.35 * sin(uTime * 2.0 + hash(cell + 7.0) * 40.0);
    float starMask = smoothstep(0.02, 0.25, dir.y);
    col += vec3(0.9, 0.95, 1.0) * star * twinkle * starMask * (1.0 - uDay) * 1.3;

    // FBM bulutlar: yo'nalishni tekislikka proyeksiya
    vec2 cuv = dir.xz / max(dir.y + 0.18, 0.12);
    float clouds = fbm(cuv * 1.6 + vec2(uTime * 0.008, uTime * 0.003));
    float cloudMask = smoothstep(0.52, 0.78, clouds) * smoothstep(0.0, 0.18, dir.y);
    vec3 cloudCol = mix(vec3(0.03, 0.045, 0.09), vec3(1.02, 1.03, 1.05), uDay);
    col = mix(col, cloudCol, cloudMask * 0.55);

    // Aurora borealis: shimol tomonda (-Z) pardalar va nurlar
    {
      float az = atan(dir.z, dir.x);
      float northMask = pow(clamp(0.5 - dir.z * 0.5, 0.0, 1.0), 1.5);
      float wave = sin(az * 3.0 + uTime * 0.07) * 0.07 + sin(az * 7.0 - uTime * 0.11) * 0.035;
      float center = 0.40 + wave;
      float dy = dir.y - center;
      float curtain = exp(-dy * dy * 18.0);
      float rays = 0.55 + 0.45 * sin(az * 36.0 + sin(az * 8.0 + uTime * 0.25) * 2.5 - uTime * 0.4);
      float flicker = 0.75 + 0.25 * sin(uTime * 0.8 + az * 12.0);
      vec3 auroraCol = mix(vec3(0.05, 0.9, 0.45), vec3(0.35, 0.25, 0.9), clamp(curtain * 1.4, 0.0, 1.0));
      auroraCol *= curtain * rays * flicker;
      float edge = exp(-pow((dir.y - (center - 0.07)) * 22.0, 2.0));
      auroraCol += vec3(0.1, 1.0, 0.5) * edge * 0.8;
      col += auroraCol * uAurora * northMask * (1.0 - uDay) * smoothstep(0.03, 0.18, dir.y);
    }

    // Oy halosi va kunduz quyoshi
    float md = clamp(dot(dir, normalize(uMoonDir)), 0.0, 1.0);
    col += vec3(0.5, 0.58, 0.85) * pow(md, 90.0) * 0.5 * (1.0 - uDay);
    col += vec3(1.0, 0.85, 0.55) * pow(md, 160.0) * 0.8 * uDay;
    col += vec3(1.0, 0.9, 0.65) * smoothstep(0.9993, 0.9997, md) * uDay * 1.5;

    gl_FragColor = vec4(col, 1.0);
  }
`

export interface SkyRig {
  dome: THREE.Mesh
  material: THREE.ShaderMaterial
}

export function createSkyDome(radius: number, moonDir: THREE.Vector3): SkyRig {
  const material = new THREE.ShaderMaterial({
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uDay: { value: 0 },
      uAurora: { value: 0 },
      uMoonDir: { value: moonDir.clone() },
    },
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  })
  const dome = new THREE.Mesh(cachedSphereGeometry(radius, 20, 12), material)
  dome.matrixAutoUpdate = false
  dome.updateMatrix()
  dome.userData.noShadow = true
  dome.renderOrder = -10
  dome.frustumCulled = false
  return { dome, material }
}

export function createMoon(moonDir: THREE.Vector3, tex: TextureSet): THREE.Group {
  const group = new THREE.Group()
  const dir = moonDir.clone().normalize()
  const mat = new THREE.MeshBasicMaterial({ map: tex.moon, fog: false })
  const moon = new THREE.Mesh(cachedSphereGeometry(3.4, 32, 24), mat)
  moon.position.copy(dir).multiplyScalar(74)
  moon.userData.noShadow = true
  group.add(moon)

  const haloMat = new THREE.SpriteMaterial({
    map: tex.snowSprite, color: 0xbdd2f2, transparent: true, opacity: 0.35,
    depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  })
  const halo = new THREE.Sprite(haloMat)
  halo.position.copy(moon.position)
  halo.scale.setScalar(17)
  halo.userData.noShadow = true
  group.add(halo)
  return group
}
