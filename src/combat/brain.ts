import type { Key, Pad } from '../core/input'
import { moves } from '../data/balance'
import type { Match } from './match'
import type { Fighter } from './fighter'
export const latency = [
  [0.5, 0.8],
  [0.35, 0.55],
  [0.22, 0.35],
  [0.15, 0.25],
  [0.1, 0.18],
]
type Observation = {
  delay: number
  d: number
  dir: number
  threat: boolean
  recovery: boolean
  air: boolean
  low: boolean
  guard: boolean
  under: boolean
}
function observe(me: Fighter, other: Fighter, delay: number): Observation {
  const m = moves[other.move]
  return {
    delay,
    d: Math.abs(other.x - me.x),
    dir: Math.sign(other.x - me.x) || 1,
    threat: (!!m && other.frame < m.start + m.active) || other.state === 'charge',
    recovery: !!m && other.frame >= m.start + m.active,
    air: other.y < -35,
    low: m?.level === 'low',
    guard: other.blocking,
    under: me.state === 'hurt' || me.state === 'block',
  }
}
export class Brain {
  wait = 0
  hold = 0
  chain = 0
  aggression = 0
  guardBias = 0
  seen?: Observation
  response = 0
  riposte = false
  constructor(
    public g: Match,
    public level: number,
    public rand = Math.random
  ) {}
  act(p: Pad, state: string, h = 0, action?: Key, low = false, guard = false) {
    this.g.aiState = state
    p.held.clear()
    if (h) p.press(h < 0 ? 'left' : 'right')
    if (low) p.press('down')
    if (guard) p.press('guard')
    if (action) p.tap(action)
  }
  update(dt: number) {
    const [them, me] = this.g.fighters,
      p = me.pad,
      l = this.level,
      R = this.rand
    if (this.g.rules.mode === 'train') {
      const b = this.g.training.bot
      if (b === 0) {
        this.act(p, '静止')
        return
      }
      if (b === 1) {
        this.act(p, '自动防御', 0, undefined, !!them.move && moves[them.move].level === 'low', true)
        return
      }
      if (b === 2) {
        this.response -= dt
        if (me.punish || me.state === 'hurt' || me.state === 'block' || me.state === 'launch')
          this.riposte = true
        if (
          (this.riposte || (them.move && them.frame >= moves[them.move].start)) &&
          this.response <= 0 &&
          me.free
        ) {
          this.riposte = false
          this.act(p, '自动反击', 0, 'jab')
          this.response = 0.37
        } else if (me.free && this.response <= 0) this.act(p, '等待反击', 0, undefined, false, true)
        return
      }
    }
    this.wait -= dt
    if (this.hold > 0 && (this.hold -= dt) <= 0) p.held.clear()
    if (this.chain > 0 && me.canCancel('jab') && !p.buffer.length) {
      const k =
        me.energy >= 100 && l >= 2
          ? 'ult'
          : me.energy >= 25 && this.chain === 1 && R() < 0.39
            ? 'skill'
            : R() < 0.56
              ? 'jab'
              : 'kick'
      p.held.clear()
      p.tap(k)
      this.chain--
      this.g.aiState = '连段追击'
      return
    }
    if (this.wait > 0) return
    // 只对延迟后的可见状态做决策。连段根据自身命中确认，不读取玩家按键。
    const [min, max] = latency[l]
    if (!this.seen) {
      this.seen = observe(me, them, min + R() * (max - min))
      this.wait = this.seen.delay
      return
    }
    const o = this.seen
    this.seen = undefined
    if (!me.free) return
    this.aggression = 0.77 * this.aggression + (o.threat || o.under ? 0.23 : 0)
    this.guardBias = 0.76 * this.guardBias + (o.guard ? 0.24 : 0)
    const { dir, d } = o,
      skill = me.energy >= 25 && me.stamina > 10 && l > 0
    const timid = me.hp < 0.32 * me.maxHP && me.hp < them.hp
    const act = (s: string, h: number, k?: Key, low = false, guard = false, duration = 0.25) => {
      this.act(p, s, h * dir, k, low, guard)
      this.hold = duration
    }
    if (R() < [0.23, 0.144, 0.07, 0.035, 0.018][l]) {
      act('观察', 0)
      return
    }
    if (o.threat && d < 282 && R() < 0.21 + 0.156 * l + this.aggression * 0.18) {
      if (me.stamina > 20 && me.dashCD <= 0 && R() < (me.id === 2 ? 0.6 : 0.27)) act('闪避', -1, 'dash')
      else if (me.guard > 11) act('预判防御', 0, undefined, o.low, true, 0.22 + R() * 0.24)
      else act('后撤', -1)
      return
    }
    if (d < 244 && me.energy >= 100 && R() < 0.27 + 0.155 * l) {
      act('终极压制', 0, 'ult')
      return
    }
    if (d < 245 && (me.stamina < 14 || (timid && R() < 0.16) || (me.id === 3 && d < 119 && R() < 0.24))) {
      act('调整距离', -1, undefined, false, false, 0.2 + R() * 0.18)
      return
    }
    if (o.air && d < 178 && l > 1) {
      act('空中追击', 1, 'up')
      p.tap('kick')
      return
    }
    if (d > 198) {
      if (d < 353 && skill && R() < (me.id === 3 ? 0.74 : 0.32) && !me.cd[me.hero.skills[0]])
        act('突进技', 1, 'skill')
      else if (d < 312 && l >= 1 && R() < 0.31) act('抢攻', 1, 'heavy')
      else if (d > 362 && R() < 0.3 + 0.08 * l && me.stamina > 32 && !me.dashCD) act('前冲', 1, 'dash')
      else act('接近', 1, undefined, false, false, Math.max(0.15, (d - 130) / (310 * me.hero.speed)))
      return
    }
    if (!o.recovery && d > 146 && R() < 0.11 + l * 0.029) {
      act('试探', -1, undefined, false, false, 0.13)
      return
    }
    this.chain = R() < [0.1, 0.27, 0.58, 0.78, 0.92][l] ? 1 + Math.floor(R() * (1 + l * 0.62)) : 0
    if (o.recovery || me.punish) {
      act('收招反击', 0, d > 155 ? 'kick' : 'jab')
      return
    }
    if (skill && (R() < 0.23 + 0.05 * l || o.guard)) {
      const index = o.guard || this.guardBias > 0.38 ? 1 : R() < 0.5 ? 2 : 0
      if (!me.cd[me.hero.skills[index]]) {
        act('特殊技', index === 0 ? 1 : 0, 'skill', index === 1)
        return
      }
    }
    if (o.guard || this.guardBias > 0.45) {
      act('破防', 0, R() < 0.55 ? 'kick' : 'heavy', true)
      return
    }
    if (me.id === 1 && R() < 0.42) {
      act('重击', 0, 'heavy')
      return
    }
    if (d < 128 && l >= 2 && R() < 0.2) {
      act('挑空', 0, 'jab', true)
      return
    }
    act('进攻', 0, d > 154 ? 'kick' : R() < (me.id === 0 ? 0.7 : 0.43) ? 'jab' : 'kick')
  }
}
