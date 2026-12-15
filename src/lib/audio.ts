// RNNoise operates at 48 kHz on 10 ms frames. Keep both A/B buffers on
// the same clock, including the one-frame algorithmic delay.
const rate = 48000,
  block = 480
const panel = document.querySelector<HTMLElement>('.audio')!
const canvas = panel.querySelector('canvas')!,
  pen = canvas.getContext('2d')!
const note = panel.querySelector('output')!,
  file = panel.querySelector('input')!
const play = panel.querySelector<HTMLButtonElement>('#listen')!
const choose = panel.querySelector<HTMLButtonElement>('#choose')!
const cursor = panel.querySelector('i')!
const switches = panel.querySelectorAll<HTMLButtonElement>('.ab button')
const url = '/ports/noise.mjs'
const engine = import(/* @vite-ignore */ url).then((module) => module.default())
let ac: AudioContext | undefined,
  selected = 0,
  tracks: Float32Array[] = []
let sources: AudioBufferSourceNode[] = [],
  volume: GainNode[] = [],
  start = 0,
  frame = 0

function sample() {
  let phase = 0,
    fan = 0
  const vowels = [
    [790, 1150],
    [340, 2200],
    [375, 800],
    [570, 1750],
    [730, 1130],
  ]
  return Float32Array.from({ length: rate * 5 }, (_, i) => {
    const t = i / rate,
      v = (t * 1.25) % 1
    const [a, b] = vowels[Math.floor(t * 1.25) % vowels.length]
    const pitch = 142 + 23 * Math.sin(t * 5) + 3 * Math.sin(t * 30)
    phase += (pitch * 2 * Math.PI) / rate
    let voice = 0
    for (let k = 1; k < 22; k++) {
      const resonant = (f: number) => Math.exp(-(((pitch * k - f) / 130) ** 2))
      voice += Math.sin(phase * k) * (0.14 / k + 0.09 * resonant(a) + 0.045 * resonant(b))
    }
    const envelope = Math.min(1, Math.max(0, Math.min(v - 0.08, 0.8 - v) * 8))
    fan = 0.89 * fan + 0.053 * (Math.random() - 0.5)
    return voice * envelope + fan + 0.019 * Math.sin(2 * Math.PI * t * 90)
  })
}
async function reduce(input: Float32Array) {
  const mod = await engine
  const state = mod._rnnoise_create(0)
  const ptr = mod._malloc(block * 4)
  const data = mod.HEAPF32.subarray(ptr / 4, ptr / 4 + block)
  const out = new Float32Array(input.length)
  try {
    for (let i = 0; i < input.length + block; i += block) {
      for (let j = 0; j < block; j++) data[j] = 32768 * (input[i + j] || 0)
      mod._rnnoise_process_frame(state, ptr, ptr)
      if (i) for (let j = 0; j < block; j++) out[i - block + j] = data[j] / 32768
      if (i % (2 * rate) === 0) await new Promise((r) => setTimeout(r, 0))
    }
  } finally {
    mod._free(ptr)
    mod._rnnoise_destroy(state)
  }
  return out
}
function draw() {
  pen.clearRect(0, 0, canvas.width, canvas.height)
  tracks.forEach((track, i) => {
    pen.fillStyle = i ? '#9ff4d9' : '#b0c9ff'
    pen.globalAlpha = selected === i ? 1 : 0.4
    for (let x = 0; x < 400; x++) {
      let peak = 0
      for (let j = Math.floor((track.length * x) / 400); j < (track.length * (x + 1)) / 400; j++)
        peak = Math.max(peak, Math.abs(track[j]))
      const h = Math.min(62, peak * 126) + 1
      pen.fillRect(x * 4, 68 + i * 135 - h, 2.8, h * 2)
    }
  })
}
function stop() {
  sources.forEach((s) => {
    s.onended = null
    s.stop()
    s.disconnect()
  })
  sources = []
  volume.forEach((v) => v.disconnect())
  volume = []
  cancelAnimationFrame(frame)
  cursor.style.left = '0%'
  play.textContent = 'Play audio'
}
function tick() {
  if (!sources.length) return
  const percentage = (100 * (ac!.currentTime - start) * rate) / tracks[0].length
  cursor.style.left = Math.min(100, percentage) + '%'
  frame = requestAnimationFrame(tick)
}
play.onclick = async () => {
  if (sources.length) return stop()
  ac ??= new AudioContext()
  await ac.resume()
  start = ac.currentTime + 0.025
  sources = tracks.map((track, i) => {
    const buffer = ac!.createBuffer(1, track.length, rate)
    buffer.getChannelData(0).set(track)
    const source = ac!.createBufferSource()
    source.buffer = buffer
    const v = ac!.createGain()
    volume.push(v)
    v.gain.value = selected === i ? 1 : 0
    source.connect(v).connect(ac!.destination)
    source.start(start)
    return source
  })
  sources[0].onended = stop
  play.textContent = 'Stop audio'
  tick()
}
switches.forEach(
  (b, i) =>
    (b.onclick = () => {
      selected = i
      switches.forEach((el, j) => el.setAttribute('aria-pressed', String(i === j)))
      volume.forEach((v, j) => v.gain.setTargetAtTime(i === j ? 1 : 0, ac!.currentTime, 0.01))
      draw()
    }),
)
async function load(clip?: File) {
  stop()
  play.disabled = choose.disabled = true
  note.textContent = 'Filtering locally…'
  try {
    let raw: Float32Array
    if (clip) {
      if (clip.size > 10000000) throw Error('Large file')
      const audio = await new OfflineAudioContext(1, rate, rate).decodeAudioData(
        await clip.arrayBuffer(),
      )
      raw = audio.getChannelData(0).slice(0, 12 * rate)
    } else raw = sample()
    tracks = [raw, await reduce(raw)]
    draw()
    note.textContent =
      (clip ? 'Local clip' : 'Synthesized sample') +
      ' · ' +
      (raw.length / rate).toFixed(1) +
      ' s · 48 kHz · ' +
      (clip ? 'First 12 seconds only' : 'Files up to 10 MB')
  } catch {
    note.textContent = clip
      ? 'Use a supported audio file under 10 MB.'
      : 'Filter unavailable. Reload to try again.'
  } finally {
    play.disabled = !tracks.length
    choose.disabled = false
  }
}
choose.onclick = () => file.click()
file.onchange = () => {
  if (file.files?.length) void load(file.files[0])
  file.value = ''
}
addEventListener('pagehide', stop)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop()
})
void load()
export {}
