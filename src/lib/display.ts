import * as T from 'three'

// A small texture atlas would force the entire texture to upload on each
// refresh. Update only the display whose contents are changing.
export function makeDisplay(size: number) {
  const panel = document.createElement('canvas')
  panel.width = panel.height = size
  const ctx = panel.getContext('2d')!
  ctx.scale(size / 320, size / 320)
  ctx.beginPath()
  ctx.roundRect(0, 0, 320, 320, 21)
  ctx.clip()
  const map = new T.CanvasTexture(panel)
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = false
  map.minFilter = T.LinearFilter
  const material = new T.MeshBasicMaterial({ map, transparent: true, side: T.DoubleSide })
  return { ctx, map, material }
}

export function preview() {
  const { ctx, map, material } = makeDisplay(400)
  const video = document.createElement('video')
  video.loop = video.muted = video.playsInline = true
  const bird = new Image()
  bird.src = '/images/bird.webp'
  let project = -1,
    last = -Infinity,
    active = true
  function select(index: number) {
    if (index === project) return
    project = index
    video.pause()
    const src = ['ridgeback', 'launcher', 'glimdock', '', 'home'][index]
    if (src) {
      video.src = '/tours/' + src + '.mp4'
      if (active) void video.play().catch(() => {})
    }
    material.visible = false
    last = -Infinity
  }
  function wake(next: boolean) {
    if (active === next) return
    active = next
    if (!active) video.pause()
    else if (video.src && project < 5 && project !== 3) void video.play().catch(() => {})
  }
  function update(ms: number) {
    if (ms - last < 58 || project < 0) return
    const t = ms / 1000
    last = ms
    if (project === 3) {
      if (!bird.naturalWidth) return
      const x = 164 + Math.sin(t * 1.6) * 114
      const w = (320 * bird.naturalWidth) / bird.naturalHeight
      ctx.drawImage(bird, 140 - w * 0.59, 0, w, 320)
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, 0, x, 320)
      ctx.clip()
      ctx.globalCompositeOperation = 'saturation'
      ctx.fillStyle = '#888'
      ctx.fillRect(0, 0, 320, 320)
      ctx.restore()
      ctx.fillStyle = '#fff'
      ctx.fillRect(x, 0, 3, 320)
    } else if (project === 5 || project === 6) {
      ctx.fillStyle = '#120e25'
      ctx.fillRect(0, 0, 320, 320)
      if (project === 5) {
        for (let i = 0; i < 5; i++) {
          ctx.beginPath()
          const color = ['#73ffda', '#b0a1ff', '#eb8bff', '#ff9eae', '#ffc577'][i]
          ctx.strokeStyle = ctx.fillStyle = color
          ctx.lineWidth = 3
          const curve = (x: number) =>
            160 + Math.sin((x * Math.PI) / 320) * (49 * (i - 2) + 10 * Math.sin(x / 22 + i + t * 4))
          for (let x = 0; x < 321; x += 4) ctx.lineTo(x, curve(x))
          ctx.stroke()
          const x = (t * 116 + i * 188) % 320
          ctx.beginPath()
          ctx.arc(x, curve(x), 7, 0, Math.PI * 2)
          ctx.fill()
        }
      } else {
        for (let i = 0; i < 28; i++) {
          ctx.beginPath()
          ctx.strokeStyle = i < 15 ? '#ff9b52' : '#b29aff'
          ctx.lineWidth = 2
          for (let x = 0; x <= 320; x += 8) {
            const z = i * 10 + ((t * 30) % 10)
            const y =
              55 +
              z * 0.87 -
              (95 + 26 * Math.sin(z / 38)) * Math.exp(-((x - 155) ** 2) / 3600) +
              13 * Math.cos(x / 27 + z / 19)
            ctx.lineTo(x, y)
          }
          ctx.fill()
          ctx.stroke()
        }
      }
    } else {
      if (video.readyState < 2) return
      ctx.drawImage(video, 0, 0, 320, 320)
    }
    ctx.fillStyle = '#12122426'
    for (let i = 0; i < 320; i += 4) ctx.fillRect(0, i, 320, 1)
    map.needsUpdate = material.visible = true
  }
  return { material, select, update, wake }
}
