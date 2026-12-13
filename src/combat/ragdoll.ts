import { distance, type Rig, type Pt } from './skeleton'
import { B } from '../data/balance'
import { clamp } from '../core/loop'
type Joint = keyof Rig
// Verlet 粒子 + 定长约束。跨关节的距离上下限防止反向折叠与躯干塌缩。
export class Doll {
  old: Rig
  links: [Pt, Pt, number, number][] = []
  constructor(
    public rig: Rig,
    vx: number
  ) {
    this.old = JSON.parse(JSON.stringify(rig))
    for (const key of Object.keys(rig) as Joint[]) {
      this.old[key].x -= (vx / 120) * (key === 'head' ? 1.42 : 1)
      this.old[key].y += key === 'head' ? 1.5 : 2.7
    }
    const link = (i: Joint, j: Joint, min?: number, max?: number) => {
      const a = rig[i],
        b = rig[j],
        d = distance(a, b)
      this.links.push([a, b, min ?? d, max ?? d])
    }
    for (const path of [
      'hip waist chest neck head',
      'chest shoulder elbow fist',
      'chest rear arm hand',
      'hip knee foot toe',
      'hip shin heel sole',
      'hip chest head',
      'shoulder rear',
      'rear neck shoulder',
    ]) {
      const ks = path.split(' ') as Joint[]
      for (let j = 1; j < ks.length; j++) link(ks[j - 1], ks[j])
    }
    link('hip', 'head', 69, 89)
    link('hip', 'foot', 44, 108)
    link('hip', 'heel', 41, 108)
    link('shoulder', 'fist', 18, 77)
    link('rear', 'hand', 18, 77)
    link('head', 'knee', 35, 210)
  }
  step(dt: number) {
    for (const key of Object.keys(this.rig) as Joint[]) {
      const p = this.rig[key],
        q = this.old[key],
        x = p.x,
        y = p.y
      p.x += (x - q.x) * 0.992
      p.y += (y - q.y) * 0.992 + B.gravity * dt * dt
      q.x = x
      q.y = y
    }
    for (let i = 0; i < 6; i++) {
      for (const [a, b, min, max] of this.links) {
        const d = distance(a, b) || 0.001,
          f = ((d - clamp(d, min, max)) * 0.5) / d
        const x = (b.x - a.x) * f,
          y = (b.y - a.y) * f
        a.x += x
        a.y += y
        b.x -= x
        b.y -= y
      }
      for (const key of Object.keys(this.rig) as Joint[]) {
        const p = this.rig[key],
          q = this.old[key],
          y = key === 'head' ? -22 : -7
        if (p.y > y) {
          q.y = y + (p.y - q.y) * 0.23
          p.y = y
          q.x += (p.x - q.x) * 0.26
        }
        p.x = clamp(p.x, -B.edge - 50, B.edge + 50)
      }
    }
  }
}
