import type { Session } from '../core/session'
import { clamp, type Display } from '../core/loop'
import { heroes, moves, active, length, difficulty } from '../data/balance'
import { pretty } from '../core/input'
import { cfg } from '../core/store'
import { skeleton, pt, model } from '../combat/skeleton'
import { draw, poly, glow, type C } from './ink'
import { label, num } from '../ui/screens'
const states: Record<string, string> = {
  idle: '待机',
  walk: '行走',
  run: '奔跑',
  air: '腾空',
  stop: '急停',
  crouch: '下蹲',
  load: '起跳',
  turn: '转身',
  land: '落地',
  dash: '冲刺',
  roll: '翻滚',
  guard: '防御',
  lowGuard: '蹲防',
  block: '格挡',
  parry: '精防',
  rise: '起身',
  down: '倒地',
  hurt: '受击',
  launch: '击飞',
  charge: '蓄力',
  break: '破防',
  ko: '击败',
  win: '胜利',
}
const acid = '#e5ff31',
  muted = '#c4d4e8'
function text(
  c: C,
  s: string | number,
  x: number,
  y: number,
  size: number,
  col = '#fff',
  align: CanvasTextAlign = 'left',
  family = 'Barlow, "Microsoft YaHei",sans-serif',
  italic = false
) {
  c.fillStyle = col
  c.textAlign = align
  c.font = (italic ? 'italic ' : '') + 'bold ' + size + 'px ' + family
  c.fillText(String(s), x, y)
}
function bar(c: C, x: number, y: number, w: number, h: number, v: number, col: string, slant = 0.45) {
  if (v <= 0) return
  const k = h * slant,
    l = w * clamp(v, 0, 1)
  poly(c, col, pt(x + k, y), pt(x + l + k, y), pt(x + l, y + h), pt(x, y + h))
}
function stamp(c: C, title: string, subtitle: string, col: string, size: number) {
  c.save()
  c.rotate(-0.058)
  const w = Math.max(title.length * size * 0.6, 344)
  poly(
    c,
    '#030b19e6',
    pt(-w * 0.59, -size * 0.55),
    pt(w * 0.72, -size * 0.69),
    pt(w * 0.48, size * 0.42),
    pt(-w * 0.7, size * 0.48)
  )
  bar(c, -w * 0.43, size * 0.36, w * 0.92, 5, 1, col)
  c.shadowColor = '#030811'
  c.shadowOffsetY = 7
  c.lineWidth = 2
  text(c, title, 0, size * 0.27, size, col, 'center', 'Anton,sans-serif', true)
  c.shadowOffsetY = 2
  if (subtitle) text(c, subtitle, 0, size * 0.74, 21, 'white', 'center')
  c.restore()
}
export function hud(view: Display, s: Session, debug: boolean, fps: number, touch: boolean) {
  const g = s.game!,
    { ctx: c, w, h } = view
  const timer = g.rules.time ? num(Math.ceil(g.time)) : '∞',
    train = s.mode === 'train'
  const scale = clamp(w / 1280, 0.78, 1.17) * (touch ? 1.1 : 1),
    width = w / scale
  c.save()
  c.scale(scale, scale)
  c.textBaseline = 'alphabetic'
  const gap = width * 0.5 - 160
  for (const f of g.fighters) {
    const j = f.side,
      dir = j ? -1 : 1,
      hero = heroes[f.id],
      col = f.color,
      life = f.hp / f.maxHP
    c.save()
    c.translate(j ? width : 0, 0)
    c.scale(dir, 1)
    const txt = (
      v: string | number,
      x: number,
      y: number,
      size: number,
      color = '#fff',
      italic = false
    ) => {
      c.save()
      c.translate(x, y)
      c.scale(dir, 1)
      text(c, v, 0, 0, size, color, j ? 'right' : 'left', undefined, italic)
      c.restore()
    }
    bar(c, 17, 19, width / 2 - 83, 74, 1, '#040e1de8')
    bar(c, 16, 22, 66, 65, 1, col)
    bar(c, 20, 25, 59, 59, 1, '#0c1e32')
    c.save()
    c.beginPath()
    c.rect(32, 24, 57, 58)
    c.clip()
    c.translate(46, 146)
    c.scale(0.58, 0.58)
    const b = model(f.id)
    draw(c, b, skeleton(b), col)
    c.restore()
    bar(c, 97, 51, gap - 10, 20, 1, '#182234')
    bar(c, 97, 51, gap - 10, 20, f.delayHP / f.maxHP, '#f34346')
    bar(c, 97, 51, gap - 10, 20, life, col)
    bar(c, 104, 52, gap - 11, 4, life, '#ffffff77')
    bar(c, 92, 77, gap - 17, 5, 1, '#2c3c55')
    bar(c, 92, 77, gap - 17, 5, f.guard / 100, f.guard < 20 ? '#ff5353' : '#eff5fc')
    if (life < 0.26 && cfg.flash) {
      c.globalAlpha = 0.23 + Math.sin(f.clock * 6) * 0.11
      bar(c, 96, 48, gap - 8, 26, 1, '#ff3838')
      c.globalAlpha = 1
    }
    txt(label(s, j), 111, 43, train && j ? 15 : 20, col, true)
    txt(hero.name, train && j ? 172 : 159, 43, 20)
    txt(hero.id, train && j ? 225 : 213, 43, 16, muted, true)
    if (!touch && gap > 298) txt(f.hp + ' / ' + f.maxHP, 94 + gap - 146, 43, 16, '#f3f7ff')
    for (let i = 0; i < Math.ceil(g.rules.rounds / 2); i++)
      bar(c, 92 + gap - 15 * i, 33, 10, 10, 1, f.wins > i ? acid : '#455366')
    if (f.combo > 1 && f.comboTime > 0) {
      txt(f.combo + '  HITS', 58, 191, 52, col, true)
      txt(f.damage + '   伤害', 63, 221, 19)
    }
    if (f.infoTime > 0) txt(f.info, 56, 140, 18, acid)
    const rad = touch ? Math.min(226, width * 0.5 - 110) : 300
    const x = touch ? 59 : 46,
      y = touch ? 103 : h / scale - 80
    bar(c, x - 8, y - 7, rad + 23, touch ? 31 : 70, 1, '#041022e3')
    bar(c, x, y, rad, 15, 1, '#1b3444')
    bar(c, x, y, rad, 15, f.energy / 100, col)
    for (let k = 1; k < 4; k++) bar(c, x + (rad * k) / 4, y, 2, 15, 1, '#04102488')
    bar(c, x - 4, y + 19, rad, 5, 1, '#283941')
    bar(c, x - 4, y + 19, rad, 5, f.stamina / 100, acid)
    if (f.energy >= 100) {
      glow(c, pt(x + rad, y), 50, col, '50')
      txt('终极就绪', x + rad + 21, y + 14, 17, acid)
    } else txt(Math.floor(f.energy), x + rad + 20, y + 14, 19, col)
    if (!touch) {
      const key = pretty(cfg.keys[j][8])
      const codes = s.mode !== 'local' && j ? ['技 1', '技 2', '技 3'] : ['前+' + key, '下+' + key, key]
      txt('能量  /  耐力', x - 1, y - 14, 14, muted)
      for (let i = 0; i < 3; i++) {
        const v = f.cd[hero.skills[i]] || 0
        txt(v > 0 ? v.toFixed(1) + 's' : codes[i], x + i * 74, y + 50, 15, v > 0 ? '#92a2b9' : 'white')
      }
      txt(
        '终极 ' + (j && s.mode !== 'local' ? '' : pretty(cfg.keys[j][9])),
        x + 217,
        y + 50,
        15,
        f.energy >= 100 ? acid : muted
      )
    }
    c.restore()
  }
  c.save()
  c.translate(width / 2, 0)
  poly(c, '#030b19', pt(-77, 13), pt(77, 13), pt(50, 94), pt(0, 108), pt(-50, 94))
  text(c, timer, 0, 76, 56, g.time && g.time < 11 ? '#ff6138' : 'white', 'center', 'Anton,sans-serif')
  if (!touch) {
    const sub = s.mode === 'cpu' ? difficulty[s.level] + '  /  ROUND ' + g.round : s.title
    text(c, sub, 0, 135, 15, '#fff', 'center')
  }
  c.restore()
  c.translate(width / 2, (h / scale) * 0.45)
  if (g.phase === 'intro') {
    if (g.phaseAge < 0.85) stamp(c, 'ROUND ' + g.round, s.title, '#fff', 74)
    else stamp(c, 'READY', '准备', acid, 81)
  } else if (g.phase === 'play' && g.phaseAge < 0.44 && !train) stamp(c, 'FIGHT', '', acid, 108)
  if (g.phase === 'ko') {
    const end =
      g.winner < 0 ? '双方平局' : label(s, g.winner) + ' · ' + g.fighters[g.winner].hero.name + ' 获胜'
    stamp(c, g.winner < 0 ? 'DRAW' : g.time === 0 && g.rules.time ? 'TIME UP' : 'K.O.', end, acid, 133)
  }
  if (g.phase === 'play')
    for (const f of g.fighters) {
      const m = moves[f.move]
      if (m?.energy === 100 && f.frame < m.start) {
        text(c, m.name, 0, -120, 38, f.color, 'center', undefined, true)
      }
    }
  c.restore()
  if (debug || g.training.frame) {
    c.save()
    const x = w * 0.5,
      y = touch ? 142 : 149
    c.fillStyle = '#040a19e8'
    c.fillRect(x - 331, y, 662, debug ? 102 : 77)
    if (debug)
      text(
        c,
        Math.round(fps) +
          ' FPS   ' +
          (1000 / fps).toFixed(1) +
          ' ms     粒子 ' +
          s.fx.count +
          '     ' +
          view.canvas.width +
          '×' +
          view.canvas.height +
          '    AI ' +
          g.aiState,
        x,
        y + 20,
        14,
        'white',
        'center'
      )
    for (const f of g.fighters) {
      const m = moves[f.move],
        xx = x + (f.side ? 8 : -316),
        yy = y + (debug ? 42 : 22)
      text(
        c,
        (f.side ? 'P2' : 'P1') +
          '  ' +
          (m ? m.name : f.state + ' · ' + (states[f.state] || '')) +
          '    ' +
          (m
            ? Math.floor(f.frame) +
              ' / ' +
              length(m) +
              ' F    ' +
              (active(m, f.frame) ? '判定中' : '无判定')
            : f.age.toFixed(2) + ' s'),
        xx,
        yy,
        15,
        f.color
      )
      text(
        c,
        '坐标 ' +
          Math.round(f.x) +
          ', ' +
          Math.round(f.y) +
          '   速度 ' +
          Math.round(f.vx) +
          ', ' +
          Math.round(f.vy),
        xx,
        yy + 21,
        14
      )
      text(
        c,
        (m ? '前 ' + m.start + '   有效 ' + m.active + '   后 ' + m.end + '    ' : '') +
          '连段 ' +
          f.combo +
          ' / ' +
          f.damage +
          ' 伤害',
        xx,
        yy + 42,
        14,
        muted
      )
    }
    c.restore()
  }
}
