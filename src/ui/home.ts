import { icon } from './icons'
import { cfg } from '../core/store'
import { stages } from '../data/balance'
import { modeNames } from '../core/session'
import type { Mode } from '../combat/match'
export function tool(id: string, title: string, i = id) {
  return (
    '<button class="tool" data-do="' +
    id +
    '" title="' +
    title +
    '" aria-label="' +
    title +
    '">' +
    icon(i) +
    '</button>'
  )
}
export const speaker = () => tool('mute', cfg.mute ? '开启声音' : '静音', cfg.mute ? 'mute' : 'volume')
function logo() {
  let cuts = ''
  for (let i = 1; i < 295; i++) {
    const x = (i * 123.73) % 418,
      y = (i * 51.417) % 208,
      w = (i % 7 === 1 ? 14 : 2.9) * Math.sin(i)
    cuts += 'M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'l' + w.toFixed(1) + ' -1.1 -2 ' + (i % 3) + 'z'
  }
  return `<svg class="logo" viewBox="0 0 480 238" aria-label="STICKMAN IMPACT">
 <defs><mask id="grit"><rect width="500" height="270" fill="#fff"/><path d="${cuts}M20 25l103 -6 -58 6zM263 123l180 -13 -51 7zM8 185l143 -14 -113 14zM340 31l90 -16 -6 4z" fill="#111"/></mask></defs>
 <g transform="translate(59,23) skewX(-13) rotate(-3)" font-family="Anton,Impact,sans-serif" mask="url(#grit)">
 <text fill="#f6fbff" font-size="79" textLength="386" lengthAdjust="spacingAndGlyphs" y="69" x="1" letter-spacing="2.4">STICKMAN</text>
 <text fill="#e5ff31" font-size="146" textLength="391" lengthAdjust="spacingAndGlyphs" y="204" x="0" letter-spacing="-2">IMPACT</text>
 <path fill="#e5ff31" d="M-3 163l130 4L0 170zM2 87l377 -5 -134 4zM387 89l26 -3 -26 7zM0 199l-23 6 70 -3z"/>
 </g><g fill="#f8fdff"><path d="M27 55l110 -12 -74 13zM391 24l87 -9 -69 3z"/></g>
 <path fill="#e5ff31" d="M0 234l334 -22 -109 12 36 -1 -185 9zM34 131L0 138l58 -4zM420 149l56 -10 -96 8z"/>
 </svg>`
}
export function home() {
  const modes = (Object.keys(modeNames) as Mode[]).map((id) => [id, modeNames[id]])
  const download = document.querySelector('meta[name=portable]')
    ? `<a class="portable" href="./STICKMAN-IMPACT.html" download="STICKMAN-IMPACT.html" title="下载后双击文件即可离线玩"><span>${icon('down')}下载单文件版</span></a>`
    : ''
  return `<section class="home">
 <div class="shade"></div>
 <div class="tools">${download}<span id="speaker">${speaker()}</span>${tool('screen', '切换全屏 F')}${tool('settings', '游戏设置', 'gear')}</div>
 <div class="mast">${logo()}</div>
 <nav class="modes">
 ${[['quick', '快速开始'], ...modes].map(([id, title], i) => `<button data-do="${id}" class="option ${i === 0 ? 'selected' : ''}"><i></i>${icon(i === 0 ? 'play' : id)}<b>${title}</b><span class="chev">${icon('next')}</span></button>`).join('')}
 </nav>
 <div class="helpers"><button data-do="guide">${icon('keyboard')}操作说明</button><i></i><button data-do="records">${icon('stats')}战绩记录</button>${document.querySelector('meta[name=archive]') ? `<i></i><a href="./stickman-impact.zip" download>${icon('down')}下载项目</a>` : ''}</div>
 <div class="swiper"><button class="prev" data-do="prev" aria-label="上一张地图">${icon('arrow')}</button>
 <div id="stageName">${mapName()}</div>
 <button data-do="next" aria-label="下一张地图">${icon('arrow')}</button></div>
 </section>`
}
export function mapName() {
  const s = cfg.stage
  return `<div class="stage-title">${icon('pin')}${stages[s][0]}</div><div class="dots">${stages.map((_, i) => `<i class="${i === s ? 'lit' : ''}"></i>`).join('')}</div>`
}
