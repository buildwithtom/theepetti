// Follow the resting acceleration slowly, then freeze it during a shake.
// Comparing consecutive samples alone misses smooth shakes on fast sensors.
type Axes = { x: number; y: number; z: number }
export class ShakeDetector {
  private rest?: Axes
  private impulse?: Axes
  private last = -Infinity
  private peak = -Infinity
  private cooldown = -Infinity
  sample(v: Axes, time: number) {
    if (!Number.isFinite(v.x + v.y + v.z + time)) return false
    const rest = this.rest
    const gap = time - this.last
    this.last = time
    if (
      !rest ||
      gap > 220 ||
      gap <= 0 ||
      time < this.cooldown ||
      (this.impulse && time - this.peak >= 300)
    ) {
      this.rest = { ...v }
      this.impulse = undefined
      return false
    }
    const x = v.x - rest.x,
      y = v.y - rest.y,
      z = v.z - rest.z
    const size = Math.hypot(x, y, z)
    const i = this.impulse
    if (i) {
      // The phone must swing past the resting point. A single bump just returns to it.
      if (i.x * x + i.y * y + i.z * z >= -Math.max(4, 0.45 * size)) return false
      this.cooldown = time + 425
      this.impulse = undefined
      return true
    }
    if (size >= 5.5) {
      this.impulse = { x: x / size, y: y / size, z: z / size }
      this.peak = time
    } else {
      const alpha = 1 - Math.exp(-gap / 135)
      rest.x += x * alpha
      rest.y += y * alpha
      rest.z += z * alpha
    }
    return false
  }
}
export function shakeOffset(t: number) {
  return t <= 0 || t >= 0.52 ? 0 : Math.sin(t * 38) * Math.exp(-6 * t) * 46
}
