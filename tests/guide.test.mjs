import test from 'node:test'
import assert from 'node:assert/strict'
import { MicGuide } from '../src/guide.ts'

function memory() {
  const store = new Map()
  return () => ({
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
  })
}
test('Only the first supported opening offers the microphone, including after reload', () => {
  const db = memory(),
    guide = new MicGuide(db)
  assert.equal(guide.shouldShow(false, true, false), false)
  assert.equal(guide.shouldShow(true, false, false), false)
  assert.equal(guide.shouldShow(true, true, false), true)
  assert.equal(guide.shouldShow(true, true, false), false)
  assert.equal(new MicGuide(db).shouldShow(true, true, false), false)
})
test('Choosing the mic before opening skips its tutorial', () => {
  const db = memory(),
    guide = new MicGuide(db)
  assert.equal(guide.shouldShow(true, true, true), false)
  guide.remember()
  assert.equal(new MicGuide(db).shouldShow(true, true, false), false)
})
test('No repeated hints in the same visit when storage is blocked or full', () => {
  const blocked = () => {
    throw new Error('unavailable')
  }
  for (const db of [blocked, () => ({ getItem: () => null, setItem: blocked })]) {
    const guide = new MicGuide(db)
    assert.equal(guide.shouldShow(true, true, false), true)
    assert.equal(guide.shouldShow(true, true, false), false)
  }
})
