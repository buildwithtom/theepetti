import type { Plume } from './plume'
import type { Theme } from './themes'
import { clamp, ease } from './box'
type Ctx = CanvasRenderingContext2D
const fragment = `
precision highp float;
uniform float t,wind;
uniform vec3 edge,body;
varying vec2 uv;
float hash(vec2 p){return fract(sin(dot(p,vec2(35.1,92.7)))*1327.324);}
float noise(vec2 p){
 vec2 a=floor(p),b=fract(p); b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
}
void main(){
 vec2 p=vec2(uv.x-.5,uv.y-.12);
 float h=max(p.y,0.);
 float n=noise(vec2(p.x*4.,p.y*4.-t*3.7))-.5;
 float f=noise(vec2(p.x*8.,p.y*7.-t*6.))-.5;
 p.x-=h*(wind*.32+sin(h*7.-t*5.)*.06+n*.28+f*.08);
 p.y+=h*(n*.23+f*.12);
 float w=.169*(1.-smoothstep(.04,.78,p.y))*smoothstep(-.1,.098,p.y);
 float d=w-abs(p.x)+n*.021;
 float mask=smoothstep(-.065,.05,p.y)*(1.-smoothstep(.57,.82,p.y));
 float glow=exp(-abs(d)*18.)*.46;
 float alpha=clamp(smoothstep(-.01,.014,d)+glow,0.,1.)*mask;
 vec3 rgb=mix(edge,body,smoothstep(-.03,.034,d));
 rgb=mix(rgb,vec3(1.,.99,.83),smoothstep(.014,.075,d));
 rgb=mix(rgb,vec3(.36,.42,1.),1.-smoothstep(-.024,.095,p.y));
 gl_FragColor=vec4(rgb,alpha);
}`

