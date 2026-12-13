import { clamp, mix, smooth, type Display } from '../core/loop'
import { model, pt, skeleton, type Pose, type Pt } from '../combat/skeleton'
import { heroes, moves } from '../data/balance'
import { cfg } from '../core/store'
import { type C, glow, poly, stroke, draw, shadow, scarf } from './ink'
import { background } from './stage'
const cyan = '#13eaff',
  orange = '#ff5726'
const combo: Pose[][] = [
  [
    [-1, 83, 31, 83, -17, -45, 31, 52, -6, -81, -16, 17],
    [3, 83, 32, -34, 32, 81, -16, 60, -6, -81, -18, -17],
  ],
  [
    [17, 89, -28, 41, 12, -52, 23, 124, -124, -68, -49, 13],
    [4, 82, 20, 43, -22, 20, -18, 60, -6, -67, -10, 17],
  ],
  [
    [0, 79, 28, 32, -18, 12, -23, 50, -7, -66, -8, 15],
    [10, 92, -25, -39, 37, 47, 12, -32, -6, 113, -129, -8],
  ],
  [
    [1, 73, 41, 79, -25, -56, 32, 56, -7, -79, -14, 16],
    [1, 83, 32, -44, 20, 78, -16, 50, -7, -70, -10, -16],
  ],
]
const ready: Pose[] = [
  [-2, 81, 19, 54, -14, -18, 26, 50, -7, -60, -7, 16],
  [-4, 74, 22, 49, -6, 11, -7, 53, -7, -58, -7, 14],
]
const ease = (t: number) => smooth(clamp(t, 0, 1))
function slash(c: C, p: Pt, d: number, col: string, t: number) {
  c.save()
  c.translate(p.x, p.y)
  c.scale(-d, 1)
  for (let j = 0; j < 12; j++) {
    const x = (j * 97 + t * 122) % 330,
      l = 60 + ((j * 7) % 75),
      y = 12 + j * 5
    poly(
      c,
      col + (j % 3 ? '8a' : 'ce'),
      pt(x, y - 6 - x * 0.25),
      pt(x + l, y - 10 - (x + l) * 0.25),
      pt(x + 5, y - 9 - x * 0.25)
    )
  }
  for (let j = 0; j < 6; j++) {
    const y = j * 14 - 22
    c.beginPath()
    c.moveTo(0, 0)
    c.quadraticCurveTo(97, y - 2, 164, -22 + y)
    c.bezierCurveTo(219, -32 + y, 308, -89 + y, 403, -44 + y)
    c.quadraticCurveTo(350, -95 + y * 1.36, 161, -18 + y)
    c.quadraticCurveTo(90, 14 + y, 0, 0)
    c.fillStyle = col + (j % 2 ? '7e' : 'b1')
    c.fill()
  }
  c.restore()
}
function clash(c: C, p: Pt, t: number, k: number) {
  c.save()
  c.translate(p.x, p.y)
  c.globalCompositeOperation = 'lighter'
  glow(c, pt(0, 0), 74 * k, '#ffeeae', '83')
  const seed = (i: number) => Math.sin(i * 897.354) * 0.5 + 0.5
  for (let j = 0; j < 93; j++) {
    const a = j * 2.4,
      d = Math.cos(a),
      v = Math.sin(a),
      r = seed(j + 13)
    const u = (r + t * (0.36 + seed(j + 3) * 0.52)) % 1
    const x = (22 + u * 186) * d,
      y = (17 + u * 142) * v
    c.globalAlpha = (1 - u) * k
    const col = j % 5 === 2 ? '#fffad5' : d < 0 ? '#40f8ff' : '#ff872e'
    if (j % 4 === 1) glow(c, pt(x, y), 9, col)
    const l = j % 5 === 0 ? 93 : 10 + r * 26
    poly(c, col, pt(x, y), pt(x + l * d, y + l * v), pt(x - v * (2 + r * 2), y + d * (2 + r * 2)))
  }
  c.globalAlpha = k
  for (let i = 0; i < 23; i++) {
    const a = i * 1.43,
      l = (11 + seed(i) * 48) * (0.93 + 0.16 * Math.sin(t * 7 + i))
    const x = Math.cos(a),
      y = Math.sin(a)
    poly(c, i % 3 === 0 ? '#ff9c28' : '#fffeda', pt(y * 3, -x * 3), pt(x * l, y * l), pt(-y * 3, x * 3))
  }
  glow(c, pt(0, 0), 25, '#f7ffff', 'b0')
  c.restore()
}
export function menu(view: Display, time: number, index: number) {
  const { w, h, ctx: c } = view,
    portrait = innerWidth <= innerHeight
  const vh = portrait ? h * 0.6 : h
  background(c, w, h, index, time, Math.sin(time * 0.36) * 58, 1, true)
  const x = w * (portrait ? 0.5 : 0.674),
    y = portrait ? h * 0.49 : vh * 0.777,
    K = Math.min(w / (portrait ? 528 : 777), portrait ? h / 718 : vh / 324)
  c.save()
  c.translate(x, y)
  c.scale(K, K)
  const moment = (time + 0.9) / 3.12,
    i = Math.floor(moment) % 4,
    s = moment % 1
  const strength = ease((s - 0.15) / 0.093) * (1 - ease((s - 0.76) / 0.2))
  const impact = clamp((s - 0.216) / 0.03, 0, 1) * (1 - ease((s - 0.765) / 0.08))
  const v = Math.sin(time * 3.6) * 1.9
  const center = i === 1 ? -28 : i === 2 ? 13 : 0
  for (let j = 0; j < 2; j++) {
    const d = j ? -1 : 1,
      col = j ? orange : cyan
    const pose = combo[i][j].map((q, n) => mix(ready[j][n], q, strength)) as Pose
    pose[1] += v
    const lunge = i === 1 ? (j ? 107 : 153) : i === 2 ? (j ? 130 : 92) : i === 0 ? (j ? 144 : 141) : 149
    const flying = i === 1 && !j
    const b = model(j, -d * mix(155, lunge, strength), flying ? -21 * strength : 0, d)
    b.clock = time
    const r = skeleton(b, pose)
    shadow(c, b.x, 0, col)
    c.save()
    if (index === 0) {
      c.scale(1, -0.47)
      c.globalAlpha = 0.27
      draw(c, b, r, col, true)
    }
    c.restore()
    c.save()
    c.globalCompositeOperation = 'lighter'
    glow(c, r.chest, 145, col, '59')
    glow(c, r.head, 74, col, '8a')
    slash(c, r.chest, d, col, time)
    for (let n = 0; n < 56; n++) {
      const u = (n * 0.782 + time * 0.58) % 1,
        x = b.x - d * (u * 115 - 19),
        y = -u * u * (n % 26) * 2 + Math.sin(n * 243) * 6
      stroke(
        c,
        pt(x, y),
        pt(x - (4 + (n % 8)) * d, y - (n % 6)),
        n % 2 ? 0.74 : 1.1,
        n % 8 ? col + 'ac' : '#fff'
      )
    }
    c.restore()
    if (j) scarf(c, pt(r.head.x + 8, r.head.y - 9), d, col, time * 0.96, 0.72)
    if (cfg.ghost) {
      c.save()
      c.globalAlpha = 0.18
      c.translate(-d * (6 + 3 * strength), -2)
      draw(c, b, r, col, true)
      c.restore()
    }
    draw(c, b, r, col)
    c.save()
    c.globalCompositeOperation = 'lighter'
    glow(c, pt(r.head.x + d * 19, r.head.y + 3), 15, col, 'ac')
    const key =
      i === 2 && !j
        ? 'fist'
        : i === 1 && !j
          ? 'foot'
          : j
            ? i === 2
              ? 'heel'
              : i === 1
                ? 'fist'
                : 'hand'
            : 'fist'
    glow(c, r[key], 27, col, '87')
    c.restore()
  }
  if (impact > 0 && cfg.particles)
    clash(c, pt(center, (i === 1 ? -144 : i === 2 ? -130 : -135) + v), time, impact)
  c.restore()
}
export function portrait(
  view: Display,
  j: number,
  x: number,
  y: number,
  size: number,
  t: number,
  age: number,
  win = false,
  id = cfg.fighters[j],
  col = cfg.colors[j][id]
) {
  const c = view.ctx,
    b = model(id, 0, 0, j ? -1 : 1)
  b.clock = t
  b.age = age
  if (win) b.state = 'win'
  else if (age < 0.72) {
    b.move = ['flash', 'smash', 'shade', 'bolt'][id]
    const m = moves[b.move]
    b.frame = (age / 0.72) * (m.start + m.active + m.end)
  }
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  glow(c, pt(0, -102), 165, col, '68')
  shadow(c, 0, 0, col)
  draw(c, b, skeleton(b), col)
  c.restore()
}
