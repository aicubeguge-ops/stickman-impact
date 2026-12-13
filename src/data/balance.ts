export const B = {
  hp: 1000,
  resource: 100,
  gravity: 2070,
  jump: 765,
  edge: 805,
  walk: 295,
  dash: 820,
  push: 93,
  staminaRegen: 23,
  guardRegen: 16,
  drain: 11,
  parry: 0.096,
  evadeCost: 17,
  airLimit: 5,
  maxCombo: 12,
  decay: 0.88,
  minScale: 0.31,
  comboTime: 0.69,
  charge: 1.1,
  round: 99,
}
export const heroes = [
  {
    name: '疾风',
    id: 'GALE',
    role: '高速连击',
    color: '#18e6ff',
    hp: 1000,
    speed: 1.17,
    rate: 1.12,
    power: 0.93,
    mass: 0.94,
    energy: 1,
    bio: '以疾速突进抢占先手，旋踢浮空后可跳跃追击。',
    skills: ['flash', 'flurry', 'cyclone', 'storm'],
  },
  {
    name: '震岳',
    id: 'TITAN',
    role: '重击力量',
    color: '#ff5729',
    hp: 1150,
    speed: 0.87,
    rate: 0.9,
    power: 1.14,
    mass: 1.22,
    energy: 1,
    bio: '部分重击拥有霸体，近身压制后用震地冲击破防。',
    skills: ['smash', 'quake', 'ram', 'mountain'],
  },
  {
    name: '幽影',
    id: 'SHADE',
    role: '闪避反击',
    color: '#bd82ff',
    hp: 910,
    speed: 1.12,
    rate: 1.08,
    power: 1,
    mass: 0.9,
    energy: 1.08,
    bio: '以暗影步避开攻击，抓住空隙瞬移至对手身后。',
    skills: ['shade', 'reversal', 'blink', 'night'],
  },
  {
    name: '雷霆',
    id: 'VOLT',
    role: '能量爆发',
    color: '#ffda38',
    hp: 980,
    speed: 1,
    rate: 1,
    power: 1,
    mass: 1,
    energy: 1.45,
    bio: '快速积蓄能量，借助远距离雷电控制战场。',
    skills: ['volt', 'arc', 'bolt', 'thunder'],
  },
]
export const stages = [
  ['雨夜天台', 'NEON ROOFTOP'],
  ['落日道场', 'SUNSET DOJO'],
  ['月下竹林', 'MOONLIT GROVE'],
  ['地下竞技场', 'UNDERGROUND'],
  ['云端遗迹', 'SKY RUINS'],
]
export const difficulty = ['新手', '简单', '普通', '困难', '大师']
export const actions = ['前 + I', '下 + I', 'I', 'O']
export type Limb = 'fist' | 'hand' | 'foot' | 'heel' | 'elbow' | 'shoulder'
export type Move = {
  name: string
  limb: Limb
  start: number
  active: number
  end: number
  damage: number
  push: number
  lift: number
  stun: number
  guard: number
  cost: number
  energy: number
  cd: number
  reach: number
  step: number
  cancel: number
  stop: number
  level: 'mid' | 'high' | 'low'
  hits: number
  area?: 'wave' | 'bolt' | 'arc'
  armor?: boolean
  inv?: number
  rise?: number
  tip?: string
}
// 动作时间和取消起点使用 60 Hz 动画帧，物理按 120 Hz 计算。step 是攻击期间的水平位移。
function m(
  name: string,
  limb: Limb,
  start: number,
  active: number,
  end: number,
  damage: number,
  push: number,
  step: number,
  opt: Partial<Move> = {}
): Move {
  const heavy = damage >= 91
  return {
    name,
    limb,
    start,
    active,
    end,
    damage,
    push,
    step,
    lift: 0,
    stun: heavy ? 0.41 : 0.32,
    guard: heavy ? 27 : 12,
    cost: heavy ? 13 : 6,
    energy: 0,
    cd: 0,
    reach: 0,
    cancel: start + active - 1,
    stop: heavy ? 0.096 : damage >= 68 ? 0.067 : 0.043,
    level: 'mid',
    hits: 1,
    ...opt,
  }
}
function special(
  name: string,
  limb: Limb,
  frames: number[],
  damage: number,
  step: number,
  tip: string,
  opt: Partial<Move> = {}
) {
  const [s, a, r] = frames
  return m(name, limb, s, a, r, damage, 430, step, {
    energy: 25,
    cd: 2.6,
    cost: 9,
    guard: 26,
    stop: 0.107,
    stun: 0.51,
    tip,
    ...opt,
  })
}
function ult(
  name: string,
  limb: Limb,
  frames: number[],
  damage: number,
  step: number,
  tip: string,
  opt: Partial<Move>
) {
  return special(name, limb, frames, damage, step, tip, {
    energy: 100,
    cd: 8,
    cost: 0,
    guard: 48,
    stop: 0.153,
    stun: 0.64,
    push: 750,
    lift: 505,
    armor: true,
    inv: 9,
    ...opt,
  })
}
export const moves: Record<string, Move> = {
  jab: m('直拳', 'fist', 5, 4, 10, 47, 103, 29, { level: 'high' }),
  hook: m('摆拳', 'hand', 6, 5, 12, 58, 126, 34),
  elbow: m('肘击', 'elbow', 8, 6, 17, 89, 460, 49, { reach: 13 }),
  heavy: m('后手重拳', 'hand', 15, 6, 21, 112, 620, 55),
  kick: m('前踢', 'foot', 8, 6, 12, 61, 135, 26),
  side: m('侧踢', 'heel', 9, 6, 14, 75, 156, 35),
  high: m('高扫踢', 'foot', 11, 7, 20, 97, 467, 36, { level: 'high', lift: 225 }),
  spin: m('回旋踢', 'heel', 13, 8, 19, 102, 480, 46, { lift: 240 }),
  upper: m('上勾拳', 'hand', 10, 7, 14, 83, 135, 47, { lift: 665, stun: 0.58 }),
  low: m('低扫踢', 'foot', 8, 7, 16, 71, 225, 27, { level: 'low', lift: 125, stun: 0.45 }),
  axe: m('下劈踢', 'foot', 17, 8, 18, 112, 370, 37, { guard: 36, level: 'high' }),
  air: m('空中直拳', 'fist', 5, 10, 9, 57, 96, 26, { lift: 255 }),
  fly: m('飞踢', 'foot', 6, 13, 13, 81, 356, 75, { lift: 205 }),
  dive: m('空中下劈', 'heel', 10, 12, 18, 113, 440, 55, { lift: -590 }),
  rush: m('冲刺重击', 'hand', 12, 7, 22, 108, 615, 156, { cost: 17 }),
  charged: m('蓄力重击', 'hand', 8, 9, 24, 146, 720, 85, { guard: 49, lift: 288, cost: 21 }),
  counter: m('格挡反击', 'fist', 4, 7, 13, 94, 420, 52, { inv: 7 }),
  flash: special('闪影突进', 'fist', [11, 8, 16], 118, 270, '快速滑步出拳，穿过对手的起手。', {
    inv: 8,
    reach: 19,
  }),
  flurry: special('疾风连踢', 'foot', [10, 26, 16], 49, 98, '三次连续踢击，适合近距离压制。', {
    hits: 3,
    guard: 10,
  }),
  cyclone: special('升空旋踢', 'heel', [10, 15, 18], 121, 90, '腾空旋踢，将对手挑向高空。', {
    rise: 455,
    lift: 720,
    push: 155,
  }),
  storm: ult('风暴幻影', 'foot', [18, 45, 24], 65, 290, '以五段高速残影攻击和飞踢收尾。', {
    hits: 5,
    reach: 34,
  }),
  smash: special('蓄力重拳', 'hand', [24, 8, 24], 168, 92, '以霸体蓄力，造成高额防御伤害。', {
    guard: 55,
    armor: true,
    lift: 220,
    push: 725,
  }),
  quake: special('震地冲击', 'fist', [20, 9, 26], 128, 35, '击地震波，跳跃可以避开。', {
    area: 'wave',
    reach: 288,
    level: 'low',
    lift: 485,
  }),
  ram: special('强力肩撞', 'shoulder', [13, 10, 22], 136, 198, '肩部霸体冲撞，撞墙可反弹。', {
    armor: true,
    reach: 18,
    push: 810,
  }),
  mountain: ult('崩山撼地', 'fist', [38, 11, 36], 332, 160, '跃起后猛击地面，震飞范围内的对手。', {
    area: 'wave',
    reach: 470,
    level: 'low',
    rise: 565,
  }),
  shade: special('暗影步', 'heel', [13, 10, 16], 110, 213, '隐匿闪身，以回旋踢反攻。', { inv: 13 }),
  reversal: special('幻影反击', 'hand', [17, 9, 16], 128, 84, '前摇中受击时提前反击。', {
    inv: 13,
    lift: 400,
  }),
  blink: special('瞬身背袭', 'elbow', [19, 7, 19], 139, 27, '中距离瞬移至身后肘击。', {
    reach: 20,
    inv: 8,
  }),
  night: ult('暗夜领域', 'hand', [18, 49, 23], 82, 72, '暗幕降临，瞬移四次交替出手。', {
    hits: 4,
    reach: 27,
  }),
  volt: special('雷光拳', 'fist', [14, 7, 19], 116, 43, '拳锋释放中距离电光。', {
    area: 'arc',
    reach: 152,
  }),
  arc: special('电弧冲刺', 'shoulder', [12, 12, 18], 124, 232, '带电冲刺，接触时短暂麻痹。', {
    reach: 38,
    stun: 0.68,
  }),
  bolt: special('雷霆上击', 'hand', [16, 10, 19], 120, 58, '上击引下雷柱，击飞近身对手。', {
    area: 'bolt',
    reach: 155,
    lift: 626,
    push: 130,
  }),
  thunder: ult('万雷降临', 'fist', [22, 47, 25], 79, 42, '强化能量场，以四轮落雷覆盖前方。', {
    area: 'bolt',
    reach: 408,
    hits: 4,
  }),
}
export const length = (m: Move) => m.start + m.active + m.end
export const active = (m: Move, f: number) => f >= m.start && f < m.start + m.active
export const pulse = (m: Move, f: number) => Math.floor(((f - m.start) * m.hits) / m.active)
