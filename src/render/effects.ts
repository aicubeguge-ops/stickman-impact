import { type Rig, type Pt, pt, between } from '../combat/skeleton'
import { type Fighter, type Event } from '../combat/fighter'
import { active, moves } from '../data/balance'
import { cfg } from '../core/store'
import { stroke, glow, poly, orb, draw, type C } from './ink'
import { clamp } from '../core/loop'
const TAU = Math.PI * 2
function random(a: number, b: number) {
  return a + Math.random() * (b - a)
}
class Particle {
  x = 0
  y = 0
  vx = 0
  vy = 0
  life = 0
  total = 0
  size = 0
  kind = 0
  color = ''
}
export function lightning(c: C, a: Pt, b: Pt, col: string, scale = 14) {
  let last = a
  for (let j = 1; j <= 11; j++) {
    const next = between(a, b, j / 11)
    if (j < 11) {
      next.x += random(-scale, scale)
      next.y += random(-scale, scale)
    }
    stroke(c, last, next, 6, col + '77')
    stroke(c, last, next, 2, col)
    stroke(c, last, next, 0.75, '#ffffff')
    last = next
  }
}
export class Effects {
  pool = Array.from({ length: 480 }, () => new Particle())
  cursor = 0
  count = 0
  shake = 0
  sign = 1
  flash = 0
  focus = 0
  dark = 0
  impact = 0
  phase = 0
  tags: { x: number; y: number; text: string; col: string; life: number; large: boolean }[] = []
  ghosts: { f: Fighter; r: Rig; life: number }[] = []
  paths = [[] as Pt[], [] as Pt[]]
  ghostTime = [0, 0]
  add(p: Pt, vx: number, vy: number, life: number, size: number, col: string, kind = 0) {
    if (!cfg.particles) return
    const o = this.pool[this.cursor++ % this.pool.length]
    o.x = p.x
    o.y = p.y
    o.vx = vx
    o.vy = vy
    o.total = o.life = life
    o.size = size
    o.kind = kind
    o.color = col
  }
  burst(p: Pt, col: string, k: number, d = 1) {
    const n = (cfg.quality === 1 ? 15 : 37) * k
    for (let i = 0; i < n; i++) {
      const a = i % 3 ? random(-1.1, 1.1) : random(0, TAU),
        v = random(140, 960) * k
      this.add(
        p,
        d * Math.cos(a) * v,
        Math.sin(a) * v,
        random(0.115, 0.38),
        random(0.9, 4.8),
        i % 3 ? col : '#fffbd9',
        i % 6 === 0 ? 3 : 0
      )
    }
    this.add(p, 0, 0, 0.25, 112 * k, col, 1)
    this.add(p, 0, 0, 0.19, 79 * k, col, 4)
  }
  event(e: Event) {
    const { p, f, type, dir, tag, amount } = e,
      m = moves[e.move],
      col = f.color
    const label = (text: string, color = col, large = true) =>
      this.tags.push({
        text,
        col: color,
        life: 0.69,
        large,
        x: p.x + dir * (large ? 0 : 42),
        y: p.y - (large ? 136 : 67),
      })
    switch (type) {
      case 'hit': {
        const k = m.energy === 100 ? 1.55 : m.stop > 0.08 ? 1.13 : m.stop > 0.052 ? 0.85 : 0.64
        this.burst(p, col, k, dir)
        this.sign = dir
        this.shake = k * k * 9
        this.flash = k * 0.082
        this.impact = 0.12 * k
        this.focus = k > 0.9 ? 0.12 : 0.031
        if (k >= 1 || tag) this.dark = 0.155
        if (tag) label(tag, '#eaff48')
        if (cfg.numbers) label(String(amount), '#fff', false)
        break
      }
      case 'block':
      case 'perfect':
      case 'break': {
        const parry = type === 'perfect',
          normal = type === 'block'
        this.burst(p, parry ? '#78fcff' : normal ? '#badfff' : '#ffae48', normal ? 0.51 : 0.96, dir)
        if (!normal) {
          this.dark = 0.32
          this.focus = 0.14
          this.flash = 0.17
          this.shake = 7
          label(parry ? 'PERFECT GUARD' : 'GUARD BREAK', parry ? '#83ffff' : '#ffb66e')
        }
        break
      }
      case 'active':
        if (m.area === 'wave') {
          this.shake = 11
          for (let j = -m.reach; j < m.reach; j += 19)
            this.add(pt(f.x + j, 0), j * 0.8, -random(60, 400), 0.46, random(2, 10), '#ffc59e', 3)
        }
        break
      case 'super':
        this.focus = 0.17
        this.dark = 0.59
        this.flash = 0.18
        this.burst(p, col, 1.24)
        break
      case 'special':
        this.focus = 0.062
        break
      case 'ko':
        this.focus = 0.195
        this.dark = 0.55
        this.shake = 16
        this.flash = 0.25
        break
      case 'wall':
        this.burst(p, '#fff1cb', 0.72)
        this.shake = 6
        break
      case 'land':
      case 'jump':
      case 'dash':
        for (let i = 0; i < 16; i++)
          this.add(
            pt(f.x, 0),
            random(-220, 220),
            random(-130, -12),
            random(0.12, 0.46),
            random(4, 19),
            i % 3 ? '#b0cbe1' : col,
            2
          )
        if (amount > 600) this.shake = 4
    }
  }
  advance(dt: number, players: Fighter[]) {
    this.phase += dt
    this.count = 0
    this.shake *= Math.exp(-dt * 14)
    this.focus *= Math.exp(-dt * 7)
    this.flash = Math.max(0, this.flash - 1.8 * dt)
    this.impact = Math.max(0, this.impact - dt)
    this.dark = Math.max(0, this.dark - dt)
    for (const o of this.pool)
      if (o.life > 0) {
        this.count++
        o.life -= dt
        o.x += o.vx * dt
        o.y += o.vy * dt
        if (o.kind === 3) o.vy += dt * 745
      }
    for (const list of [this.ghosts, this.tags])
      for (let i = list.length - 1; i >= 0; i--) if ((list[i].life -= dt) <= 0) list.splice(i, 1)
    for (const f of players) {
      const m = moves[f.move],
        idx = f.side
      if (
        cfg.ghost &&
        (f.state === 'dash' || f.state === 'roll' || (!!m?.energy && f.frame < m.start + m.active)) &&
        this.phase > this.ghostTime[idx]
      ) {
        this.ghostTime[idx] = this.phase + 0.036
        this.ghosts.push({ f, r: f.rig, life: 0.195 })
      }
      const path = this.paths[idx]
      if (m && f.frame >= m.start * 0.46 && f.frame < m.start + m.active + 2) {
        const tip = f.rig[m.limb]
        path.push(tip)
        if (path.length > 9) path.shift()
        if (m.energy) this.add(tip, random(-150, 150), random(-220, 80), 0.21, 2.5, f.color)
      } else if (path.length) path.shift()
    }
  }
  behind(c: C) {
    c.save()
    for (const o of this.ghosts) {
      c.globalAlpha = o.life * 1.35
      draw(c, o.f, o.r, o.f.color, true)
    }
    c.restore()
  }
  aura(c: C, f: Fighter) {
    const m = moves[f.move],
      r = f.rig,
      col = f.color,
      d = f.dir
    c.save()
    c.globalCompositeOperation = 'lighter'
    const path = this.paths[f.side]
    if (cfg.blur) {
      for (let i = 1; i < path.length; i++) {
        const w = i / path.length
        stroke(c, path[i - 1], path[i], w * 25, col + '55')
        stroke(c, path[i - 1], path[i], w * 3, col + 'ca')
      }
    }
    if (f.blocking) {
      c.strokeStyle = col + 'cf'
      c.lineWidth = 2
      c.beginPath()
      c.ellipse(
        r.chest.x + d * 20,
        r.chest.y,
        43,
        65,
        0,
        -1.25 + (d < 0 ? Math.PI : 0),
        1.25 + (d < 0 ? Math.PI : 0)
      )
      c.stroke()
    }
    if (f.state === 'charge' || m?.energy || f.enhanced) {
      const p = m ? r[m.limb] : r.hand
      glow(c, p, 55 + f.charge * 40, col)
      const v = m?.energy === 100 ? 15 : 7
      for (let i = 0; i < v; i++) {
        const a = (i * TAU) / v + this.phase * 7,
          h = 28 + Math.sin(this.phase * 9 + i) * 12
        stroke(
          c,
          pt(p.x + Math.cos(a) * h, p.y + Math.sin(a) * h),
          pt(p.x + Math.cos(a + 0.22) * h * 0.76, p.y + Math.sin(a + 0.22) * h * 0.76),
          1.7,
          col
        )
      }
      if (f.id === 3 && cfg.particles) lightning(c, p, r.shoulder, col, 9)
      if (m?.energy && active(m, f.frame)) {
        const t = (f.frame - m.start) / m.active
        if (m.area === 'wave') {
          for (const s of [-1, 1]) {
            const end = pt(f.x + s * m.reach, 0)
            poly(c, col + '98', pt(f.x, -46), pt(f.x, -1), end, pt(end.x, -56), pt(end.x - s * 18, -17))
            lightning(c, pt(f.x, -32), end, col)
          }
        } else if (m.area === 'bolt') {
          for (let i = 0; i < (m.energy === 100 ? 5 : 2); i++) {
            const x = f.x + (d * m.reach * (i + 1)) / (m.energy === 100 ? 5 : 2)
            lightning(c, pt(x - d * 80, -540), pt(x, 0), col, 28)
            glow(c, pt(x, -34), 87, col)
          }
        } else if (m.area === 'arc') lightning(c, p, pt(p.x + d * m.reach, p.y), col, 19)
        else {
          const ang = Math.atan2(p.y - r.chest.y, p.x - r.chest.x)
          const radius = Math.hypot(p.x - r.chest.x, p.y - r.chest.y) + m.reach
          for (let i = 0; i < 5; i++) {
            c.lineWidth = 1 + i
            c.strokeStyle = col + (i === 0 ? 'dd' : '51')
            c.beginPath()
            c.arc(
              r.chest.x,
              r.chest.y,
              Math.max(1, radius - i * 6),
              ang - 1.52 * t - 0.21 + i * 0.12,
              ang + 0.44 + i * 0.04
            )
            c.stroke()
          }
        }
      }
    }
    c.restore()
  }
  front(c: C) {
    c.save()
    c.globalCompositeOperation = 'lighter'
    for (const o of this.pool)
      if (o.life > 0) {
        const t = o.life / o.total,
          p = pt(o.x, o.y)
        c.globalAlpha = t
        if (o.kind === 1) {
          c.lineWidth = 1 + t * 5
          c.strokeStyle = o.color
          c.beginPath()
          c.ellipse(p.x, p.y, o.size * (1 - t) * 0.67 + 0.2, o.size * (1 - t) + 0.2, -0.25, 0, TAU)
          c.stroke()
        } else if (o.kind === 2) glow(c, p, o.size * (1.8 - t), o.color, '55')
        else if (o.kind === 3) {
          const w = o.size * t
          poly(c, o.color, pt(p.x - w, p.y + w), pt(p.x, p.y - w), pt(p.x + w * 1.5, p.y))
        } else if (o.kind === 4) {
          glow(c, p, o.size * t, o.color, 'bd')
          for (let i = 0; i < 15; i++) {
            const a = i * 2.4,
              w = o.size * t * (0.56 + Math.cos(i) * 0.4)
            poly(
              c,
              i % 2 ? '#fff' : o.color,
              pt(p.x - t * 8, p.y + t * 4),
              pt(p.x + t * 8, p.y - t * 6),
              pt(p.x + Math.cos(a) * w, p.y + Math.sin(a) * w)
            )
          }
          orb(c, p, 11 * t, '#fff9dc')
        } else stroke(c, p, pt(o.x - o.vx * 0.047 * t, o.y - o.vy * 0.047 * t), o.size * t, o.color)
      }
    c.restore()
    c.save()
    c.textAlign = 'center'
    c.lineWidth = 5
    c.lineJoin = 'round'
    c.strokeStyle = '#061021'
    for (const o of this.tags) {
      c.globalAlpha = clamp(o.life * 3, 0, 1)
      c.font = 'italic ' + (o.large ? 26 : 32) + 'px Anton, sans-serif'
      c.fillStyle = o.col
      const y = o.y - 44 * (0.69 - o.life)
      c.strokeText(o.text, o.x, y)
      c.fillText(o.text, o.x, y)
    }
    c.restore()
  }
}
