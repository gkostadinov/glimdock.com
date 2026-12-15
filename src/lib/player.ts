const dialog = document.querySelector<HTMLDialogElement>('#player')!
const canvas = dialog.querySelector('canvas')!,
  ctx = canvas.getContext('2d')!
const status = dialog.querySelector('output')!,
  select = dialog.querySelector('select')
const autoButton = dialog.querySelector<HTMLButtonElement>('#auto')!,
  pauseButton = dialog.querySelector<HTMLButtonElement>('#pause')!
const held = new Set<string>()
const touchKeys = [...dialog.querySelectorAll<HTMLButtonElement>('[data-key]')]
let worker: Worker | undefined,
  boot = true,
  busy = false,
  reset = true,
  auto = false,
  paused = false,
  frame = 0,
  last = 0,
  count = 0,
  since = 0
function controls() {
  for (const button of touchKeys) button.classList.toggle('on', held.has(button.dataset.key!))
}
function clear() {
  held.clear()
  controls()
}
for (const button of touchKeys) {
  const key = button.dataset.key!
  button.onpointerdown = (e) => {
    button.setPointerCapture(e.pointerId)
    held.add(key)
    controls()
  }
  button.onpointercancel =
    button.onlostpointercapture =
    button.onpointerup =
      () => {
        held.delete(key)
        controls()
      }
  button.oncontextmenu = (e) => e.preventDefault()
}
const mapping: Record<string, string> = {
  KeyA: 'ArrowLeft',
  KeyD: 'ArrowRight',
  KeyW: 'ArrowUp',
  KeyS: 'ArrowDown',
}
for (const type of ['keydown', 'keyup'] as const)
  window.addEventListener(type, (e) => {
    if (!dialog.open || e.target instanceof HTMLSelectElement) return
    const key = mapping[e.code] || e.code
    if (key.startsWith('Arrow')) {
      e.preventDefault()
      if (type === 'keydown') held.add(key)
      else held.delete(key)
      controls()
    }
  })
window.addEventListener('blur', clear)
function tick(now: number) {
  if (!worker || !dialog.open) return
  frame = requestAnimationFrame(tick)
  if (busy || paused || now - last < 32) return
  last = now
  busy = true
  const pad = navigator.getGamepads?.().find((p) => p?.connected)
  const axis = (v: number) => (Math.abs(v) > 0.12 ? v : 0)
  const x = Number(held.has('ArrowRight')) - Number(held.has('ArrowLeft')) || axis(pad?.axes[0] || 0)
  const y =
    Number(held.has('ArrowUp')) - Number(held.has('ArrowDown')) ||
    axis(-(pad?.axes[1] || 0)) ||
    (pad?.buttons[7]?.value || 0) - (pad?.buttons[6]?.value || 0)
  worker.postMessage({
    boot: boot ? dialog.dataset.game : null,
    reset,
    auto,
    example: Number(select?.value || 0),
    x,
    y,
  })
  boot = reset = false
}
function fail() {
  status.textContent = 'Could not load. Close and reopen to retry.'
  worker?.terminate()
  worker = undefined
}
function pause(value: boolean) {
  paused = value
  pauseButton.textContent = value ? 'Resume' : 'Pause'
  if (paused) status.textContent = 'Paused'
  count = 0
  since = performance.now()
  clear()
}
function restart() {
  pause(false)
  reset = true
  autoButton.setAttribute('aria-pressed', String(auto))
  status.textContent = 'Starting…'
}
document.querySelectorAll<HTMLButtonElement>('[data-play]').forEach(
  (btn) =>
    (btn.onclick = () => {
      if (select && btn.dataset.start) select.value = btn.dataset.start
      dialog.showModal()
      worker = new Worker('/ports/worker.js', { type: 'module' })
      worker.onerror = fail
      worker.onmessage = ({ data }) => {
        if (data.error) {
          console.error(data.error)
          fail()
          return
        }
        ctx.putImageData(new ImageData(new Uint8ClampedArray(data.pixels.buffer), data.width), 0, 0)
        busy = false
        if (paused) return
        count++
        const now = performance.now()
        if (now - since >= 550) {
          status.textContent =
            '240 × 240 · ' +
            Math.round((count * 1000) / (now - since)) +
            ' fps · ' +
            data.ms.toFixed(1) +
            ' ms'
          count = 0
          since = now
        }
      }
      boot = true
      busy = auto = false
      restart()
      frame = requestAnimationFrame(tick)
    }),
)
dialog.querySelector<HTMLButtonElement>('.close')!.onclick = () => dialog.close()
dialog.onclose = () => {
  if (auto && select && dialog.dataset.game === 'ridgeback') {
    select.disabled = false
    document.getElementById('info')!.textContent =
      'Steer with ← → and use ↑ ↓ to accelerate, brake or reverse. Gamepad supported.'
  }
  cancelAnimationFrame(frame)
  clear()
  worker?.terminate()
  worker = undefined
  ctx.clearRect(0, 0, 240, 240)
}
window.addEventListener('pagehide', () => dialog.close())
dialog.querySelector<HTMLButtonElement>('#restart')!.onclick = restart
pauseButton.onclick = () => pause(!paused)
autoButton.onclick = () => {
  auto = !auto
  if (dialog.dataset.game === 'ridgeback' && select) {
    select.disabled = auto
    document.getElementById('info')!.textContent = auto
      ? 'Autopilot follows the game’s own route. Switch it off to drive in your selected region.'
      : 'Steer with ← → and use ↑ ↓ to accelerate, brake or reverse. Gamepad supported.'
  }
  restart()
}
if (select)
  select.onchange = () => {
    auto = false
    if (dialog.dataset.game === 'lampwork')
      document.getElementById('info')!.textContent = [
        'Steer with ← → and use ↑ ↓ to accelerate, brake or reverse.',
        'Rotate with ← → and change camera height with ↑ ↓.',
        'Use ← → to turn and ↑ ↓ to move the camera.',
      ][select.selectedIndex]
    select.blur()
    restart()
  }
export {}
