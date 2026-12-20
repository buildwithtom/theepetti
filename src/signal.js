// Shared by the worklet and the analyser fallback. Keep this module standalone
// so Vite can embed its source in the single-file release.
export function measure(samples, rate) {
  let sum = 0,
    energy = 0,
    peak = 0
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i]
    sum += s
    energy += s * s
    peak = Math.max(peak, Math.abs(s))
  }
  const mean = sum / samples.length
  const rms = Math.sqrt(Math.max(0, energy / samples.length - mean * mean))
  const crest = peak / Math.max(rms, 1e-6)
  // Voiced sound repeats strongly over a pitch period. Turbulent air usually
  // doesn't. Subsample the correlation search to keep the audio thread light.
  let periodic = false
  if (rms > 0.002 && crest < 10) {
    const hop = Math.max(1, Math.round(rate / 6000))
    const stop = Math.min(samples.length * 0.55, rate / 78)
    let trough = false
    for (let lag = Math.round(rate / 560); lag < stop; lag += hop) {
      let dot = 0,
        xx = 0,
        yy = 0
      for (let i = lag; i < samples.length; i += hop) {
        const a = samples[i] - mean,
          b = samples[i - lag] - mean
        dot += a * b
        xx += a * a
        yy += b * b
      }
      // Slow pressure changes from a puff correlate at short delays too.
      // Require a trough before calling a later peak a repeating tone.
      if (dot < 0 || dot * dot < 0.25 * xx * yy) trough = true
      if (trough && dot > 0 && dot * dot > 0.79 * 0.79 * xx * yy) {
        periodic = true
        break
      }
    }
  }
  return { rms, crest, periodic }
}

if (typeof registerProcessor === 'function') {
  class AirMeter extends AudioWorkletProcessor {
    constructor() {
      super()
      this.frame = new Float32Array(Math.round(sampleRate * 0.024))
      this.offset = 0
      this.running = true
      this.port.onmessage = () => {
        this.running = false
      }
    }
    process(inputs) {
      if (!this.running) return false
      const samples = inputs[0]?.[0]
      if (!samples) return true
      for (let i = 0; i < samples.length; i++) {
        this.frame[this.offset++] = samples[i]
        if (this.offset === this.frame.length) {
          this.port.postMessage({
            ...measure(this.frame, sampleRate),
            time: currentTime + (i + 1) / sampleRate,
            dt: this.frame.length / sampleRate,
          })
          this.offset = 0
        }
      }
      return true
    }
  }
  registerProcessor('theepetti-air', AirMeter)
}
