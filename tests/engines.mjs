import { preview } from 'vite'
import { chromium, firefox, webkit } from 'playwright'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const server = process.env.BASE_URL ? null : await preview({ preview: { host: '127.0.0.1', port: 4193 } })
const base = process.env.BASE_URL || server.resolvedUrls.local[0]
try {
  for (const [name, type, url] of [
    ['Chromium', chromium, base],
    ['Firefox', firefox, base],
    ['WebKit', webkit, base],
    ['Offline (Firefox)', firefox, pathToFileURL(resolve('dist/index.html')).href],
  ]) {
    const path =
      type === chromium && existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : type.executablePath()
    const b = await type.launch({ executablePath: path })
    try {
      const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
      const errors = []
      p.on('pageerror', (e) => errors.push(String(e)))
      p.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text())
      })
      const go = async (id) =>
        p
          .locator('[data-do="' + id + '"]')
          .first()
          .click({ timeout: 6000 })
      await p.goto(url)
      await p.waitForSelector('.logo')
      await p.waitForTimeout(680)
      console.log(
        name,
        b.version(),
        'fonts',
        await p.evaluate(() => Array.from(document.fonts, (f) => [f.family, f.status]))
      )
      await go('train')
      await go('choose-3')
      await go('toStage')
      await go('map-3')
      await go('start')
      await p.keyboard.down('d')
      await p.waitForTimeout(450)
      await p.keyboard.press('i')
      await p.keyboard.up('d')
      await p.waitForTimeout(480)
      await p.keyboard.press('o')
      await p.waitForTimeout(410)
      await p.keyboard.press('Escape')
      await go('settings')
      await go('tab-2')
      await go('close')
      await go('resume')
      await p.setViewportSize({ width: 854, height: 480 })
      await p.waitForTimeout(300)
      const size = await p.locator('canvas').evaluate((c) => [c.width, c.height])
      assert.equal(size[0], 854)
      await go('pause')
      await go('home')
      assert.equal(await p.locator('#ui').getAttribute('data-scene'), 'home')
      console.log(name, 'completed; browser errors:', errors)
      if (errors.length) process.exitCode = 1
    } finally {
      await b.close()
    }
  }
} finally {
  server?.httpServer.close()
}
