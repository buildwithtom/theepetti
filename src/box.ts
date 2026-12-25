import { Matrix4, Vector3 } from 'three'
import { themes, type Theme, type ThemeId } from './themes'
import heavyURL from './assets/heavy.webp'
import minnalURL from './assets/minnal.webp'
import labelURL from './assets/label.webp'
import tableURL from './assets/walnut.webp'

function artwork(src: string) {
  const image = new Image()
  image.src = src
  return image
}
export const labels = {
  tiger: artwork(labelURL),
  heavy: artwork(heavyURL),
  minnal: artwork(minnalURL),
}
export const table = new Image()
table.src = tableURL
type Context = CanvasRenderingContext2D
export type Point = { x: number; y: number }
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(v, b))
export const ease = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v))

// Grain is baked once. Nothing on the cardboard shimmers when the tray moves.
function surface(striker?: Theme) {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 280
  const g = canvas.getContext('2d')!
  g.fillStyle = striker?.paper ?? '#c8a371'
  g.fillRect(0, 0, 1200, 280)
  if (striker) {
    g.fillStyle = striker.grit
    g.fillRect(20, 20, 1160, 240)
    g.save()
    g.clip(new Path2D('M20 20H1180V260H20Z'))
    g.strokeStyle = striker.ink
    if (striker.striker === 'tread') {
      // Paired grooves like the tread of a lorry tyre.
      g.lineWidth = 14
      g.beginPath()
      for (let x = -40; x < 1200; x += 58) {
        for (const side of [-1, 1]) {
          g.moveTo(x, 140 + side * 120)
          g.lineTo(x + 52, 140 + side * 43)
          g.lineTo(x + 52, 140 + side * 14)
        }
      }
      g.stroke()
    } else if (striker.striker === 'dots') {
      g.fillStyle = striker.ink
      g.beginPath()
      for (let i = 0; i < 8; i++)
        for (let x = 28 + (i % 2) * 17; x < 1180; x += 34) {
          g.moveTo(x + 9, 35 + i * 30)
          g.arc(x, 35 + i * 30, 9, 0, Math.PI * 2)
        }
      g.fill()
    } else {
      g.lineWidth = 2.5
      g.beginPath()
      for (let i = -240; i < 1400; i += 18) {
        g.moveTo(i, 20)
        g.lineTo(i + 160, 260)
        g.moveTo(i, 20)
        g.lineTo(i - 160, 260)
      }
      g.stroke()
    }
    g.restore()
  }
  const pixels = g.getImageData(0, 0, 1200, 280)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const n = (Math.random() - 0.5) * (striker ? 70 : 44)
    for (let j = i; j < i + 3; j++) pixels.data[j] += n
  }
  g.putImageData(pixels, 0, 0)
  const shade = g.createLinearGradient(0, 0, 0, 280)
  shade.addColorStop(0, '#32160922')
  shade.addColorStop(0.07, '#38100444')
  shade.addColorStop(1, '#260e0399')
  g.fillStyle = shade
  g.fillRect(0, 0, 1200, 280)
  return canvas
}
const cardboard = surface()

