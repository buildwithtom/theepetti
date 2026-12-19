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
  if (ctx.state === 'suspended') void ctx.resume()
}
export function toggleSound() {
  wake()
  muted = !muted
  if (ctx) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.015)
}
export function noise(duration: number, freq: number, volume: number, delay = 0) {
  if (!ctx || muted) return
  const start = ctx.currentTime + delay
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate)
  const wave = buffer.getChannelData(0)
  for (let i = 0; i < wave.length; i++)
    wave[i] = (Math.random() * 2 - 1) * (0.78 + 0.22 * Math.sin(i * 0.017))
  const src = ctx.createBufferSource(),
    gain = ctx.createGain(),
    filter = ctx.createBiquadFilter()
  src.buffer = buffer
  filter.type = 'bandpass'
  filter.frequency.value = freq
  filter.Q.value = 1.4
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(volume, start + duration * 0.09)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  src.connect(filter)
  filter.connect(gain)
  gain.connect(master)
  src.start(start)
}
export function slide() {
  noise(0.43, 1250, 0.3)
  noise(0.18, 550, 0.55, 0.26)
  noise(0.05, 2400, 0.2, 0.28)
}
export function strike() {
  noise(0.24, 4900, 0.5)
  noise(0.46, 590, 0.7, 0.04)
  noise(0.76, 2000, 0.19, 0.07)
}
let stream: MediaStream | undefined, meter: AnalyserNode | undefined
let data = new Uint8Array(1024),
  generation = 0,
  lastLevel = 0,
  baseline = 0.012
export const listening = () => !!stream
export function stopMic() {
  generation++
  stream?.getTracks().forEach((track) => track.stop())
  stream = undefined
  meter = undefined
  lastLevel = 0
}
export async function startMic(onEnd: () => void) {
  wake()
  if (!ctx || !navigator.mediaDevices?.getUserMedia) throw Error('unavailable')
  const id = ++generation
  const input = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false },
  })
  if (id !== generation) {
    input.getTracks().forEach((track) => track.stop())
    return
  }
  stream = input
  stream.getAudioTracks()[0].onended = onEnd
  meter = ctx.createAnalyser()
  meter.fftSize = 1024
  ctx.createMediaStreamSource(input).connect(meter)
}
export function blowing(dt: number, lit: boolean) {
  if (!meter) return false
  meter.getByteTimeDomainData(data)
  let level = 0
  for (const sample of data) level += ((sample - 128) / 128) ** 2
  level = Math.sqrt(level / data.length)
  if (!lit) {
    baseline += 0.035 * (level - baseline)
    lastLevel = 0
    return false
  }
  lastLevel =
    level > Math.max(0.072, baseline * 3.4) ? lastLevel + dt : Math.max(0, lastLevel - dt * 2)
  return lastLevel > 0.14
}
