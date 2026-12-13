import { Pad } from '../core/input'
import { B, moves, active, pulse } from '../data/balance'
import { STEP } from '../core/loop'
import { attack, hurt, contact } from './collision'
import { Fighter, type Emit } from './fighter'
import { separate } from './motion'
import { skeleton, type Pt } from './skeleton'
import { Doll } from './ragdoll'
export type Mode = 'cpu' | 'local' | 'arcade' | 'survival' | 'train'
export type Rules = { mode: Mode; rounds: number; time: number; hp: number }
export type Practice = {
  hp: boolean
  energy: boolean
  stamina: boolean
  bot: number
  hit: boolean
  hurt: boolean
  frame: boolean
  speed: number
}
export const practice = (): Practice => ({
  hp: true,
  energy: true,
  stamina: true,
  bot: 0,
  hit: false,
  hurt: false,
  frame: false,
  speed: 1,
})
type Hit = {
  a: Fighter
  b: Fighter
  p: Pt
  id: string
  n: number
  dir: number
  counter: boolean
  charge: number
}
function scan(a: Fighter, b: Fighter): Hit | undefined {
  const m = moves[a.move]
  if (!m || !active(m, a.frame) || a.last === pulse(m, a.frame) || b.protect > 0) return
  const p = contact(attack(a, a.rig), hurt(b.rig))
  if (!p) return
  if (b.safe) {
    if (b.move === 'reversal' && b.frame < moves.reversal.start) {
      b.frame = moves.reversal.start - 1
      b.signal('perfect', p)
    }
    return
  }
  return {
    a,
    b,
    p,
    id: a.move,
    n: pulse(m, a.frame),
    dir: a.dir,
    counter: !!b.move && b.frame < moves[b.move].start,
    charge: a.charge,
  }
}
export function scale(combo: number) {
  return Math.max(B.minScale, Math.pow(B.decay, combo))
}
export class Match {
  fighters: [Fighter, Fighter]
  phase: 'intro' | 'play' | 'ko' | 'over' = 'intro'
  phaseAge = 0
  freeze = 0
  slow = 0
  time = 99
  duration = 0
  round = 1
  winner = -1
  first = true
  training = practice()
  aiState = '—'
  think?: (dt: number) => void
  constructor(
    public rules: Rules,
    ids: number[],
    colors: string[],
    pads: Pad[],
    emit: Emit = () => {}
  ) {
    this.fighters = [
      new Fighter(ids[0], 0, colors[0], pads[0], emit),
      new Fighter(ids[1], 1, colors[1], pads[1], emit),
    ]
    this.begin()
  }
  begin() {
    const train = this.rules.mode === 'train'
    this.time = train ? 0 : this.rules.time
    this.first = true
    this.freeze = this.slow = 0
    this.phase = train ? 'play' : 'intro'
    this.phaseAge = 0
    this.winner = -1
    for (const f of this.fighters) f.reset(this.rules.hp, train ? 100 : 30)
    this.fighters[0].signal('round')
  }
  resetPositions() {
    if (this.phase !== 'play') this.begin()
    for (const f of this.fighters) {
      f.x = f.side ? 130 : -130
      f.dir = f.side ? -1 : 1
      f.y =
        f.vx =
        f.vy =
        f.combo =
        f.comboTime =
        f.damage =
        f.inv =
        f.protect =
        f.stun =
        f.punish =
        f.charge =
        f.airCount =
        f.guardAge =
          0
      f.pose = undefined
      f.doll = undefined
      f.pad.reset()
      f.change('idle')
      f.rig = skeleton(f)
    }
    this.freeze = 0
  }
  resolve({ a, b, p, id, n, dir, counter, charge }: Hit) {
    const m = moves[id],
      final = n === m.hits - 1
    a.last = n
    a.connected = true
    if (
      b.blocking &&
      (m.level !== 'low' || b.pad.has('down')) &&
      (m.level !== 'high' || !b.pad.has('down'))
    ) {
      if (b.guardAge <= B.parry && b.state !== 'block') {
        b.stat.perfect++
        b.change('parry')
        b.punish = 0.55
        b.inv = 0.16
        b.energy = Math.min(100, b.energy + 18)
        a.change('hurt')
        a.stun = 0.36
        a.vx = -dir * 200
        b.signal('perfect', p)
        this.freeze = 0.105
        return
      }
      b.guard -= m.guard
      b.guardWait = 0.9
      if (b.guard <= 0) {
        b.shatter()
        this.freeze = 0.104
        return
      }
      b.change('block')
      b.stun = 0.139
      b.vx = dir * (final ? m.push * 0.45 : 52)
      b.energy = Math.min(100, b.energy + 4)
      b.signal('block', p)
      this.freeze = 0.044
      return
    }
    const armor =
      b.move &&
      ((moves[b.move].armor && b.frame < moves[b.move].start) ||
        (b.id === 1 && ['heavy', 'charged'].includes(b.move) && b.frame > 6)) &&
      !m.energy
    const critical = id === 'charged' || id === 'smash' || (counter && m.damage >= 90)
    const raw =
      m.damage *
      a.hero.power *
      scale(a.combo) *
      (counter ? 1.15 : 1) *
      (id === 'charged' ? 1 + charge * 0.47 : 1) *
      (a.enhanced > 0 && !m.energy ? 1.2 : 1)
    const damage = Math.round(raw * (armor ? 0.68 : 1))
    if (!(this.rules.mode === 'train' && this.training.hp)) b.hp = Math.max(0, b.hp - damage)
    b.hpWait = 0.33
    b.hitTint = 0.104
    a.combo++
    a.damage += damage
    a.comboTime = B.comboTime
    a.stat.hits++
    a.stat.max = Math.max(a.stat.max, a.combo)
    a.stat.damage += damage
    a.stat.peak = Math.max(a.stat.peak, damage)
    a.energy = Math.min(
      100,
      a.energy + (m.energy ? (m.energy === 100 ? 0 : 25 / m.hits) : 10 + damage * 0.06) * a.hero.energy
    )
    b.energy = Math.min(100, b.energy + damage * 0.125 * b.hero.energy)
    const forced = a.combo >= B.maxCombo || b.airCount >= B.airLimit
    if (!armor) {
      const airborne = (m.lift !== 0 && final) || b.y < 0 || forced
      if (b.state !== 'launch') {
        b.wall = b.bounce = false
      }
      b.change(airborne ? 'launch' : 'hurt')
      b.stun = m.stun
      b.vx = (dir * (final ? m.push : 53)) / b.hero.mass
      if (airborne) {
        b.airCount++
        b.vy = forced ? 460 : final && m.lift ? -m.lift : -220
        if (!b.y) b.y = -1
      }
      if (forced) {
        b.protect = 0.86
        b.vx = dir * 480
      }
    }
    const tag = armor
      ? '霸体'
      : counter
        ? 'COUNTER'
        : critical
          ? 'CRITICAL'
          : this.first
            ? 'FIRST HIT'
            : a.combo >= 5 && final
              ? 'EXCELLENT'
              : ''
    a.signal('hit', p, damage, tag, id, dir)
    this.first = false
    this.freeze = Math.max(this.freeze, final ? m.stop : 0.044)
  }
  end(winner: number) {
    this.winner = winner
    this.phase = 'ko'
    this.phaseAge = 0
    this.slow = 0.57
    this.freeze = 0.16
    for (const f of this.fighters) {
      if (f.side === winner) {
        f.wins++
        f.change('win')
        f.vx = 0
      } else if (f.hp <= 0) {
        f.change('ko')
        f.doll = new Doll(f.rig, -f.dir * 430)
      } else {
        f.change('down')
        f.vx = 0
      }
      f.pad.reset()
    }
    this.fighters[Math.max(winner, 0)].signal('ko')
  }
  step(dt = STEP) {
    if (this.phase === 'over') return
    if (this.freeze > 0) {
      this.freeze = Math.max(0, this.freeze - dt)
      return
    }
    this.phaseAge += dt
    const [a, b] = this.fighters
    if (this.phase === 'intro') {
      for (const f of this.fighters) {
        f.clock += dt
        f.x = (209 + Math.max(0, 1 - this.phaseAge * 2.6) ** 2 * 175) * f.dir * -1
        f.rig = skeleton(f)
        f.pad.tick(dt)
      }
      if (this.phaseAge >= 1.92) {
        this.phase = 'play'
        this.phaseAge = 0
        a.signal('fight')
      }
      return
    }
    if (this.phase === 'ko') {
      const step = this.phaseAge < this.slow ? dt * 0.4 : dt
      for (const f of this.fighters) {
        f.delayHP = Math.max(f.hp, f.delayHP - step * f.maxHP)
        f.clock += step
        f.age += step
        if (f.doll) {
          f.doll.step(step)
          f.x = f.rig.hip.x
        } else {
          f.y = Math.min(0, f.y + step * 560)
          f.rig = skeleton(f)
        }
      }
      if (this.phaseAge > 2.35) {
        if (this.winner >= 0 && this.fighters[this.winner].wins > this.rules.rounds / 2) this.phase = 'over'
        else {
          this.round++
          this.begin()
        }
      }
      return
    }
    this.duration += dt
    if (this.rules.mode === 'train')
      for (const f of this.fighters) {
        if (this.training.hp) f.hp = f.maxHP
        if (this.training.energy) f.energy = 100
        if (this.training.stamina) f.stamina = 100
      }
    this.think?.(dt)
    a.tick(b, dt)
    b.tick(a, dt)
    separate(a, b)
    a.sample(dt)
    b.sample(dt)
    // 命中先取同一帧快照，再结算，允许交换打击和双 KO。
    const left = scan(a, b),
      right = scan(b, a)
    if (left) this.resolve(left)
    if (right) this.resolve(right)
    if (this.time > 0) this.time = Math.max(0, this.time - dt)
    if (!a.hp || !b.hp || (!this.time && this.rules.time && this.rules.mode !== 'train')) {
      const cmp = a.hp * b.maxHP - b.hp * a.maxHP
      this.end(cmp === 0 ? -1 : cmp > 0 ? 0 : 1)
    }
  }
}
