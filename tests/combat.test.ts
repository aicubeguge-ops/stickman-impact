import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Match, scale } from '../src/combat/match'
import { Clock, STEP } from '../src/core/loop'
import { Pad } from '../src/core/input'
import { B, heroes, moves, active } from '../src/data/balance'
import { skeleton, model, distance } from '../src/combat/skeleton'
import { attack, hurt, contact } from '../src/combat/collision'
function arena(gap = 120, id = 0) {
  const g = new Match(
    { mode: 'local', hp: 1, rounds: 3, time: 99 },
    [id, 1],
    ['', ''],
    [new Pad(), new Pad()]
  )
  g.phase = 'play'
  const [a, b] = g.fighters
  a.x = -gap / 2
  b.x = gap / 2
  const run = (s: number) => {
    for (let i = 0; i < Math.round(s / STEP); i++) g.step()
  }
  return { a, b, g, run }
}
test('判定起止帧与真实骨骼交点', () => {
  const m = moves.jab
  assert(!active(m, m.start - 0.01))
  assert(active(m, m.start))
  assert(!active(m, m.start + m.active))
  const a = model(),
    b = model(1, 120, 0, -1)
  a.move = 'jab'
  assert.equal(attack(a, skeleton(a)).length, 0)
  a.frame = m.start
  assert(contact(attack(a, skeleton(a)), hurt(skeleton(b))))
  b.y = -250
  assert(!contact(attack(a, skeleton(a)), hurt(skeleton(b))))
})
test('命中一次、精确伤害和恢复', () => {
  const { a, b, g, run } = arena()
  a.pad.tap('jab')
  run(0.06)
  assert.equal(b.hp, b.maxHP)
  run(0.03)
  assert(g.freeze > 0)
  run(0.5)
  assert.equal(b.hp, b.maxHP - Math.round(moves.jab.damage * a.hero.power))
  assert.equal(a.stat.hits, 1)
  assert.equal(a.state, 'idle')
})
test('落空无伤害', () => {
  const { a, b, run } = arena(500)
  a.pad.tap('heavy')
  run(1)
  assert.equal(b.hp, b.maxHP)
})
test('普通防御、精准格挡和破防', () => {
  for (const mode of [0, 1, 2]) {
    const { a, b, run } = arena()
    b.pad.press('guard')
    if (mode !== 1) run(0.35)
    if (mode === 2) b.guard = 6
    a.pad.tap('jab')
    run(0.1)
    assert.equal(b.hp, b.maxHP)
    assert.equal(b.state, ['block', 'parry', 'break'][mode])
    assert.equal(b.stat.perfect, mode === 1 ? 1 : 0)
  }
})
test('下防与低扫', () => {
  for (const low of [true, false]) {
    const { a, b, run } = arena()
    b.pad.press('guard')
    if (low) b.pad.press('down')
    a.pad.press('down')
    a.pad.tap('kick')
    run(0.24)
    assert.equal(b.hp === b.maxHP, low)
  }
})
test('顿帧期间输入缓冲、三连取消和衰减', () => {
  const { a, g, run } = arena()
  for (const num of [1, 2, 3]) {
    a.pad.tap('jab')
    let i = 0
    while (!g.freeze || a.combo < num) {
      run(STEP)
      if (++i > 120) break
    }
    assert.equal(a.combo, num)
  }
  assert.equal(
    a.damage,
    [47, 58, 89].reduce((v, d, i) => v + Math.round(d * scale(i) * 0.93), 0)
  )
  assert.equal(scale(99), B.minScale)
})
test('不足消耗、冷却、终极技', () => {
  const { a } = arena()
  a.energy = 22
  assert(!a.start('flash'))
  a.energy = 90
  assert(a.start('flash'))
  assert.equal(a.energy, 65)
  assert(!a.start('flash'))
  assert(!a.start('storm'))
  a.energy = 100
  assert(a.start('storm'))
  assert.equal(a.energy, 0)
})
test('跳跃、落地、蹲、闪避与体力消耗', () => {
  const { a, run } = arena()
  a.pad.tap('up')
  run(0.32)
  assert(a.y < -95)
  run(0.7)
  assert.equal(a.y, 0)
  a.pad.press('down')
  run(0.1)
  assert.equal(a.state, 'crouch')
  a.pad.tap('dash')
  run(0.05)
  assert(a.inv > 0)
  assert(a.stamina < 100)
  run(0.42)
  assert.equal(a.inv, 0)
})
test('单回合结束、续局和最终胜利', () => {
  const { a, b, g, run } = arena()
  b.hp = 10
  a.pad.tap('jab')
  run(0.25)
  assert.equal(g.phase, 'ko')
  run(3)
  assert.equal(g.round, 2)
  assert.equal(a.wins, 1)
  run(2)
  b.hp = 0
  run(3)
  assert.equal(g.phase, 'over')
  assert.equal(g.winner, 0)
})
test('超时比较比例，双 KO 重赛', () => {
  const { a, b, g, run } = arena()
  g.time = 0.001
  b.hp -= 5
  run(0.2)
  assert.equal(g.winner, 0)
  g.begin()
  g.phase = 'play'
  a.hp = b.hp = 0
  run(0.1)
  assert.equal(g.winner, -1)
  run(3)
  assert.equal(g.round, 2)
})
test('输入只在按下沿产生，缓冲过期', () => {
  const p = new Pad()
  p.press('jab')
  p.press('jab')
  assert.equal(p.buffer.length, 1)
  p.tick(0.14)
  assert.equal(p.buffer.length, 1)
  p.tick(0.01)
  assert.equal(p.buffer.length, 0)
})
test('不同刷新率 30/60/90/120/144/240 相同逻辑帧', () => {
  for (const fps of [30, 60, 90, 120, 144, 240]) {
    const c = new Clock()
    let n = 0
    for (let i = 0; i < fps * 3; i++) c.advance(1 / fps, () => n++)
    assert.equal(n, 360)
  }
})
test('全部招式骨长约束与技能命中', () => {
  for (const [id, m] of Object.entries(moves)) {
    for (let i = 0; i < m.start + m.active + m.end; i++) {
      const r = skeleton({ ...model(), move: id, frame: i })
      assert(Math.abs(distance(r.hip, r.knee) - 53) < 0.01, id)
      assert(Math.abs(distance(r.arm, r.hand) - 39) < 0.01, id)
    }
  }
  const failed = []
  for (const [index, h] of heroes.entries())
    for (const id of h.skills) {
      const { a, run } = arena(121, index)
      a.energy = 100
      a.start(id)
      run(2.5)
      if (!a.stat.hits) failed.push(id)
    }
  assert.deepEqual(failed, [])
})
test('贴身出招在身体最小间距可命中', () => {
  for (const id of ['jab', 'kick', 'heavy', 'charged', 'flash', 'smash', 'rush']) {
    const { a, run } = arena(B.push)
    a.start(id)
    run(1)
    assert.equal(a.stat.hits, 1, id)
  }
})
import { Brain } from '../src/combat/brain'
test('5 档 AI 独立对战并造成有效伤害', () => {
  for (let level = 0; level < 5; level++) {
    const { g, b, run } = arena(540)
    let seed = 76
    const brain = new Brain(
      g,
      level,
      () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
    )
    g.think = (dt) => brain.update(dt)
    run(17)
    assert(b.stat.damage > 0)
    assert(b.energy >= 0 && b.stamina >= 0)
  }
})
test('训练靶、无限资源、关闭恢复与重置', () => {
  const { g, a, b, run } = arena()
  g.rules.mode = 'train'
  g.training.bot = 1
  const brain = new Brain(g, 2)
  g.think = (dt) => brain.update(dt)
  run(0.3)
  a.pad.tap('jab')
  run(0.12)
  assert.equal(b.state, 'block')
  g.training.bot = 0
  g.training.hp = false
  run(0.4)
  a.pad.tap('heavy')
  run(0.5)
  assert(b.hp < b.maxHP)
  assert.equal(a.stamina, 100)
  g.resetPositions()
  assert.equal(b.x, 130)
})
import type { Key } from '../src/core/input'
import { Session } from '../src/core/session'
import { cfg } from '../src/core/store'
test('四角色连续踢、拳脚派生、空中追击、特殊取消接终极', () => {
  for (const id of [0, 1, 2, 3])
    for (const route of [
      ['kick', 'kick', 'kick'],
      ['jab', 'jab', 'kick'],
      ['upper', 'up', 'jab', 'kick'],
      ['jab', 'skill', 'ult'],
    ]) {
      const { a, g } = arena(134, id)
      a.energy = 100
      let j = 0
      for (let n = 0; n < 420; n++) {
        const k = route[j]
        if (k && (n === 0 || a.canCancel(k as Key) || (a.state === 'air' && !a.move))) {
          if (k === 'upper') {
            a.pad.press('down')
            a.pad.tap('jab')
            a.pad.release('down')
          } else a.pad.tap(k as Key)
          j++
        }
        g.step()
      }
      assert.equal(j, route.length, route.join('+'))
      assert(a.stat.max >= 3, route.join('+'))
      if (route.includes('ult')) assert.equal(a.stat.skills, 2)
    }
})
test('蓄力与霸体、精准反击窗口', () => {
  const { a, b, run } = arena(134)
  a.pad.press('heavy')
  run(0.42)
  assert.equal(a.state, 'charge')
  a.pad.release('heavy')
  run(0.18)
  assert.equal(a.move, 'charged')
  assert(a.stat.peak > 140)
  const parry = arena(129)
  parry.b.pad.press('guard')
  parry.a.pad.tap('jab')
  parry.run(0.16)
  parry.b.pad.tap('jab')
  parry.run(0.09)
  assert.equal(parry.b.move, 'counter')
  assert(b.hp < b.maxHP)
  const armor = arena(130)
  armor.b.start('smash')
  armor.a.start('jab')
  armor.run(0.18)
  assert(armor.b.hp < armor.b.maxHP && armor.b.move === 'smash')
})
test('六关街机顺序、角色轮换与通关记录', () => {
  const s = new Session()
  s.mode = 'arcade'
  const record = cfg.records.arcade
  for (let n = 0; n < 6; n++) {
    s.start(n > 0)
    const g = s.game!
    assert.equal(s.stage, (cfg.stage + n) % 5)
    assert.equal(g.fighters[1].id, (cfg.fighters[1] + n) % 4)
    g.phase = 'play'
    g.fighters[1].hp = 0
    for (let i = 0; i < 360; i++) g.step()
    assert.equal(g.phase, 'over')
    s.finish()
    assert.equal(s.next, n < 5)
  }
  assert.equal(s.level, 4)
  assert.equal(cfg.records.arcade, record + 1)
})
test('生存回血有上限，失败后新局复位', () => {
  const s = new Session()
  s.mode = 'survival'
  s.start()
  const g = s.game!
  g.fighters[0].hp = 150
  g.end(0)
  s.finish()
  s.start(true)
  assert.equal(s.game!.fighters[0].hp, 320)
  s.game!.fighters[0].hp = 999
  s.game!.end(0)
  s.finish()
  s.start(true)
  assert.equal(s.game!.fighters[0].hp, 1000)
  assert(cfg.records.survival >= 2)
  s.game!.end(1)
  s.finish()
  assert(!s.next)
  s.start()
  assert.equal(s.index, 0)
})
test('双方同时命中、同帧双 KO、倒地约束', () => {
  const g = new Match(
    { mode: 'local', rounds: 1, hp: 1, time: 99 },
    [0, 0],
    ['', ''],
    [new Pad(), new Pad()]
  )
  g.phase = 'play'
  const [a, b] = g.fighters
  a.x = -65
  b.x = 65
  for (const f of g.fighters) {
    f.hp = 30
    f.start('jab')
  }
  for (let i = 0; i < 220; i++) g.step()
  assert.equal(g.winner, -1)
  for (const f of g.fighters) {
    assert.equal(f.hp, 0)
    assert(f.doll)
    assert(f.rig.head.y <= -21)
    assert(Math.abs(distance(f.rig.knee, f.rig.hip) - 53) < 4)
  }
})
test('震地、低扫、下蹲和翻滚关键关节保持在地表以上', () => {
  for (const id of ['quake', 'mountain', 'low', 'dive', 'crouch', 'roll', 'down']) {
    const m = moves[id]
    for (let i = 0; i < (m ? m.start + m.active + m.end : 39); i++) {
      const r = skeleton({
        ...model(1),
        state: m ? 'attack' : id,
        move: m ? id : '',
        frame: i,
        age: i / 120,
      })
      assert(r.head.y <= -21 && r.fist.y <= -12 && r.hand.y <= -12 && r.shin.y <= -4, id)
    }
  }
})
