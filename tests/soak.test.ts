import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../src/combat/match'
import { Pad } from '../src/core/input'
import { Brain } from '../src/combat/brain'
import { STEP } from '../src/core/loop'
import { B } from '../src/data/balance'
import { Effects } from '../src/render/effects'
test('连续 10 分钟模拟对打，双方坐标、资源、队列和粒子有界', () => {
  const fx = new Effects()
  const g = new Match(
    { mode: 'train', rounds: 1, time: 0, hp: 1 },
    [2, 3],
    ['#bd82ff', '#ffda38'],
    [new Pad(), new Pad()],
    (e) => fx.event(e)
  )
  g.training.bot = 3
  let seed = 12345678
  const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
  const p1 = new Brain(g, 3, rng),
    p2 = new Brain(g, 4, rng)
  g.think = (dt) => {
    g.fighters.reverse()
    p1.update(dt)
    g.fighters.reverse()
    p2.update(dt)
  }
  const hits: number[] = []
  for (let n = 0; n < 600 / STEP; n++) {
    g.step()
    if (n % 2 === 0) fx.advance(STEP * 2, g.fighters)
    if (n % 120 !== 119) continue
    assert(fx.count <= fx.pool.length && fx.ghosts.length < 20 && fx.tags.length < 50)
    for (const f of g.fighters) {
      assert(Math.abs(f.x) <= B.edge && f.y <= 0 && f.y > -1200)
      assert(f.pad.buffer.length <= 4 && f.energy <= 100 && f.energy >= 0 && f.stamina >= 0)
      for (const joint of Object.values(f.rig)) assert(Number.isFinite(joint.x + joint.y))
    }
    if (n % 7200 === 7199) hits.push(g.fighters[0].stat.hits + g.fighters[1].stat.hits)
  }
  assert.equal(hits.length, 10)
  assert(hits.every((v, i) => v > (hits[i - 1] || 0)))
})
