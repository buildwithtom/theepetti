import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, validStrike, burnTime, settle } from '../src/game.ts'

test('A strike needs speed, distance, and the right direction at any screen size', () => {
  for (const width of [270, 600, 1200]) {
    assert.equal(validStrike(width * 0.4, 220, width), true)
    assert.equal(validStrike(width * 0.4, 1300, width), false)
    assert.equal(validStrike(width * 0.08, 10, width), false)
    assert.equal(validStrike(-width * 0.4, 220, width), false)
  }
})
test('A failed attempt can be retried with the same match', () => {
  const game = new Game()
  game.pick(4)
  assert.equal(game.used.size, 0)
  game.enter('open')
  for (const i of [10, -3, 0.5, NaN]) game.pick(i)
  assert.equal(game.used.size, 0)
  game.pick(5)
  game.advance(7)
  game.pick(0)
  assert.equal(game.phase, 'ready')
  assert.deepEqual([...game.used], [5])
})
test('A match burns down, smokes, then leaves the tray ready', () => {
  const game = new Game()
  game.enter('open')
  game.pick(3)
  game.enter('striking')
  game.advance(0.24)
  assert.equal(game.phase, 'burning')
  game.advance(burnTime / 2)
  assert.equal(game.burn, 0.5)
  game.advance(burnTime / 2)
  assert.equal(game.phase, 'smoke')
  game.advance(2)
  assert.equal(game.phase, 'open')
  game.pick(3)
  assert.equal(game.phase, 'open')
})
test('Extinguishing all nine matches empties the box and a refill restores it', () => {
  const game = new Game()
  game.enter('open')
  for (let i = 0; i < 9; i++) {
    game.pick(i)
    game.enter('striking')
    game.advance(0.24)
    game.advance(0.4)
    game.putOut()
    assert.equal(game.phase, 'smoke')
    game.advance(2)
    assert.equal(game.phase, i < 8 ? 'open' : 'empty')
  }
  game.reset()
  assert.equal(game.phase, 'closed')
  assert.equal(game.used.size, 0)
  assert.equal(game.burn, 0)
})

test('Drawer settles smoothly across refresh rates, including partial drags', () => {
  for (const hz of [30, 60, 90, 120]) {
    for (const [start, end] of [
      [0, 1],
      [1, 0],
      [0.6, 1],
      [0.22, 0],
    ]) {
      let x = start
      for (let frame = 0; frame < Math.ceil(hz * 0.26); frame++) {
        const next = settle(x, end, 1 / hz)
        assert.ok(Math.abs(next - end) <= Math.abs(x - end))
        assert.ok(next >= 0 && next <= 1)
        x = next
      }
      assert.equal(x, end)
    }
  }
})
