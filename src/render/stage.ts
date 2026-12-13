import { stageImage } from '../core/assets'
import { details } from './scenery'
import { pt } from '../combat/skeleton'
import { cfg } from '../core/store'
import { glow, orb, poly, stroke, type C } from './ink'
const images: HTMLImageElement[] = []
export function art(index: number) {
  if (!images[index]) {
    const i = (images[index] = new Image())
    i.src = stageImage(index)
  }
  return images[index]
}
const mod = (n: number, m: number) => ((n % m) + m) % m
const colors = ['#9deaff', '#ffc4cc', '#99ffe5', '#fde7b9', '#fffabb']
export function background(
  c: C,
  w: number,
  h: number,
  index: number,
  elapsed: number,
  offset = 0,
  zoom = 1,
  menu = false
) {
  const img = art(index),
    t = cfg.bg ? elapsed : 0,
    small = cfg.quality === 1
  c.fillStyle = '#061021'
  c.fillRect(0, 0, w, h)
  c.save()
  // 天际线与地台使用不同视差，地台接缝处保持同一水平线。
  const k = 1.045 + Math.max(0, zoom - 1) * 0.18
  const wide = Math.max(w * k + Math.abs(offset) * 0.18, h * 1.47),
    top = h * (0.74 - 0.74 * k),
    left = (w - wide) * 0.5 - offset * 0.054
  if (img.naturalWidth) {
    const sw = img.naturalWidth,
      sh = img.naturalHeight,
      cut = 0.766
    c.drawImage(img, 0, 0, sw, sh * cut, left, top, wide, h * k * cut + 1)
    c.drawImage(
      img,
      0,
      sh * cut,
      sw,
      sh * (1 - cut),
      left - offset * 0.032,
      top + h * k * cut,
      wide,
      h * k * (1 - cut)
    )
  }
  c.fillStyle = menu ? '#01071a3b' : '#04092033'
  c.fillRect(0, 0, w, h)
  const gradient = c.createLinearGradient(0, 0, 0, h)
  gradient.addColorStop(0, '#030919ce')
  gradient.addColorStop(0.24, '#05122c00')
  gradient.addColorStop(0.75, '#040b1600')
  gradient.addColorStop(1, '#020814dd')
  c.fillStyle = gradient
  c.fillRect(0, 0, w, h)
  if (!small) details(c, index, w, h, offset, t)
  const color = colors[index]
  c.globalCompositeOperation = 'lighter'
  if (!small && index === 0) {
    for (let i = 0; i < 9; i++) {
      const x = mod(t * (29 + 7 * i) + i * 148, w),
        y = h * (0.65 + 0.025 * Math.cos(i * 3))
      stroke(c, pt(x, y), pt(x + 12, y), 1.8, i % 2 ? '#ff714daa' : '#79eaffaa')
    }
    const f = t % 11
    if (cfg.flash && ((f > 8.2 && f < 8.28) || (f > 8.43 && f < 8.5))) {
      c.fillStyle = '#aad9ff31'
      c.fillRect(0, 0, w, h)
    }
    for (let i = 0; i < 6; i++) {
      const a = t * 0.27 + i * 0.34,
        v = a % 1
      glow(
        c,
        pt(w * (i % 2 ? 0.948 : 0.087) - v * 64 - offset * 0.11, h * (0.78 - v * 0.2)),
        h * (0.05 + v * 0.14),
        '#b1cded',
        '18'
      )
    }
  }
  if (index === 3) {
    for (const d of [1, -1]) {
      const x = w * (0.5 + 0.37 * d),
        end = x - d * w * (0.2 + Math.sin(t * 0.6) * 0.17)
      poly(c, '#ffeac711', pt(x, h * 0.14), pt(end - 130, h * 0.765), pt(end + 130, h * 0.765))
      glow(c, pt(x, h * 0.19), 54, '#fff4ba', '59')
    }
    c.fillStyle = '#ef2033'
    c.globalAlpha = 0.51
    for (let j = 0; j < 25; j++) c.fillRect(w / 2 + (j - 12) * 8, h * 0.42, 5, -6 - Math.cos(t * 6 + j) * 5)
    c.globalAlpha = 1
  }
  if (index === 4 || index === 2) {
    for (let i = 0; i < 8; i++)
      glow(c, pt(mod(i * 175 + t * 12, w), h * 0.706 + Math.sin(t + i) * 21), h * 0.165, color, '10')
  }
  if (!small && index === 4) {
    for (let j = 0; j < 5; j++) {
      const x = w * (0.19 + 0.19 * j) - offset * 0.09,
        y = h * (0.24 + Math.sin(j * 89) * 0.15) + Math.sin(j * 73 + t) * 6
      const r = 5 + 3 * Math.sin(j * 13)
      c.globalCompositeOperation = 'source-over'
      poly(c, '#53737b', pt(x - r, y), pt(x + r, y - 4), pt(x + r * 0.6, y + r * 1.5), pt(x, y + r * 2))
      stroke(c, pt(x - r, y), pt(x + r, y - 4), 3, '#b0ce77')
    }
  }
  const n = small ? 32 : index === 0 ? 162 : 88
  c.lineWidth = 1
  for (let i = 0; i < n; i++) {
    const speed = 1 + (i % 5) * 0.29
    const x =
      mod(
        i * 257.427 +
          (index === 0 ? -110 : 22) * t * speed -
          offset * 0.19 * speed +
          Math.sin(t + i) * (index === 0 ? 0 : 18),
        w + 60
      ) - 30
    const y =
      mod(i * 135.22 + (index === 0 ? 510 : index === 3 || index === 4 ? -13 : 24) * t * speed, h + 60) - 30
    if (index === 0) {
      stroke(
        c,
        pt(x, y),
        pt(x + speed * 3, y - speed * 14),
        speed * 0.56,
        i % 3 ? '#8cc3ff35' : '#c8eaff63'
      )
      if (y > h * 0.778) stroke(c, pt(x - 6, y), pt(x + 6, y), 1, '#a6c6ed66')
    } else if (index === 1 || (index === 2 && i % 3 === 0)) {
      c.save()
      c.translate(x, y)
      c.rotate(t * speed + i)
      c.fillStyle = index === 1 ? '#ffc4d5bf' : '#53aa96b5'
      c.beginPath()
      c.ellipse(0, 0, speed * (index === 1 ? 2.8 : 4.5), 1.8, 0, 0, Math.PI * 2)
      c.fill()
      c.restore()
    } else {
      c.globalAlpha = 0.53 + 0.39 * Math.cos(i + t * 2)
      orb(c, pt(x, y), speed * 0.83, color)
      if (!small && i % 3 === 0) glow(c, pt(x, y), 11, color)
      c.globalAlpha = 1
    }
  }
  c.restore()
}
