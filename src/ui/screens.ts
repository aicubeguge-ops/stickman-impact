import { stageImage } from '../core/assets'
import { cfg, palette } from '../core/store'
import { type Session, modeNames } from '../core/session'
import { heroes, stages, difficulty, moves } from '../data/balance'
import { pretty } from '../core/input'
import { icon } from './icons'
import { tool } from './home'
export const num = (n: number) => String(n).padStart(2, '0')
export const btn = (id: string, label: string, cls = '', sym = '') =>
  `<button class="btn ${cls}" data-do="${id}">${sym ? icon(sym) : ''}${label}${cls.includes('primary') ? icon('next') : ''}</button>`
export function title(main: string, sub: string) {
  return `<div class="banner">${tool('back', '返回', 'back')}<div class="head"><em>${sub}</em><b>${main}</b></div></div>`
}
export const label = (session: Session, j: number) =>
  j ? (session.mode === 'local' ? 'P2' : session.mode === 'train' ? '训练靶' : 'CPU') : 'P1'
export const color = (j: number) => palette(cfg.fighters)[j]
export function face(id: number, col: string) {
  return `<svg viewBox="0 0 90 84" style="color:${col}" class="face"><path d="M10 82Q14 62 41 57L53 57Q74 64 81 87" stroke="currentColor" fill="#060c18" stroke-width="2"/><circle cx="45" cy="37" r="29" fill="#091120" stroke="currentColor" stroke-width="2"/><path fill="currentColor" d="M26 28l48 11-8 8-17-5z M16 58l43 7-16 7z"/><path d="M40 34l31 6-8 3z" fill="white"/>${[
    '<path d="M37 63L0 40l3 9 32 18L0 61l16 11z"/>',
    '<path d="M13 14L75 28v5L11 22 0 29z"/>',
    '<path d="M42 8L15 6l6 15-9 25 17 17 36-9-38-7-1-25 37 3z"/>',
    '<path d="M44 36L6 10l16 3L10 0l42 24-18-5z"/>',
  ][id].replace('<path', '<path fill="currentColor"')}
 </svg>`
}
export function character(s: Session, player: number) {
  const panel = (j: number) => {
    const hero = heroes[cfg.fighters[j]],
      col = color(j)
    const key = (i: number) => pretty(cfg.keys[s.mode === 'local' ? j : 0][i])
    return `<div class="fighter-info side${j}" style="--col:${col}">
   <button class="pick ${j === player ? 'active' : ''}" data-do="player-${j}"><strong>${label(s, j)}</strong>${j === player ? '选择中' : '切换选择'}</button>
   <div class="names"><b>${hero.name}</b> <em>${hero.id}</em></div><div class="role">${hero.role}</div>
   <div class="ability">${['速度', '力量', '生命'].map((x, i) => `<div>${x}<i><s style="width:${[hero.speed / 1.2, hero.power / 1.16, hero.hp / 1160][i] * 100}%"></s></i></div>`).join('')}</div>
   <div class="skills">${hero.skills.map((id, i) => `<button data-do="tip-${id}" title="${moves[id].tip}"><small>${['前 + ' + key(8), '下 + ' + key(8), key(8), key(9)][i]}</small>${moves[id].name}</button>`).join('')}</div>
   <div class="swatches">${[hero.color, '#f6f7ff', '#48ff9f', '#ff378d', '#637aff'].map((x, i) => `<button aria-label="配色 ${i + 1}" data-do="color-${j}-${x}" style="background:${x}" class="${col === x ? 'chosen' : ''}"></button>`).join('')}
   <label class="custom" aria-label="自选颜色">+<input aria-label="自选颜色" type="color" data-color="${j}" value="${col}"></label></div>
  </div>`
  }
  return `<section class="scene select-hero">${title('选择角色', modeNames[s.mode] + '  /  01')}
  <div class="vs">VS</div>${panel(0)}${panel(1)}
  <div class="roster">${heroes
    .map(
      (
        h,
        i
      ) => `<button data-do="choose-${i}" style="--col:${h.color}" class="${cfg.fighters.includes(i) ? 'chosen' : ''}">${face(i, h.color)}${h.name}
  ${cfg.fighters.map((id, j) => (id === i ? `<small style="background:${color(j)}" class="marker${j}">${label(s, j)}</small>` : '')).join('')}</button>`
    )
    .join('')}</div>
  <div class="tray">${btn('random', '随机角色', '', 'dice')}
  ${s.mode === 'cpu' ? `<label class="level">电脑难度 <select data-key="level">${difficulty.map((x, i) => `<option value="${i}" ${i === cfg.level ? 'selected' : ''}>${x}</option>`).join('')}</select></label>` : `<span class="note">${{ local: '共用键盘 · 可在设置中更换按键', arcade: '连续六关 · 难度逐关提升', survival: '每胜一场恢复 17% 生命', train: '无限资源 · 可调节游戏速度' }[s.mode]}</span>`}
  ${btn('toStage', '选择场地', 'primary')}</div>
  </section>`
}
export function stage(s: Session) {
  return `<section class="scene map">${title('选择场地', modeNames[s.mode] + '  /  02')}
 <div class="maptools">${tool('settings', '游戏设置', 'gear')}</div>
 <div class="place"><em>STAGE &nbsp; ${num(cfg.stage + 1)} &nbsp; / &nbsp; 05</em><b>${stages[cfg.stage][0]}</b><span>${stages[cfg.stage][1]}</span></div>
 <div class="maps">${stages.map(([name], i) => `<button class="${cfg.stage === i ? 'current' : ''}" data-do="map-${i}" style="background-image:url(${stageImage(i)})"><b>${name}</b></button>`).join('')}</div>
 <div class="tray">${btn('random', '随机场地', '', 'dice')}<span class="note">${s.mode === 'train' ? '自由训练 · 无时间限制' : (s.campaign || cfg.rounds === 1 ? '单局制' : cfg.rounds === 3 ? '三局两胜' : '五局三胜') + '　/　' + (cfg.time ? cfg.time + ' 秒' : '无限时间')}</span>
 ${btn('start', '进入战斗', 'primary')}</div></section>`
}
export function result(s: Session) {
  const g = s.game!,
    j = g.winner,
    champ = g.fighters[j],
    win = j === 0
  const heading =
    s.mode === 'local'
      ? label(s, j) + ' 获胜'
      : win
        ? s.mode === 'arcade' && s.index === 5
          ? '街机通关'
          : '胜利'
        : '战败'
  const col = champ.color
  return `<section class="scene results" style="--col:${col}">
 <div class="winner"><em>${champ.hero.id} &nbsp; / &nbsp; ${label(s, j)}</em><b>${champ.hero.name}</b></div>
 <div class="report"><em>${s.title} &nbsp; / &nbsp; MATCH RESULT</em>
 <div class="victory">${heading} <i>${g.fighters.map((f) => f.wins).join(' : ')}</i></div>
 <div class="grid"><b>对战统计</b>${g.fighters.map((f, i) => `<strong style="color:${f.color}">${label(s, i)} · ${f.hero.name}</strong>`).join('')}
 ${['总伤害', '最高连击', '命中率', '精准防御', '技能次数'].map((name, i) => `<span>${name}</span>` + g.fighters.map(({ stat: v }) => `<b>${[v.damage, v.max, Math.round((v.hits * 100) / (v.attempts || 1)) + '%', v.perfect, v.skills][i]}</b>`).join('')).join('')}</div>
 <div class="duration">战斗时长　${num(Math.floor(g.duration / 60))} : ${num(Math.floor(g.duration) % 60)} ${s.mode === 'survival' ? '　　已击败 ' + (s.index + Number(win)) + ' 人' : ''}</div></div>
 <div class="tray">${btn('home', '主菜单', '', 'back')}${btn('reselect', '重新选人')}${s.next ? btn('restart', '再来一局') : ''}${btn(s.next ? 'advance' : 'restart', s.next ? (s.mode === 'survival' ? '继续挑战' : '下一关') : '再来一局', 'primary')}</div>
 </section>`
}
