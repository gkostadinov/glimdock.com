import projects from '../projects.json'
const byId = (id: string) => document.getElementById(id)!
const tour = byId('tour'),
  studio = byId('set'),
  caption = byId('name'),
  go = byId('go') as HTMLAnchorElement
const meter = document.querySelector<HTMLElement>('.meter span')!
const spots = [...studio.querySelectorAll<HTMLElement>('.spot')]
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const portrait = matchMedia('(max-aspect-ratio: 4/5)')
let current = 0,
  focusScene: (index: number, enter?: boolean) => void = () => {},
  restore = () => {}
let context: AudioContext | undefined,
  enabled = false
function note(tone = 390, duration = 0.11) {
  if (!context || !enabled) return
  const osc = context.createOscillator(),
    gain = context.createGain(),
    t = context.currentTime
  osc.frequency.value = tone
  gain.gain.setValueAtTime(0.035, t)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  osc.connect(gain).connect(context.destination)
  osc.start()
  osc.stop(t + duration)
}
byId('sound').onclick = () => {
  enabled = !enabled
  if (!enabled) void context?.suspend()
  if (enabled) {
    context ??= new AudioContext()
    context.resume()
    note(392, 0.42)
    setTimeout(() => note(523, 0.46), 105)
    setTimeout(() => note(784, 0.52), 220)
  }
  byId('sound').textContent = enabled ? 'Sound on' : 'Sound off'
  byId('sound').setAttribute('aria-pressed', String(enabled))
}
const subjects = [
  'Off-road on ESP32',
  'Pocket desktop',
  'Homelab display',
  'Camera & audio',
  'Local home automation',
  'Coding agents',
  'Software 3D engine',
]
const actions = [
  'Drive the 4×4',
  'Tour the apps',
  'Try the firmware',
  'Mix a live feed',
  'Light the house',
  'Run a task',
  'Explore the engine',
]
const tones = ['#ffaf55', '#f6aaef', '#ab94ff', '#81dfff', '#ffd583', '#7affce', '#ff995e']
function show(index: number) {
  const item = projects[index],
    changed = current !== index
  spots[current].removeAttribute('aria-current')
  spots[index].setAttribute('aria-current', 'step')
  current = index
  caption.textContent = item.name
  byId('desc').textContent = subjects[index]
  byId('action').textContent = actions[index]
  tour.style.setProperty('--tone', tones[index])
  go.href = '/' + item.id + '/'
  const preview = byId('screen-link') as HTMLAnchorElement
  preview.href = go.href
  preview.setAttribute('aria-label', 'Open ' + item.name + ' preview')
  preview.querySelector('b')!.textContent = actions[index] + ' ↗'
  meter.textContent = '0' + (index + 1) + ' / 07'
  focusScene(index)
  if (changed) note([392, 440, 523, 587, 659, 784, 880][index], 0.38)
  if (changed && !motion.matches)
    caption.animate(
      [
        { opacity: 0.25, transform: 'translateY(6px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 270 },
    )
}
const distance = () => (tour.offsetHeight - studio.parentElement!.offsetHeight) / 6
function select(step: number) {
  const i = (current + step + projects.length) % projects.length
  window.scrollTo({ top: i * distance(), behavior: 'instant' })
  show(i)
}
function scroll() {
  const i = Math.min(6, Math.max(0, Math.round(scrollY / distance())))
  if (i !== current) show(i)
}
const returning = projects.findIndex(
  (p) => p.id === new URLSearchParams(location.search).get('project'),
)
if (returning >= 0) {
  history.replaceState(history.state, '', '/')
  window.scrollTo({ top: returning * distance(), behavior: 'instant' })
}
show(0)
scroll()
addEventListener('scroll', scroll, { passive: true })
document
  .querySelectorAll<HTMLButtonElement>('[data-step]')
  .forEach((b) => (b.onclick = () => select(Number(b.dataset.step))))
const terminal = byId('terminal') as HTMLDialogElement
const out = terminal.querySelector('pre')!
const input = terminal.querySelector('input')!
const events: { id: string; title: string; kind: string }[] = JSON.parse(byId('events').textContent!)
const commands: Record<string, string> = {
  help: 'latest  ·  releases  ·  projects  ·  open 1–7  ·  lamp  ·  about  ·  clear  ·  exit',
  about: 'Glimdock Workshop / Georgi Kostadinov',
  projects: projects.map((p, i) => i + 1 + '   ' + p.name).join('\n'),
  latest: events
    .slice(0, 3)
    .map((e) => e.id + ' / ' + e.title)
    .join('\n'),
  releases:
    events
      .filter((e) => e.kind === 'releases')
      .slice(0, 5)
      .map((e) => e.id + ' / ' + e.title)
      .join('\n') || 'See full history for older releases.',
}
function openTerminal() {
  terminal.showModal()
  out.textContent = commands.latest + '\n\nType help for commands.'
  input.focus()
  note(740)
}
terminal.querySelector<HTMLButtonElement>('.close')!.onclick = () => terminal.close()
terminal.querySelector('form')!.onsubmit = (e) => {
  e.preventDefault()
  const cmd = input.value.trim().toLowerCase()
  input.value = ''
  if (cmd === 'lamp') {
    terminal.close()
    byId('lamp').click()
    return
  }
  if (/^open [1-7]$/.test(cmd)) {
    terminal.close()
    select(Number(cmd.slice(-1)) - 1 - current)
    go.focus({ preventScroll: true })
    return
  }
  if (cmd === 'exit') return terminal.close()
  out.textContent =
    cmd === 'clear'
      ? ''
      : out.textContent +
        '\n> ' +
        cmd +
        '\n' +
        (Object.hasOwn(commands, cmd) ? commands[cmd] : 'Try help.')
  out.scrollTop = out.scrollHeight
}
byId('crt').onclick = openTerminal
byId('lamp').onclick = (e) => {
  ;(e.currentTarget as HTMLElement).setAttribute(
    'aria-pressed',
    String(!studio.classList.toggle('night')),
  )
  note(180)
}
byId('swifty').onclick = () => {
  note(1060)
  setTimeout(() => note(1530), 120)
  spots[4].click()
}
addEventListener('keydown', (e) => {
  if (
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    document.querySelector('dialog[open]') ||
    scrollY > tour.offsetHeight - innerHeight * 0.7
  )
    return
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault()
    select(e.key === 'ArrowRight' ? 1 : -1)
  }
  if (/^[1-7]$/.test(e.key)) select(+e.key - 1 - current)
  if (e.key === 'E' || e.key === 'e') location.assign('/engineering/')
  if (e.key === '\u0060') openTerminal()
})
const photo = studio.querySelector('img')!
let initialized = false
function prepare() {
  if (motion.matches || initialized) return
  initialized = true
  import('./scene')
    .then(async ({ room }) => {
      await photo.decode()
      const scene = room(studio, photo, spots, portrait)
      focusScene = scene.focus
      restore = () => scene.focus(current)
      restore()
    })
    .catch(() => {
      studio.querySelector('canvas')!.hidden = true
    })
}
motion.addEventListener('change', prepare)
prepare()
let timer = 0
let touch: Touch | undefined
studio.addEventListener(
  'touchstart',
  (e) => {
    touch = e.touches.length === 1 ? e.touches[0] : undefined
  },
  { passive: true },
)
studio.addEventListener(
  'touchend',
  (e) => {
    if (!touch) return
    const dx = e.changedTouches[0].clientX - touch.clientX,
      dy = e.changedTouches[0].clientY - touch.clientY
    touch = undefined
    if (Math.abs(dx) > Math.max(52, Math.abs(dy) * 1.6)) select(dx < 0 ? 1 : -1)
  },
  { passive: true },
)
let resizeFrame = 0
addEventListener('resize', () => {
  cancelAnimationFrame(resizeFrame)
  const keep = current
  if (scrollY <= distance() * 6 + innerHeight * 0.45)
    resizeFrame = requestAnimationFrame(() => {
      window.scrollTo({ top: keep * distance(), behavior: 'instant' })
      show(keep)
    })
})

for (const [i, target] of [...spots.slice(0, 7), go, byId('screen-link')].entries()) {
  target.onclick = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || motion.matches) return
    e.preventDefault()
    clearTimeout(timer)
    const index = i >= 7 ? current : i
    if (index !== current) {
      window.scrollTo({ top: index * distance(), behavior: 'instant' })
      show(index)
    }
    focusScene(index, true)
    note(220, 0.45)
    setTimeout(() => note(330, 0.26), 100)
    setTimeout(() => note(660, 0.25), 180)
    const url = (target as HTMLAnchorElement).href
    timer = window.setTimeout(() => location.assign(url), 490)
  }
}
addEventListener('pageshow', () => {
  scroll()
  restore()
})
addEventListener('pagehide', () => clearTimeout(timer))
