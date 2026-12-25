import { clamp, type Point } from './box'
import type { Theme } from './themes'
import { halo } from './flame'

type Ctx = CanvasRenderingContext2D
export type Light = Point & { power: number; fire: Theme['fire'] }

// Reveal the actual wood grain near the flame. The light follows the match.
export function illuminate(g: Ctx, lamp: Light | undefined, focus: number, w: number, h: number) {
  const ambient = 0.67 * focus
  if (ambient < 0.001 && !lamp) return
  g.save()
  if (lamp) {
    const { x, y, power, fire } = lamp
    const gradient = g.createRadialGradient(x, y, 0, x, y, 760)
    for (const d of [0, 0.24, 0.55, 1]) {
      const incident = (power * Math.max(0, 1 - d * d * 2)) / (1 + 5 * d * d)
      gradient.addColorStop(d, 'rgba(4,4,10,' + clamp(ambient * (1 - 0.86 * incident)) + ')')
    }
    g.fillStyle = gradient
    g.fillRect(-w, -h, 2 * w, 2 * h)
    g.globalCompositeOperation = 'lighter'
    g.globalAlpha = clamp(power)
    halo(g, x, y, 605, 'rgba(' + fire.room + ',.235)')
  } else {
    g.fillStyle = 'rgba(4,4,10,' + ambient + ')'
    g.fillRect(-w, -h, 2 * w, 2 * h)
  }
  g.restore()
}

export function castShadow(
  g: Ctx,
  lamp: Light,
  base: Point,
  length: number,
  angle: number,
  thickness: number,
) {
  const dx = base.x - lamp.x,
    dy = base.y - lamp.y
  const falloff = clamp(1 - Math.hypot(dx, dy) / 820)
  if (!falloff) return
  g.save()
  g.globalAlpha = clamp(falloff * lamp.power * 0.8)
  g.lineCap = 'round'
  g.strokeStyle = '#090304'
  g.lineWidth = thickness
  g.beginPath()
  const extension = thickness > 30 ? 0.48 : 0.09
  g.moveTo(base.x + dx * extension, base.y + dy * extension)
  g.lineTo(
    base.x + dx * extension + Math.cos(angle) * length,
    base.y + dy * extension + Math.sin(angle) * length,
  )
  g.stroke()
  g.restore()
}
