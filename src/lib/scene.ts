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
  const texture = new T.Texture(image)
  texture.colorSpace = T.SRGBColorSpace
  const paint = new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide })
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
  function construct() {
    const mobile = portrait.matches
    ratio = mobile ? 910 / 1728 : 1672 / 941
    camera.aspect = ratio
    camera.fov = (2 * Math.atan(0.5 / ratio) * 180) / Math.PI
    camera.updateProjectionMatrix()
    set.children.forEach((o) => (o as T.Mesh).geometry.dispose())
    set.clear()
    leds.clear()
    texture.needsUpdate = true
    face([0, 0, 0], [100, 0, 0], [100, 100, 0], [0, 100, 0])
    if (!mobile) {
      // Table, apron, display surround, dashboard, mountain base and rear shelf.
      face([12, 58, 4], [73, 39, 4], [91, 52, 10], [25, 76, 12])
      face([25, 76, 12], [91, 52, 10], [91, 68, 10], [25, 94, 12])
      face([33.6, 30, 12], [52.4, 25, 12], [55.2, 56.6, 15], [36.3, 62.3, 15])
      face([22.6, 47, 10], [31.3, 44, 10], [33, 56.4, 13], [25, 59, 13])
      face([65, 43, 8], [74, 30, 8], [87, 48, 9], [73, 54, 10])
      face([47, 27, 3], [68, 25, 3], [69, 32, 5], [49, 38, 5])
    } else {
      face([5, 55, 3], [96, 50, 3], [99, 58, 11], [15, 66, 12])
      face([15, 66, 12], [99, 58, 11], [98, 73, 11], [15, 82, 12])
      face([16, 51, 9], [32, 50, 9], [37, 57, 12], [21, 59, 12])
      face([30, 31, 2], [92, 30, 2], [95, 36, 6], [24, 37, 6])
    }
    points = spots.map((s, i) =>
      position(
        parseFloat(s.style.getPropertyValue(mobile ? '--u' : '--x')),
        parseFloat(s.style.getPropertyValue(mobile ? '--v' : '--y')),
        [12, mobile ? 2 : 14, 12, 12, 2, 4, 9, 4, 9, 2][i],
      ),
    )
    gem.position.copy(mobile ? position(78.1, 29.9, 6) : position(84.1, 29.3, 5))
    gem.scale.setScalar(mobile ? 2.9 : 1.55)
    for (let j = 0; j < 3; j++) {
      const led = new T.Mesh(bulb, green)
      led.position.copy(mobile ? position(39, 30.5 + j * 1.93, 6) : position(57.7, 26.4 + j * 2.85, 5))
      leds.add(led)
    }
  }
  function resize() {
    renderer.setSize(stage.clientWidth, stage.clientHeight, false)
  }
  construct()
  resize()
  new ResizeObserver(resize).observe(stage)
  image.onload = () => {
    construct()
    resize()
  }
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
  camera.position.z = 101
  const target = new T.Vector3(),
    screen = new T.Vector3()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  function render(t: number) {
    requestAnimationFrame(render)
    if (
      !active ||
      document.hidden ||
      reduced.matches ||
      t - prev < (entering || camera.position.distanceTo(target) > 0.05 ? 15 : 32)
    )
      return
    const dt = Math.min(0.05, (t - prev) / 1000)
    prev = t
    const zoom = entering ? 48 : index ? (portrait.matches ? 14 : 22) : 0
    target.copy(points[index]).multiplyScalar(entering ? 0.84 : zoom / 85)
    target.x = T.MathUtils.clamp(target.x, -zoom * 0.48, zoom * 0.48)
    target.y = T.MathUtils.clamp(target.y, (-zoom * 0.48) / ratio, (zoom * 0.48) / ratio)
    target.set(target.x + dx, target.y + dy, 100 - zoom)
    camera.position.lerp(target, 1 - Math.exp(-dt * (entering ? 7 : 9)))
    gem.rotation.set(0.44, t * 0.0007, 0.18)
    gem.position.y += Math.sin(t * 0.002) * dt * 0.15
    leds.children.forEach((s, i) => (s.visible = Math.sin(t * 0.006 + i * 2) > -0.25))
    renderer.render(scene, camera)
    points.forEach((p, i) => {
      screen.copy(p).project(camera)
      spots[i].style.left = (screen.x + 1) * 50 + '%'
      spots[i].style.top = (1 - screen.y) * 50 + '%'
    })
  }
  new IntersectionObserver(([entry]) => (active = entry.isIntersecting)).observe(stage)
  requestAnimationFrame(render)
  return {
    focus(i: number, enter = false) {
      index = i
      entering = enter
    },
  }
}
