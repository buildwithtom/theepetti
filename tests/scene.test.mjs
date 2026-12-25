import assert from 'node:assert/strict'
import test from 'node:test'
import { ShakeDetector, shakeOffset } from '../src/motion.ts'
import { Plume } from '../src/plume.ts'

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

for (const hz of [30, 60, 120]) {
  test('Smooth phone shake registers once at ' + hz + ' Hz on each axis', () => {
    for (const axis of ['x', 'y', 'z']) {
      const detector = new ShakeDetector()
      let count = 0
      for (let n = 0; n <= hz / 2; n++) {
        const t = n / hz
        const v = { x: 0, y: 0, z: 9.81 }
        v[axis] += 8 * Math.sin(2 * Math.PI * 4 * t)
        if (detector.sample(v, t * 1000)) count++
      }
      assert.equal(count, 1)
    }
  })
}
test('An unrelated turn after the reversal window is ignored', () => {
  assert.ok(
    !shake([
      [0, 0],
      [9, 40],
      [8, 200],
      [0, 320],
      [-9, 390],
    ]).includes(true),
  )
})
