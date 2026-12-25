import assert from 'node:assert/strict'
import test from 'node:test'
import { Game, burnTime } from '../src/game.ts'
import { ShakeDetector, shakeOffset } from '../src/motion.ts'
import { Plume } from '../src/plume.ts'

function strike(game, index = 0) {
  game.enter('open')
  game.pick(index)
  game.enter('striking')
  game.advance(0.22)
  assert.equal(game.phase, 'burning')
}
test('The default match burns down, even if the wick action is requested', () => {
  const g = new Game()
  strike(g)
  g.lightWick()
  g.advance(burnTime)
  assert.equal(g.phase, 'smoke')
  assert.equal(g.wickSmoke, false)
  g.advance(2)
  assert.equal(g.phase, 'open')
})
test('Transferring fire uses just one match and keeps the candle lit', () => {
  const g = new Game()
  g.setCandle(true)
  g.lightWick()
  assert.equal(g.phase, 'closed')
  strike(g)
  g.lightWick()
  assert.equal(g.lit, true)
  g.advance(0.46)
  g.advance(3600)
  assert.equal(g.phase, 'candle')
  assert.equal(g.used.size, 1)
  g.putOut()
  assert.equal(g.wickSmoke, true)
  assert.equal(g.lit, false)
  g.advance(2)
  assert.equal(g.phase, 'open')
  assert.equal(g.candleMode, true)
})
test('Switching away mid-transfer preserves the elapsed burn time', () => {
  const g = new Game()
  strike(g)
  g.advance(9)
  g.setCandle(true)
  g.lightWick()
  g.advance(0.2)
  g.setCandle(false)
  assert.equal(g.phase, 'burning')
  assert.equal(g.age, 9)
  g.advance(3)
  assert.equal(g.phase, 'smoke')
})
test('An interrupted transfer leaves smoke on the match, not the wick', () => {
  const g = new Game()
  g.setCandle(true)
  strike(g)
  g.lightWick()
  g.putOut()
  g.advance(0.5)
  assert.equal(g.phase, 'smoke')
  assert.equal(g.wickSmoke, false)
})
test('Putting out the final candle empties the box and refill keeps the selected mode', () => {
  const g = new Game()
  g.setCandle(true)
  for (let i = 0; i < 9; i++) {
    strike(g, i)
    g.lightWick()
    g.advance(0.5)
    if (i === 8) g.setCandle(false)
    else g.putOut()
    assert.equal(g.phase, 'smoke')
    assert.equal(g.wickSmoke, true)
    g.advance(2)
  }
  assert.equal(g.phase, 'empty')
  g.setCandle(true)
  g.reset()
  assert.equal(g.used.size, 0)
  assert.equal(g.candleMode, true)
  assert.equal(g.wickSmoke, false)
  assert.equal(g.phase, 'closed')
})
function shake(samples) {
  const detector = new ShakeDetector()
  return samples.map(([x, time]) => detector.sample({ x, y: 0, z: 9.8 }, time))
}
test('A shake triggers once, cools down, and the box comes to rest', () => {
  assert.deepEqual(
    shake([
      [0, 0],
      [12, 35],
      [-10, 70],
      [2, 105],
      [-11, 140],
      [0, 700],
      [12, 735],
      [-10, 770],
    ]),
    [false, false, true, false, false, false, false, true],
  )
  assert.ok(shakeOffset(0.03) > 0)
  assert.equal(shakeOffset(0.52), 0)
  assert.equal(shakeOffset(-0.02), 0)
})
test('Slow movements, a single bump and stale readings do not rattle', () => {
  for (const samples of [
    [
      [0, 0],
      [2, 30],
      [4, 60],
      [2, 90],
    ],
    [
      [0, 0],
      [13, 35],
      [0, 70],
    ],
    [
      [0, 0],
      [12, 35],
      [-14, 800],
    ],
  ])
    assert.ok(!shake(samples).includes(true))
})
test('Smoke drifts with the wind, stops emitting and clears between matches', () => {
  const trails = [-1, 1].map((wind) => {
    const plume = new Plume()
    for (let i = 0; i < 70; i++) plume.step(1 / 60, i / 60, wind, 0)
    const n = plume.points.length
    plume.step(0.03, 1.2, wind, 0)
    assert.equal(n, plume.points.length)
    assert.ok(n > 0 && n < 65)
    assert.ok(plume.points.every((p) => p.y < 0 && Number.isFinite(p.x)))
    const dx = plume.points[0].x
    plume.reset()
    assert.equal(plume.points.length, 0)
    return dx
  })
  assert.ok(trails[0] < 0 && trails[1] > 0)
})
