import { Pad, type Key } from '../core/input'
import { B, heroes, moves, length, pulse } from '../data/balance'
import { clamp, smooth } from '../core/loop'
import { gravity, locomotion } from './motion'
import { pt, skeleton, posture, type Pose, type Pt, type Rig } from './skeleton'
import { Doll } from './ragdoll'
export const stats = () => ({ damage: 0, max: 0, peak: 0, hits: 0, attempts: 0, perfect: 0, skills: 0 })
export type Event = {
  type: string
  f: Fighter
  p: Pt
  amount: number
  tag: string
  move: string
  dir: number
}
export type Emit = (event: Event) => void
export const neutral = [
  'idle',
  'walk',
  'run',
  'crouch',
  'air',
  'turn',
  'stop',
  'land',
  'guard',
  'lowGuard',
  'parry',
]
export class Fighter {
  dir = 1
  x = 0
  y = 0
  vx = 0
  vy = 0
  clock = 0
  age = 0
  walk = 0
  state = 'idle'
  move = ''
  frame = 0
  charge = 0
  last = -1
  connected = false
  enhanced = 0
  hp = 0
  maxHP = 0
  delayHP = 0
  hpWait = 0
  energy = 30
  guard = 100
  stamina = 100
  guardAge = 10
  guardWait = 0
  rest = 0
  inv = 0
  stun = 0
  dashCD = 0
  protect = 0
  punish = 0
  hitTint = 0
  bounce = false
  wall = false
  combo = 0
  damage = 0
  comboTime = 0
  airCount = 0
  wins = 0
  stat = stats()
  cd: Record<string, number> = {}
  rig: Rig
  doll?: Doll
  info = ''
  infoTime = 0
  pose?: Pose
  from?: Pose
  blend = 0
  // 用上一姿势过渡到新状态。进入有效帧前结束混合，保证碰撞区和画面严格一致。
  sample(dt: number) {
    const target = posture(this)
    this.blend = Math.max(0, this.blend - dt)
    if (this.from && this.blend > 0) {
      const d = this.move ? Math.min(0.063, moves[this.move].start / (60 * this.hero.rate)) : 0.063
      const t = smooth(clamp(this.age / d, 0, 1))
      this.pose = target.map((v, i) => this.from![i] + (v - this.from![i]) * t) as Pose
    } else this.pose = target
    this.rig = skeleton(this, this.pose)
  }
  get hero() {
    return heroes[this.id]
  }
  get free() {
    return neutral.includes(this.state)
  }
  get blocking() {
    return ['guard', 'lowGuard', 'block', 'parry'].includes(this.state)
  }
  get safe() {
    return this.inv > 0 || ['down', 'rise', 'ko'].includes(this.state)
  }
  constructor(
    public id: number,
    public side: number,
    public color: string,
    public pad = new Pad(),
    public emit: Emit = () => {}
  ) {
    this.rig = skeleton(this)
    this.reset(1)
  }
  reset(hp: number, energy = 30) {
    this.x = this.side ? 209 : -209
    this.dir = this.side ? -1 : 1
    this.y = this.vy = this.vx = 0
    this.hp = this.delayHP = this.maxHP = Math.round(this.hero.hp * hp)
    this.energy = energy
    this.guard = this.stamina = 100
    this.doll = undefined
    this.cd = {}
    this.combo =
      this.comboTime =
      this.airCount =
      this.damage =
      this.inv =
      this.protect =
      this.stun =
      this.punish =
      this.rest =
      this.guardWait =
        0
    this.dashCD = this.hitTint = this.hpWait = this.enhanced = this.infoTime = this.charge = 0
    this.guardAge = 0
    this.wall = this.bounce = false
    this.pad.reset()
    this.pose = undefined
    this.change('idle')
    this.rig = skeleton(this)
  }
  change(s: string) {
    this.from = this.pose
    this.blend = 0.063
    this.state = s
    this.age = 0
    if (s !== 'attack') {
      this.move = ''
      this.frame = 0
    }
  }
  signal(
    type: string,
    p = pt(this.x, this.y - 100),
    amount = 0,
    tag = '',
    move = this.move,
    dir = this.dir
  ) {
    this.emit({ type, f: this, p, amount, tag, move, dir })
  }
  hint(text: string) {
    this.info = text
    this.infoTime = 0.8
  }
  canCancel(k: Key) {
    const m = moves[this.move]
    if (!m || !this.connected || this.frame < m.cancel || this.frame > m.cancel + 10) return false
    if (k === 'ult') return m.energy < 100
    if (m.energy) return false
    if (k === 'skill' || k === 'dash') return true
    if (k === 'up') return this.move === 'upper' || this.move === 'high'
    return ['jab', 'hook', 'kick', 'side', 'air', 'upper', 'low', 'rush'].includes(this.move)
  }
  choose(k: Key, forward: boolean, down: boolean) {
    const air = this.y < 0 || this.state === 'air'
    const prev = this.move
    if (k === 'skill') return this.hero.skills[down ? 1 : forward ? 0 : 2]
    if (k === 'ult') return this.hero.skills[3]
    if (k === 'jab')
      return this.punish
        ? 'counter'
        : air
          ? 'air'
          : down
            ? 'upper'
            : prev === 'jab'
              ? 'hook'
              : prev === 'hook'
                ? 'elbow'
                : prev === 'kick'
                  ? 'hook'
                  : 'jab'
    if (k === 'kick')
      return air
        ? 'fly'
        : down
          ? 'low'
          : prev === 'kick'
            ? 'side'
            : prev === 'side'
              ? 'high'
              : prev === 'hook'
                ? 'spin'
                : forward
                  ? 'side'
                  : 'kick'
    return air
      ? 'dive'
      : down
        ? 'axe'
        : forward || this.state === 'dash' || this.state === 'run'
          ? 'rush'
          : 'heavy'
  }
  start(id: string, free = false) {
    const m = moves[id]
    if (!free) {
      if (this.energy < m.energy) {
        this.hint('能量不足')
        return false
      }
      if (this.cd[id] > 0) {
        this.hint('冷却中')
        return false
      }
      if (this.stamina < m.cost) {
        this.hint('耐力不足')
        return false
      }
      this.energy -= m.energy
      this.stamina -= m.cost
      this.rest = 0.4
      if (m.cd) {
        this.cd[id] = m.cd
        this.stat.skills++
      }
    }
    if (this.connected && this.move && m.energy === 100 && this.combo > 0) {
      // 追加终极技的演出前摇不消耗已确认连段的剩余判定时间。
      this.comboTime = Math.max(this.comboTime, m.start / (60 * this.hero.rate) + 0.075)
    }
    this.change('attack')
    this.move = id
    this.frame = 0
    this.last = -1
    this.connected = false
    this.punish = 0
    if (!this.y) this.vx = 0
    if (id !== 'charged') this.charge = 0
    this.stat.attempts += m.hits
    this.inv = Math.max(this.inv, (m.inv || 0) / (60 * this.hero.rate))
    if (id === 'thunder') this.enhanced = 4
    this.signal(m.energy === 100 ? 'super' : m.energy ? 'special' : 'swing')
    return true
  }
  controls(enemy: Fighter, dt: number) {
    const p = this.pad,
      h = p.x,
      down = p.has('down')
    if (!p.has('guard')) this.guardAge = 0
    else this.guardAge += dt
    if (this.free && this.x !== enemy.x && this.dir !== Math.sign(enemy.x - this.x)) {
      this.dir *= -1
      if (!this.y) this.change('turn')
    }
    for (let i = 0; i < p.buffer.length; i++) {
      const { key: k, x, down: low } = p.buffer[i]
      if (!this.free && !this.canCancel(k) && !(this.state === 'dash' && this.age > 0.065)) continue
      if (k === 'up' && this.y < 0) continue
      p.buffer.splice(i, 1)
      if (k === 'up') {
        this.change('load')
        this.vx = h * 335
        return
      }
      if (k === 'dash') {
        if (this.stamina < B.evadeCost || this.dashCD > 0) {
          this.hint('闪避未就绪')
          return
        }
        this.change(low ? 'roll' : 'dash')
        this.vx = (x || -this.dir) * B.dash
        this.inv = this.id === 2 ? 0.23 : low ? 0.2 : 0.125
        this.dashCD = 0.52
        this.stamina -= B.evadeCost
        this.rest = 0.44
        this.signal('dash')
        return
      }
      const id = this.choose(k, x * this.dir > 0, low)
      if (this.start(id)) return
    }
    if (!this.free) return
    if (this.y < 0 || this.state === 'air') {
      this.vx += (h * 330 - this.vx) * dt * 5.8
      return
    }
    if (p.has('guard') && this.guard > 0) {
      const state = down ? 'lowGuard' : 'guard'
      if (!this.blocking || this.state !== state) this.change(state)
      this.vx = 0
      this.guard -= B.drain * dt
      this.guardWait = 0.64
      if (this.guard <= 0) this.shatter()
      return
    }
    if (this.state === 'land' && this.age < 0.095 && !h) return
    if (this.state === 'turn' && this.age < 0.085 && !h) return
    const s = down ? 'crouch' : locomotion(this, h, dt)
    if (down) this.vx = 0
    if (s !== this.state) {
      const a = this.age
      this.change(s)
      if (s === 'run') this.age = a
    }
  }
  shatter() {
    this.guard = 0
    this.stun = 0.86
    this.change('break')
    this.guardWait = 0.88
    this.signal('break', this.rig.chest)
  }
  animate(enemy: Fighter, dt: number) {
    const id = this.move,
      m = moves[id],
      before = this.frame
    this.frame += dt * 60 * this.hero.rate
    if (id === 'heavy' && this.frame >= 10 && this.pad.has('heavy') && this.stamina >= 8) {
      this.change('charge')
      this.charge = 0.15
      this.signal('charge')
      return
    }
    const f = this.frame
    if (m.rise && before < (id === 'mountain' ? 2 : 5) && f >= (id === 'mountain' ? 2 : 5))
      this.vy = -m.rise
    const phase = (v: number) => smooth(clamp((v / m.start - 0.22) / 1.01, 0, 1))
    // 根运动在接近对手时刹住，避免前臂穿过目标才开始判定。
    const distance = (enemy.x - this.x) * this.dir
    const reach =
      id === 'upper'
        ? 94
        : m.limb === 'shoulder' || m.limb === 'elbow'
          ? 89
          : m.limb === 'foot' || m.limb === 'heel'
            ? 129
            : 134
    const advance = m.step * (phase(f) - phase(before))
    this.x += this.dir * (distance > 0 ? Math.min(advance, Math.max(0, distance - reach)) : advance)
    if (m.hits > 1 && f >= m.start && f < m.start + m.active && pulse(m, f) !== pulse(m, before)) {
      const n = pulse(m, f)
      if (id === 'night' || id === 'storm') {
        if (Math.abs(enemy.x - this.x) < (id === 'night' ? 530 : 347)) {
          this.dir *= -1
          this.x = enemy.x - this.dir * (id === 'night' ? 117 : 128)
          this.y = Math.min(0, enemy.y)
          this.vy = 0
          this.signal('dash')
        }
      }
    }
    if (id === 'blink' && before < 10 && f >= 10) {
      if (Math.abs(this.x - enemy.x) < 395) {
        this.dir *= -1
        this.x = enemy.x - this.dir * 120
      } else this.x += this.dir * 226
      this.signal('dash')
    }
    if (before < m.start && f >= m.start) this.signal('active')
    if (f >= length(m)) {
      this.change(this.y < 0 ? 'air' : 'idle')
      this.charge = 0
    }
  }
  tick(enemy: Fighter, dt: number) {
    this.clock += dt
    this.age += dt
    for (const k of [
      'inv',
      'stun',
      'dashCD',
      'protect',
      'punish',
      'guardWait',
      'rest',
      'hpWait',
      'infoTime',
      'hitTint',
      'enhanced',
    ] as const)
      this[k] = Math.max(0, this[k] - dt)
    for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt)
    if (!this.hpWait) this.delayHP = Math.max(this.hp, this.delayHP - dt * this.maxHP * 0.83)
    if (this.comboTime > 0 && (this.comboTime -= dt) <= 0) {
      this.combo = 0
      this.damage = 0
    }
    if (!this.guardWait && !this.blocking) this.guard = Math.min(100, this.guard + dt * B.guardRegen)
    if (!this.rest) this.stamina = Math.min(100, this.stamina + dt * B.staminaRegen)
    this.energy = Math.min(100, this.energy + dt * (this.id === 3 ? 3.5 : 1.35))
    if (this.doll) {
      this.doll.step(dt)
      this.rig = this.doll.rig
      this.x = this.rig.hip.x
      return
    }
    if (['hurt', 'block', 'break', 'launch'].includes(this.state)) {
      if (!this.stun && this.state !== 'launch') {
        if (this.state === 'break') this.guard = 54
        this.change(this.y < 0 ? 'air' : 'idle')
      }
      this.vx *= Math.exp(-dt * (this.y < 0 ? 1.65 : 5.85))
    }
    if (this.state === 'charge') {
      this.charge = Math.min(B.charge, this.charge + dt)
      if (!this.pad.has('heavy') || this.charge >= B.charge) {
        this.stamina -= 8
        this.stat.attempts--
        this.start('charged', true)
      }
    }
    if (this.state === 'load' && this.age > 0.051) {
      this.vy = -B.jump
      this.change('air')
      this.signal('jump')
    }
    if (this.state === 'down' && this.age > 0.31) {
      this.change('rise')
      this.inv = 0.55
    }
    if (this.state === 'rise' && this.age > 0.27) this.change('idle')
    if (this.state === 'dash' || this.state === 'roll') {
      this.vx *= Math.exp(-dt * 3.4)
      if (this.age > (this.state === 'roll' ? 0.32 : 0.203)) {
        this.vx *= 0.24
        this.change(this.y < 0 ? 'air' : 'stop')
      }
    }
    this.controls(enemy, dt)
    if (this.move) this.animate(enemy, dt)
    const { wall, land } = gravity(this, dt)
    if (wall && this.state === 'launch' && !this.wall) {
      this.wall = true
      this.vx *= -0.58
      this.vy = -310
      this.signal('wall')
    }
    if (land) {
      this.signal('land', pt(this.x, 0), this.vy)
      if (this.state === 'launch') {
        if (!this.bounce && this.vy > 596) {
          this.bounce = true
          this.vy *= -0.31
          this.vx *= 0.61
        } else {
          this.change('down')
          this.vx = this.vy = 0
          this.inv = 0.34
          this.airCount = 0
        }
      } else {
        this.vy = 0
        this.airCount = 0
        if (this.free) this.change('land')
      }
    }
    this.pad.tick(dt)
  }
}
