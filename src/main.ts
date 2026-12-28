import './style.css'
import { Box, clamp, ease, labels, mix, stick, table, type Point } from './box'
import { themes, themeIds, readTheme, rememberTheme, charDistance, type ThemeId } from './themes'
import { micCue, micStatus } from './guide'
import { flame, smoke, windStrokes } from './flame'
import * as sound from './audio'
import { ShakeDetector, shakeOffset } from './motion'
import { Plume } from './plume'
import { illuminate, castShadow } from './scene'
import { Game, validStrike, type Phase, settle } from './game'

const byId = (id: string) => document.getElementById(id)!
const canvas = byId('table') as HTMLCanvasElement
const g = canvas.getContext('2d', { alpha: false })!
const backdrop = document.createElement('canvas')
const box = new Box(),
  game = new Game()
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const button = byId('action'),
  mic = byId('mic')
const sticks = byId('sticks')
for (let i = 0; i < 9; i++) sticks.append(document.createElement('i'))

let w = 0,
  h = 0,
  dpr = 1,
  unit = 1,
  cy = 0,
  loaded = false,
  frameId = 0,
  previous = 0
const plume = new Plume()
let shakenAt = -Infinity
let lastHead = { x: 0, y: 0 }
let opened = 0,
  ready = 0,
  light = 0,
  travel = 0,
  tilt = 0,
  wind = 0,
  toastTimer = 0
let hand = { x: 0, y: 0 },
  startPoint = { x: 0, y: 0 },
  endPoint = { x: 0, y: 0 }
let selected: Point = { x: 0, y: 0 },
  origin: Point = { x: 0, y: 0 }
let drag:
  { id: number; x: number; y: number; time: number; phase: Phase; opening: number } | undefined
let oldBurns: { burn: number; id: ThemeId }[] = []
let themeId = readTheme()
const collection = byId('collection')
const choices = themeIds.map((id) => {
  const choice = document.createElement('button')
  choice.type = 'button'
  choice.disabled = true
  choice.title = themes[id].name + ' matchbox'
  const art = labels[id]
  art.alt = ''
  art.draggable = false
  const name = document.createElement('span')
  name.textContent = themes[id].name
  choice.append(art, name)
  choice.onclick = () => {
    if (id === themeId) return
    themeId = id
    rememberTheme(id)
    updateCollection()
    requestFrame()
  }
  collection.append(choice)
  return choice
})
function updateCollection() {
  const theme = themes[themeId]
  choices.forEach((choice, i) =>
    choice.setAttribute('aria-pressed', String(themeIds[i] === themeId)),
  )
  document.documentElement.style.setProperty('--tip', theme.head[1])
  document.documentElement.style.setProperty('--accent', theme.fire.spark)
  canvas.setAttribute(
    'aria-label',
    theme.name + ' matchbox. Use the button below or press Space to play.',
  )
}
updateCollection()
let micPending = false
let micSession = 0

