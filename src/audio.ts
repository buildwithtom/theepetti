import { Microphone } from './mic'
// Short envelopes over filtered noise stand in for paper, grit, flame and air.
let ctx: AudioContext | undefined, master: GainNode
export let muted = false
export function wake() {
  if (!window.AudioContext) return
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.connect(ctx.destination)
  }
  if (ctx.state !== 'running') void ctx.resume().catch(() => {})
}
export function toggleSound() {
  wake()
  muted = !muted
  if (ctx) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.015)
}
// Reuse a random section of the same noise buffer instead of synthesising
// thousands of samples on each pointer release.
let bed: AudioBuffer | undefined
export function noise(duration: number, freq: number, volume: number, delay = 0) {
  if (!ctx || muted) return
  const start = ctx.currentTime + delay
  if (!bed) {
    bed = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const wave = bed.getChannelData(0)
    for (let i = 0; i < wave.length; i++) wave[i] = Math.random() * 2 - 1
  }
  const src = ctx.createBufferSource(),
    gain = ctx.createGain(),
    filter = ctx.createBiquadFilter()
  src.buffer = bed
  filter.type = 'bandpass'
  filter.frequency.value = freq
  filter.Q.value = 1.4
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(volume, start + duration * 0.09)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  src.connect(filter)
  filter.connect(gain)
  gain.connect(master)
  src.start(start, Math.random() * (bed.duration - duration), duration)
}
export function slide() {
  noise(0.43, 1250, 0.3)
  noise(0.18, 550, 0.55, 0.26)
  noise(0.05, 2400, 0.2, 0.28)
}

let mic: Microphone | undefined
let generation = 0
let lit = false
export const listening = () => !!mic
export const breath = () => mic?.breath
export function setFlame(active: boolean) {
  lit = active
  if (ctx) mic?.breath.arm(active ? ctx.currentTime + (muted ? 0.045 : 0.19) : Infinity)
}
export function strike() {
  setFlame(true)
  // Keep the speaker's strike out of the detection window.
  if (mic) {
    noise(0.08, 4900, 0.18)
    noise(0.11, 590, 0.22, 0.016)
  } else {
    noise(0.24, 4900, 0.5)
    noise(0.46, 590, 0.7, 0.04)
    noise(0.76, 2000, 0.19, 0.07)
  }
}
export function stopMic() {
  generation++
  mic?.stop()
  mic = undefined
}
export async function startMic(onEnd: () => void) {
  wake()
  if (!ctx || !navigator.mediaDevices?.getUserMedia) throw Error('unavailable')
  const id = ++generation
  const input = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: false,
      autoGainControl: false,
      channelCount: 1,
    },
  })
  const release = () => input.getTracks().forEach((t) => t.stop())
  if (id !== generation) {
    release()
    return
  }
  try {
    if (ctx.state !== 'running') await ctx.resume()
    if (id !== generation) {
      release()
      return
    }
    const next = new Microphone(ctx, input, onEnd)
    mic = next
    await next.connect()
    if (id === generation) next.breath.arm(lit ? ctx.currentTime : Infinity)
  } catch (err) {
    release()
    if (id === generation) {
      stopMic()
      throw err
    }
  }
}

// Impacts arrive in clusters as loose sticks hit opposite ends of the tray.
export function rattle(count: number) {
  if (!count || muted) return
  for (const delay of [0, 0.085, 0.168, 0.256]) {
    const power = 0.56 * Math.exp(-delay * 4)
    noise(0.047, 650, power, delay)
    for (let i = 0; i < count; i++) {
      noise(
        0.014 + Math.random() * 0.022,
        1500 + Math.random() * 3400,
        power * 0.46,
        delay + Math.random() * 0.045,
      )
    }
  }
}
