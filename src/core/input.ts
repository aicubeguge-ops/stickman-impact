export const names = {
  left: '左移',
  right: '右移',
  up: '跳跃',
  down: '下蹲',
  jab: '轻拳',
  kick: '踢击',
  heavy: '重击',
  guard: '防御',
  skill: '特殊技',
  ult: '终极技',
  dash: '闪避',
}
export type Key = keyof typeof names
export const keys = Object.keys(names) as Key[]
export const defaults = [
  'KeyA KeyD KeyW KeyS KeyJ KeyK KeyL KeyU KeyI KeyO Space'.split(' '),
  'ArrowLeft ArrowRight ArrowUp ArrowDown Numpad1 Numpad2 Numpad3 Numpad4 Numpad5 Numpad6 Numpad0'.split(
    ' '
  ),
]
export const laptop =
  'ArrowLeft ArrowRight ArrowUp ArrowDown Digit7 Digit8 Digit9 Digit0 Minus Equal ShiftRight'.split(' ')
export const pretty = (code: string) =>
  (
    ({
      ArrowLeft: '←',
      ArrowRight: '→',
      ArrowUp: '↑',
      ArrowDown: '↓',
      Space: '空格',
      Minus: '-',
      Equal: '=',
      ShiftRight: '右 Shift',
      ShiftLeft: '左 Shift',
    }) as Record<string, string>
  )[code] || code.replace(/^(Key|Digit)/, '').replace('Numpad', 'Num ')
export class Pad {
  held = new Set<Key>()
  buffer: { key: Key; life: number; x: number; down: boolean }[] = []
  get x() {
    return +this.has('right') - +this.has('left')
  }
  has(k: Key) {
    return this.held.has(k)
  }
  press(k: Key) {
    if (this.has(k)) return
    this.held.add(k)
    if (!['left', 'right', 'down', 'guard'].includes(k)) {
      this.buffer.push({ key: k, life: 0.145, x: this.x, down: this.has('down') })
      if (this.buffer.length > 4) this.buffer.shift()
    }
  }
  release(k: Key) {
    this.held.delete(k)
  }
  tick(dt: number) {
    for (let i = this.buffer.length - 1; i >= 0; i--)
      if ((this.buffer[i].life -= dt) < 0) this.buffer.splice(i, 1)
  }
  reset() {
    this.held.clear()
    this.buffer = []
  }
  tap(k: Key) {
    this.press(k)
    this.release(k)
  }
}
export function listen(
  pads: Pad[],
  bindings: () => string[][],
  shortcut: (e: KeyboardEvent) => boolean,
  blur: () => void
) {
  function handle(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (e.type === 'keydown' && shortcut(e)) {
      e.preventDefault()
      return
    }
    bindings().forEach((row, i) => {
      const k = keys[row.indexOf(e.code)]
      if (!k) return
      e.preventDefault()
      if (e.type === 'keyup') pads[i].release(k)
      else if (!e.repeat) pads[i].press(k)
    })
  }
  window.addEventListener('keydown', handle)
  window.addEventListener('keyup', handle)
  const reset = () => {
    pads.forEach((p) => p.reset())
    blur()
  }
  window.addEventListener('blur', reset)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) reset()
  })
}
