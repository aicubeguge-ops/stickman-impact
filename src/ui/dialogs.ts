import { cfg } from '../core/store'
import { keys, names, pretty } from '../core/input'
import { type Session } from '../core/session'
import { type Practice } from '../combat/match'
import { btn } from './screens'
import { tool } from './home'
import { heroes, moves } from '../data/balance'
export type Modal = 'pause' | 'settings' | 'guide' | 'records' | 'training' | ''
const titles = {
  pause: '暂停',
  settings: '游戏设置',
  guide: '操作说明',
  records: '战绩记录',
  training: '训练设置',
}
function tabs(names: string[], current: number) {
  return (
    '<div class="tabs">' +
    names
      .map(
        (name, i) => `<button class="${current === i ? 'active' : ''}" data-do="tab-${i}">${name}</button>`
      )
      .join('') +
    '</div>'
  )
}
function option(
  key: string,
  name: string,
  list: (string | number)[],
  values: number[] = list.map((_, i) => i),
  data: object = cfg
) {
  const current = (data as Record<string, number>)[key]
  return `<label>${name}<select data-key="${key}">${list.map((v, i) => `<option value="${values[i]}" ${current === values[i] ? 'selected' : ''}>${v}</option>`).join('')}</select></label>`
}
function toggle(key: string, name: string, data: object = cfg) {
  return `<label>${name}<input type="checkbox" data-key="${key}" ${(data as Record<string, boolean>)[key] ? 'checked' : ''}></label>`
}
function range(key: 'master' | 'music' | 'sfx' | 'size' | 'opacity', name: string, min = 0, max = 100) {
  return `<label>${name}<input type="range" min="${min}" max="${max}" data-key="${key}" value="${cfg[key]}"><small>${cfg[key]}%</small></label>`
}
function settings(tab: number, bind: string) {
  const rules =
    option('rounds', '赛制', ['单局制', '三局两胜', '五局三胜'], [1, 3, 5]) +
    option('time', '回合时间', ['60 秒', '99 秒', '无限时间'], [60, 99, 0]) +
    option('hp', '生命倍率', ['50%', '100%', '150%', '200%'], [0.5, 1, 1.5, 2])
  const sound =
    range('master', '主音量') + range('music', '音乐') + range('sfx', '音效') + toggle('mute', '静音')
  const video =
    option('quality', '画质', ['自动', '低', '中', '高', '极高']) +
    [
      ['shake', '镜头震动'],
      ['blur', '动态模糊'],
      ['ghost', '角色残影'],
      ['particles', '粒子特效'],
      ['bg', '背景动画'],
      ['flash', '屏幕闪光'],
      ['numbers', '伤害数字'],
    ]
      .map(([k, n]) => toggle(k, n))
      .join('')
  const keymap = `<div class="bind">${keys.map((k, i) => `<span>${names[k]}</span>` + [0, 1].map((j) => `<button data-do="key-${j}-${i}" class="${bind === j + '-' + i ? 'waiting' : ''}">${bind === j + '-' + i ? '请按键' : pretty(cfg.keys[j][i])}</button>`).join('')).join('')}</div>
 <div class="keybtn">${btn('keyDefault', '默认键位')}${btn('laptop', '无小键盘方案')}</div>`
  const mobile =
    range('size', '按钮尺寸', 75, 135) + range('opacity', '透明度', 25) + toggle('touch', '始终显示触控')
  return (
    tabs(['规则', '音频', '画面', '按键', '触控'], tab) +
    [
      rules + '<p>赛制适用于人机与双人对战。规则变更在下场比赛生效。</p>',
      sound,
      video,
      '<p>左列为 P1，右列为 P2。选择键位后按下新键，Esc 取消。</p>' + keymap,
      mobile + '<p>触控设备会自动显示虚拟摇杆与按钮。横屏时操作空间更大。</p>',
    ][tab]
  )
}
function help(tab: number) {
  const k = cfg.keys[0].map(pretty),
    j = k[4],
    a = k[5],
    l = k[6],
    i = k[8]
  const cols = (list: string[][]) =>
    '<div class="manual">' + list.map(([a, b]) => `<span>${a}</span><b>${b}</b>`).join('') + '</div>'
  const basics =
    '<div class="bind"><span>动作</span><b>玩家一</b><b>玩家二</b>' +
    keys
      .map((key, i) => `<span>${names[key]}</span><b>${k[i]}</b><b>${pretty(cfg.keys[1][i])}</b>`)
      .join('') +
    '</div>' +
    '<p>Esc 暂停　Enter 确认　F 全屏　F3 调试<br>没有数字小键盘时，可在游戏设置的「按键」页切换方案。</p>'
  const combos =
    cols([
      ['连续拳 / 连续踢', j + ' × 3　/　' + a + ' × 3'],
      ['拳脚连击', [j, j, a].join(' → ')],
      ['上勾拳 / 低扫踢', '下 + ' + j + '　/　下 + ' + a],
      ['挑空追击', '下 + ' + j + ' → 跳 → ' + a],
      ['冲刺重击 / 蓄力', '前 + ' + l + '　/　长按 ' + l],
      ['飞踢 / 下劈踢', '跳 + ' + a + '　/　下 + ' + l],
      ['冲刺 / 后撤 / 翻滚', '前 / 后 / 下 + ' + k[10]],
      ['精准防御 → 反击', '命中前按 ' + k[7] + ' → ' + j],
      ['蹲防低扫', '下 + ' + k[7]],
    ]) +
    '<p>“前”指向对手。击中时按下一招可以取消收招。黄色耐力条耗尽后要稍作休息，格挡条耗尽会破防。低防挡不住高段。</p>'
  const skills = heroes
    .map(
      (h) =>
        `<div class="help-hero" style="color:${h.color}">${h.name} / ${h.id}</div>` +
        cols(
          h.skills.map((id, n) => [
            ['前 + ' + i, '下 + ' + i, i, k[9]][n] + '　' + moves[id].name,
            moves[id].tip!,
          ])
        )
    )
    .join('')
  return (
    tabs(['基本操作', '连招技巧', '专属技能'], tab) +
    [basics, combos, '<p>普通技能消耗 25 能量，终极技能消耗 100。技能命中可衔接终极技。</p>' + skills][tab]
  )
}
function training(v: Practice) {
  return (
    option('bot', '训练对手', ['静止', '自动防御', '自动反击', '实战 AI'], [0, 1, 2, 3], v) +
    option(
      'speed',
      '游戏速度',
      ['0.25 ×', '0.5 ×', '0.75 ×', '1 ×', '1.5 ×'],
      [0.25, 0.5, 0.75, 1, 1.5],
      v
    ) +
    [
      ['hp', '无限生命'],
      ['energy', '无限能量'],
      ['stamina', '无限耐力'],
      ['hit', '攻击判定框'],
      ['hurt', '受击判定框'],
      ['frame', '动作、帧数据与连招伤害'],
    ]
      .map(([k, n]) => toggle(k, n, v))
      .join('') +
    '<div class="keybtn">' +
    btn('resetPos', '重置位置', '', 'reset') +
    btn('resume', '继续训练', 'primary') +
    '</div>'
  )
}
export function dialog(s: Session, type: Exclude<Modal, ''>, tab = 0, bind = '') {
  const r = cfg.records,
    g = s.game
  const stats = [
    '总场次',
    '胜利次数',
    '失败次数',
    '最高连击',
    '单次最高伤害',
    '生存最高击败',
    '街机通关次数',
  ]
  const html =
    type === 'settings'
      ? settings(tab, bind)
      : type === 'guide'
        ? help(tab)
        : type === 'training'
          ? training(g!.training)
          : type === 'records'
            ? '<p>本机玩家一 · 已结算对战</p><div class="records">' +
              [r.games, r.victory, r.loss, r.max, r.peak, r.survival, r.arcade]
                .map((x, i) => `<div>${stats[i]}<b>${x}</b></div>`)
                .join('') +
              '</div>'
            : `<div class="paused">${btn('resume', '继续战斗', 'primary')}${s.mode === 'train' ? btn('training', '训练设置') : ''}${btn('restart', '重新开始')}${btn('guide', '操作说明')}${btn('settings', '游戏设置')}${btn('home', '返回主菜单')}</div>`
  return `<section class="veil"><div class="modal ${type}" role="dialog" aria-modal="true" aria-label="${titles[type]}">
 <header><b>${titles[type]}</b>${tool('close', '关闭', 'close')}</header><div class="scroll">${html}</div>
 ${type === 'settings' ? '<footer>' + btn('restore', '恢复默认设置', '', 'reset') + btn('close', '完成', 'primary') + '</footer>' : ''}</div></section>`
}
