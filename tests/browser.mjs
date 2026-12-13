/** 生产版端到端验收。受控 rAF 只控制时间，使用真实 DOM、键盘和多触点事件。 */
import { chromium } from 'playwright'
import { mkdirSync, existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { preview } from 'vite'
const server = process.env.BASE_URL ? null : await preview({ preview: { host: '127.0.0.1', port: 4190 } })
const base = process.env.BASE_URL || server.resolvedUrls.local[0]
const out = process.env.SHOTS || 'docs/screenshots'
mkdirSync(out, { recursive: true })
const b = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
})
const errors = []
async function open(mobile = false) {
  const p = await b.newPage({
    viewport: mobile ? { width: 844, height: 390 } : { width: 1366, height: 768 },
    hasTouch: mobile,
    isMobile: mobile,
  })
  p.on('pageerror', (e) => errors.push(String(e)))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.addInitScript(() => {
    const queue = []
    window.requestAnimationFrame = (fn) => queue.push(fn)
    const raw = CanvasRenderingContext2D.prototype.fillText
    let last
    let lines = []
    CanvasRenderingContext2D.prototype.fillText = function (...args) {
      lines.push(String(args[0]))
      return raw.apply(this, args)
    }
    window.nextFrame = (n, ms = 1000 / 60) => {
      if (last === undefined) last = performance.now()
      for (let i = 0; i < n; i++) {
        lines = []
        last += ms
        const current = queue.splice(0)
        for (const fn of current) fn(last)
      }
      return lines
    }
  })
  await p.goto(base)
  await p.addStyleTag({
    content: '*, *::before,*::after{animation:none!important;transition:none!important}',
  })
  await p.evaluate(async () => {
    await document.fonts.ready
    await document.fonts.load('bold 15px Barlow')
  })
  const frame = (n = 1, ms) => p.evaluate(([n, ms]) => window.nextFrame(n, ms), [n, ms])
  const at = (id) => p.locator('[data-do="' + id + '"]').first()
  async function go(id) {
    const loc = at(id)
    await loc.scrollIntoViewIfNeeded({ timeout: 2500 })
    const box = await loc.boundingBox()
    if (!box) throw Error('不可见 ' + id)
    await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  }
  async function snap(file) {
    await p.evaluate(() => document.fonts.ready)
    await p.screenshot({ path: out + '/' + file + '.jpg', quality: 93 })
  }
  async function scene(name) {
    assert.equal(await p.locator('#ui').getAttribute('data-scene'), name)
  }
  const hot = (k) => p.keyboard.press(k)
  const opts = async (k, v) => p.locator('#overlay select[data-key="' + k + '"]').selectOption(String(v))
  await frame(3)
  return { p, frame, go, scene, snap, hot, opts, at }
}
const contains = (a, s) =>
  assert(
    a.some((t) => t.includes(s)),
    s + ' 不在 ' + a.join(' | ')
  )
