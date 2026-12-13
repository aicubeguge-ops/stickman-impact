import { clamp, mix, smooth } from '../core/loop'
import { moves, length } from '../data/balance'
export type Pt = { x: number; y: number }
export const pt = (x: number, y: number): Pt => ({ x, y })
export const between = (a: Pt, b: Pt, t: number) => pt(mix(a.x, b.x, t), mix(a.y, b.y, t))
export const distance = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)
export type Body = {
  id: number
  x: number
  y: number
  dir: number
  vx: number
  vy: number
  state: string
  age: number
  clock: number
  walk: number
  move: string
  frame: number
  charge: number
}
// 局部坐标以骨盆水平位置和足底为原点。双手相对肩，双足相对地面。
// 骨盆 x、高度、脊柱倾角、前手 xy、后手 xy、前踝 xy、后踝 xy、肩扭转
export type Pose = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
]
const stand: Pose = [0, 88, 12, 47, -12, 23, -8, 49, -7, -51, -7, 12]
export const wind: Pose = [-14, 76, -17, 47, -5, -29, 26, 48, -7, -53, -7, 20]
const tuck: Pose = [-8, 72, 27, 23, 6, 1, 25, 42, -7, -47, -7, 4]
const chamber: Pose = [-9, 91, -9, 30, 3, -31, 25, 33, -71, -33, -7, 8]
const prep: Pose = [-5, 82, 9, 24, -9, -8, 10, 49, -7, -50, -7, 16]
export const accents: Record<string, Pose> = {
  jab: [6, 87, 23, 79, -6, 14, -4, 49, -7, -59, -9, 15],
  hook: [12, 81, 32, 17, 1, 72, -12, 55, -7, -58, -11, -16],
  elbow: [14, 81, 31, 14, -7, -26, 10, 55, -7, -60, -14, 17],
  heavy: [13, 79, 36, 4, 18, 80, -9, 59, -7, -61, -14, -17],
  counter: [11, 90, 22, 78, -14, 4, 13, 57, -7, -56, -11, 16],
  upper: [8, 99, 9, -8, 22, 43, -74, 42, -7, -41, -10, -14],
  kick: [18, 96, -13, 38, -7, -29, 35, 131, -101, -18, -7, 11],
  side: [20, 99, -34, -33, 42, 57, 7, -1, -7, 140, -119, -12],
  high: [13, 100, -26, 48, 36, -42, 31, 102, -175, -23, -7, 7],
  spin: [22, 95, -47, -55, 10, 34, 39, 2, -7, 136, -155, -9],
  low: [12, 51, 28, 36, 20, -62, 24, 122, -14, -75, -7, 9],
  axe: [15, 93, -17, 33, 4, -52, 18, 125, -137, -23, -7, 3],
  air: [7, 81, 28, 74, 18, 7, -6, 54, -29, -62, -36, 16],
  fly: [16, 83, -41, 39, 4, -47, 43, 133, -75, -36, -24, 10],
  dive: [16, 85, -13, 50, -20, -54, 11, -24, -50, 115, -73, -10],
  rush: [20, 66, 56, -31, 24, 79, -21, 60, -7, -76, -16, -18],
  charged: [16, 73, 46, -12, 35, 78, -25, 59, -7, -69, -12, -19],
  flash: [23, 59, 58, 83, -25, -76, 17, 49, -7, -83, -23, 16],
  flurry: [21, 95, -16, 37, 19, -42, 35, 134, -122, -13, -8, 10],
  cyclone: [19, 80, -53, -25, 53, 44, 13, -11, -49, 96, -167, -12],
  storm: [21, 89, -49, 51, 24, -51, 22, 132, -123, -59, -36, 5],
  smash: [20, 72, 42, -22, 44, 79, -17, 65, -7, -66, -14, -19],
  quake: [12, 67, 57, 21, 76, -61, -5, 62, -7, -75, -9, 8],
  ram: [18, 63, 65, 1, 51, -55, 17, 63, -7, -72, -13, 17],
  mountain: [13, 70, 60, 23, 73, 10, 72, 57, -7, -71, -9, 10],
  shade: [16, 76, -62, -52, -15, 14, 46, -14, -7, 123, -101, -5],
  reversal: [12, 81, 22, -23, 33, 69, -43, 50, -7, -57, -12, -16],
  blink: [15, 72, 52, 8, -22, -58, 28, 60, -7, -73, -16, 15],
  night: [20, 76, 43, -55, 19, 76, -27, 65, -7, -67, -8, -17],
  volt: [9, 80, 26, 79, -8, 51, 15, 58, -7, -53, -8, 15],
  arc: [20, 56, 75, -65, -16, -79, 4, 69, -7, -77, -9, 16],
  bolt: [9, 95, -7, 20, 25, 51, -65, 44, -7, -34, -8, -18],
  thunder: [-1, 95, -8, 38, -74, 55, 27, 41, -7, -45, -7, 8],
}
const bend = (a: Pose, b: Pose, t: number) => a.map((v, i) => mix(v, b[i], t)) as Pose
export function strike(id: string, f: number, base: Pose = stand): Pose {
  const m = moves[id],
    end = m.start + m.active
  let p = accents[id],
    w = m.limb === 'foot' || m.limb === 'heel' ? chamber : m.limb === 'hand' ? wind : prep
  if (['upper', 'cyclone', 'ram', 'flash', 'arc', 'bolt'].includes(id)) w = tuck
  if (id === 'axe') w = [-6, 98, -5, 30, -7, 9, 17, 27, -205, -22, -7, 12]
  if (id === 'quake' || id === 'mountain') w = [-6, 98, -22, 38, -59, 6, -61, 29, -15, -33, -20, 9]
  if (id === 'low') w = [-16, 60, 33, 28, 8, -17, 42, 31, -7, -83, -7, 7]
  if (id === 'elbow' || id === 'blink') w = [-6, 77, 12, 16, -25, -52, 22, 43, -7, -52, -7, 6]
  if (f < m.start * 0.55) return bend(base, w, smooth(f / (m.start * 0.55)))
  if (f < m.start) return bend(w, p, smooth((f / m.start - 0.55) / 0.45))
  const t = clamp((f - m.start) / m.active, 0, 1),
    s = t * m.hits
  if (m.hits > 1 && t < 1) {
    if (id === 'flurry' || id === 'storm')
      ((p = [...p] as Pose), (p[8] += Math.cos(Math.floor(s) * 2) * 32))
    if (id === 'night') ((p = [...p] as Pose), (p[6] += Math.sin(Math.floor(s) * 2) * 38))
    if (id === 'thunder') ((p = [...p] as Pose), (p[3] += (Math.floor(s) % 2) * 27))
    p = bend(p, w, Math.pow(Math.sin(Math.PI * (s % 1)), 4) * 0.77)
  }
  if (id === 'axe' || id === 'dive') ((p = [...p] as Pose), (p[id === 'axe' ? 8 : 10] += t * 62))
  if (id === 'upper' || id === 'bolt') ((p = [...p] as Pose), (p[5] -= t * 30))
  if (id === 'spin' || id === 'cyclone') ((p = [...p] as Pose), (p[10] += 28 * Math.sin(t * 5)))
  if (f < end) return bend(w, p, 1 + 0.055 * Math.sin(t * Math.PI))
  return bend(p, base, smooth(clamp((f - end) / (length(m) - end), 0, 1)))
}
export function posture(b: Body): Pose {
  const t = b.clock * 4.2,
    v = Math.sin(t),
    a = b.age
  let p: Pose = [
    Math.cos(t) * 1.8,
    87 + v * 2,
    12 + 2 * v,
    44 + 3 * v,
    -8 + Math.cos(t) * 4,
    4,
    17 - v * 3,
    49,
    -7,
    -51,
    -7,
    13,
  ]
  if (b.id === 1) p = [0, 82 + v * 2, 16 + v, 45, -6, -5, 18, 54, -7, -54, -7, 16]
  if (b.id === 2) p = [-5, 74 + v * 3, 30, 52, 11, -38, 32 + 3 * v, 56, -7, -57, -7, 9]
  if (b.id === 3) p = [0, 92 + v * 2, 7, 51, 6 + v * 4, 10, 15, 42, -7, -43, -7, 12]
  const state = b.state
  if (b.y < -0.5 || state === 'air') {
    const free = clamp(b.vy / 750, -1, 1)
    p = [
      0,
      87,
      13 + free * 13,
      28,
      -18 + free * 17,
      -38,
      27 + free * 8,
      45,
      -50 - free * 23,
      -51,
      -36 + free * 14,
      9,
    ]
  }
  if (b.move) return strike(b.move, b.frame, p)
  switch (state) {
    case 'run':
    case 'walk': {
      const h = Math.sin(b.walk),
        l = Math.cos(b.walk),
        fast = state === 'run',
        d = Math.sign(b.vx * b.dir)
      const span = fast ? 52 : 35
      return [
        0,
        88 + Math.cos(b.walk * 2) * 5,
        fast ? 32 * d : 12 * d,
        36 - h * 28,
        5 + 24 * h,
        15 + h * 37,
        12 - h * 17,
        13 + h * span,
        -7 - Math.max(0, l * d) * (fast ? 37 : 19),
        -13 - h * span,
        -7 - Math.max(0, -l * d) * (fast ? 37 : 19),
        13 - 6 * h,
      ]
    }
    case 'crouch':
    case 'load':
      return [-6, 59, 43, 40, -8, 23, -4, 49, -7, -78, -8, 9]
    case 'land':
    case 'stop':
      return bend(tuck, p, smooth(clamp(a * 8, 0, 1)))
    case 'turn':
      return bend([1, 83, 0, 27, -5, -23, 3, 32, -7, -32, -7, 18], p, clamp(a * 10, 0, 1))
    case 'dash':
      return b.vx * b.dir > 0
        ? [7, 57, 59, 27, 19, -70, 10, 50, -7, -83, -10, 16]
        : [-11, 70, -25, 58, 6, 22, 8, 62, -10, -49, -7, 11]
    case 'roll':
      return [0, 48, 52, 27, 28, 31, 32, 33, -9, -24, -20, 5]
    case 'guard':
    case 'block':
    case 'parry':
    case 'lowGuard':
      return [
        0,
        state === 'lowGuard' ? 57 : 81,
        19,
        25,
        -23,
        31,
        -17,
        49,
        -7,
        state === 'lowGuard' ? -75 : -52,
        -7,
        7,
      ]
    case 'charge':
      return bend(wind, accents.jab, 0.06 * Math.sin(40 * a))
    case 'hurt':
    case 'break':
    case 'launch': {
      const hard = state === 'launch'
      const q: Pose = hard
        ? [0, 79, -52, 23, -45, -54, 33, 47, -22, -27, -18, 7]
        : state === 'break' || b.vx * b.dir < -260
          ? [2, 69, 45, 43, 40, -35, 50, 53, -7, -53, -9, 10]
          : [-9, 82, -26, 37, -22, -28, 31, 48, -7, -56, -7, 9]
      return bend(p, q, hard ? 1 : clamp(1.13 - a * 2.35, 0.28, 1))
    }
    case 'down':
    case 'rise':
      return bend(
        [0, 25, -89, -64, 0, -67, -11, 106, -7, 76, -9, 7],
        p,
        state === 'rise' ? smooth(clamp(a / 0.27, 0, 1)) : 0
      )
    case 'win':
      return bend(p, [0, 98, -6, 26, -72, 20, 42, 35, -7, -35, -7, 12], clamp(a * 2.5, 0, 1))
  }
  return p
}
// 两段定长骨骼的圆交点解。超出可达半径时收回末端，避免手脚被拉长。
function chain(a: Pt, to: Pt, u: number, v: number, sign: number) {
  const raw = distance(a, to) || 0.01,
    d = clamp(raw, Math.abs(u - v) + 0.01, u + v - 0.02)
  const dx = (to.x - a.x) / raw,
    dy = (to.y - a.y) / raw,
    h = (u * u - v * v + d * d) / (2 * d)
  const side = sign * Math.sqrt(Math.max(0, u * u - h * h))
  return [pt(a.x + h * dx - side * dy, a.y + h * dy + side * dx), pt(a.x + d * dx, a.y + d * dy)]
}
export function skeleton(b: Body, p = posture(b)) {
  const [x, y, angle, fx, fy, hx, hy, ax, ay, bx, by, twist] = p
  const lean = (angle * Math.PI) / 180,
    k = b.id === 1 ? 1.04 : 1
  const along = (d: number, off = 0) => pt(x + Math.sin(lean) * d * k + off, -y - Math.cos(lean) * d * k)
  const hip = pt(x, -y),
    waist = along(20, -2),
    chest = along(45),
    neck = along(58, 2),
    head = along(80, 7)
  const shoulder = along(49, twist),
    rear = along(47, -twist * 0.84)
  const [elbow, fist] = chain(shoulder, pt(shoulder.x + fx, shoulder.y + fy), 36 * k, 39 * k, 1)
  const [arm, hand] = chain(rear, pt(rear.x + hx, rear.y + hy), 36 * k, 39 * k, hx < 0 ? -1 : 1)
  if (['elbow', 'blink'].includes(b.move) && b.frame >= moves[b.move].start * 0.6) {
    const t =
      clamp((b.frame / moves[b.move].start - 0.6) * 2.5, 0, 1) *
      clamp((length(moves[b.move]) - b.frame) / moves[b.move].end, 0, 1)
    const d = Math.atan2(elbow.y - shoulder.y, elbow.x - shoulder.x) * (1 - t)
    elbow.x = shoulder.x + 36 * Math.cos(d)
    elbow.y = shoulder.y + 36 * Math.sin(d)
    fist.x = elbow.x - 39 * Math.cos(d + 0.36)
    fist.y = elbow.y - 39 * Math.sin(d + 0.36)
  }
  const [knee, foot] = chain(hip, pt(ax, Math.min(-7, ay)), 53, 55, -1),
    [shin, heel] = chain(hip, pt(bx, Math.min(-7, by)), 53, 55, -1)
  const toe = (a: Pt, back: boolean) => pt(a.x + (back && a.x < 0 ? -9 : 16), a.y + (a.y < -24 ? 8 : 1))
  const all = {
    hip,
    waist,
    chest,
    neck,
    head,
    shoulder,
    rear,
    elbow,
    fist,
    arm,
    hand,
    knee,
    foot,
    shin,
    heel,
    toe: toe(foot, false),
    sole: toe(heel, true),
  }
  const rot = b.state === 'roll' ? (b.age / 0.32) * 2 * Math.PI : 0
  for (const q of Object.values(all)) {
    const X = q.x * Math.cos(rot) - (q.y + 58) * Math.sin(rot),
      Y = q.x * Math.sin(rot) + (q.y + 58) * Math.cos(rot) - 58
    q.x = b.x + X * b.dir
    q.y = b.y + Y
  }
  // 翻滚时以当帧最靠下的关节作为支撑点，投影整副骨架，保持骨长。
  if (b.state === 'roll' || b.state === 'down' || b.state === 'rise') {
    const penetration = Math.max(
      0,
      ...Object.entries(all).map(
        ([name, v]) => v.y + (name === 'head' ? 24 : name === 'hand' || name === 'fist' ? 15 : 7)
      )
    )
    if (penetration > 0) for (const v of Object.values(all)) v.y -= penetration
  }
  return all
}
export type Rig = ReturnType<typeof skeleton>
export function model(id = 0, x = 0, y = 0, dir = 1): Body {
  return {
    id,
    x,
    y,
    dir,
    vx: 0,
    vy: 0,
    state: 'idle',
    age: 0,
    clock: 0,
    walk: 0,
    move: '',
    frame: 0,
    charge: 0,
  }
}
