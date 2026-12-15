const ridge = document.querySelector<HTMLElement>('.ridge')!
const stops = ridge.querySelectorAll<HTMLButtonElement>('.stop')
const select = document.querySelector<HTMLSelectElement>('#player select')!
const images = ridge.querySelectorAll<HTMLImageElement>('.vista')
const canvas = ridge.querySelector('canvas')!,
  brush = canvas.getContext('2d')!
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const sky = ['#ffbf6a', '#ff965c', '#ffbd82', '#86ffe2']
let region = 0,
  visible = false,
  previous = 0
function go(i: number) {
  region = i
  select.selectedIndex = i
  stops.forEach((s, j) => {
    s.setAttribute('aria-pressed', String(i === j))
    images[j].dataset.shown = String(i === j)
  })
  ridge.style.setProperty('--warm', sky[i])
}
stops.forEach((b, i) => (b.onclick = () => go(i)))
select.addEventListener('change', () => go(select.selectedIndex))
document.querySelector('#player')!.addEventListener('close', () => go(select.selectedIndex))
ridge.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    go((region + (e.key === 'ArrowRight' ? 1 : 3)) % 4)
    stops[region].focus()
    e.preventDefault()
  }
})
new IntersectionObserver(([entry]) => (visible = entry.isIntersecting)).observe(ridge)
new ResizeObserver(() => {
  canvas.width = canvas.clientWidth
  canvas.height = canvas.clientHeight
}).observe(canvas)
const particles = Array.from({ length: 135 }, () => ({
  x: Math.random(),
  y: Math.random(),
  phase: Math.random() * 40,
  z: 0.1 + Math.random() * 0.9,
}))
function draw(ms: number) {
  requestAnimationFrame(draw)
  if (
    !visible ||
    motion.matches ||
    document.hidden ||
    ms - previous < 30 ||
    document.querySelector('#player[open]')
  ) {
    if (motion.matches) brush.clearRect(0, 0, canvas.width, canvas.height)
    return
  }
  const dt = Math.min(0.06, (ms - previous) / 1000),
    t = ms / 1000
  previous = ms
  const { width: w, height: h } = canvas
  brush.clearRect(0, 0, w, h)
  const count = [64, 40, 107, 135][region]
  for (const p of particles.slice(0, count)) {
    const a = t + p.phase,
      z = p.z
    p.x = (1 + p.x + (dt * z * ([17, 55, 171, 24][region] + 38 * Math.sin(a))) / w) % 1
    p.y = (1 + p.y + (dt * z * ([-29, 82, -23, 76][region] + 10 * Math.cos(a))) / h) % 1
    brush.save()
    brush.translate(w * p.x, h * p.y)
    brush.globalAlpha = (0.36 + 0.56 * z) * Math.min(1, p.y * 8, (1 - p.y) * 8)
    brush.fillStyle =
      region === 3 ? 'white' : region === 1 ? (z > 0.63 ? '#ff7418' : '#ffc35a') : '#ffdb9c'
    if (region === 1) {
      brush.rotate(a * 1.6)
      brush.scale(z * 1.05, z * Math.cos(a * 2.7))
      brush.beginPath()
      brush.moveTo(-9, 0)
      brush.quadraticCurveTo(-3, -8, 9, 0)
      brush.quadraticCurveTo(3, 8, -9, 0)
      brush.fill()
    } else {
      if (region === 0) {
        brush.shadowColor = '#ffad46'
        brush.shadowBlur = 6
      }
      brush.beginPath()
      brush.arc(0, 0, z * (region === 3 ? 3 : 1.9), 0, Math.PI * 2)
      brush.fill()
    }
    brush.restore()
  }
}
requestAnimationFrame(draw)
export {}
