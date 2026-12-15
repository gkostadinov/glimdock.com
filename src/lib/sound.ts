const key = 'glimdock-workshop-sound'
let enabled = false
let context: AudioContext | undefined

// Browsers can require a new user gesture on every document, even on Back.
function unlock() {
  if (!enabled || context?.state === 'running' || !window.AudioContext) return
  context ??= new AudioContext()
  void context.resume().catch(() => {})
}

export function note(tone = 390, duration = 0.11) {
  if (!enabled || !context || context.state !== 'running') return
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

export function setupSound() {
  const button = document.querySelector<HTMLButtonElement>('#sound')!
  const label = button.querySelector('span')!
  function update(on: boolean) {
    enabled = on
    label.textContent = on ? 'Sound on' : 'Sound off'
    button.setAttribute('aria-pressed', String(on))
    if (!on && context) {
      void context.close()
      context = undefined
    }
  }

  function restore() {
    try {
      update(localStorage.getItem(key) === 'on')
    } catch {
      // Storage may be blocked. Keep the current page's choice.
    }
  }
  restore()
  window.addEventListener('pageshow', restore)
  window.addEventListener('storage', (event) => {
    if (event.key === key || event.key === null) restore()
  })

  button.addEventListener('click', () => {
    update(!enabled)
    try {
      if (enabled) localStorage.setItem(key, 'on')
      else localStorage.removeItem(key)
    } catch {
      // Sound controls still work in browsers without storage.
    }
    if (!enabled) return
    unlock()
    note(392, 0.42)
    setTimeout(() => note(523, 0.46), 105)
    setTimeout(() => note(784, 0.52), 220)
  })

  for (const event of ['pointerdown', 'touchend', 'keydown', 'click', 'wheel']) {
    document.addEventListener(event, unlock, { capture: true, passive: true })
  }

  // Keep the audio comparison clean and avoid clicks on driving controls.
  document.addEventListener('click', (event) => {
    if (!event.isTrusted || !(event.target instanceof Element)) return
    const action = event.target.closest('button')
    if (!action || action.closest('#sound, .audio, [data-key], #tour')) return
    note(action.matches('[aria-pressed="false"], .close') ? 330 : 523, 0.14)
  })
}
