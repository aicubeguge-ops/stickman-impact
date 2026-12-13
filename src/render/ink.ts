import { between, pt, type Body, type Pt, type Rig } from '../combat/skeleton'
export type C = CanvasRenderingContext2D
export function stroke(c: C, a: Pt, b: Pt, w: number, col: string) {
  c.strokeStyle = col
  c.lineWidth = w
  c.beginPath()
  c.moveTo(a.x, a.y)
  c.lineTo(b.x, b.y)
  c.stroke()
}
export function orb(c: C, p: Pt, r: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.arc(p.x, p.y, r, 0, Math.PI * 2)
  c.fill()
}
export function glow(c: C, p: Pt, r: number, col: string, strength = '99') {
  const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r)
  g.addColorStop(0, col + strength)
  g.addColorStop(1, col + '00')
  c.fillStyle = g
  c.fillRect(p.x - r, p.y - r, 2 * r, 2 * r)
}
export function poly(c: C, color: string, ...p: Pt[]) {
  c.fillStyle = color
  c.beginPath()
  for (const q of p) c.lineTo(q.x, q.y)
  c.closePath()
  c.fill()
}
export function scarf(c: C, n: Pt, d: number, col: string, t: number, size: number) {
  c.save()
  c.translate(n.x, n.y)
  c.scale(-d * size, size)
  const curve = (x: number) => Math.sin(x * 0.047 - t * 5) * Math.min(12, x * 0.15) - 0.32 * x
  for (let z = 0; z < 2; z++) {
    const top: Pt[] = [],
      low: Pt[] = []
    for (let i = 0; i <= 34; i++) {
      const x = i * (z ? 3.2 : 4.3),
        y = curve(x) + z * (x * 0.27 - 6 * Math.sin(x * 0.08 + t * 2))
      top.push(pt(x, y))
      low.unshift(pt(x, y + (z ? 7 : 11) * (1 - i / 37) + Math.sin(x * 0.07)))
    }
    poly(c, z ? col + 'ab' : col, ...top, ...low)
    if (!z) poly(c, '#ffffff8a', ...top.slice(0, 21), pt(30, curve(30) + 3))
  }
  c.restore()
}
export function draw(c: C, b: Body, r: Rig, col: string, ghost = false, detail = true) {
  const k = b.id === 1 ? 1.18 : b.id === 2 ? 0.93 : 1,
    d = b.dir,
    t = b.clock
  const {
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
    toe,
    sole,
  } = r
  c.save()
  c.lineCap = 'round'
  c.lineJoin = 'round'
  const ink = ghost ? col : '#030712',
    back = ghost ? col : '#091528'
  function limb(a: Pt, q: Pt, w: number, w2: number, far = false) {
    w *= k
    w2 *= k
    const color = far ? back : ink
    const angle = Math.atan2(q.y - a.y, q.x - a.x),
      x = Math.sin(angle),
      y = -Math.cos(angle)
    const hi = far ? col + '99' : col
    const side = (v: Pt, r: number) => pt(v.x + x * r, v.y + y * r)
    if (!ghost) stroke(c, a, q, Math.min(w, w2) + 2.3, hi)
    poly(c, color, side(a, w * 0.5), side(q, w2 * 0.5), side(q, -w2 * 0.5), side(a, -w * 0.5))
    orb(c, a, w / 2, color)
    orb(c, q, w2 / 2, color)
    if (!ghost) {
      poly(
        c,
        hi,
        side(a, w * 0.49),
        side(between(a, q, 0.92), w2 * 0.48),
        side(between(a, q, 0.32), w * 0.39)
      )
      if (detail)
        poly(c, col + '42', side(a, -w * 0.42), side(q, -w2 * 0.5), side(between(a, q, 0.55), -w * 0.19))
    }
  }
  function boot(knee: Pt, a: Pt, q: Pt, far = false) {
    limb(hip, knee, 18, 13.5, far)
    limb(knee, a, 15, 11, far)
    limb(a, q, 13, 9, far)
    c.lineCap = 'butt'
    stroke(c, between(a, knee, 0.15), between(a, knee, 0.29), 12 * k, col)
    if (detail) stroke(c, between(a, knee, 0.32), between(a, knee, 0.37), 12 * k, col)
    c.lineCap = 'round'
  }
  function glove(a: Pt, j: Pt, f: Pt, far = false) {
    limb(a, j, 15.5, 12, far)
    limb(j, f, 14, 11, far)
    const radius = (b.id === 1 ? 13 : 10) * k
    if (!ghost) {
      stroke(c, f, between(f, j, 0.66), 13.8 * k, ink)
      c.lineCap = 'butt'
      stroke(c, between(f, j, 0.31), between(f, j, 0.47), 13 * k, col)
      stroke(c, between(f, j, 0.56), between(f, j, 0.61), 13 * k, col)
      c.lineCap = 'round'
      orb(c, f, radius + 0.95, col)
    }
    orb(c, f, radius, far ? back : ink)
    if (detail && !ghost) {
      orb(c, pt(f.x + 1 * d, f.y - 3), radius * 0.6, col + '33')
      stroke(
        c,
        pt(f.x + radius * 0.13 * d, f.y - radius * 0.75),
        pt(f.x + radius * 0.59 * d, f.y - radius * 0.56),
        1.4,
        col
      )
    }
  }
  if (!ghost && (b.id === 0 || b.id === 2)) scarf(c, neck, d, col, t, b.id === 0 ? 0.94 : 1.2)
  boot(shin, heel, sole, true)
  glove(rear, arm, hand, true)
  boot(knee, foot, toe)
  limb(hip, waist, 22, 20)
  limb(waist, chest, 21, 28)
  limb(chest, neck, 24, 13)
  limb(neck, head, 13, 13)
  limb(rear, shoulder, 16, 17)
  if (!ghost) {
    c.lineCap = 'butt'
    stroke(c, between(waist, hip, 0.29), between(waist, hip, 0.58), 21 * k, col)
    if (b.id === 1 || b.id === 3) {
      stroke(c, between(shoulder, elbow, 0.3), between(shoulder, elbow, 0.42), 16 * k, col)
      stroke(c, between(shoulder, elbow, 0.58), between(shoulder, elbow, 0.65), 16 * k, col)
    }
    c.lineCap = 'round'
    if (b.id !== 1) stroke(c, between(chest, neck, 0.45), neck, 20, col)
  }
  const radius = b.id === 1 ? 24 : 22
  if (!ghost) {
    glow(c, head, radius * 1.85, col, '77')
    orb(c, head, radius + 1.35, col)
  }
  orb(c, head, radius, ink)
  if (!ghost) {
    c.save()
    c.translate(head.x, head.y)
    c.scale(d, 1)
    c.beginPath()
    c.arc(0, 0, radius, 0, Math.PI * 2)
    c.clip()
    const g = c.createLinearGradient(-20, -26, 5, 8)
    g.addColorStop(0, col + 'ce')
    g.addColorStop(0.39, col + '33')
    g.addColorStop(1, '#030616')
    c.fillStyle = g
    c.fillRect(-25, -25, 50, 50)
    c.strokeStyle = '#ffffffc0'
    c.lineWidth = 1.1
    c.beginPath()
    c.arc(1, 1, radius - 0.75, 3.8, 5.42)
    c.stroke()
    if (b.id === 1 || b.id === 2) {
      poly(c, col, pt(-25, -18), pt(25, -9), pt(25, -4), pt(-25, -11))
    }
    c.restore()
    if (b.state !== 'ko' && b.state !== 'down') {
      c.save()
      c.translate(head.x, head.y)
      c.scale(d, 1)
      glow(c, pt(13, 3), 19, col, 'b0')
      poly(c, col, pt(-11, -6), pt(23, 3), pt(19, 9), pt(8, 7))
      poly(c, '#fff', pt(-3, -2), pt(22, 3.5), pt(19, 6.5), pt(10, 5.5))
      if (b.id === 3) poly(c, col, pt(5, 1), pt(-19, -14), pt(-8, -12), pt(-17, -23), pt(14, 0))
      c.restore()
    }
  }
  glove(shoulder, elbow, fist)
  c.restore()
}
export function shadow(c: C, x: number, h: number, col: string, long = false) {
  c.save()
  c.translate(x, 0)
  c.scale(long ? 1.75 : 1, 0.14)
  glow(c, pt(0, 0), 125, '#000412', 'fa')
  glow(c, pt(0, 0), 91, col, h < -20 ? '11' : '55')
  c.restore()
}