function shader() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 320
  const gl = canvas.getContext('webgl', { premultipliedAlpha: false, alpha: true })
  if (!gl) return
  const program = gl.createProgram()!
  function attach(kind: number, source: string) {
    const s = gl!.createShader(kind)!
    gl!.shaderSource(s, source)
    gl!.compileShader(s)
    gl!.attachShader(program, s)
  }
  attach(
    gl.VERTEX_SHADER,
    'attribute vec2 p; varying vec2 uv; void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}',
  )
  attach(gl.FRAGMENT_SHADER, fragment)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const pos = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(pos)
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0)
  const time = gl.getUniformLocation(program, 't'),
    wind = gl.getUniformLocation(program, 'wind'),
    edge = gl.getUniformLocation(program, 'edge'),
    body = gl.getUniformLocation(program, 'body')
  return (t: number, w: number, fire: Theme['fire']) => {
    if (gl.isContextLost()) return
    gl.uniform1f(time, t)
    gl.uniform1f(wind, w)
    gl.uniform3f(edge, fire.edge[0], fire.edge[1], fire.edge[2])
    gl.uniform3f(body, fire.body[0], fire.body[1], fire.body[2])
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    return canvas
  }
}
let drawGL: ReturnType<typeof shader> | null
export function halo(g: Ctx, x: number, y: number, r: number, colour: string) {
  const gradient = g.createRadialGradient(x, y, 0, x, y, r)
  gradient.addColorStop(0, colour)
  gradient.addColorStop(1, 'transparent')
  g.fillStyle = gradient
  g.fillRect(x - r, y - r, 2 * r, 2 * r)
}
function layerColor(rgb: readonly number[], k: number, alpha: number) {
  const channel = (c: number) => Math.round(255 * (c + (1 - c) * k))
  return `rgba(${channel(rgb[0])},${channel(rgb[1])},${channel(rgb[2])},${alpha})`
}
export function flame(
  g: Ctx,
  fire: Theme['fire'],
  x: number,
  y: number,
  t: number,
  wind: number,
  last: boolean,
  puff = 0,
  scale = 1,
) {
  if (drawGL === undefined) drawGL = shader() ?? null
  const s =
    (1 + 0.045 * Math.sin(t * 28) + 0.03 * Math.sin(t * 13) + 0.6 * Math.exp(-7 * t)) *
    (last ? 1.18 : 1) *
    scale
  g.save()
  g.translate(x, y)
  g.scale(fire.width * s * (1 - 0.22 * puff), fire.height * s * (1 - 0.56 * puff))
  wind = clamp(wind + puff * (0.92 + 0.16 * Math.sin(t * 32)), -1, 1)
  g.globalCompositeOperation = 'lighter'
  halo(g, 0, -46, 365, fire.halo + '36')
  halo(g, 0, -56, 141, fire.halo + '55')
  const frame = drawGL?.(t, wind, fire)
  if (frame) g.drawImage(frame, -149, -264, 298, 300)
  else {
    // Build a continuous column of warm air with overlapping translucent contours.
    // Higher samples lag behind the base to make gusts travel upwards.
    const height = 185 + Math.sin(t * 11) * 14 + Math.cos(t * 17) * 11
    const drift = (u: number) =>
      u * (58 * wind + 19 * Math.sin(8 * u - 7 * t) + 7 * Math.cos(17 * u - 11 * t))
    g.globalCompositeOperation = 'source-over'
    for (let layer = 0; layer < 32; layer++) {
      const k = layer / 32
      const length = height * (1 - 0.69 * k)
      const ramp = g.createLinearGradient(0, 15, 0, -length)
      ramp.addColorStop(0, 'rgba(82,104,235,.06)')
      ramp.addColorStop(0.23, layerColor(fire.body, k, 0.19))
      ramp.addColorStop(0.78, layerColor(fire.edge, k, 0.11))
      ramp.addColorStop(1, fire.halo + '00')
      g.fillStyle = ramp
      g.beginPath()
      for (let j = 0; j <= 64; j++) {
        const u = 1 - Math.abs(j - 32) / 32
        const r = (46 - 28 * k) * Math.pow(Math.sin(Math.PI * u), 0.57) * (1 - u * 0.78)
        const dx =
          drift((u * length) / height) +
          r * (j < 32 ? -1 : 1) * (1 + 0.05 * Math.sin(u * 12 - t * 15))
        g.lineTo(dx, 13 - u * length)
      }
      g.fill()
    }
    g.globalCompositeOperation = 'lighter'
    halo(g, 0, -42, 62, fire.core + '88')
  }
  for (let i = 0; i < (last ? 120 : 25); i++) {
    const a = i * 2.4,
      age = t - (i % 7) * 0.017
    if (age < 0) continue
    let dx = Math.cos(a) * age * (130 + i * 14),
      dy = -age * (200 + i * 8) + age * age * 370
    if (i >= 25) {
      const phase = (age * 0.19 + i * 0.371) % 1
      dx = Math.sin(a + phase * 2.6) * (90 + phase * 350)
      dy = 205 - phase * 690 + Math.sin(a + phase * 6) * 50
      g.globalAlpha = ease(age) * Math.sin(phase * Math.PI) ** 2
    } else g.globalAlpha = clamp(1 - age * 1.65)
    if (g.globalAlpha > 0.01) {
      halo(g, dx, dy, 13, fire.core + '9a')
      g.fillStyle = fire.spark
      g.fillRect(dx - 1.5, dy - 1.5, 3, 4)
    }
  }
  g.restore()
}
export function smoke(g: Ctx, x: number, y: number, time: number, plume: Plume) {
  g.save()
  g.translate(x, y)
  g.lineCap = 'round'
  for (let strand = 0; strand < 14; strand++) {
    const offset = (strand - 6.5) / 6.5
    g.beginPath()
    for (const p of plume.points) {
      const spread = 2 + Math.min(38, p.age * 32)
      const curl = Math.sin(9 * p.age + time * 3 + offset) * spread * 0.57
      g.lineTo(p.x + offset * spread + curl, p.y + offset * curl * 0.4)
    }
    if (time < 1.05) g.lineTo(0, 0)
    g.lineWidth = 2.6 + 3 * (1 - Math.abs(offset))
    g.strokeStyle = 'rgba(225,223,218,' + 0.065 * clamp(1 - time / 1.85) + ')'
    g.stroke()
  }
  g.restore()
}
// Follow the existing breath envelope. No extra frame loop or mic polling.
export function windStrokes(g: Ctx, x: number, y: number, time: number, strength: number) {
  g.save()
  g.translate(x - 66, y - 54)
  g.lineCap = 'round'
  g.strokeStyle = '#ffedcf'
  g.lineWidth = 3.4
  for (let i = 0; i < 3; i++) {
    const phase = (time * 2.25 + i * 0.29) % 1
    const left = -140 + phase * 105 + i * 6
    const height = (i - 1) * 21
    const length = i === 1 ? 120 : 88
    g.globalAlpha = Math.min(0.86, strength * 1.8) * Math.sin(phase * Math.PI)
    g.beginPath()
    g.moveTo(left, height + 3)
    g.bezierCurveTo(
      left + 25,
      height - 9,
      left + length * 0.67,
      height + 9,
      left + length,
      height - 3,
    )
    g.stroke()
  }
  g.restore()
}
