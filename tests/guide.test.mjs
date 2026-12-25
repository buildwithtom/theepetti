import test from 'node:test'
import assert from 'node:assert/strict'
import { micStatus, micCue } from '../src/guide.ts'

test('The cue appears before the first slide and returns whenever listening stops', () => {
  for (const on of [false, true, false, true, false]) {
    const status = micStatus(true, false, on, false)
    assert.equal(micCue(status), on ? '' : 'Tap mic to blow out the flame')
  }
})
test('A pending permission request replaces the invitation until the mic is ready', () => {
  for (const on of [false, true]) {
    assert.equal(micStatus(true, true, on, false), 'pending')
  }
  assert.equal(micStatus(true, false, true, false), 'on')
})
test('Denied and unsupported microphones give actionable or unavailable states', () => {
  assert.match(micCue(micStatus(true, false, false, true)), /site settings/)
  assert.match(micCue(micStatus(false, false, false, false)), /unavailable/)
  assert.equal(micStatus(true, false, true, true), 'on')
})
