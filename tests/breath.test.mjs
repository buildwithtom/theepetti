import assert from 'node:assert/strict'
import test from 'node:test'
import { Breath } from '../src/breath.ts'
import { measure } from '../src/signal.js'

function setup(rate = 48000, background = 0.001) {
  let seed = 91
  const noise = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return (seed / 2 ** 32 - 0.5) * Math.sqrt(12)
  }
  const detector = new Breath()
  const samples = new Float32Array(Math.round(rate * 0.024))
  let time = 0
  const feed = (level, n = 1, tone = 0) => {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < samples.length; j++)
        samples[j] = level * (tone ? Math.sin((2 * Math.PI * tone * j) / rate) : noise())
      const dt = samples.length / rate
      time += dt
      detector.read({ ...measure(samples, rate), time, dt })
    }
  }
  feed(background, 24)
  detector.arm(time)
  return { detector, feed }
}

for (const rate of [16000, 44100, 48000]) {
  test('A soft 120ms puff at ' + rate + ' Hz registers below the old minimum', () => {
    const { detector, feed } = setup(rate)
    feed(0.008, 5)
    assert.equal(detector.blown, true)
  })
  test('A quiet, steady room and voiced tones are ignored at ' + rate + ' Hz', () => {
    const { detector, feed } = setup(rate, 0.013)
    feed(0.016, 40)
    for (const freq of [112, 180, 260, 440, 880]) feed(0.22, 12, freq)
    assert.equal(detector.blown, false)
    feed(0.044, 6)
    assert.equal(detector.blown, true)
  })
}
test('A first puff still works after noise-gated digital silence', () => {
  const { detector, feed } = setup(48000, 0)
  feed(0.012, 4)
  assert.equal(detector.blown, true)
})
test('Brief taps and subthreshold air move the flame but recover', () => {
  const { detector, feed } = setup()
  feed(0.2)
  feed(0.001, 12)
  feed(0.0048, 10)
  assert.ok(detector.strength > 0)
  assert.equal(detector.blown, false)
  feed(0.001, 30)
  assert.ok(detector.strength < 0.01)
})
test('Loud strike, stale readings and a stall cannot put out a new match', () => {
  const { detector, feed } = setup()
  detector.arm(0.78)
  feed(0.18, 8)
  assert.equal(detector.blown, false)
  const data = { rms: 0.09, crest: 3, periodic: false, time: 1.2, dt: 0.4 }
  for (let i = 0; i < 8; i++) detector.read(data)
  assert.equal(detector.blown, false)
  for (let i = 1; i <= 5; i++) detector.read({ ...data, time: 1.2 + i * 0.024, dt: 0.024 })
  assert.equal(detector.blown, true)
  detector.arm(Infinity)
  feed(0.04, 10)
  assert.equal(detector.blown, false)
  assert.equal(detector.strength, 0)
})

test('A low-frequency gust with a brief gap still extinguishes the match', () => {
  const { detector } = setup()
  const rate = 48000
  let seed = 753,
    s = 0
  for (let i = 0; i < 8; i++) {
    const samples = Float32Array.from({ length: 1152 }, () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      s = 0.985 * s + 0.005 * (seed / 2 ** 32 - 0.5)
      return i === 2 ? 0 : s
    })
    detector.read({ ...measure(samples, rate), time: 0.6 + i * 0.024, dt: 0.024 })
  }
  assert.equal(detector.blown, true)
})

test('Another puff moves smoke without triggering a second blowout', () => {
  const { detector, feed } = setup()
  detector.arm(Infinity)
  feed(0.02, 5)
  assert.ok(detector.airflow > 0.5)
  assert.equal(detector.blown, false)
  assert.equal(detector.strength, 0)
  detector.arm(2)
  assert.equal(detector.airflow, 0)
})