export function stick(
  g: Context,
  theme: Theme,
  x: number,
  y: number,
  angle: number,
  len: number,
  burn = 0,
  ember = 0,
) {
  g.save()
  g.translate(x, y)
  g.rotate(angle)
  g.scale(len / 510, (len / 510) * theme.thickness)
  // Shadow the silhouette once. Blurring every grain fleck individually
  // dominated the draw cost on mobile, especially with nine exposed heads.
  if (g.shadowBlur > 0) {
    g.fillStyle = '#30180b'
    g.beginPath()
    g.ellipse(1, 0, 22, 18, 0, 0, Math.PI * 2)
    g.rect(8, -10, 500, 20)
    g.fill()
    g.shadowBlur = 0
    g.shadowColor = 'transparent'
  }
  const edge = burn * 430
  const wood = g.createLinearGradient(0, -11, 0, 11)
  for (const [i, c] of theme.wood.entries()) wood.addColorStop(i / 4, c)
  g.fillStyle = wood
  g.fillRect(0, -11, 510, 22)
  for (let i = 0; i < 10; i++) {
    g.fillStyle = i % 2 ? '#7d421636' : '#fff3cc42'
    g.fillRect((i * 43) % 200, -10 + i * 2, 190 + i * 13, 0.95)
  }
  g.fillStyle = '#6c3a23'
  g.fillRect(507, -11, 3, 22)
  if (theme.striker !== 'mesh') {
    // A pair of dipped bands near the grip.
    g.fillStyle = theme.head[2]
    g.fillRect(447, -11, 8, 22)
    g.fillRect(462, -11, 16, 22)
    g.fillStyle = theme.head[1]
    g.fillRect(462, -9, 16, 9)
  }
  if (burn > 0) {
    const char = g.createLinearGradient(edge - 20, 0, edge + 28, 0)
    char.addColorStop(0, '#211c19')
    char.addColorStop(0.48, '#3c2c26')
    char.addColorStop(0.65, '#85411c')
    char.addColorStop(1, '#9c481400')
    g.fillStyle = char
    g.fillRect(0, -11, edge + 28, 22)
    for (let i = 0; i < edge - 6; i += 6) {
      g.fillStyle = i % 4 ? '#9b8b7844' : '#0007'
      g.fillRect(i, -10 + ((i * 13) % 17), 5, 3)
    }
  }
  g.save()
  // A broad shaft still needs distinct, individually selectable heads in the tray.
  if (theme.thickness > 1) g.scale(1.1, 1 / theme.thickness)
  const head = g.createRadialGradient(-8, -8, 1, 0, 0, 26)
  head.addColorStop(0, burn ? '#73645a' : theme.head[0])
  head.addColorStop(0.42, burn ? '#372f2a' : theme.head[1])
  head.addColorStop(0.82, burn ? '#1a1411' : theme.head[2])
  head.addColorStop(1, '#320f07')
  g.fillStyle = head
  g.beginPath()
  g.moveTo(29, -10)
  g.bezierCurveTo(7, -28, -23, -26, -23, 0)
  g.bezierCurveTo(-23, 25, 9, 26, 29, 10)
  g.fill()
  for (let i = 1; i < 65; i++) {
    const r = 17 * Math.sqrt(i / 65)
    g.fillStyle = i % 3 ? '#250b0844' : '#ffedc93a'
    g.fillRect(r * Math.cos(i * 5), r * Math.sin(i * 5), 1.8, 1.8)
  }
  g.restore()
  if (ember) {
    g.globalAlpha = clamp(ember)
    g.fillStyle = theme.fire.ember
    g.shadowColor = theme.fire.halo
    g.shadowBlur = 15
    g.beginPath()
    g.ellipse(edge, 0, 5, 11, 0, 0, Math.PI * 2)
    g.fill()
  }
  g.restore()
}

// Reuse the same unburned sprite for every slot. The jitter and tilt
// still belong to each match, and selection uses the live projection.
function makeSprite(theme: Theme) {
  const matchSprite = document.createElement('canvas')
  matchSprite.width = 1136
  matchSprite.height = 152
  const c = matchSprite.getContext('2d')!
  c.scale(2, 2)
  c.shadowColor = '#180900ee'
  c.shadowBlur = 16
  c.shadowOffsetY = 10
  stick(c, theme, 37, 36, 0, 503)
  return matchSprite
}

// A soft contact shadow in local table coordinates travels with the drawer.
const shadow = document.createElement('canvas')
shadow.width = 880
shadow.height = 680
{
  const c = shadow.getContext('2d')!
  c.fillStyle = '#100500'
  c.shadowColor = '#090300de'
  for (const [offset, blur] of [
    [30, 48],
    [10, 20],
    [2, 6],
  ]) {
    c.shadowOffsetX = offset
    c.shadowOffsetY = offset
    c.shadowBlur = blur
    c.fillRect(140, 140, 600, 400)
  }
}

