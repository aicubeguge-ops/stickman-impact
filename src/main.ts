import './ui/style.css'
import { run, Display, type Scene } from './core/loop'
import { listen, defaults, laptop } from './core/input'
import { cfg, save, restore } from './core/store'
import { Session, modeNames } from './core/session'
import type { Mode } from './combat/match'
import { background } from './render/stage'
import { menu, portrait } from './render/showcase'
import { hud } from './render/hud'
import { audio } from './audio/synth'
import { home, mapName, speaker, tool } from './ui/home'
import { character, stage, result, btn, color } from './ui/screens'
import { dialog, type Modal } from './ui/dialogs'
import { Touch, isTouch } from './ui/touch'
import { heroes, moves } from './data/balance'
const view = new Display(document.querySelector('canvas')!),
  s = new Session(),
  touch = new Touch(s.pads[0])
const ui = document.querySelector<HTMLElement>('#ui')!,
  overlay = document.querySelector<HTMLElement>('#overlay')!
let scene: Scene = 'home',
  modal: Modal = '',
  backModal: Modal = '',
  tab = 0,
  bind = '',
  activePlayer = 0,
  nav = 0,
  debug = false
let time = 0,
  age = [0, 0],
  toastTimer = 0
const toast = document.createElement('div')
toast.id = 'toast'
toast.style.opacity = '0'
document.body.append(toast)
function notify(text: string) {
  toast.textContent = text
  toast.style.opacity = '1'
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => (toast.style.opacity = '0'), 2200)
}
function showDialog() {
  overlay.innerHTML = modal ? dialog(s, modal, tab, bind) : ''
}
function popup(next: Modal, back: Modal = '') {
  modal = next
  tab = 0
  bind = ''
  backModal = back
  s.pads.forEach((p) => p.reset())
  audio.paused = !!modal
  audio.level()
  touch.render(!modal && scene === 'fight')
  showDialog()
}
function render() {
  ui.dataset.scene = scene
  switch (scene) {
    case 'home':
      ui.innerHTML = home()
      select(nav)
      break
    case 'character':
      ui.innerHTML = character(s, activePlayer)
      break
    case 'stage':
      ui.innerHTML = stage(s)
      break
    case 'fight':
      ui.innerHTML = `<div class="battleTools">${s.mode === 'train' ? btn('training', '训练设置') : ''}${tool('pause', '暂停', 'pause')}${tool('screen', '切换全屏', 'screen')}</div>`
      break
    case 'result':
      ui.innerHTML = result(s)
      break
  }
}
function goto(next: Scene) {
  scene = next
  toast.style.opacity = '0'
  popup('')
  age = [time, time]
  if (scene === 'home' || scene === 'character') {
    s.clear()
    activePlayer = 0
    debug = false
  }
  if (scene === 'home') nav = 0
  render()
}
function select(n: number) {
  nav = (n + 6) % 6
  ui.querySelectorAll('.option').forEach((el, i) => el.classList.toggle('selected', i === nav))
}
function start(advance = false) {
  save()
  s.start(advance)
  goto('fight')
}
function confirm() {
  if (modal) {
    popup(modal === 'pause' || modal === 'training' ? '' : backModal)
    return
  }
  if (scene === 'home') {
    command(['quick', ...Object.keys(modeNames)][nav])
    return
  }
  if (scene === 'character') goto('stage')
  else if (scene === 'stage') start()
  else if (scene === 'result') start(s.next)
}
function back() {
  if (bind) {
    bind = ''
    showDialog()
    return
  }
  if (modal) popup(backModal)
  else if (scene === 'fight') popup('pause')
  else goto(scene === 'stage' ? 'character' : 'home')
}
async function fullscreen() {
  const d = document as Document & { webkitExitFullscreen?: () => void; webkitFullscreenElement?: Element },
    el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void }
  try {
    if (d.fullscreenElement || d.webkitFullscreenElement)
      await (d.exitFullscreen || d.webkitExitFullscreen!).call(d)
    else await (el.requestFullscreen || el.webkitRequestFullscreen!).call(el)
  } catch {
    notify('当前浏览器限制全屏，请横屏游玩或添加到主屏幕')
  }
}
function choose(id: number) {
  const j = activePlayer
  cfg.fighters[j] = id
  age[j] = time
  if (s.mode === 'local' && j === 0) activePlayer = 1
  save()
  render()
}
function changeMap(n: number) {
  cfg.stage = (n + 5) % 5
  save()
  if (scene === 'home') document.getElementById('stageName')!.innerHTML = mapName()
  else render()
}
function command(id: string) {
  const [action, v, t] = id.split('-')
  if (id in modeNames) {
    s.mode = id as Mode
    goto('character')
    return
  }
  switch (action) {
    case 'quick':
      s.mode = 'cpu'
      start()
      break
    case 'prev':
    case 'next':
      changeMap(cfg.stage + (id === 'prev' ? -1 : 1))
      break
    case 'home':
      goto('home')
      break
    case 'reselect':
      goto('character')
      break
    case 'toStage':
      goto('stage')
      break
    case 'start':
    case 'restart':
      start()
      break
    case 'advance':
      start(true)
      break
    case 'close':
    case 'back':
      back()
      break
    case 'screen':
      void fullscreen()
      break
    case 'mute':
      cfg.mute = !cfg.mute
      audio.level()
      save()
      document.getElementById('speaker')!.innerHTML = speaker()
      break
    case 'settings':
    case 'guide':
    case 'records':
    case 'pause':
    case 'training':
      popup(action, modal === 'pause' ? 'pause' : '')
      break
    case 'resume':
      popup('')
      break
    case 'resetPos':
      s.game?.resetPositions()
      popup('')
      break
    case 'tab':
      tab = +v
      bind = ''
      showDialog()
      break
    case 'key':
      bind = v + '-' + t
      showDialog()
      overlay.querySelector('.waiting')?.scrollIntoView({ block: 'nearest' })
      break
    case 'keyDefault':
    case 'laptop':
      cfg.keys = [[...defaults[0]], [...(action === 'laptop' ? laptop : defaults[1])]]
      save()
      showDialog()
      notify('键位已更新')
      break
    case 'restore':
      restore()
      audio.level()
      showDialog()
      render()
      notify('设置已恢复，战绩保留')
      break
    case 'player':
      activePlayer = +v
      render()
      break
    case 'choose':
      choose(+v)
      break
    case 'tip':
      notify(moves[v].name + '　' + moves[v].tip)
      break
    case 'color':
      cfg.colors[+v][cfg.fighters[+v]] = t
      save()
      render()
      break
    case 'random':
      if (scene === 'stage') changeMap((cfg.stage + 1 + Math.floor(Math.random() * 4)) % 5)
      else choose((cfg.fighters[activePlayer] + 1 + Math.floor(Math.random() * 3)) % 4)
      break
    case 'map':
      changeMap(+v)
      break
  }
}
function shortcut(e: KeyboardEvent) {
  const k = e.code
  if (e.repeat) return true
  if (bind) {
    if (k === 'Escape') {
      back()
      return true
    }
    if (['Enter', 'KeyF', 'F3', 'Tab', 'NumpadEnter'].includes(k)) {
      notify('系统功能键不可绑定')
      return true
    }
    const [i, j] = bind.split('-').map(Number)
    for (const row of cfg.keys) {
      const prev = row.indexOf(k)
      if (prev !== -1) row[prev] = cfg.keys[i][j]
    }
    cfg.keys[i][j] = k
    bind = ''
    save()
    showDialog()
    return true
  }
  if (k === 'Escape') {
    back()
    return true
  }
  if (k === 'KeyF') {
    void fullscreen()
    return true
  }
  if (k === 'F3') {
    debug = !debug
    if (scene !== 'fight') notify(debug ? '调试面板将在战斗中显示' : '调试面板已关闭')
    return true
  }
  if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return false
  if ((k === 'Enter' || k === 'Space') && e.target instanceof HTMLButtonElement && scene !== 'fight')
    return false
  if (k === 'Enter' || k === 'NumpadEnter') {
    audio.ui()
    confirm()
    return true
  }
  if (k === 'Tab' && scene === 'character' && !modal) {
    activePlayer = 1 - activePlayer
    render()
    return true
  }
  if (!modal && scene !== 'fight' && k.startsWith('Arrow')) {
    const dir = k === 'ArrowRight' || k === 'ArrowDown' ? 1 : -1
    if (scene === 'home' && (k === 'ArrowUp' || k === 'ArrowDown')) select(nav + dir)
    else if (scene === 'character') {
      if (k === 'ArrowUp' || k === 'ArrowDown') {
        activePlayer = 1 - activePlayer
        render()
      } else {
        cfg.fighters[activePlayer] = (cfg.fighters[activePlayer] + dir + heroes.length) % heroes.length
        age[activePlayer] = time
        render()
        save()
      }
    } else if (scene === 'home' || scene === 'stage') changeMap(cfg.stage + dir)
    audio.ui(true)
    return true
  }
  return false
}
listen(
  s.pads,
  () => (scene === 'fight' && !modal ? (s.mode === 'local' ? cfg.keys : cfg.keys.slice(0, 1)) : []),
  shortcut,
  () => {
    if (scene === 'fight' && !modal && s.game?.phase !== 'over') popup('pause')
  }
)
for (const k of ['pointerdown', 'keydown'])
  window.addEventListener(k, () => audio.open(), { capture: true })
