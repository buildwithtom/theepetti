import { clamp, mix, type Point } from './box'
import type { Theme } from './themes'
import { halo } from './flame'

type Ctx = CanvasRenderingContext2D
export type Light = Point & { power: number; fire: Theme['fire'] }

// Reveal the actual wood grain near the flame. The falloff moves with the
// source, with a cool ambient level left in the dark for finding the drawer.
export function illuminate(
  g: Ctx,
  lamp: Light | undefined,
  night: number,
  focus: number,
  w: number,
  h: number,
) {
  const ambient = mix(0.67 * focus, 0.89, night)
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

function oval(g: Ctx, x: number, y: number, w: number, h: number, fill: string | CanvasGradient) {
  g.fillStyle = fill
  g.beginPath()
  g.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
  g.fill()
}
function enamel(g: Ctx, width: number, colors: string[]) {
  const gradient = g.createLinearGradient(-width, 0, width, 0)
  colors.forEach((c, i) => gradient.addColorStop(i / (colors.length - 1), c))
  return gradient
}

// The wick tip is the origin. Draw the brass saucer, irregular rolled wax,
// melted rim and curled cotton wick in the same coordinate system as the fire.
export function candle(
  g: Ctx,
  wick: Point,
  lamp: Light | undefined,
  night: number,
  heat: number,
  spent: boolean,
) {
  g.save()
  g.translate(wick.x, wick.y)
  const side = lamp ? clamp((lamp.x - wick.x) / 195, -1, 1) : 0
  const bright = lamp
    ? lamp.power * clamp(1 - Math.hypot(lamp.x - wick.x, lamp.y - wick.y) / 430)
    : 0
  oval(g, -side * 24, 316, 165, 43, '#0a03058c')
  oval(g, -side * 18, 311, 154, 38, '#090303bd')
  const brass = enamel(g, 154, [
    '#392114',
    '#b38038',
    '#583115',
    '#d69d4a',
    '#ffe3a2',
    '#965d22',
    '#45220d',
    '#db9d47',
    '#361e13',
  ])
  oval(g, 0, 299, 151, 46, brass)
  oval(g, 0, 291, 156, 44, '#321807')
  oval(g, 0, 289, 156, 43, brass)
  oval(g, 0, 289, 151, 39, '#5f3519')
  oval(g, 0, 292, 144, 34, brass)
  oval(g, 0, 292, 142, 32, '#341b0da6')
  oval(g, 0, 295, 96, 24, '#1c0907ab')
  const wax = enamel(g, 85, [
    '#815437',
    '#c39760',
    '#ecd099',
    '#f8e1ad',
    '#ffeec3',
    '#e4c293',
    '#ad794e',
    '#734327',
  ])
  g.fillStyle = wax
  g.beginPath()
  g.moveTo(-83, 49)
  g.bezierCurveTo(-86, 112, -81, 183, -84, 288)
  g.bezierCurveTo(-80, 318, 80, 318, 84, 288)
  g.lineTo(83, 49)
  g.closePath()
  g.fill()
  for (const [x, y, w] of [
    [-71, 122, 10],
    [-53, 91, 7],
    [-24, 165, 12],
    [-8, 104, 7],
    [35, 115, 9],
    [57, 187, 8],
    [73, 85, 5],
  ]) {
    g.beginPath()
    g.moveTo(x - w * 1.6, 54)
    g.bezierCurveTo(x + w * 0.3, 83, x - w * 1.45, y, x, y)
    g.bezierCurveTo(x + w * 1.4, y, x - w * 0.2, 71, x + w * 1.8, 55)
    g.fillStyle = wax
    g.fill()
    g.lineWidth = 2
    g.strokeStyle = '#6c310d35'
    g.stroke()
    oval(g, x - 2, y - 8, 2, 5, '#fff9d67a')
  }
  oval(g, 0, 51, 84, 23, '#e5c294')
  oval(g, 0, 49, 84, 22, '#fff1c7')
  oval(g, 0, 49, 63, 15, '#b98347')
  const pool = g.createRadialGradient(0, 47, 1, 0, 47, 61)
  pool.addColorStop(0, '#fff1bb')
  pool.addColorStop(1, '#dbad67')
  oval(g, 0, 50, 62, 14, pool)
  oval(g, 21, 56, 19, 1.8, '#fffcdc99')
  const shade = g.createLinearGradient(0, 35, 0, 310)
  shade.addColorStop(0, '#53280a00')
  shade.addColorStop(1, '#36190875')
  g.fillStyle = shade
  g.fillRect(-83, 62, 166, 227)
  g.save()
  g.globalCompositeOperation = 'source-atop'
  const dim = clamp(0.23 + 0.54 * night - 0.65 * bright)
  g.fillStyle = 'rgba(12,7,12,' + dim + ')'
  g.beginPath()
  g.moveTo(-83, 48)
  g.bezierCurveTo(-82, 18, 82, 18, 83, 48)
  g.lineTo(84, 288)
  g.bezierCurveTo(80, 317, -80, 317, -84, 288)
  g.fill()
  oval(g, 0, 297, 156, 47, 'rgba(8,5,10,' + dim * 0.68 + ')')
  g.restore()
  if (lamp) {
    g.save()
    g.globalCompositeOperation = 'lighter'
    g.globalAlpha = clamp(0.26 * bright + 0.48 * heat)
    halo(g, side * 55, 58, 174, lamp.fire.halo)
    g.restore()
  }
  g.beginPath()
  g.moveTo(0, 49)
  g.bezierCurveTo(4, 27, -11, 20, 0, 0)
  g.lineCap = 'round'
  g.lineWidth = 8
  g.strokeStyle = '#301c14'
  g.stroke()
  g.lineWidth = 3
  g.strokeStyle = spent ? '#71655b' : '#a08457'
  g.stroke()
  if (heat > 0) oval(g, 0, 0, 5, 7, 'rgba(255,95,29,' + heat + ')')
  g.restore()
}
