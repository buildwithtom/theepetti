export type Phase = 'closed' | 'open' | 'ready' | 'striking' | 'burning' | 'smoke' | 'empty'
export const burnTime = 12
const warningStart = burnTime - 1
const pulseGap = 0.24
export function validStrike(distance: number, milliseconds: number, width: number) {
  const fraction = distance / width
  return fraction > 0.15 && fraction / Math.max(40, milliseconds) > 0.00062
}
export class Game {
  phase: Phase = 'closed'
  used = new Set<number>()
  age = 0
  burn = 0
  get lit() {
    return this.phase === 'burning'
  }
  // Use the burn clock so a paused tab or an extinguished match can't leave a timer behind.
  get burnoutPulse() {
    if (!this.lit || this.age < warningStart) return 0
    return this.age < warningStart + pulseGap ? 1 : 2
  }
  get flameScale() {
    const pulse = this.burnoutPulse
    if (!pulse) return 1
    const elapsed = this.age - warningStart - (pulse - 1) * pulseGap
    if (elapsed >= 0.2) return 1
    return 1 - 0.34 * Math.sin((Math.PI * elapsed) / 0.2) ** 2
  }
  putOut() {
    if (this.lit) this.enter('smoke')
  }
  enter(next: Phase) {
    this.phase = next
    this.age = 0
  }
  pick(index: number) {
    if (
      this.phase !== 'open' ||
      !Number.isInteger(index) ||
      index < 0 ||
      index > 8 ||
      this.used.has(index)
    )
      return
    this.used.add(index)
    this.burn = 0
    this.enter('ready')
  }
  advance(dt: number) {
    this.age += dt
    if (this.phase === 'striking' && this.age > 0.21) this.enter('burning')
    if (this.phase === 'burning') {
      this.burn = Math.min(1, this.age / burnTime)
      if (this.burn === 1) this.putOut()
    }
    if (this.phase === 'smoke' && this.age > 1.85)
      this.enter(this.used.size === 9 ? 'empty' : 'open')
  }
  reset() {
    this.used.clear()
    this.burn = 0
    this.enter('closed')
  }
}
// Constant-time ease-out in seconds, even after a partial finger drag.
// Integrate the cube root so the drawer reaches its endpoint exactly.
export function settle(value: number, target: number, dt: number) {
  const distance = target - value
  const left = Math.max(0, Math.cbrt(Math.abs(distance)) - dt / 0.255)
  return target - Math.sign(distance) * left ** 3
}
