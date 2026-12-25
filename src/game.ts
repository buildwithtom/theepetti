export type Phase =
  'closed' | 'open' | 'ready' | 'striking' | 'burning' | 'lighting' | 'candle' | 'smoke' | 'empty'
export const burnTime = 12
export function validStrike(distance: number, milliseconds: number, width: number) {
  const fraction = distance / width
  return fraction > 0.15 && fraction / Math.max(40, milliseconds) > 0.00062
}
export class Game {
  phase: Phase = 'closed'
  used = new Set<number>()
  age = 0
  burn = 0
  candleMode = false
  wickSmoke = false
  get lit() {
    return this.phase === 'burning' || this.phase === 'lighting' || this.phase === 'candle'
  }
  lightWick() {
    if (this.candleMode && this.phase === 'burning') this.enter('lighting')
  }
  putOut() {
    if (!this.lit) return
    this.wickSmoke = this.phase === 'candle'
    this.enter('smoke')
  }
  setCandle(enabled: boolean) {
    if (!enabled && this.phase === 'candle') this.putOut()
    if (!enabled && this.phase === 'lighting') {
      this.enter('burning')
      this.age = this.burn * burnTime
    }
    this.candleMode = enabled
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
    if (this.phase === 'lighting' && this.age >= 0.45) this.enter('candle')
    if (this.phase === 'burning') {
      this.burn = Math.min(1, this.age / burnTime)
      if (this.burn === 1) this.putOut()
    }
    if (this.phase === 'smoke' && this.age > 1.85)
      this.enter(this.used.size === 9 ? 'empty' : 'open')
  }
  reset() {
    this.used.clear()
    this.wickSmoke = false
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
