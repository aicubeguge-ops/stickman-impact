import { Pad, type Key } from '../core/input'
import { cfg } from '../core/store'
export const isTouch = () =>
  cfg.touch || navigator.maxTouchPoints > 0 || matchMedia('(pointer:coarse)').matches
export class Touch {
  area = document.querySelector<HTMLElement>('#touch')!
  active = new Map<number, Key>()
  joystick = -1
  dir = new Set<Key>()
  constructor(public pad: Pad) {
    const a = this.area
    a.addEventListener('pointerdown', (e) => {
      const el = (e.target as Element).closest<HTMLElement>('button,.stick')
      if (!el) return
      e.preventDefault()
      el.setPointerCapture(e.pointerId)
      const k = el.dataset.key as Key
      if (!k) {
        this.joystick = e.pointerId
        this.move(e)
      } else {
        this.active.set(e.pointerId, k)
        this.pad.press(k)
        el.classList.add('held')
      }
    })
    a.addEventListener('pointermove', (e) => this.move(e))
    const up = (e: PointerEvent) => {
      const key = this.active.get(e.pointerId)
      if (key) {
        this.active.delete(e.pointerId)
        if (![...this.active.values()].includes(key)) {
          this.pad.release(key)
          this.area.querySelector('[data-key="' + key + '"]')?.classList.remove('held')
        }
      }
      if (this.joystick === e.pointerId) this.resetStick()
    }
    for (const event of ['pointercancel', 'pointerup', 'lostpointercapture'])
      a.addEventListener(event, up as EventListener)
  }
  move(e: PointerEvent) {
    if (this.joystick !== e.pointerId) return
    const base = this.area.querySelector<HTMLElement>('.stick')!,
      b = base.getBoundingClientRect()
    const x = ((e.clientX - b.x - b.width / 2) / b.width) * 2,
      y = ((e.clientY - b.y - b.height / 2) / b.height) * 2
    const scale = 29 / Math.max(1, Math.hypot(x, y))
    base.style.setProperty('--sx', x * scale + '%')
    base.style.setProperty('--sy', y * scale + '%')
    for (const [k, on] of [
      ['left', x < -0.26],
      ['right', x > 0.26],
      ['down', y > 0.36],
      ['up', y < -0.6],
    ] as const) {
      if (on && !this.dir.has(k)) {
        this.pad.press(k)
        this.dir.add(k)
      }
      if (!on && this.dir.has(k)) {
        this.pad.release(k)
        this.dir.delete(k)
      }
    }
  }
  resetStick() {
    this.joystick = -1
    for (const k of this.dir) this.pad.release(k)
    this.dir.clear()
    this.area.querySelector('.stick')?.removeAttribute('style')
  }
  render(visible: boolean) {
    this.resetStick()
    for (const k of this.active.values()) this.pad.release(k)
    this.active.clear()
    const a = this.area
    a.style.setProperty('--size', String(cfg.size / 100))
    a.style.opacity = String(cfg.opacity / 100)
    a.innerHTML =
      visible && isTouch()
        ? `<div class="stick" aria-label="虚拟摇杆"><i></i></div><div class="touchkeys">
   ${[
     ['guard', '防'],
     ['dash', '闪'],
     ['up', '跳'],
     ['jab', '拳'],
     ['kick', '踢'],
     ['heavy', '重'],
     ['skill', '技'],
     ['ult', '奥义'],
   ]
     .map(([k, x]) => `<button data-key="${k}">${x}</button>`)
     .join('')}</div>`
        : ''
  }
}
