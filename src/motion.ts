// Require a pair of opposite impulses. A single bump or picking up a phone
// shouldn't trigger the sound. Gravity is removed by differencing samples.
type Axes = { x: number; y: number; z: number }
export class ShakeDetector {
  private previous?: Axes
  private impulse?: Axes & { baseline: Axes }
  private last = -Infinity
  private peak = -Infinity
  private cooldown = -Infinity
  sample(v: Axes, time: number) {
    const prev = this.previous
    const gap = time - this.last
    this.previous = v
    this.last = time
    if (!prev || gap > 220 || gap <= 0 || time < this.cooldown) {
      this.impulse = undefined
      return false
    }
    const x = v.x - prev.x,
      y = v.y - prev.y,
      z = v.z - prev.z
    const size = Math.hypot(x, y, z)
    if (size < 5.5) return false
    const i = this.impulse
    // Require motion past the starting point, not just a return to rest.
    if (
      i &&
      time - this.peak < 300 &&
      i.x * x + i.y * y + i.z * z < -0.45 * size &&
      i.x * (v.x - i.baseline.x) + i.y * (v.y - i.baseline.y) + i.z * (v.z - i.baseline.z) < -3
    ) {
      this.cooldown = time + 425
      this.impulse = undefined
      return true
    }
    this.impulse = { x: x / size, y: y / size, z: z / size, baseline: prev }
    this.peak = time
    return false
  }
}
export function shakeOffset(t: number) {
  return t <= 0 || t >= 0.52 ? 0 : Math.sin(t * 38) * Math.exp(-6 * t) * 46
}
