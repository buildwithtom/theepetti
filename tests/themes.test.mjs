import test from 'node:test'
import assert from 'node:assert/strict'
import { readTheme, rememberTheme, themes, themeIds, charDistance } from '../src/themes.ts'
import { Game, burnTime } from '../src/game.ts'

test('Tiger is the default and only known box IDs can be restored', () => {
  const values = new Map()
  const storage = () => ({
    getItem: (key) => values.get(key),
    setItem: (key, value) => values.set(key, value),
  })
  assert.equal(readTheme(storage), 'tiger')
  for (const id of themeIds) {
    rememberTheme(id, storage)
    assert.equal(readTheme(storage), id)
  }
  for (const invalid of ['constructor', '__proto__', 'old-edition', '']) {
    assert.equal(
      readTheme(() => ({ getItem: () => invalid })),
      'tiger',
    )
  }
})
test('Storage failures leave the collection usable', () => {
  const blocked = () => {
    throw new Error('blocked')
  }
  assert.equal(readTheme(blocked), 'tiger')
  assert.doesNotThrow(() => rememberTheme('heavy', blocked))
  assert.doesNotThrow(() => rememberTheme('minnal', () => ({ setItem: blocked })))
})
test('Each flame follows the same burnt fraction across different match lengths', () => {
  const game = new Game()
  game.enter('open')
  game.pick(4)
  game.enter('striking')
  game.advance(0.25)
  for (const step of [0, 0.25, 0.25, 0.5]) {
    game.advance(burnTime * step)
    for (const theme of Object.values(themes)) {
      const distance = charDistance(theme, game.burn)
      assert.ok(Math.abs(distance / theme.length - (game.burn * 430) / 510) < 1e-10)
      assert.ok(distance >= 0 && distance < theme.length)
    }
  }
})