const notice = byId('toast')
let firstBlow = false
let gust = 0
let micBlocked = false
function syncMic() {
  const supported = !!navigator.mediaDevices?.getUserMedia && !!window.AudioContext
  const state = micStatus(supported, micPending, sound.listening(), micBlocked)
  const copy = micCue(state)
  mic.dataset.state = state
  mic.setAttribute('aria-pressed', String(state === 'on'))
  mic.setAttribute('aria-busy', String(state === 'pending'))
  mic.toggleAttribute('disabled', state === 'unavailable')
  byId('mic-copy').textContent = copy
  byId('mic-hint').hidden = !copy
}
function tell(message: string) {
  window.clearTimeout(toastTimer)
  notice.textContent = message
  if (message) {
    for (const animation of notice.getAnimations?.() ?? []) animation.currentTime = 0
    toastTimer = window.setTimeout(() => (notice.textContent = ''), 2850)
  }
}
function sync() {
  syncMic()
  if (game.lit && firstBlow && sound.listening()) {
    firstBlow = false
    tell('Now try blowing…')
  }
  const remaining = 9 - game.used.size
  const prompts: Record<Phase, string> = {
    closed: 'Slide to open',
    open: remaining === 1 ? 'Take the last match' : 'Pick a match',
    ready: 'Swipe to strike',
    striking: '',
    burning: sound.listening() ? 'Blow or tap to put it out' : 'Tap to put it out',
    smoke: '',
    empty: 'Open a fresh box',
  }
  byId('prompt').textContent = prompts[game.phase]
  button.className = game.phase === 'closed' ? 'left' : game.phase === 'ready' ? 'right' : ''
  button.style.visibility = prompts[game.phase] ? 'visible' : 'hidden'
  byId('count').textContent = '0' + remaining + ' / 09'
  byId('stock').setAttribute('aria-label', remaining + ' matches left')
  for (let i = 0; i < 9; i++) sticks.children[i].classList.toggle('spent', i >= remaining)
  byId('sound').setAttribute('aria-pressed', String(!sound.muted))
  requestFrame()
}
function resize() {
  w = window.innerWidth
  h = window.innerHeight
  dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3_000_000 / (w * h)))
  canvas.width = backdrop.width = Math.round(w * dpr)
  canvas.height = backdrop.height = Math.round(h * dpr)
  unit = Math.min(w / 870, h / 970, 1.22)
  cy = h * 0.48
  if (w < 721 && h > 520) {
    // Keep even the longest handle clear of the stacked controls on short phones.
    const limit = byId('stock').getBoundingClientRect().top - 12
    cy = clamp(limit - 388 * unit, 0.42 * h, 0.465 * h)
    unit = Math.min(unit, (limit - cy) / 388)
  }
  const c = backdrop.getContext('2d')!
  c.scale(dpr, dpr)
  c.translate(w / 2, h / 2)
  c.rotate(-0.078)
  const u = Math.max(w + Math.abs(h * 0.08), (h + w * 0.08) * 1.5)
  c.drawImage(table, -u / 2, -u / 3, u, u / 1.5)
  c.rotate(0.078)
  c.scale(w, h)
  const v = c.createRadialGradient(-0.06, -0.05, 0, 0, 0, 0.7)
  v.addColorStop(0, '#27140512')
  v.addColorStop(0.53, '#14080461')
  v.addColorStop(0.85, '#0e0705bd')
  v.addColorStop(1, '#090403ea')
  c.fillStyle = v
  c.fillRect(-0.51, -0.51, 1.02, 1.02)
  c.setTransform(unit * dpr, 0, 0, unit * dpr, (w * dpr) / 2, cy * dpr)
  oldBurns.forEach(({ burn, id }, i) => floorMatch(c, i, burn, id))
  requestFrame()
}
function requestFrame() {
  if (!frameId && loaded && !document.hidden) frameId = requestAnimationFrame(draw)
}
function approach(value: number, target: number, dt: number) {
  if (reduced || Math.abs(value - target) < 0.001) return target
  return mix(value, target, 1 - Math.exp(-dt * 12))
}
function floorPose(i: number, length: number) {
  const right = i % 2 === 0
  const x = (right ? 1 : -1) * Math.min((w / unit) * 0.38, 470) + (i % 3) * 24 - 24
  const y = 220 + Math.sin(i * 7) * 45
  const len = ((320 + 18 * (i % 3)) * length) / 410
  const angle = right ? 2.27 + i * 0.07 : 0.96 - i * 0.063
  return { x, y, angle, len }
}
function floorMatch(
  g: CanvasRenderingContext2D,
  i: number,
  burn: number,
  id: ThemeId,
  fall = 1,
  from = hand,
  startAngle = 1.34,
) {
  const theme = themes[id]
  const { x, y, angle, len } = floorPose(i, theme.length)
  g.save()
  g.shadowColor = '#090301'
  g.shadowOffsetY = 6 * unit
  g.shadowBlur = 7 * unit
  stick(
    g,
    theme,
    mix(from.x, x, fall),
    mix(from.y, y, fall),
    mix(startAngle, angle, fall),
    mix(theme.length, len, fall),
    burn,
  )
  g.restore()
}
function draw(now: number) {
  frameId = 0
  const dt = previous ? clamp((now - previous) / 1000, 0.001, 0.06) : 0.016
  previous = now
  const before = game.phase
  const previousPulse = game.burnoutPulse
  game.advance(dt)
  if (before !== game.phase) {
    if (game.phase === 'burning') {
      sound.strike()
      navigator.vibrate?.(22)
      origin = { ...endPoint }
    }
    if (before === 'smoke') {
      floorMatch(backdrop.getContext('2d')!, oldBurns.length, game.burn, themeId)
      oldBurns.push({ burn: game.burn, id: themeId })
      hand = { x: 0, y: 0 }
      sound.noise(0.18, 720, 0.45)
    }
    sync()
  }
  const { phase, age, used } = game
  const lit = game.lit
  const active = lit || phase === 'smoke'
  if (before !== phase && phase === 'smoke') {
    sound.setFlame(false)
    plume.reset()
  }
  const breath = sound.breath()
  const puff = phase === 'smoke' ? (breath?.airflow ?? 0) : lit ? (breath?.strength ?? 0) : 0
  gust = Math.max(gust * Math.exp(-dt * 4), puff)
  if (lit && breath?.blown) {
    gust = 1
    extinguish()
    return
  }
  const pulse = game.burnoutPulse
  if (!reduced && pulse > previousPulse) navigator.vibrate?.(pulse === 1 ? 32 : 45)
  const scale = reduced ? 1 : game.flameScale
  const pulling = drag?.phase === 'closed' || drag?.phase === 'open'
  const openTarget = phase === 'open' ? 1 : 0
  if (!pulling) opened = reduced ? openTarget : settle(opened, openTarget, dt)
  ready = approach(ready, ['ready', 'striking'].includes(phase) || active ? 1 : 0, dt)
  light = approach(light, active ? 1 : 0, dt)
  if (phase === 'striking') travel = mix(travel, 1, ease(age / 0.205))
  else if (phase === 'ready' && !drag) travel = approach(travel, 0, dt)
  wind = approach(wind, tilt, dt * 0.35)
  const shake = reduced ? 0 : shakeOffset((now - shakenAt) / 1000)
  const theme = themes[themeId]
  const burn = Math.max(0.001, game.burn)
  const charLength = charDistance(theme, burn)
  const angle = 1.34
  const rise = phase === 'burning' && !reduced ? ease(age / 0.38) : 1
  if (lit) {
    const x = -44 + hand.x + Math.cos(angle) * charLength
    const y = -70 + hand.y - 185 * burn + Math.sin(angle) * charLength
    lastHead = { x: mix(origin.x, x, rise), y: mix(origin.y, y, rise) }
  }
  const { x: tipX, y: tipY } = lastHead
  const flicker = reduced ? 1 : 0.96 + 0.046 * Math.sin(now * 0.021) + 0.027 * Math.sin(now * 0.037)
  const power = flicker * scale * (1 - 0.54 * puff)
  const lamp = lit ? { x: tipX + wind * 31, y: tipY - 49, power, fire: theme.fire } : undefined
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.drawImage(backdrop, 0, 0)
  g.setTransform(unit * dpr, 0, 0, unit * dpr, (w * dpr) / 2, cy * dpr)
  if (lamp) {
    for (let i = 0; i < oldBurns.length; i++) {
      const pose = floorPose(i, themes[oldBurns[i].id].length)
      castShadow(g, lamp, pose, pose.len, pose.angle, 13)
    }
    castShadow(g, lamp, { x: -355 * light, y: -110 * light }, 208, -0.35, 115)
  }
  const geometry = box.draw(g, themeId, opened, ready, light, used, shake)
  startPoint = geometry.start
  endPoint = geometry.end
  if (phase === 'open') selected = geometry.pick
  illuminate(g, lamp, light, w / unit, h / unit)
  if (phase === 'ready' || phase === 'striking') {
    const t = phase === 'ready' && !reduced ? ease(age / 0.44) : 1
    const x = mix(selected.x, mix(startPoint.x, endPoint.x, travel), t)
    const y = mix(selected.y, mix(startPoint.y, endPoint.y, travel), t)
    g.save()
    g.shadowColor = '#120601ad'
    g.shadowBlur = 18
    g.shadowOffsetY = 14 * unit
    stick(
      g,
      theme,
      x,
      y,
      mix(-0.2, 1.11 + travel * 0.55, t),
      mix(382 * theme.width, theme.length, t),
    )
    g.restore()
  } else if (active) {
    const x = tipX - Math.cos(angle) * charLength,
      y = tipY - Math.sin(angle) * charLength
    const fall = lit ? 0 : ease((age - 1.2) / 0.65)
    if (fall === 0) stick(g, theme, x, y, angle, theme.length, burn, lit ? 1 : 1 - age * 0.84)
    else floorMatch(g, oldBurns.length, burn, themeId, fall, { x, y }, angle)
    if (lit) {
      flame(g, theme.fire, tipX, tipY, age, wind, used.size === 9, puff, scale)
      if (Math.random() < dt * 4) sound.noise(0.045, 2300, breath ? 0.009 : 0.042)
    } else {
      plume.step(dt, age, wind, gust)
      smoke(g, tipX, tipY, age, plume)
    }
    if (!reduced && gust > 0.04) windStrokes(g, tipX, tipY, now / 1000, gust)
  }
  if (
    active ||
    (!reduced && now - shakenAt < 520) ||
    phase === 'striking' ||
    (phase === 'ready' && (age < 0.5 || travel > 0)) ||
    (opened !== openTarget && !pulling) ||
    ready !== (phase === 'ready' ? 1 : 0) ||
    light > 0
  )
    requestFrame()
  else previous = 0
}
function extinguish() {
  sound.setFlame(false)
  tell('')
  game.putOut()
  plume.reset()
  sound.noise(0.48, 820, 0.36)
  sync()
}
function reset() {
  drag = undefined
  gust = 0
  game.reset()
  shakenAt = -Infinity
  plume.reset()
  sound.setFlame(false)
  if (oldBurns.length) {
    oldBurns = []
    resize()
  }
  hand = { x: 0, y: 0 }
  travel = 0
  sound.slide()
  sync()
}
function act(x = 0, y = 0) {
  if (!loaded) return
  sound.wake()
  switch (game.phase) {
    case 'closed':
      game.enter('open')
      sound.slide()
      break
    case 'open': {
      const chosen = box.select(x, y, game.used)
      selected = { x: selected.x, y: selected.y + (chosen - 4) * 25 }
      game.pick(chosen)
      sound.noise(0.13, 1500, 0.36)
      travel = 0
      break
    }
    case 'ready':
      tell('')
      game.enter('striking')
      break
    case 'burning':
      extinguish()
      break
    case 'empty':
      reset()
      game.enter('open')
      break
  }
  sync()
}
canvas.addEventListener('pointerdown', (e) => {
  if (!loaded || drag || e.button !== 0) return
  sound.wake()
  canvas.setPointerCapture(e.pointerId)
  drag = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    time: performance.now(),
    phase: game.phase,
    opening: opened,
  }
})
canvas.addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId || drag.phase !== game.phase) return
  const dx = (e.clientX - drag.x) / unit
  if (game.phase === 'closed') opened = clamp(drag.opening + Math.abs(dx) / 240)
  if (game.phase === 'open') opened = clamp(drag.opening - dx / 240)
  if (game.phase === 'ready') travel = clamp(dx / (361 * themes[themeId].width))
  if (game.lit || game.phase === 'smoke') wind = clamp(-e.movementX * 0.09, -1, 1)
  if (game.phase === 'burning') {
    hand = {
      x: clamp((e.clientX - w / 2) / unit, -240, 240),
      y: clamp((e.clientY - cy) / unit, -95, 90),
    }
  }
  requestFrame()
})
canvas.addEventListener('pointerup', (e) => {
  if (!drag || drag.id !== e.pointerId) return
  const d = drag
  drag = undefined
  if (d.phase !== game.phase) {
    requestFrame()
    return
  }
  const dx = e.clientX - d.x,
    dist = Math.hypot(dx, e.clientY - d.y)
  if (dist < 10) act((e.clientX - w / 2) / unit, (e.clientY - cy) / unit)
  else if (d.phase === 'closed' && Math.abs(dx) > 22) act()
  else if (d.phase === 'open') {
    if (dx > 100 * unit) {
      game.enter('closed')
      sound.slide()
      sync()
    } else act((d.x - w / 2) / unit, (d.y - cy) / unit)
  } else if (d.phase === 'ready') {
    if (validStrike(dx, performance.now() - d.time, 600 * unit * themes[themeId].width)) act()
    else {
      sound.noise(0.17, 3900, 0.18)
      tell(dx < 0 ? 'Strike to the right' : 'Try a quicker swipe')
    }
  }
  requestFrame()
})
canvas.addEventListener('pointercancel', () => {
  drag = undefined
  requestFrame()
})
button.onclick = () => act()
byId('sound').onclick = () => {
  sound.toggleSound()
  sync()
  if (!sound.muted) sound.noise(0.13, 1600, 0.17)
}
byId('reset').onclick = () => {
  sound.wake()
  reset()
  tell('Nine fresh matches')
}
function disableMic() {
  firstBlow = false
  gust = 0
  micSession++
  sound.stopMic()
  micPending = false
  sync()
}
mic.onclick = async () => {
  tell('')
  if (sound.listening() || micPending) {
    disableMic()
    return
  }
  const session = ++micSession
  micPending = true
  micBlocked = false
  syncMic()
  try {
    await sound.startMic(() => {
      if (session === micSession) disableMic()
    })
    if (session !== micSession) return
    if (sound.listening()) {
      firstBlow = true
      if (!game.lit) tell('Mic on. Light a match…')
    }
  } catch (error) {
    if (session !== micSession) return
    micBlocked = error instanceof DOMException && error.name === 'NotAllowedError'
    disableMic()
    if (!micBlocked) tell('Could not start the mic. Tap to retry.')
  } finally {
    if (session === micSession) {
      micPending = false
      sync()
    }
  }
}
function rattle() {
  if (!loaded) return
  const remaining = 9 - game.used.size
  if (!remaining) return
  shakenAt = performance.now()
  sound.rattle(remaining)
  if (!reduced) navigator.vibrate?.([10, 46, 10])
  requestFrame()
}
const detector = new ShakeDetector()
window.addEventListener('devicemotion', (event) => {
  if (document.hidden || drag || (game.phase !== 'open' && game.phase !== 'closed')) return
  const regular = event.acceleration
  const a =
    regular?.x != null && regular.y != null && regular.z != null
      ? regular
      : event.accelerationIncludingGravity
  if (!a || a.x == null || a.y == null || a.z == null) return
  if (detector.sample({ x: a.x, y: a.y, z: a.z }, event.timeStamp)) rattle()
})
const tiltButton = byId('tilt')
const orientation = window.DeviceOrientationEvent as typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<string>
}
const motion = window.DeviceMotionEvent as typeof DeviceMotionEvent & {
  requestPermission?: () => Promise<string>
}
if (motion?.requestPermission || orientation?.requestPermission) {
  tiltButton.hidden = false
  tiltButton.onclick = async () => {
    sound.wake()
    try {
      const grant = motion?.requestPermission
        ? await motion.requestPermission()
        : await orientation.requestPermission!()
      if (grant === 'granted') {
        tiltButton.hidden = true
        tell('Shake your phone to rattle the box')
      } else tell('Allow motion in site settings to shake')
    } catch {
      tell('Motion unavailable. Tap to retry.')
    }
  }
}
// A motion event alone cannot unlock Web Audio on mobile browsers.
window.addEventListener('click', sound.wake, { once: true, capture: true })
window.addEventListener('deviceorientation', (e) => {
  tilt = clamp((e.gamma ?? 0) / 34, -1, 1)
})
document.addEventListener('visibilitychange', () => {
  previous = 0
  if (document.hidden) {
    tell('')
    cancelAnimationFrame(frameId)
    frameId = 0
    disableMic()
    drag = undefined
  } else requestFrame()
})
window.addEventListener('pagehide', disableMic)
window.addEventListener('keydown', (e) => {
  if (e.repeat || e.target instanceof HTMLButtonElement) return
  if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
    e.preventDefault()
    act()
  }
})
// Only wait for the selected label and table before enabling play.
const decoded = themeIds.map((id) =>
  labels[id].decode().then(
    () => true,
    () => false,
  ),
)
Promise.all([decoded[themeIds.indexOf(themeId)], table.decode()])
  .then(([ok]) => {
    if (!ok) throw new Error('Could not decode label')
    decoded.forEach((task, i) =>
      task.then((ready) => {
        choices[i].disabled = !ready
      }),
    )
    loaded = true
    resize()
    sync()
    let queued = false
    window.addEventListener('resize', () => {
      if (queued) return
      queued = true
      requestAnimationFrame(() => {
        queued = false
        resize()
      })
    })
  })
  .catch(() => {
    byId('prompt').textContent = 'Could not load the box. Reload to retry.'
  })
