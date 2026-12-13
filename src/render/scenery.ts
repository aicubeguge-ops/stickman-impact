import { type C, glow, poly, stroke, orb } from './ink'
import { pt } from '../combat/skeleton'
// 离屏缓存近景剪影，同一张纹理按不同幅度摆动。
const cache = new Map<string, HTMLCanvasElement>()
function texture(name: string, w: number, h: number, paint: (c: C) => void) {
  const existing = cache.get(name)
  if (existing) return existing
  const a = document.createElement('canvas')
  a.width = w
  a.height = h
  paint(a.getContext('2d')!)
  cache.set(name, a)
  return a
}
function tree(bamboo: boolean) {
  return texture(bamboo ? 'leaves' : 'flowers', 410, 420, (c) => {
    let seed = bamboo ? 596 : 757
    const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const wood = bamboo ? '#031939' : '#220f1e'
    function twig(x: number, y: number, l: number, a: number, w: number, depth: number) {
      const x2 = x + l * Math.cos(a),
        y2 = y + l * Math.sin(a)
      stroke(c, pt(x, y), pt(x2, y2), w, wood)
      if (depth) {
        twig(x2, y2, l * 0.78, a + r() * 0.79 - 0.45, w * 0.62, depth - 1)
        twig(x2, y2, l * 0.69, a + r() * 1.16 - 0.23, w * 0.51, depth - 1)
      } else
        for (let k = 0; k < (bamboo ? 4 : 9); k++) {
          const dx = x2 + r() * 28 - 13,
            dy = y2 + r() * 17 - 8
          if (bamboo) {
            const angle = r() * 3.15 - 0.51,
              length = 18 + r() * 54
            c.save()
            c.translate(dx, dy)
            c.rotate(angle)
            c.fillStyle = r() > 0.57 ? '#051630' : '#123555'
            c.beginPath()
            c.moveTo(0, 0)
            c.quadraticCurveTo(length * 0.62, -9, length, 8)
            c.quadraticCurveTo(length * 0.5, 1, 0, 0)
            c.fill()
            c.restore()
          } else {
            const size = 1.8 + r() * 3.1,
              col = ['#f8908d', '#f1a0a0', '#ffbcc4', '#a5335b', '#7e253c'][k % 5]
            for (let i = 0; i < 5; i++)
              orb(c, pt(dx + Math.cos(i * 1.26) * size, dy + Math.sin(i * 1.26) * size), size * 0.73, col)
            orb(c, pt(dx, dy), size * 0.45, '#ffd697')
          }
        }
    }
    for (let i = 0; i < 4; i++) twig(-15, 48 + i * 38, 73 + r() * 27, -0.48 + 0.13 * i, 8 + r() * 6, 4)
  })
}
function vent() {
  return texture('vent', 262, 114, (c) => {
    c.fillStyle = '#080f21'
    c.fillRect(0, 25, 239, 89)
    c.fillStyle = '#14263b'
    c.fillRect(0, 31, 227, 80)
    c.fillStyle = '#294058'
    c.fillRect(0, 25, 239, 4)
    for (let i = 0; i < 9; i++) {
      c.fillStyle = '#050c18'
      c.fillRect(67, 40 + i * 7, 150, 4)
    }
    c.fillStyle = '#14263b'
    c.fillRect(119, 9, 52, 16)
    c.fillStyle = '#39536f'
    c.fillRect(115, 6, 60, 5)
    c.fillStyle = '#f94e37'
    c.fillRect(20, 42, 16, 5)
  })
}
export function details(c: C, index: number, w: number, h: number, offset: number, t: number) {
  c.save()
  c.scale(h / 720, h / 720)
  const width = (720 * w) / h
  if (index === 0) {
    for (const side of [-1, 1]) {
      c.save()
      c.translate((side === 1 ? 0 : width) - offset * 0.135, 548)
      c.scale(side, 1)
      const x = -155
      c.globalAlpha = 0.93
      c.drawImage(vent(), x, -85, 201, 87)
      c.globalCompositeOperation = 'lighter'
      for (let j = 0; j < 6; j++) {
        const v = (t * 0.63 + j / 6) % 1
        c.globalAlpha = 0.23 * (1 - v)
        glow(c, pt(x + 116 + v * 64, -83 - 105 * v), 35 + v * 68, '#b2daff')
      }
      c.restore()
    }
  }
  if (index === 1 || index === 2) {
    const layer = tree(index === 2)
    for (let i = 0; i < 2; i++) {
      c.save()
      c.translate((i ? width + 41 : -38) - offset * 0.154, i ? 52 : 72)
      c.scale(i ? -0.81 : 0.93, 0.85)
      c.rotate(0.08 * Math.sin(t * 1.05 + i))
      c.globalAlpha = 0.94
      c.drawImage(layer, 0, -51)
      c.restore()
    }
  }
  if (index === 3) {
    c.fillStyle = '#0b0b19'
    c.globalAlpha = 0.78
    for (let i = 0; i < 85; i++) {
      const x = i * 20 - 80 - offset * 0.064,
        y = 376 + Math.cos(i * 34) * 6 + Math.sin(t * 6 + i) * 3
      orb(c, pt(x, y), 4, '#0b0b19')
      c.fillRect(x - 5, y + 4, 10, 13)
      if (i % 5 === 0) stroke(c, pt(x, y + 7), pt(x + Math.cos(i + t * 5) * 7, y - 11), 2.6, '#0c0b18')
    }
  }
  if (index === 4) {
    const clouds = texture('clouds', 680, 170, (ctx) => {
      for (let i = 0; i < 135; i++) {
        const v = i / 135
        const x = v * 670,
          y = 98 + Math.sin(i * 29) * 36
        glow(ctx, pt(x, y), 17 + 29 * (1 - Math.sin(i * 31)), '#ebf5ff', '55')
      }
    })
    c.globalAlpha = 0.23
    c.globalCompositeOperation = 'screen'
    for (let i = 0; i < 4; i++)
      c.drawImage(
        clouds,
        ((i * 646 + t * 6) % 2584) - 665 - offset * 0.064,
        324 + Math.sin(t * 0.35 + i) * 15
      )
    for (let i = 0; i < 4; i++) {
      const x = Math.sin(i * 195.321) * width * 0.47 + width * 0.5 - offset * 0.06,
        y = 147 + Math.sin(i * 129 + t) * 22
      poly(c, '#46536c', pt(x - 4, y), pt(x + 6, y - 4), pt(x, y + 7))
    }
  }
  c.restore()
}
