// A short trail of air parcels. Each keeps the momentum it had on release,
// so changing the wind bends the plume instead of moving it as a rigid shape.
export class Plume {
  readonly points: { x: number; y: number; vx: number; age: number }[] = []
  private carry = 0
  reset() {
    this.points.length = 0
    this.carry = 0
  }
  step(dt: number, age: number, wind: number, gust: number) {
    this.carry += dt
    while (this.carry >= 1 / 60 && age < 1.05) {
      this.points.push({ x: 0, y: 0, vx: wind * 80 + gust * 330, age: 0 })
      this.carry -= 1 / 60
    }
    for (const p of this.points) {
      p.age += dt
      const target =
        wind * 100 +
        gust * 340 +
        Math.sin(p.y * 0.045 + age * 6) * 49 +
        Math.cos(age * 9 + p.y * 0.022) * 23
      p.vx += (target - p.vx) * (1 - Math.exp(-dt * 5))
      p.x += dt * p.vx
      p.y -= dt * (156 + 66 * p.age)
    }
  }
}
