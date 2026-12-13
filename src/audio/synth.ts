import { cfg } from '../core/store'
import { moves } from '../data/balance'
import type { Event } from '../combat/fighter'
// 用户首次操作后创建音频图，所有旋律和打击声在本地合成。
class AudioBus {
  ctx?: AudioContext
  mix!: GainNode
  bg!: GainNode
  fx!: GainNode
  noise!: AudioBuffer
  battle = false
  paused = false
  beat = 0
  next = 0
  map = 0
  open() {
    if (!window.AudioContext) return
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume()
      return
    }
    const c = (this.ctx = new AudioContext())
    this.mix = c.createGain()
    this.bg = c.createGain()
    this.fx = c.createGain()
    this.bg.connect(this.mix)
    this.fx.connect(this.mix)
    const limiter = c.createDynamicsCompressor()
    this.mix.connect(limiter)
    limiter.connect(c.destination)
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
    const data = this.noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    this.level()
    this.next = c.currentTime
    setInterval(() => this.music(), 60)
  }
  level() {
    const c = this.ctx
    if (!c) return
    for (const [node, v] of [
      [this.mix, cfg.mute ? 0 : cfg.master],
      [this.bg, this.paused ? cfg.music * 0.23 : cfg.music],
      [this.fx, cfg.sfx],
    ] as const)
      node.gain.setTargetAtTime(v / 100, c.currentTime, 0.018)
  }
  tone(
    a: number,
    b: number,
    d: number,
    v: number,
    wave: OscillatorType | 'noise' = 'sine',
    wait = 0,
    music = false,
    fade = 0.004
  ) {
    const c = this.ctx
    if (!c || cfg.mute) return
    const now = c.currentTime + wait,
      g = c.createGain()
    const k = music ? 1 : 0.966 + Math.random() * 0.068
    let n: AudioScheduledSourceNode
    if (wave === 'noise') {
      const source = c.createBufferSource(),
        filter = c.createBiquadFilter()
      n = source
      source.buffer = this.noise
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(a * k, now)
      filter.frequency.exponentialRampToValueAtTime(b * k, now + d)
      source.connect(filter)
      filter.connect(g)
    } else {
      const osc = c.createOscillator()
      n = osc
      osc.type = wave
      osc.frequency.setValueAtTime(a * k, now)
      osc.frequency.exponentialRampToValueAtTime(b * k, now + d)
      osc.connect(g)
    }
    g.gain.setValueAtTime(0, now)
    g.gain.linearRampToValueAtTime(v, now + fade)
    g.gain.exponentialRampToValueAtTime(0.0001, now + d)
    g.connect(music ? this.bg : this.fx)
    n.start(now)
    n.stop(now + d + 0.01)
  }
  music() {
    const c = this.ctx
    if (!c || c.state !== 'running' || this.next > c.currentTime + 0.11) return
    const i = this.beat++ % 64,
      w = Math.max(0, this.next - c.currentTime),
      b = this.battle
    this.next = c.currentTime + w + (b ? 0.131 : 0.172)
    const root = (b ? [55, 55, 65.41, 49] : [55, 43.65, 65.41, 49])[i >> 4]
    const note =
      root *
      [2, 3, 4, 4.757, 6, 7.127, 8, 9][[0, 2, 4, 2, 3, 1, 5, 4, 0, 2, 4, 6, 5, 4, 3, 1][(i >> 1) % 16]]
    if (i % 2 === 0) {
      this.tone(note, note, 0.36, 0.095, 'triangle', w, true)
      this.tone(note * 2, note * 2, 0.56, 0.03, 'sine', w + 0.188, true)
    }
    if (i % 4 === 0 || (b && i % 8 === 3)) {
      this.tone(root, root, 0.49, 0.25, 'triangle', w, true)
      this.tone(134, 35, 0.29, b ? 0.45 : 0.26, 'sine', w, true)
    }
    if (i % 8 === 4) this.tone(1800, 470, 0.19, b ? 0.26 : 0.13, 'noise', w, true)
    if (i % 2 === 1) this.tone(9800, 6300, 0.085, 0.065, 'noise', w, true)
    if (i % 16 === 0) {
      this.tone(root * 3, root * 3, 1.94, 0.076, 'sine', w, true, 0.32)
      this.tone([3000, 820, 1400, 540, 1100][this.map], 340, 1.89, 0.08, 'noise', w, false, 0.5)
    }
  }
  ui(hover = false) {
    if (hover) this.tone(770, 530, 0.046, 0.055, 'sine')
    else {
      this.tone(330, 970, 0.091, 0.13, 'triangle')
      this.tone(105, 49, 0.155, 0.24)
    }
  }
  event(e: Event) {
    const s = this.tone.bind(this),
      m = moves[e.move]
    switch (e.type) {
      case 'swing':
      case 'active': {
        const leg = ['foot', 'heel'].includes(m.limb)
        s(
          leg ? 430 : 870,
          leg ? 2800 : 2450,
          leg ? 0.23 : 0.153,
          e.type === 'swing' ? 0.19 : 0.37,
          'noise',
          0,
          false,
          leg ? 0.05 : 0.026
        )
        break
      }
      case 'hit': {
        const k = m.stop > 0.08 ? 1 : m.stop > 0.05 ? 0.72 : 0.52
        s(209, 26, 0.39 * k, 0.89, 'sine')
        s(880, 97, 0.26 * k, 0.77, 'noise')
        s(3190, 750, 0.146, 0.59, 'noise')
        s(128, 45, 0.21 * k, 0.31, 'triangle', 0.025)
        if (k === 1) s(76, 29, 0.63, 0.56, 'sine', 0.035)
        break
      }
      case 'block':
        s(2700, 310, 0.21, 0.5, 'noise')
        s(510, 332, 0.13, 0.26, 'triangle')
        break
      case 'perfect':
      case 'break':
        for (const i of [0, 1, 2, 3])
          s(810 + i * 441, e.type === 'break' ? 75 : 840 + i * 455, 0.43, 0.16, 'sine', i * 0.023)
        s(130, 31, 0.5, 0.64)
        break
      case 'land':
      case 'wall':
        s(370, 70, 0.2, 0.32, 'noise')
        s(95, 44, 0.15, 0.28)
        break
      case 'jump':
      case 'dash':
        s(670, e.type === 'jump' ? 1700 : 3500, 0.25, 0.39, 'noise', 0, false, 0.045)
        break
      case 'charge':
        s(128, 702, 0.88, 0.19, 'triangle', 0, false, 0.21)
        break
      case 'special':
      case 'super': {
        const n = e.f.hero.skills.indexOf(e.move),
          f = [460, 99, 292, 735][e.f.id] + n * 55
        for (let i = 0; i < n + 2; i++)
          s(
            f * (1 + 0.22 * i),
            f * (e.f.id === 1 ? 0.32 : 2.1),
            0.36,
            0.14,
            ['sine', 'triangle', 'sine', 'sawtooth'][e.f.id] as OscillatorType,
            0.068 * i
          )
        s(340, 4800, n === 3 ? 0.65 : 0.32, 0.37, 'noise')
        if (n === 3) s(133, 28, 0.91, 0.81)
        break
      }
      case 'round':
        s(440, 440, 0.4, 0.15)
        break
      case 'fight':
        s(125, 45, 0.33, 0.57)
        s(540, 2900, 0.31, 0.38, 'noise')
        break
      case 'ko':
        s(152, 22, 1.29, 0.92)
        s(950, 66, 0.85, 0.8, 'noise')
        break
      case 'victory':
        ;[220, 330, 440, 523, 659].forEach((f, i) => s(f, f, 0.59, 0.21, 'triangle', i * 0.11))
        break
    }
  }
}
export const audio = new AudioBus()
