import assert from 'node:assert/strict'
import { firefox, chromium, webkit } from 'playwright'
import { copyFile, mkdtemp, readFile, readdir, rmdir, unlink } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { tmpdir } from 'node:os'

// 只复制一个 HTML 到空文件夹，禁止联网。测试不得依赖 dist 或开发服务器。
const temp = await mkdtemp(resolve(tmpdir(), 'stickman-game-'))
const name = '一键运行 STICKMAN IMPACT.html'
const file = resolve(temp, name)
await copyFile('portable/STICKMAN-IMPACT.html', file)
assert.deepEqual(await readdir(temp), [name])
try {
  for (const browser of (process.env.ENGINES || 'firefox').split(',')) {
    const type = { firefox, chromium, webkit }[browser]
    const executablePath =
      type === chromium && existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : type.executablePath()
    const b = await type.launch({ executablePath })
    try {
      const context = await b.newContext({ viewport: { width: 1280, height: 720 }, offline: true })
      const p = await context.newPage()
      p.setDefaultTimeout(8000)
      const errors = [],
        extra = []
      p.on('pageerror', (e) => errors.push(e.message.slice(0, 240)))
      p.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text().slice(0, 240))
      })
      p.on('request', (r) => {
        const u = r.url()
        if (!u.startsWith('data:') && !u.startsWith('blob:') && u !== pathToFileURL(file).href)
          extra.push(u.slice(0, 200))
      })
      // 受管理的 Chromium 可能禁止 file 导航，改用内存页面验证同一份离线 HTML。
      if (type === chromium) await p.setContent(await readFile(file, 'utf8'))
      else await p.goto(pathToFileURL(file).href)
      if (errors.length) throw new Error(errors.join('\n'))
      const go = async (id) =>
        p
          .locator('[data-do="' + id + '"]')
          .first()
          .click()
      await p.locator('.logo').waitFor()
      assert.equal(await p.locator('.helpers a').count(), 0)
      const fonts = await p.evaluate(async () => {
        await Promise.all([document.fonts.load('16px Anton'), document.fonts.load('bold 16px Barlow')])
        return Array.from(document.fonts, (f) => [f.family, f.status])
      })
      assert.equal(fonts.length, 2)
      assert(fonts.every(([, status]) => status === 'loaded'))
      await go('train')
      await go('choose-3')
      await go('toStage')
      const maps = await p.locator('.maps button').evaluateAll((items) =>
        Promise.all(
          items.map(async (button) => {
            const img = new Image()
            img.src = getComputedStyle(button).backgroundImage.match(/blob:[^"')]+/)[0]
            await img.decode()
            return [img.naturalWidth, img.naturalHeight]
          })
        )
      )
      assert.equal(maps.length, 5)
      assert(maps.every(([w, h]) => w >= 1200 && h >= 640))
      for (const i of [1, 2, 3, 4, 0]) await go('map-' + i)
      await go('start')
      await p.keyboard.down('d')
      await p.waitForTimeout(495)
      await p.keyboard.press('i')
      await p.keyboard.up('d')
      await p.waitForTimeout(560)
      await p.keyboard.press('o')
      await p.waitForTimeout(410)
      assert.equal(await p.getAttribute('#ui', 'data-scene'), 'fight')
      if (process.env.SHOTS)
        await p.screenshot({
          path: resolve(process.env.SHOTS, 'portable-' + browser + '.jpg'),
          quality: 90,
        })
      await p.keyboard.press('Escape')
      await go('resume')
      await go('pause')
      await go('home')
      await go('quick')
      await p.waitForTimeout(2200)
      assert.equal(await p.getAttribute('#ui', 'data-scene'), 'fight')
      await go('pause')
      await go('home')
      assert.equal(await p.getAttribute('#ui', 'data-scene'), 'home')
      assert.deepEqual(extra, [])
      assert.deepEqual(errors, [])
      console.log(
        browser,
        b.version(),
        type === chromium ? '内存载入' : 'file 双击路径',
        '5 个场景、2 套字体、训练、技能、快速开局、暂停和返回通过，外部请求与报错均为 0'
      )
    } finally {
      await b.close()
    }
  }
} finally {
  await unlink(file)
  await rmdir(temp)
}