try {
  const { p, frame, go, scene, snap, hot, opts } = await open()
  await scene('home')
  await p.waitForTimeout(290)
  await frame(11)
  await snap('01-menu')
  await go('screen')
  await p.waitForTimeout(210)
  const full = await p.evaluate(() => Boolean(document.fullscreenElement))
  if (full) {
    await hot('f')
    await p.waitForTimeout(200)
    assert(!(await p.evaluate(() => Boolean(document.fullscreenElement))))
  }
  console.log('全屏切换', full ? '通过' : '当前浏览器未授权')
  await go('next')
  await frame()
  await go('prev')
  await go('records')
  await go('close')
  await go('guide')
  await go('tab-1')
  await go('tab-2')
  await hot('Escape')
  await go('mute')
  await go('settings')
  await opts('rounds', 1)
  await opts('hp', 0.5)
  await go('tab-1')
  await p.locator('[data-key="master"]').fill('45')
  await go('tab-2')
  await opts('quality', 3)
  await p.locator('[data-key="shake"]').click()
  await go('tab-3')
  await go('key-0-4')
  await hot('z')
  await go('laptop')
  await go('tab-4')
  await go('close')
  let cfg = await p.evaluate(() => JSON.parse(localStorage.getItem('stickman-impact-1')))
  assert.equal(cfg.keys[1][4], 'Digit7')
  assert.equal(cfg.master, 45)
  assert(!cfg.shake)
  console.log('✓ 菜单、设置、改键、说明、战绩')
  await go('cpu')
  await frame(17, 58)
  await scene('character')
  await snap('02-character')
  await go('random')
  await go('choose-2')
  await go('color-0-#48ff9f')
  await go('tip-shade')
  await go('player-1')
  await go('choose-3')
  await p.locator('select[data-key=level]').selectOption('4')
  await go('toStage')
  await scene('stage')
  await go('random')
  await p.waitForTimeout(340)
  for (const i of [0, 2, 3, 4, 1]) {
    await go('map-' + i)
    await frame(2)
    await snap('03-stage-' + i)
  }
  await hot('Enter')
  await scene('fight')
  await frame(37, 65)
  await snap('04-fight')
  await hot('F3')
  const ai = await frame(35, 60)
  contains(ai, 'AI ')
  assert(!ai.join('').includes('AI —'))
  await hot('F3')
  await hot('Escape')
  assert(await p.locator('.paused').count())
  await go('resume')
  await hot('d')
  await go('pause')
  await go('restart')
  await frame(4)
  await go('pause')
  await go('home')
  await scene('home')
  console.log('✓ 选人、配色、地图、难度、AI、暂停与重开')
  await go('settings')
  await go('restore')
  await opts('rounds', 1)
  await opts('hp', 0.5)
  await go('close')
  await go('mute')
  await go('local')
  await go('toStage')
  await go('start')
  await frame(36, 65)
  await hot('F3')
  await p.keyboard.down('d')
  await p.keyboard.down('ArrowLeft')
  const both = await frame(19)
  contains(both, 'P1  walk')
  contains(both, 'P2  walk')
  await p.keyboard.up('d')
  await p.keyboard.up('ArrowLeft')
  await frame(7)
  await hot('w')
  await p.keyboard.down('ArrowDown')
  const jump = await frame(10)
  contains(jump, 'air')
  contains(jump, 'crouch')
  await p.keyboard.up('ArrowDown')
  await frame(58)
  await hot('o')
  const fail = await frame(2)
  contains(fail, '能量不足')
  await p.keyboard.down('d')
  await frame(11)
  await p.keyboard.up('d')
  await p.keyboard.down('Numpad4')
  await frame(11)
  await hot('j')
  const block = await frame(6)
  contains(block, 'block')
  await p.keyboard.up('Numpad4')
  await frame(40)
  await hot('F3')
  await hot('l')
  let hit = await frame(14)
  contains(hit, 'FIRST HIT')
  await snap('05-heavy')
  await frame(40)
  console.log('✓ 双人同时移动、跳蹲、资源门槛、防守与重击')
  let ko = false
  for (let i = 0; i < 14; i++) {
    await p.keyboard.down('d')
    await frame(7)
    await hot('l')
    await p.keyboard.up('d')
    const data = await frame(18)
    if (data.includes('K.O.')) {
      ko = true
      break
    }
    await frame(28)
  }
  assert(ko)
  await frame(20)
  await snap('08-ko')
  await frame(45, 60)
  await scene('result')
  await frame(14, 50)
  await snap('09-results')
  assert.equal(await p.locator('.victory').count(), 1)
  await go('restart')
  await scene('fight')
  await frame(5)
  await hot('Escape')
  await go('home')
  cfg = await p.evaluate(() => JSON.parse(localStorage.getItem('stickman-impact-1')))
  assert(cfg.records.games === 1 && cfg.records.victory === 1)
  console.log('✓ KO、结算、再来一局、存档')
  await go('train')
  await go('choose-3')
  await go('toStage')
  await go('map-3')
  await go('start')
  await go('training')
  await opts('speed', 0.5)
  await opts('bot', 1)
  for (const k of ['frame', 'hit', 'hurt']) await p.locator('#overlay [data-key="' + k + '"]').check()
  await go('resetPos')
  const dbg = await frame(9)
  contains(dbg, 'guard')
  await snap('11-training')
  await go('training')
  await opts('bot', 0)
  await opts('speed', 1)
  for (const k of ['frame', 'hit', 'hurt']) await p.locator('#overlay [data-key="' + k + '"]').uncheck()
  await go('resume')
  await frame(9)
  await p.keyboard.down('d')
  await hot('i')
  await p.keyboard.up('d')
  await frame(15)
  await snap('06-skill')
  await frame(58)
  await go('training')
  await go('resetPos')
  await hot('o')
  await frame(25)
  await snap('07-ultimate')
  await p.setViewportSize({ width: 1024, height: 768 })
  await frame()
  assert.equal(await p.locator('canvas').evaluate((c) => c.width), 1024)
  await p.evaluate(() => window.dispatchEvent(new Event('blur')))
  assert.equal(await p.locator('.paused').count(), 1)
  await go('home')
  for (const id of ['survival', 'arcade']) {
    await go(id)
    await go('toStage')
    await go('start')
    await frame(7)
    await scene('fight')
    await go('pause')
    await go('home')
  }
  if (process.env.ALL_MOVES) {
    await p.setViewportSize({ width: 1136, height: 640 })
    const actions = [
      ['闪影突进', '疾风连踢', '升空旋踢', '风暴幻影'],
      ['蓄力重拳', '震地冲击', '强力肩撞', '崩山撼地'],
      ['暗影步', '幻影反击', '瞬身背袭', '暗夜领域'],
      ['雷光拳', '电弧冲刺', '雷霆上击', '万雷降临'],
    ]
    for (let id = 0; id < 4; id++) {
      await go('train')
      await go('choose-' + id)
      await go('toStage')
      await go('map-' + [2, 1, 0, 4][id])
      await go('start')
      await frame(4)
      for (let i = 0; i < 4; i++) {
        await go('training')
        await go('resetPos')
        await p.keyboard.down('d')
        await frame(11)
        await p.keyboard.up('d')
        await frame(6)
        const dir = ['d', 's'][i]
        if (dir) await p.keyboard.down(dir)
        await hot(i === 3 ? 'o' : 'i')
        if (dir) await p.keyboard.up(dir)
        await hot('F3')
        contains(await frame(2), actions[id][i])
        await hot('F3')
        await frame(
          [
            [10, 12, 10, 18],
            [26, 22, 15, 43],
            [13, 17, 20, 20],
            [14, 12, 16, 23],
          ][id][i]
        )
        await snap('move-' + id + '-' + i)
        await frame(36, 55)
      }
      await go('pause')
      await go('home')
    }
    console.log('✓ 16 种特殊和终极技能的键盘触发与逐帧渲染')
  }
  await go('quick')
  await frame(2)
  await scene('fight')
  await p.close()
  console.log('✓ 训练参数、技能、终极技、调整窗口、失焦暂停、其他模式入口')
  const m = await open(true)
  await m.go('train')
  await m.go('toStage')
  await m.go('start')
  await m.frame(3)
  const cdp = await m.p.context().newCDPSession(m.p)
  const center = async (selector) => {
    const r = await m.p.locator(selector).boundingBox()
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
  }
  const stick = { ...(await center('.stick')), id: 0 },
    skill = { ...(await center('#touch [data-key=skill]')), id: 1 }
  const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points })
  await touch('touchStart', [stick])
  stick.x += 47
  await touch('touchMove', [stick])
  await m.frame(16)
  await touch('touchStart', [stick, skill])
  await m.frame(7)
  assert.equal(await m.p.locator('.held').count(), 1)
  await m.snap('10-touch')
  await touch('touchEnd', [])
  await m.frame(8)
  assert.equal(await m.p.locator('.held').count(), 0)
  await m.p.setViewportSize({ width: 390, height: 844 })
  await m.frame(3)
  assert(await m.p.locator('.stick').isVisible())
  console.log('✓ 横竖屏、多指摇杆与技能同时按下、松开')
  assert.deepEqual(errors, [])
  console.log('✓ Chromium 生产版控制台和未捕获错误均为 0')
} finally {
  if (errors.length) console.error(errors)
  await b.close()
  server?.httpServer.close()
}
