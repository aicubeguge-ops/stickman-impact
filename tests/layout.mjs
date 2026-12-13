import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
const server = await preview({ preview: { host: '127.0.0.1', port: 4196 } })
const b = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
})
try {
  const page = await b.newPage()
  await page.goto(server.resolvedUrls.local[0])
  await page.addStyleTag({
    content: '*,*:before,*:after{animation:none!important;transition:none!important;}',
  })
  const sizes = [
    [320, 568],
    [360, 640],
    [390, 844],
    [430, 932],
    [568, 320],
    [600, 360],
    [640, 360],
    [844, 390],
    [932, 430],
    [1024, 600],
    [1024, 768],
    [768, 1024],
    [820, 1180],
    [750, 750],
    [1280, 720],
    [1440, 900],
    [1920, 1080],
    [2560, 1080],
  ]
  const issues = []
  for (const scene of ['home', 'character', 'stage']) {
    if (scene === 'character') await page.locator('[data-do=train]').click()
    if (scene === 'stage') await page.locator('[data-do=toStage]').click()
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height })
      const bad = await page.evaluate(() => {
        const out = []
        const boxes = [...document.querySelectorAll('#ui button,#ui a,.custom,.level,.note,.mast')].map(
          (el) => [el.getBoundingClientRect(), el.dataset.do || el.className]
        )
        for (let i = 0; i < boxes.length; i++) {
          const [r, t] = boxes[i]
          if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1)
            out.push(t + ' outside')
          for (let j = 0; j < i; j++) {
            const [q, s] = boxes[j]
            const area =
              Math.max(0, Math.min(q.right, r.right) - Math.max(q.left, r.left)) *
              Math.max(0, Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top))
            if (area > Math.min(q.width * q.height, r.width * r.height) * 0.12)
              out.push(s + ' overlaps ' + t)
          }
        }
        return out
      })
      if (bad.length) issues.push([scene, width, height, bad])
      if (process.env.LAYOUT_SHOTS && [320, 750, 768, 844].includes(width)) {
        await page.waitForTimeout(295)
        await page.screenshot({ path: process.env.LAYOUT_SHOTS + '/layout-' + scene + width + '.png' })
      }
    }
    console.log(scene, sizes.length, '个尺寸')
  }
  assert.deepEqual(issues, [])
} finally {
  await b.close()
  server.httpServer.close()
}
