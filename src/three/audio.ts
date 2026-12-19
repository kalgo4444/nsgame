/**
 * WebAudio orqali sintez: "Jingle Bells" (bell + bass + akkord).
 * Fayl yo'q — hammasi oscillator/filter/gain bilan yasaladi.
 * Rejalashtirish: 80 ms interval + 0.35 s look-ahead (jitter ta'sir qilmaydi).
 */

export interface SantaAudio {
  start: () => void
  setMuted: (muted: boolean) => void
  /** Qisqa qo'ng'iroq ovozi (musiqa o'chirilgan bo'lsa ham eshitiladi) */
  chime: (freq?: number) => void
  dispose: () => void
  readonly started: boolean
}

export const BPM = 116
export const STEP_SECONDS = 60 / BPM / 2 // sakkizinchi nota grid'i

type Note = readonly [midi: number, steps: number]

// "Jingle Bells" xor qismi (C major), har nota eighth-step'larda.
// MIDI: C4=60 D4=62 E4=64 F4=65 G4=67 C5=72
const PHRASE_A: readonly Note[] = [
  [64, 2], [64, 2], [64, 4],
  [64, 2], [64, 2], [64, 4],
  [64, 2], [67, 2], [60, 2], [62, 2],
  [64, 8],
  [65, 2], [65, 2], [65, 2], [65, 2],
  [65, 2], [64, 2], [64, 2], [64, 2],
  [64, 2], [62, 2], [62, 2], [64, 2],
  [62, 4], [67, 4],
]
const PHRASE_B: readonly Note[] = [
  ...PHRASE_A.slice(0, -1),
  [60, 4],
]

// 16 takt (har takt = 8 step), akkord ildizlari (MIDI, past registr)
const CHORD_ROOTS: readonly number[] = [
  48, 48, 48, 48, 41, 48, 48, 43, // C C C C F C C G
  48, 48, 48, 48, 41, 48, 48, 48, // C C C C F C C C (final)
]
// Akkord intervallari: [ildiz, tern...] — major triada
const CHORD_INTERVALS: readonly (readonly number[])[] = [
  [0, 4, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7],
  [0, 4, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7],
]

export const TOTAL_STEPS = 128 // 16 takt × 8

const midiToFreq = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12)

/** step indeksi -> shu stepda chalinadigan ohang notalari (MIDI). Sof funksiya — testlanadigan. */
export function buildStepMap(): Map<number, number[]> {
  const map = new Map<number, number[]>()
  const push = (step: number, midi: number) => {
    const arr = map.get(step)
    if (arr) arr.push(midi)
    else map.set(step, [midi])
  }
  let step = 0
  for (const phrase of [PHRASE_A, PHRASE_B]) {
    for (const [midi, len] of phrase) {
      push(step % TOTAL_STEPS, midi)
      step += len
    }
  }
  return map
}

/** step -> {bass?, chord?} — garmoniya qismi. Sof funksiya. */
export function harmonyAt(step: number): { bass?: number; chord?: number[] } {
  const bar = Math.floor(step / 8) % 16
  const root = CHORD_ROOTS[bar] ?? 48
  const inBar = step % 8
  if (inBar === 0) return { bass: root }
  if (inBar === 4) {
    // 3-dola: keyingi takt ildizi bilan almashuvchi bass ham
    const intervals = CHORD_INTERVALS[bar] ?? [0, 4, 7]
    return {
      bass: root + 7,
      chord: intervals.map((iv) => root + 12 + iv),
    }
  }
  if (inBar === 6) return { bass: root - 5 }
  return {}
}

interface AudioEngine {
  ctx: AudioContext
  master: GainNode
  musicBus: GainNode
  timer: number
  nextStep: number
  nextStepTime: number
  disposed: boolean
}

export function createSantaAudio(): SantaAudio {
  let engine: AudioEngine | null = null
  let muted = false
  const melody = buildStepMap()

  const bell = (destination: AudioNode, freq: number, time: number, gainPeak: number) => {
    const ctx = engine!.ctx
    const partials: Array<[number, number]> = [[1, 1], [2.76, 0.55], [5.4, 0.22]]
    for (const [ratio, amp] of partials) {
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = freq * ratio
      const g = ctx.createGain()
      g.gain.setValueAtTime(0, time)
      g.gain.linearRampToValueAtTime(gainPeak * amp, time + 0.004)
      g.gain.exponentialRampToValueAtTime(0.0001, time + 1.1)
      osc.connect(g).connect(destination)
      osc.start(time)
      osc.stop(time + 1.15)
    }
  }

  const bass = (destination: AudioNode, freq: number, time: number) => {
    const ctx = engine!.ctx
    const osc = ctx.createOscillator()
    osc.type = 'triangle'
    osc.frequency.value = freq
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 520
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, time)
    g.gain.linearRampToValueAtTime(0.16, time + 0.015)
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.45)
    osc.connect(filter).connect(g).connect(destination)
    osc.start(time)
    osc.stop(time + 0.5)
  }

  const chord = (destination: AudioNode, freqs: number[], time: number) => {
    const ctx = engine!.ctx
    for (const freq of freqs) {
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = freq
      const g = ctx.createGain()
      g.gain.setValueAtTime(0, time)
      g.gain.linearRampToValueAtTime(0.055, time + 0.06)
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.9)
      osc.connect(g).connect(destination)
      osc.start(time)
      osc.stop(time + 0.95)
    }
  }

  const scheduleStep = (step: number, time: number) => {
    if (!engine) return
    const bus = engine.musicBus
    for (const midi of melody.get(step) ?? []) {
      bell(bus, midiToFreq(midi), time, 0.22)
    }
    const harm = harmonyAt(step)
    if (harm.bass !== undefined) bass(bus, midiToFreq(harm.bass), time)
    if (harm.chord) chord(bus, harm.chord.map(midiToFreq), time)
  }

  const scheduler = () => {
    if (!engine) return
    const { ctx } = engine
    while (engine.nextStepTime < ctx.currentTime + 0.35) {
      scheduleStep(engine.nextStep, engine.nextStepTime)
      engine.nextStep = (engine.nextStep + 1) % TOTAL_STEPS
      engine.nextStepTime += STEP_SECONDS
    }
  }

  return {
    get started() {
      return engine !== null
    },
    start() {
      if (engine) {
        if (engine.ctx.state === 'suspended') void engine.ctx.resume()
        return
      }
      const Ctor = window.AudioContext
        ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return
      const ctx = new Ctor()
      const master = ctx.createGain()
      master.gain.value = muted ? 0 : 0.9
      const musicBus = ctx.createGain()
      musicBus.gain.value = 0.85
      musicBus.connect(master)
      master.connect(ctx.destination)
      engine = {
        ctx, master, musicBus,
        timer: 0, nextStep: 0, nextStepTime: 0, disposed: false,
      }
      engine.nextStepTime = ctx.currentTime + 0.06
      engine.timer = window.setInterval(scheduler, 80)
      scheduler()
    },
    chime(freq = 880) {
      if (!engine) return
      const time = engine.ctx.currentTime
      bell(engine.ctx.destination, freq, time, 0.26)
      bell(engine.ctx.destination, freq * 1.5, time + 0.16, 0.14)
    },
    setMuted(value: boolean) {
      muted = value
      if (engine) {
        engine.master.gain.setTargetAtTime(value ? 0 : 0.9, engine.ctx.currentTime, 0.05)
      }
    },
    dispose() {
      if (!engine) return
      window.clearInterval(engine.timer)
      engine.disposed = true
      const ctx = engine.ctx
      engine = null
      void ctx.close().catch(() => undefined)
      muted = false
    },
  }
}
