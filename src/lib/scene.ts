import { preview } from './display'
import * as T from 'three'

// Coordinates are surveyed from the two fixed composition plates. Construct the
// planes in camera space so their UVs coincide exactly at the wide position.
type Point = [number, number, number]
export function room(
  stage: HTMLElement,
  image: HTMLImageElement,
  spots: HTMLElement[],
  portrait: MediaQueryList,
) {
  const canvas = stage.querySelector('canvas')!
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.max(1.25, Math.min(2, devicePixelRatio)))
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 1, 240)
  const paint = new T.MeshBasicMaterial({ side: T.DoubleSide })
  const lcd = preview()
  const link = stage.querySelector<HTMLAnchorElement>('#screen-link')!
  const specks = new T.BufferGeometry()
  const seeds = Array.from({ length: 94 }, () => [Math.random(), Math.random(), Math.random()])
  const coords = new T.Float32BufferAttribute(new Float32Array(seeds.length * 3), 3)
  specks.setAttribute('position', coords)
  const dust = new T.Points(
    specks,
    new T.PointsMaterial({
      color: 0xffdfae,
      size: 0.21,
      transparent: true,
      opacity: 0.48,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  dust.frustumCulled = false
  scene.add(dust)
  const set = new T.Group()
  scene.add(set)
  const gem = new T.Mesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshStandardMaterial({
      color: 0xc2aaff,
      flatShading: true,
      emissive: 0x7527d9,
      transparent: true,
      opacity: 0.73,
      roughness: 0.32,
      metalness: 0.45,
    }),
  )
  const light = new T.DirectionalLight(0xffe6ff, 4)
  light.position.set(-5, 9, 4)
  gem.add(
    new T.LineSegments(
      new T.EdgesGeometry(gem.geometry),
      new T.LineBasicMaterial({ color: 0xe9b2ff, transparent: true, opacity: 0.34 }),
    ),
  )
  scene.add(gem, light, new T.AmbientLight(0xb07fff, 1.3))
  const leds = new T.Group()
  const bulb = new T.SphereGeometry(0.115, 8, 6)
  const green = new T.MeshBasicMaterial({ color: 0xd9ff9d })
  scene.add(leds)
  let ratio = 1,
    points: T.Vector3[] = [],
    index = 0,
    entering = false,
    dx = 0,
    dy = 0
  const position = (x: number, y: number, z: number) =>
    new T.Vector3((x - 50) * (1 - z / 100), ((50 - y) * (1 - z / 100)) / ratio, z)
  function face(...corners: Point[]) {
    const geometry = new T.BufferGeometry().setFromPoints(corners.map((p) => position(...p)))
    geometry.setAttribute(
      'uv',
      new T.Float32BufferAttribute(
        corners.flatMap(([x, y]) => [x / 100, 1 - y / 100]),
        2,
      ),
    )
    geometry.setIndex([0, 1, 2, 2, 3, 0])
    set.add(new T.Mesh(geometry, paint))
  }
  let mobile = portrait.matches
  let zoom = 1,
    cx = 0.5,
    cy = 0.5,
    loaded = false
  function construct() {
    // Each media source owns immutable pixel storage. Reusing the <picture>
    // element here can upload a portrait frame into a landscape GPU texture.
    if (
      !image.complete ||
      !image.naturalWidth ||
      portrait.matches !== image.naturalHeight > image.naturalWidth
    )
      return
    const copy = document.createElement('canvas')
    copy.width = image.naturalWidth
    copy.height = image.naturalHeight
    copy.getContext('2d')!.drawImage(image, 0, 0)
    paint.map?.dispose()
    paint.map = new T.CanvasTexture(copy)
    paint.map.colorSpace = T.SRGBColorSpace
    paint.needsUpdate = true
    mobile = portrait.matches
    ratio = copy.width / copy.height
    camera.aspect = ratio
    camera.fov = (2 * Math.atan(0.5 / ratio) * 180) / Math.PI
    camera.updateProjectionMatrix()
    set.children.forEach((o) => (o as T.Mesh).geometry.dispose())
    set.clear()
    leds.clear()
    face([0, 0, 0], [100, 0, 0], [100, 100, 0], [0, 100, 0])
    // Keep details on fronto-parallel planes, preserving the original drawing
    // even during an extreme close-up. The diorama gets a small parallax shift.
    if (!mobile) {
      face([12, 58, 4], [73, 39, 4], [91, 52, 4], [25, 76, 4])
      face([33.6, 30, 12], [52.4, 25, 12], [55.2, 56.6, 12], [36.3, 62.3, 12])
      face([22.6, 47, 10], [31.3, 44, 10], [33, 56.4, 10], [25, 59, 10])
      face([36, 32, 14], [51.8, 28.5, 14], [54, 54, 14], [38.2, 59.1, 14])
    } else {
      face([5, 55, 3], [96, 50, 3], [99, 58, 3], [15, 66, 3])
      face([16, 51, 9], [32, 50, 9], [37, 57, 9], [21, 59, 9])
      face([36.4, 38.4, 4], [45.9, 38.2, 4], [46, 43.4, 4], [36.4, 43.6, 4])
    }
    const display = set.children.at(-1) as T.Mesh
    display.material = lcd.material
    display.geometry.setAttribute('uv', new T.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2))
    points = spots.map((s, i) =>
      position(
        parseFloat(s.style.getPropertyValue(mobile ? '--u' : '--x')),
        parseFloat(s.style.getPropertyValue(mobile ? '--v' : '--y')),
        [4, mobile ? 4 : 14, 10, 4, 0, 0, 4, 0, 4, 0][i],
      ),
    )
    gem.position.copy(mobile ? position(78.1, 29.9, 6) : position(84.1, 29.3, 5))
    gem.scale.setScalar(mobile ? 2.9 : 1.55)
    for (let j = 0; j < 3; j++) {
      const led = new T.Mesh(bulb, green)
      led.position.copy(mobile ? position(39, 30.5 + j * 1.93, 6) : position(57.7, 26.4 + j * 2.85, 5))
      leds.add(led)
    }
    cx = cy = 0.5
    zoom = 1
    loaded = true
    canvas.style.visibility = 'visible'
    resize()
  }
  function resize() {
    renderer.setSize(stage.clientWidth, stage.clientHeight, false)
  }
  construct()
  resize()
  new ResizeObserver(resize).observe(stage)
  image.addEventListener('load', construct)
  portrait.addEventListener('change', () => {
    if (portrait.matches === mobile && loaded) return
    loaded = false
    canvas.style.visibility = 'hidden'
    construct()
  })
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return
    dx = (e.clientX / innerWidth - 0.5) * 0.8
    dy = (0.5 - e.clientY / innerHeight) * 0.8
  })
  stage.onpointerleave = () => {
    dx = dy = 0
  }
  let active = true,
    prev = 0
  camera.position.z = 100
  const screen = new T.Vector3()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  // x and y describe the optical centre of each shot, independent of the
  // clickable anchor. Leave breathing room below the object for its caption.
  const shots = [
    [
      [0.5, 0.5, 1],
      [0.47, 0.445, 1.64],
      [0.32, 0.53, 2.1],
      [0.343, 0.63, 2.43],
      [0.545, 0.31, 1.95],
      [0.58, 0.33, 2.18],
      [0.722, 0.438, 1.76],
    ],
    [
      [0.5, 0.5, 1],
      [0.414, 0.447, 2.21],
      [0.356, 0.56, 1.91],
      [0.375, 0.62, 2.21],
      [0.535, 0.285, 1.86],
      [0.395, 0.35, 1.84],
      [0.667, 0.495, 1.68],
    ],
  ]
  function render(t: number) {
    requestAnimationFrame(render)
    if (!active || !loaded || document.hidden || reduced.matches) return
    let [x, y, z] = shots[Number(mobile)][index]
    const point = points[index]
    if (entering) {
      z *= 1.83
      x = 0.5 + point.x / (100 - point.z)
      y = 0.5 - (point.y * ratio) / (100 - point.z)
    }
    const moving = Math.abs(z - zoom) + Math.abs(x - cx) + Math.abs(y - cy) > 0.003
    if (t - prev < (moving ? 14 : 32)) return
    const dt = Math.min(0.06, (t - prev) / 1000)
    prev = t
    const blend = 1 - Math.exp(-dt * (entering ? 6 : 5.6))
    zoom += (z - zoom) * blend
    cx += (x - cx) * blend
    cy += (y - cy) * blend
    camera.position.x += (dx - camera.position.x) * blend
    camera.position.y += (dy - camera.position.y) * blend
    camera.setViewOffset(ratio, 1, (cx - 0.5 / zoom) * ratio, cy - 0.5 / zoom, ratio / zoom, 1 / zoom)
    gem.rotation.set(0.44, t * 0.0007, 0.18)
    gem.position.y += Math.sin(t * 0.002) * dt * 0.15
    leds.children.forEach((s, i) => (s.visible = Math.sin(t * 0.006 + i * 2) > -0.25))
    seeds.forEach(([a, b, c], i) => {
      const p = position(
        9 + 82 * a + 1.55 * Math.cos(t * 0.00065 + b * 38),
        72 - 57 * ((b + t * 0.000024 * (1 + c)) % 1),
        15 + 15 * c,
      )
      coords.setXYZ(i, p.x, p.y, p.z)
    })
    coords.needsUpdate = true
    lcd.update(t)
    renderer.render(scene, camera)
    points.forEach((p, i) => {
      screen.copy(p).project(camera)
      const spot = spots[i]
      spot.style.left = ((screen.x + 1) * 50).toFixed(3) + '%'
      spot.style.top = ((1 - screen.y) * 50).toFixed(3) + '%'
      spot.style.visibility =
        Math.abs(screen.x) > 1.02 || Math.abs(screen.y) > 1.02 ? 'hidden' : 'visible'
    })
    // The glass opens the current preview. The bezel and 02 badge stay
    // anchored to the Mosaico project even when another tour is playing.
    link.hidden = !lcd.material.visible || index === 1 || spots[1].style.visibility === 'hidden'
    if (!link.hidden) {
      link.style.left = spots[1].style.left
      link.style.top = spots[1].style.top
    }
    stage.style.setProperty('--mag', zoom.toFixed(3))
  }
  function wake() {
    lcd.wake(active && !document.hidden && !reduced.matches)
    if (reduced.matches) {
      canvas.hidden = true
      link.hidden = true
      stage.style.removeProperty('--mag')
      for (const s of spots)
        for (const key of ['top', 'left', 'visibility']) s.style.removeProperty(key)
    } else canvas.hidden = false
  }
  new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting
    wake()
  }).observe(stage)
  document.addEventListener('visibilitychange', wake)
  reduced.addEventListener('change', wake)
  requestAnimationFrame(render)
  return {
    focus(i: number, enter = false) {
      index = i
      lcd.select(i)
      entering = enter
    },
  }
}
