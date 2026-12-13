import { B, heroes } from '../data/balance'
import { clamp } from '../core/loop'
import type { Body } from './skeleton'
export function gravity(f: Body, dt: number) {
  f.x += f.vx * dt
  const wall = Math.abs(f.x) > B.edge
  f.x = clamp(f.x, -B.edge, B.edge)
  if (f.y < 0 || f.vy) {
    f.vy += B.gravity * dt
    f.y += f.vy * dt
    if (f.y >= 0) {
      f.y = 0
      return { wall, land: true }
    }
  }
  return { wall, land: false }
}
export function separate(a: Body, b: Body) {
  if (Math.abs(a.y - b.y) > 114 || [a, b].some((f) => ['down', 'roll', 'ko'].includes(f.state))) return
  const [l, r] = a.x < b.x ? [a, b] : [b, a]
  const gap = B.push - (r.x - l.x)
  if (gap <= 0) return
  const middle = clamp((l.x + r.x) / 2, -B.edge + B.push / 2, B.edge - B.push / 2)
  l.x = middle - B.push / 2
  r.x = middle + B.push / 2
}
export function locomotion(f: Body, h: number, dt: number) {
  const run = h * f.dir > 0 && f.age > 0.36 && ['walk', 'run'].includes(f.state)
  const target = h * B.walk * (run ? 1.44 : 1) * heroes[f.id].speed
  f.vx += clamp(target - f.vx, -dt * 4000, dt * 4000)
  f.walk += (dt * f.vx * f.dir) / (run ? 39 : 28)
  return h ? (run ? 'run' : 'walk') : Math.abs(f.vx) > 50 ? 'stop' : 'idle'
}
