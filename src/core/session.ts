import { type Mode, Match } from '../combat/match'
import { Brain } from '../combat/brain'
import { cfg, save, palette } from './store'
import { Pad } from './input'
import { Effects } from '../render/effects'
import { Camera } from '../render/arena'
import { audio } from '../audio/synth'
export const modeNames = {
  cpu: '人机对战',
  local: '双人对战',
  arcade: '街机模式',
  survival: '生存模式',
  train: '训练模式',
}
export class Session {
  mode: Mode = 'cpu'
  pads = [new Pad(), new Pad()]
  game?: Match
  fx = new Effects()
  camera = new Camera()
  stage = 0
  level = 2
  index = 0
  carry = 0
  get campaign() {
    return ['arcade', 'survival'].includes(this.mode)
  }
  get next() {
    return (
      this.game?.winner === 0 && (this.mode === 'survival' || (this.mode === 'arcade' && this.index < 5))
    )
  }
  get title() {
    return (
      modeNames[this.mode] +
      (this.mode === 'arcade'
        ? this.index === 5
          ? ' · 最终挑战'
          : ' · 第 ' + (this.index + 1) + ' 关'
        : this.mode === 'survival'
          ? ' · 击败 ' + this.index
          : '')
    )
  }
  clear() {
    this.game = undefined
    this.pads.forEach((p) => p.reset())
    audio.battle = false
  }
  start(advance = false) {
    if (!advance) {
      this.index = 0
      this.carry = 0
    } else this.index++
    const ids = [...cfg.fighters],
      mode = this.mode
    this.stage = (cfg.stage + (this.campaign ? this.index : 0)) % 5
    this.level =
      mode === 'arcade'
        ? [0, 1, 2, 2, 3, 4][this.index]
        : mode === 'survival'
          ? Math.min(4, 1 + Math.floor(this.index / 2))
          : cfg.level
    if (this.campaign) ids[1] = (ids[1] + this.index) % 4
    const colors = palette(ids)
    this.fx = new Effects()
    this.camera = new Camera()
    this.pads.forEach((p) => p.reset())
    audio.map = this.stage
    audio.battle = true
    const g = (this.game = new Match(
      {
        mode,
        hp: cfg.hp,
        rounds: this.campaign || mode === 'train' ? 1 : cfg.rounds,
        time: mode === 'train' ? 0 : cfg.time,
      },
      ids,
      colors,
      this.pads,
      (e) => {
        this.fx.event(e)
        audio.event(e)
      }
    ))
    if (this.carry && mode === 'survival') g.fighters[0].hp = g.fighters[0].delayHP = this.carry
    if (mode !== 'local') {
      const ai = new Brain(g, this.level)
      g.think = (dt) => ai.update(dt)
    }
  }
  finish() {
    const g = this.game!,
      a = g.fighters[0],
      r = cfg.records
    if (this.mode === 'train') return
    const win = g.winner === 0
    r.games++
    if (win) r.victory++
    else r.loss++
    r.max = Math.max(r.max, a.stat.max)
    r.peak = Math.max(r.peak, a.stat.peak)
    if (this.mode === 'survival') {
      this.carry = Math.min(a.maxHP, a.hp + Math.round(a.maxHP * 0.17))
      r.survival = Math.max(r.survival, this.index + Number(win))
    }
    if (this.mode === 'arcade' && win && this.index === 5) r.arcade++
    save()
  }
}
