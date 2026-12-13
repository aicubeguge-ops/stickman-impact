import { defaults } from './input'
import { heroes } from '../data/balance'
const init = () => ({
  keys: defaults.map((k) => [...k]),
  master: 70,
  music: 38,
  sfx: 78,
  mute: false,
  quality: 0,
  shake: true,
  blur: true,
  ghost: true,
  particles: true,
  bg: true,
  flash: true,
  numbers: true,
  size: 100,
  opacity: 68,
  touch: false,
  hp: 1,
  rounds: 3,
  time: 99,
  level: 2,
  fighters: [0, 1],
  colors: [0, 1].map(() => heroes.map((h) => h.color)),
  stage: 0,
  records: { games: 0, victory: 0, loss: 0, max: 0, peak: 0, survival: 0, arcade: 0 },
})
export type Settings = ReturnType<typeof init>
const key = 'stickman-impact-1'
function load(): Settings {
  const v = init()
  try {
    return Object.assign(v, JSON.parse(localStorage.getItem(key) || '{}'))
  } catch {
    return v
  }
}
export const cfg = load()
export function save() {
  try {
    localStorage.setItem(key, JSON.stringify(cfg))
  } catch {}
}
export function restore() {
  const { records } = cfg
  Object.assign(cfg, init(), { records })
  save()
}

// 同色镜像对局自动采用反差配色，选人预览与正式战斗共用。
export function palette(ids: number[]) {
  const colors = ids.map((id, i) => cfg.colors[i][id])
  if (colors[1] === colors[0]) colors[1] = colors[0] === heroes[1].color ? heroes[0].color : heroes[1].color
  return colors
}
