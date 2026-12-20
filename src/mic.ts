import { Breath, type WindowReading } from './breath'
import { measure } from './signal.js'
import worklet from './signal.js?raw'

const modules = new WeakMap<AudioContext, Promise<void>>()
function loadMeter(ctx: AudioContext) {
  let pending = modules.get(ctx)
  if (!pending) {
    const url = URL.createObjectURL(new Blob([worklet], { type: 'text/javascript' }))
    pending = ctx.audioWorklet.addModule(url).finally(() => URL.revokeObjectURL(url))
    modules.set(ctx, pending)
  }
  return pending
}

export class Microphone {
  readonly breath = new Breath()
  private timer?: number
  private processor?: AudioWorkletNode
  private source: MediaStreamAudioSourceNode
  private silent: GainNode
  private ctx: AudioContext
  private input: MediaStream
  private closed = false
  constructor(ctx: AudioContext, input: MediaStream, onEnd: () => void) {
    this.ctx = ctx
    this.input = input
    this.source = ctx.createMediaStreamSource(input)
    this.silent = ctx.createGain()
    this.silent.gain.value = 0
    this.silent.connect(ctx.destination)
    const track = input.getAudioTracks()[0]
    track.onended = onEnd
    track.onunmute = () => {
      if (!this.closed) void ctx.resume().catch(() => {})
    }
  }
  async connect() {
    try {
      if (!this.ctx.audioWorklet) throw Error('No worklet')
      await loadMeter(this.ctx)
      if (this.closed) return
      const node = new AudioWorkletNode(this.ctx, 'theepetti-air', {
        channelCount: 1,
        channelCountMode: 'explicit',
      })
      this.processor = node
      node.port.onmessage = ({ data }: MessageEvent<WindowReading>) => {
        if (this.processor !== node || this.closed) return
        if (this.timer !== undefined) {
          window.clearTimeout(this.timer)
          this.timer = undefined
        }
        this.breath.read(data)
      }
      node.onprocessorerror = () => this.fallback()
      // Some mobile browsers create the node but never start delivering data.
      this.timer = window.setTimeout(() => this.fallback(), 750)
      this.source.connect(node).connect(this.silent)
    } catch {
      this.fallback()
    }
  }
  private disconnect() {
    this.source.disconnect()
    if (this.processor) {
      this.processor.onprocessorerror = null
      this.processor.port.postMessage('stop')
      this.processor.port.close()
      this.processor.disconnect()
      this.processor = undefined
    }
    window.clearInterval(this.timer)
  }
  private fallback() {
    if (this.closed) return
    this.disconnect()
    const ctx = this.ctx
    const meter = ctx.createAnalyser()
    meter.fftSize = 2 ** Math.ceil(Math.log2(ctx.sampleRate * 0.024))
    const data = new Float32Array(meter.fftSize)
    const frame = data.subarray(-Math.round(ctx.sampleRate * 0.024))
    this.source.connect(meter).connect(this.silent)
    let last = ctx.currentTime
    this.timer = window.setInterval(() => {
      const time = ctx.currentTime,
        dt = time - last
      if (dt < 0.012) return
      last = time
      meter.getFloatTimeDomainData(data)
      this.breath.read({ ...measure(frame, ctx.sampleRate), time, dt: Math.min(0.024, dt) })
    }, 20)
  }
  stop() {
    this.closed = true
    this.disconnect()
    this.silent.disconnect()
    for (const track of this.input.getTracks()) {
      track.onended = null
      track.onunmute = null
      track.stop()
    }
  }
}