document.addEventListener('click', (e) => {
  const target = e.target as HTMLElement
  if (target.classList.contains('veil')) {
    back()
    return
  }
  const b = target.closest<HTMLButtonElement>('button[data-do]')
  if (!b || (modal && !overlay.contains(b))) return
  b.blur()
  audio.ui()
  command(b.dataset.do!)
})
document.addEventListener('pointerover', (e) => {
  const b = (e.target as HTMLElement).closest('button[data-do]')
  if (!b || b.contains(e.relatedTarget as Node) || e.pointerType === 'touch') return
  if (!modal && b.classList.contains('option'))
    select(Array.from(ui.querySelectorAll('.option')).indexOf(b))
  audio.ui(true)
})
document.addEventListener('contextmenu', (e) => e.preventDefault())
document.addEventListener('input', (e) => {
  const input = e.target as HTMLInputElement,
    k = input.dataset.key
  if (input.dataset.color !== undefined) {
    const j = +input.dataset.color
    cfg.colors[j][cfg.fighters[j]] = input.value
    save()
    return
  }
  if (!k) return
  const value = input.type === 'checkbox' ? input.checked : +input.value
  if (modal === 'training') Object.assign(s.game!.training, { [k]: value })
  else {
    Object.assign(cfg, { [k]: value })
    save()
    audio.level()
  }
  if (input.type === 'range') input.nextElementSibling!.textContent = value + '%'
  if (input.type === 'select-one') input.blur()
})
document.addEventListener('change', (e) => {
  if ((e.target as HTMLInputElement).type === 'color') render()
})
function tick() {
  if (scene !== 'fight' || modal || !s.game) return
  const g = s.game
  g.step()
  if (g.phase === 'over') {
    if (s.mode === 'train') {
      g.begin()
      return
    }
    s.finish()
    g.fighters[g.winner].signal('victory')
    goto('result')
  }
}
let measure = 0
function paint(dt: number, fps: number) {
  time += dt
  measure += dt
  if (measure > 2) {
    if (!cfg.quality && fps < 42 && view.auto > 0.66) view.auto -= 0.18
    measure = 0
  }
  view.resize(cfg.quality)
  const { ctx: c, w, h } = view,
    vertical = h >= w && innerWidth <= innerHeight
  if (scene === 'home') {
    menu(view, time, cfg.stage)
    return
  }
  if (scene === 'fight') {
    if (modal) return
    const g = s.game!
    s.fx.advance(dt * g.training.speed, g.fighters)
    s.camera.scene(view, g, s.fx, s.stage, time, dt, debug)
    hud(view, s, debug, fps, isTouch())
    return
  }
  background(c, w, h, scene === 'result' ? s.stage : cfg.stage, time, Math.sin(time * 0.4) * 85, 1.08)
  if (scene === 'stage') return
  c.fillStyle = '#030b19a6'
  c.fillRect(0, 0, w, h)
  const grad = c.createLinearGradient(0, 0, w, 0)
  if (scene === 'character') {
    grad.addColorStop(0, '#020916')
    grad.addColorStop(0.21, '#040c19e8')
    grad.addColorStop(0.46, color(0) + '15')
    grad.addColorStop(0.54, color(1) + '15')
    grad.addColorStop(0.79, '#040c19e8')
    grad.addColorStop(1, '#020916')
    c.fillStyle = grad
    c.fillRect(0, 0, w, h)
    for (const j of [0, 1])
      portrait(
        view,
        j,
        w * (vertical ? (j ? 0.72 : 0.28) : j ? 0.636 : 0.364),
        h * (vertical ? 0.34 : 0.644),
        vertical ? Math.min(w / 595, h / 837) : Math.min(w / 878, h / 503),
        time,
        time - age[j],
        false,
        cfg.fighters[j],
        color(j)
      )
  } else {
    grad.addColorStop(0, '#040d1a11')
    grad.addColorStop(0.57, '#040c19eb')
    grad.addColorStop(1, '#030918')
    c.fillStyle = grad
    c.fillRect(0, 0, w, h)
    portrait(
      view,
      s.game!.winner,
      w * (vertical ? 0.5 : 0.254),
      h * (vertical ? 0.377 : 0.686),
      vertical ? Math.min(w / 580, h / 777) : Math.min(w / 580, h / 354),
      time,
      time - age[0],
      true,
      s.game!.fighters[s.game!.winner].id,
      s.game!.fighters[s.game!.winner].color
    )
  }
}
goto('home')
run(tick, paint, () => s.game?.training.speed || 1)
