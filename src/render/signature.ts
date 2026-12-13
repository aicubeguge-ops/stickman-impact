import { pt } from '../combat/skeleton'
import type { Fighter } from '../combat/fighter'
import { moves } from '../data/balance'
import { clamp } from '../core/loop'
import { glow, poly, stroke, type C } from './ink'

/** 每个技能的空间标志都由实际肢体位置和动作进度驱动。 */
export function signature(c: C, f: Fighter, clock: number) {
  const m = moves[f.move]
  if (!m?.energy || f.frame > m.start + m.active + 5) return
  const pos = f.rig[m.limb],
    col = f.color
  const t = clamp((f.frame - m.start) / m.active, 0, 1)
  const prep = clamp(f.frame / m.start, 0, 1)
  const cycle = (m.hits * t) % 1
  c.save()
  c.translate(f.x, f.y)
  c.scale(f.dir, 1)
  const x = (pos.x - f.x) * f.dir,
    y = pos.y - f.y
  c.globalCompositeOperation = 'lighter'
  c.globalAlpha = clamp((m.start + m.active + 5 - f.frame) / 5, 0, 1) * (0.3 + 0.6 * prep)
  const ring = (cx: number, cy: number, w: number, h: number, ang: number, alpha = 'ac', weight = 2) => {
    c.lineWidth = weight
    c.strokeStyle = col + alpha
    c.beginPath()
    c.ellipse(cx, cy, w, h, ang, 0, Math.PI * 2)
    c.stroke()
  }
  switch (f.move) {
    case 'flash':
      for (let i = 0; i < 8; i++) {
        const h = y + Math.sin(i * 5) * 48
        poly(c, col + '88', pt(x - 6, h), pt(x - 249 - (i % 3) * 33, h + 13), pt(x - 50, h + 5))
      }
      ring(x * 0.7, y, 12 + 24 * t, 54 + 41 * t, -0.2)
      break
    case 'flurry':
      for (let i = 0; i < 3; i++) {
        const a = -0.8 + i * 0.73
        c.save()
        c.translate(-14, -83)
        c.rotate(a)
        c.beginPath()
        c.arc(0, 0, 144, -0.43 + cycle * 0.27, 0.29)
        c.quadraticCurveTo(140, 16, 117, -42)
        c.fillStyle = col + (i === Math.floor(t * 3) ? 'be' : '49')
        c.fill()
        c.restore()
      }
      break
    case 'cyclone':
      for (let i = 0; i < 4; i++) {
        const k = (t + i * 0.25) % 1
        ring(17, 6 - k * 196, 40 + 80 * k, 10 + 16 * k, -0.16, '96', 1.5)
      }
      break
    case 'storm':
      for (let i = 0; i < 4; i++)
        ring(0, -98, 80 + 72 * ((cycle + i * 0.25) % 1), 21, clock * 5 + i * 1.26, '66')
      break
    case 'smash':
      for (let i = 0; i < 3; i++)
        ring(x - 8 - i * 9, y + 5 * i, 12 + 12 * t, 23 + 14 * prep + i * 5, -0.49, 'ac', 2.4 - i * 0.45)
      break
    case 'ram':
      for (let i = 0; i < 3; i++) {
        const a = x - 3 - i * 34
        poly(c, col + '86', pt(a - 55, y - 55), pt(a, y), pt(a - 52, y + 65), pt(a - 12, y))
      }
      break
    case 'quake':
      if (t)
        for (let i = -6; i <= 6; i++) {
          const q = i * 41
          poly(
            c,
            col + 'a9',
            pt(q, 1),
            pt(q + i * 6, -(18 + 39 * Math.sin(i * 74) ** 2) * (1 - t)),
            pt(q + 8, -3)
          )
        }
      break
    case 'mountain':
      if (t) for (let i = 0; i < 3; i++) ring(0, 0, 96 + 320 * t + i * 41, 12 + 28 * t, -0.014, 'c8', 4 - i)
      else
        for (const z of [-1, 1])
          poly(c, col + '8e', pt(x + 24 * z, y), pt(z * 67, y - 113), pt(x + 36 * z, y))
      break
    case 'shade':
      for (let i = 0; i < 8; i++)
        stroke(c, pt(-173, -i * 18), pt(x * (1 - i * 0.09), -i * 18 - 13), 1.3 + i * 0.3, col + '63')
      break
    case 'reversal':
      c.translate(x, y)
      c.rotate((prep * Math.PI) / 2 + 0.7)
      c.strokeStyle = col
      c.lineWidth = 2
      c.strokeRect(-35, -35, 70, 70)
      c.rotate(0.78)
      c.strokeRect(-26, -26, 52, 52)
      break
    case 'blink':
      for (let i = 0; i < 9; i++) {
        const dx = i * 22 - 127,
          dy = 37 * Math.sin(i * 5)
        poly(c, col + '86', pt(dx, dy), pt(dx + 18, dy - 179), pt(dx + 6, dy - 49))
      }
      break
    case 'night':
      c.translate(x, y)
      for (let i = 0; i < 4; i++) {
        c.rotate(1.16)
        poly(c, col + '91', pt(-212, -6), pt(-9, -4), pt(204, -18), pt(0, 2))
      }
      break
    case 'volt':
      ring(x, y, 17 + 24 * prep, 17 + 24 * prep, 0, '88')
      if (t) ring(x + 138 * t, y, 10, 48 * (1 - t) + 5, -0.06, 'c1')
      break
    case 'arc':
      for (let i = 0; i < 4; i++) {
        let p = pt(x, y)
        for (let k = 1; k <= 9; k++) {
          const q = pt(x - k * 24, y + (i - 1.5) * k * 3 + Math.sin(k * 7 + i + clock * 28) * 18)
          stroke(c, p, q, 1.8, col + 'c0')
          p = q
        }
      }
      break
    case 'bolt':
      ring(89, -1, 91, 13, 0)
      for (let i = 0; i < 3; i++) ring(90, -84 * i - 48 * t, 65, 16, -0.13, '89')
      break
    case 'thunder':
      ring(0, 0, 105, 19, 0, 'ef', 3)
      for (let i = 0; i < 8; i++) {
        const a = i * 0.785 + clock * 5
        const p = pt(Math.cos(a) * 87, -110 + Math.sin(a) * 98)
        glow(c, p, 18, col, 'de')
      }
      break
  }
  c.restore()
}
