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
  if (enabled) {
    context ??= new AudioContext()
    context.resume()
    note()
  }
  byId('sound').textContent = enabled ? 'Sound on' : 'Sound off'
  byId('sound').setAttribute('aria-pressed', String(enabled))
}
function show(index: number) {
  const item = projects[index],
    changed = current !== index
  spots[current].removeAttribute('aria-current')
  spots[index].setAttribute('aria-current', 'step')
  current = index
  caption.textContent = item.name
  go.href = '/' + item.id + '/'
  meter.textContent = '0' + (index + 1) + ' / 07'
  focusScene(index)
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
  note(320 + i * 44)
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
  help: 'latest  ·  releases  ·  projects  ·  about  ·  clear  ·  exit',
  about: 'Glimdock / Georgi Kostadinov',
  projects: projects.map((p) => p.name).join('\n'),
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
  location.assign('/swifty-home/')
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
  if (e.key === 'E' || e.key === 'e') location.assign('/engineering/')
  if (e.key === '\u0060') openTerminal()
})
const photo = studio.querySelector('img')!
motion.addEventListener('change', () => location.reload())
if (!motion.matches) {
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
let timer = 0
for (const [i, target] of [...spots.slice(0, 7), go].entries()) {
  target.onclick = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || motion.matches) return
    e.preventDefault()
    clearTimeout(timer)
    focusScene(i === 7 ? current : i, true)
    note(220, 0.45)
    timer = window.setTimeout(() => location.assign((target as HTMLAnchorElement).href), 490)
  }
}
addEventListener('pageshow', () => {
  scroll()
  restore()
})
addEventListener('pagehide', () => clearTimeout(timer))
