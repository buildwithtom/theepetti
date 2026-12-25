import type { Reading } from './signal.js'

export type WindowReading = Reading & { time: number; dt: number }

// All times are audio-clock seconds. Short gaps in a puff should not reset it,
// and a single frame after a long stall must never count as a long puff.
export class Breath {
  private floor = 0.002
  private warmup = 0
  private evidence = 0
  private last = -1
  private armedAt = Infinity
  airflow = 0
  strength = 0
  blown = false

  arm(time: number) {
    this.armedAt = time
    this.evidence = this.strength = this.airflow = 0
    this.blown = false
  }

  read({ rms, crest, periodic, time, dt }: WindowReading) {
    if (time <= this.last || dt <= 0 || !Number.isFinite(rms)) return
    if (time - this.last > 0.09) this.evidence = this.strength = this.airflow = 0
    this.last = time
    dt = Math.min(dt, 0.032)
    // Skip digital silence at stream startup. Learn the room on fresh samples,
    // and limit how much a loud slide or tap can raise the floor afterwards.
    if (this.warmup < 0.096) {
      if (rms > 1e-6) this.floor = this.warmup === 0 ? rms : Math.min(this.floor, rms)
      this.warmup += dt
      return
    }
    const lit = Number.isFinite(this.armedAt)
    const threshold = Math.max(0.0055, this.floor * 2.1 + 0.001)
    const ratio = rms / threshold
    const candidate = ratio >= 1 && !periodic && crest < 9
    if ((!lit || !candidate) && !periodic && crest < 9) {
      const target = Math.min(rms, Math.max(0.004, this.floor * 2))
      const tau = target < this.floor ? 0.13 : lit ? 1.5 : 0.5
      this.floor += (target - this.floor) * (1 - Math.exp(-dt / tau))
    }
    const puff = periodic || crest >= 9 ? 0 : Math.max(0, Math.min(1, (ratio - 0.58) / 1.6))
    // A second puff can still move the smoke after the flame goes out.
    this.airflow = puff
    if (!lit || time - dt < this.armedAt || this.blown) return
    this.strength +=
      (puff - this.strength) * (1 - Math.exp(-dt / (puff > this.strength ? 0.032 : 0.11)))
    this.evidence = candidate
      ? this.evidence + dt * Math.min(1.55, ratio)
      : Math.max(0, this.evidence - dt * 1.45)
    if (this.evidence >= 0.105) this.blown = true
  }
}
