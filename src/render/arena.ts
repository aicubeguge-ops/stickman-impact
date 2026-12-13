import { signature } from './signature'
import { clamp, mix, type Display } from '../core/loop'
import { cfg } from '../core/store'
import { moves, B } from '../data/balance'
import { attack, hurt, type Zone } from '../combat/collision'
import type { Match } from '../combat/match'
import { draw, shadow, stroke, glow, type C } from './ink'
import { background } from './stage'
import { Effects } from './effects'
function zones(c: C, zones: Zone[], color: string) {
  c.save()
  c.lineCap = 'round'
  for (const z of zones) {
    stroke(c, z.a, z.b, 2 * z.r + 2, color + '82')
    stroke(c, z.a, z.b, 2 * z.r, color + '33')
  }
  c.restore()
}
export class Camera {
  x = 0
  z = 1
  rise = 0
  scene(view: Display, g: Match, fx: Effects, index: number, t: number, dt: number, debug: boolean) {
    const { w, h, ctx: c } = view,
      [a, b] = g.fighters
    const mid = (a.x + b.x) * 0.5,
      diff = Math.abs(a.x - b.x)
    const ease = 1 - Math.exp(-dt * 8),
      safe = Math.min(w / (diff + 295), h / (375 - Math.min(a.y, b.y)))
    this.z = Math.min(safe, mix(this.z, Math.min(1.4, 1.53 - diff * 0.00037, safe) + fx.focus, ease))
    const room = Math.max(0, B.edge + 165 - (w * 0.5) / this.z)
    const drift = Math.max(0, (w / this.z - diff - 272) * 0.5)
    this.x = clamp(clamp(mix(this.x, mid, ease), mid - drift, mid + drift), -room, room)
    this.rise = mix(this.rise, clamp(-Math.min(a.y, b.y) * 0.22, 0, 52), ease)
    background(c, w, h, index, t, this.x, this.z)
    c.save()
    if (fx.dark || a.move === 'night' || b.move === 'night') {
      c.globalAlpha = a.move === 'night' || b.move === 'night' ? 0.74 : clamp(fx.dark * 1.86, 0, 0.6)
      c.fillStyle = '#00051b'
      c.fillRect(0, 0, w, h)
      c.globalAlpha = 1
    }
    const j = cfg.shake ? fx.shake : 0
    const floor = h * 0.81 + this.rise
    c.translate(
      w / 2 - this.x * this.z + j * fx.sign * Math.cos(fx.phase * 83),
      floor + j * 0.65 * Math.sin(fx.phase * 121)
    )
    c.scale(this.z, this.z)
    for (const f of [a, b]) {
      shadow(c, f.x, f.y, f.color, index === 1)
      if (index === 0 && cfg.quality !== 1) {
        c.save()
        c.scale(1, -0.46)
        c.globalAlpha = 0.165
        draw(c, f, f.rig, f.color, true)
        c.restore()
      }
    }
    fx.behind(c)
    for (const f of a.move ? [b, a] : [a, b]) {
      const r = f.rig
      if (cfg.particles && cfg.quality !== 1) signature(c, f, fx.phase)
      if (f.move && moves[f.move].energy) glow(c, r.hip, 116, f.color, '53')
      c.save()
      if (f.protect || f.state === 'rise') c.globalAlpha = 0.64
      draw(c, f, r, f.color)
      if (f.hitTint && cfg.flash && g.phase === 'play') {
        c.globalAlpha = f.hitTint * 2.2
        draw(c, f, r, '#ffffff', true)
      }
      c.restore()
      fx.aura(c, f)
      if (debug || g.training.hurt) zones(c, hurt(r), '#65ff8a')
      if (debug || g.training.hit) zones(c, attack(f, r), '#ff4a3a')
      if (debug) {
        c.strokeStyle = '#eed634'
        c.strokeRect(f.x - B.push / 2, f.y - 114, B.push, 114)
      }
    }
    fx.front(c)
    c.restore()
    if (cfg.flash && fx.flash) {
      c.fillStyle = 'rgba(255,249,220,' + fx.flash + ')'
      c.fillRect(0, 0, w, h)
    }
  }
}
