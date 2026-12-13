import { clamp } from '../core/loop'
import { pt, between, distance, type Rig, type Pt, type Body } from './skeleton'
import { moves, active } from '../data/balance'
export type Zone = { a: Pt; b: Pt; r: number }
const box = (a: Pt, b: Pt, r: number): Zone => ({ a, b, r })
export function hurt(r: Rig) {
  return [
    box(r.head, r.head, 22),
    box(r.neck, r.hip, 18),
    box(r.hip, r.knee, 12),
    box(r.hip, r.shin, 12),
    box(r.knee, r.foot, 10),
    box(r.shin, r.heel, 10),
    box(r.rear, r.arm, 10),
    box(r.shoulder, r.elbow, 10),
  ]
}
export function attack(b: Body, r: Rig): Zone[] {
  const m = moves[b.move]
  if (!m || !active(m, b.frame)) return []
  const tip = r[m.limb],
    d = b.dir
  const start = {
    fist: r.elbow,
    hand: r.arm,
    foot: r.knee,
    heel: r.shin,
    elbow: r.shoulder,
    shoulder: r.chest,
  }[m.limb]
  if (m.area === 'wave') return [box(pt(b.x - m.reach, -15), pt(b.x + m.reach, -15), 36)]
  if (m.area === 'bolt')
    return [box(pt(b.x + d * (m.reach * 0.5), -218), pt(b.x + d * (m.reach * 0.5), -35), m.reach * 0.5)]
  const end = pt(tip.x + (m.limb === 'foot' || m.limb === 'heel' ? 15 : 4) * d, tip.y)
  return [
    box(start, end, m.limb === 'foot' || m.limb === 'heel' ? 18 : 16),
    box(end, pt(end.x + m.reach * d, end.y), m.area ? 22 : 17),
  ]
}
// 胶囊相交：先检查线段相交，再验证端点在另一条线段上的投影距离。
function closest(p: Pt, { a, b }: Zone) {
  const x = b.x - a.x,
    y = b.y - a.y
  return between(a, b, clamp(((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1), 0, 1))
}
function sign(a: Pt, b: Pt, p: Pt) {
  return (b.x - a.x) * (p.y - a.y) - (p.x - a.x) * (b.y - a.y)
}
export function contact(hit: Zone[], body: Zone[]) {
  for (const x of hit)
    for (const y of body) {
      const r = x.r + y.r
      for (const p of [y.a, y.b]) {
        const q = closest(p, x)
        if (distance(p, q) <= r) return between(p, q, 0.45)
      }
      for (const p of [x.a, x.b]) {
        const q = closest(p, y)
        if (distance(p, q) <= r) return between(p, q, 0.5)
      }
      const a = sign(y.a, y.b, x.a),
        b = sign(y.a, y.b, x.b)
      if (a * b < 0 && sign(x.a, x.b, y.a) * sign(x.a, x.b, y.b) < 0) return between(x.a, x.b, a / (a - b))
    }
}