export class Box {
  private materials = new Map<
    ThemeId,
    { sandpaper: HTMLCanvasElement; matchSprite: HTMLCanvasElement }
  >()
  private material(id: ThemeId) {
    const found = this.materials.get(id)
    if (found) return found
    const pair = { sandpaper: surface(themes[id]), matchSprite: makeSprite(themes[id]) }
    this.materials.set(id, pair)
    return pair
  }
  private matrix = new Matrix4()
  private inverse = new Matrix4()
  private local = (x: number, y: number, z: number) =>
    new Vector3(x, y, z).applyMatrix4(this.matrix)
  select(x: number, y: number, used: Set<number>) {
    const p = new Vector3(x, y, 0)
    const back = p.clone().applyMatrix4(this.inverse)
    const ray = p.setZ(1).applyMatrix4(this.inverse).sub(back)
    const z = back.z + (ray.z * (88 - back.y)) / ray.y
    let closest = Infinity,
      index = -1
    for (let i = 0; i < 9; i++)
      if (!used.has(i) && Math.abs(z - (i - 4) * 40) < closest) {
        closest = Math.abs(z - (i - 4) * 40)
        index = i
      }
    return index
  }
  draw(
    g: Context,
    id: ThemeId,
    opening: number,
    ready: number,
    lit: number,
    used: Set<number>,
    shake = 0,
  ) {
    const { width, height, depth } = themes[id]
    const { sandpaper, matchSprite } = this.material(id)
    const scale =
      (1 - 0.24 * opening - 0.12 * ready - 0.32 * lit) / mix(1, Math.max(1, width), opening)
    const pitch = 0.55 + 0.15 * ready
    const drawer = 16 + opening * 356
    const yaw = 0.31 - 0.255 * ready + 0.28 * lit
    // Orthographic projection. Local +Y is height and +Z faces the striker.
    this.matrix
      .makeTranslation(
        drawer * scale * width * 0.48 - 280 * lit + shake,
        36 - ready * 148 - lit * 60 - opening * 37,
        0,
      )
      .scale(new Vector3(scale, -scale, scale))
      .multiply(new Matrix4().makeRotationX(Math.acos(pitch)))
      .multiply(new Matrix4().makeRotationY(yaw + shake * 0.002))
      .scale(new Vector3(width, height, depth))
    this.inverse.copy(this.matrix).invert()
    const plane = (
      x: number,
      y: number,
      z: number,
      a: 'x' | 'z',
      b: 'z' | 'down',
      paint: () => void,
    ) => {
      const o = this.local(x, y, z)
      const u = this.local(x + Number(a === 'x'), y, z + Number(a === 'z')).sub(o)
      const v = this.local(x, y - Number(b === 'down'), z + Number(b === 'z')).sub(o)
      g.save()
      g.transform(u.x, u.y, v.x, v.y, o.x, o.y)
      paint()
      g.restore()
    }
    const top = (x: number, y: number, z: number, paint: () => void) =>
      plane(x, y, z, 'x', 'z', paint)
    const front = (x: number, y: number, z: number, paint: () => void) =>
      plane(x, y, z, 'x', 'down', paint)
    const end = (x: number, y: number, z: number, paint: () => void) =>
      plane(x, y, z, 'z', 'down', paint)
    const left = -300 - drawer
    top(left, 0, -200, () => {
      g.drawImage(shadow, -140, -140, 880 + drawer, 680)
    })
    end(-300, 140, -200, () => {
      g.fillStyle = '#3a2111'
      g.fillRect(0, 0, 400, 140)
    })
    // Tray floor, rear wall and individual matches
    top(left, 70, -191, () => {
      g.fillStyle = '#755133'
      g.fillRect(0, 0, 550, 382)
      g.fillStyle = '#3a210ebb'
      g.fillRect(0, 0, 550, 11)
    })
    front(left, 130, -182, () => {
      g.fillStyle = '#936437'
      g.fillRect(0, 0, 550, 63)
    })
    top(left, 130, -192, () => {
      g.fillStyle = '#ebc893'
      g.fillRect(0, 0, 550, 12)
    })
    top(left, 88, 0, () => {
      g.save()
      g.beginPath()
      g.rect(0, -181, drawer + 2, 362)
      g.clip()
      for (let i = 0; i < 9; i++)
        if (!used.has(i)) {
          g.save()
          g.translate(
            50 + Math.sin(i * 7) * 9 - shake * (0.25 + 0.28 * Math.sin(i * 3)),
            (i - 4) * 40,
          )
          g.rotate(0.018 * Math.cos(i * 5))
          g.drawImage(matchSprite, -37, -36, 568, 76)
          g.restore()
        }
      const inner = g.createLinearGradient(drawer - 125, 0, drawer, 0)
      inner.addColorStop(0, '#17060000')
      inner.addColorStop(0.72, '#17060070')
      inner.addColorStop(1, '#130700ee')
      g.fillStyle = inner
      g.fillRect(0, -190, drawer, 380)
      g.restore()
    })
    end(left, 130, -192, () => {
      g.drawImage(cardboard, 0, 0, 384, 122)
    })
    top(left, 130, -192, () => {
      g.fillStyle = '#dbbb86'
      g.fillRect(0, 0, 10, 384)
      g.fillRect(0, 374, drawer, 10)
    })
    front(left, 130, 192, () => {
      g.drawImage(cardboard, 0, 0, drawer + 2, 122)
    })
    front(-300, 140, 200, () => {
      g.drawImage(sandpaper, 0, 0, 600, 140)
      g.fillStyle = '#240c04bb'
      g.fillRect(0, 136, 600, 4)
      g.fillStyle = '#ffdf9f'
      g.fillRect(0, 0, 600, 3)
      if (ready > 0.7 && lit < 0.1) {
        g.strokeStyle = '#fff0c6'
        g.shadowColor = '#000'
        g.shadowBlur = 3
        g.lineWidth = 3
        g.beginPath()
        g.moveTo(155, 69)
        g.quadraticCurveTo(283, 60, 449, 69)
        g.moveTo(431, 51)
        g.quadraticCurveTo(439, 62, 450, 69)
        g.quadraticCurveTo(438, 77, 431, 87)
        g.stroke()
      }
    })
    top(-300, 140, -200, () => {
      g.beginPath()
      g.roundRect(0, 0, 600, 401, 5)
      g.clip()
      g.drawImage(labels[id], 0, 0, 600, 401)
      const light = g.createLinearGradient(10, 0, 520, 400)
      light.addColorStop(0, '#ffe4a018')
      light.addColorStop(0.45, '#9b480000')
      light.addColorStop(1, '#60260025')
      g.fillStyle = light
      g.fillRect(0, 0, 600, 401)
    })
    return {
      start: this.local(-202, 70, 202),
      end: this.local(215, 70, 202),
      pick: this.local(left + 50, 95, 0),
    }
  }
}
