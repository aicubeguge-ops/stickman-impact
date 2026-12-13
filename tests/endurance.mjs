/** 实时时钟压力检查，持续 120 秒。帧率依赖显卡与运行环境。 */
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const server = await preview({ preview: { host: '127.0.0.1', port: 4195 } })
const b = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-precise-memory-info'],
})
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(String(e)))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.goto(server.resolvedUrls.local[0])
  const go = async (id) =>
    p
      .locator('[data-do="' + id + '"]')
      .first()
      .click()
  await go('train')
  await go('toStage')
  await go('start')
  await go('training')
  await p.locator('[data-key=bot]').selectOption('3')
  await go('resume')
  const client = await p.context().newCDPSession(p)
  console.log('Chromium', b.version(), '1280x720，自动画质，无限资源训练，实战 AI')
  await p.evaluate(() => {
    let tick = 0
    setInterval(() => {
      const code = [
        'KeyO',
        'KeyD',
        'KeyI',
        'KeyK',
        'KeyJ',
        'KeyJ',
        'KeyW',
        'KeyK',
        'KeyL',
        'KeyA',
        'Space',
        'KeyI',
        'KeyS',
        'KeyI',
      ][tick++ % 14]
      window.dispatchEvent(new KeyboardEvent('keydown', { code }))
      setTimeout(
        () => window.dispatchEvent(new KeyboardEvent('keyup', { code })),
        code === 'KeyD' ? 570 : code === 'KeyS' ? 303 : 64
      )
    }, 268)
  })
  for (let i = 0; i < 6; i++) {
    const times = await p.evaluate(
      () =>
        new Promise((done) => {
          let start = performance.now(),
            prev = start,
            times = []
          function step(t) {
            times.push(t - prev)
            prev = t
            if (t - start < 20000) return requestAnimationFrame(step)
            const c = document.querySelector('canvas')
            done({
              resolution: c.width + '×' + c.height,
              fps: +((1000 * times.length) / (t - start)).toFixed(2),
              p95: +times.sort((a, b) => a - b)[Math.floor(times.length * 0.95)].toFixed(1),
            })
          }
          requestAnimationFrame(step)
        })
    )
    await client.send('HeapProfiler.collectGarbage')
    const { usedSize } = await client.send('Runtime.getHeapUsage')
    console.log(
      (i + 1) * 20 + 's',
      JSON.stringify(times),
      'JS heap after GC',
      Math.round(usedSize / 1024) + ' KiB'
    )
  }
  assert.equal(await p.locator('#ui').getAttribute('data-scene'), 'fight')
  assert.deepEqual(errors, [])
  console.log('对战仍在运行，没有控制台或脚本错误')
} finally {
  await b.close()
  server.httpServer.close()
}
