export const STEP = 1 / 120
export class Clock {
  debt = 0
  // 累计真实时间，保留余量。切回标签页时不补算数秒的战斗。
  advance(seconds: number, tick: () => void) {
    this.debt += Math.min(0.1, Math.max(0, seconds))
    while (this.debt + 1e-10 >= STEP) {
      this.debt -= STEP
      tick()
    }
  }
}
export function run(update: () => void, paint: (elapsed: number, fps: number) => void, speed = () => 1) {
  let prev = performance.now(),
    frames = 0,
    stamp = prev,
    fps = 60
  const clock = new Clock()
  function loop(now: number) {
    const delta = (now - prev) / 1000
    prev = now
    frames++
    if (now - stamp >= 500) {
      fps = (frames * 1000) / (now - stamp)
      frames = 0
      stamp = now
    }
    clock.advance(Math.min(0.08, delta) * speed(), update)
    paint(Math.min(delta, 0.08), fps)
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}
export type Scene = 'home' | 'character' | 'stage' | 'fight' | 'result'
export class Display {
  ctx: CanvasRenderingContext2D
  w = 1280
  h = 720
  pixel = 1
  auto = 1
  constructor(public canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d', { alpha: false })!
  }
  resize(quality = 0) {
    const ratio = innerWidth / innerHeight
    this.w = Math.max(960, ratio * 720)
    this.h = this.w / ratio
    const target = [this.auto, 0.65, 0.88, 1.2, 1.8][quality]
    const scale = Math.min(devicePixelRatio || 1, (target * 1600) / Math.max(innerWidth, innerHeight))
    const w = Math.round(innerWidth * scale),
      h = Math.round(innerHeight * scale)
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w
      this.canvas.height = h
    }
    this.pixel = w / this.w
    this.ctx.setTransform(this.pixel, 0, 0, this.pixel, 0, 0)
  }
}
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(x, b))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (x: number) => x * x * (3 - 2 * x)
