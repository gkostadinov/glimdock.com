import * as T from 'three'
import { STLLoader } from 'three/addons/loaders/STLLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import parts from '../parts.json'

export async function assembly() {
  const canvas = document.querySelector('canvas')!
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(2, devicePixelRatio))
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-120, 120, 70, -70, 1, 1000)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.enableZoom = false
  const sun = new T.DirectionalLight(0xffeddb, 2.4),
    rim = new T.DirectionalLight(0xdcdcff, 2.6)
  sun.position.set(-80, 120, 80)
  rim.position.set(45, 90, -70)
  scene.add(sun, rim, new T.HemisphereLight(0xfafaff, 0x89758f, 1.8))
  const select = document.querySelector('select')!,
    slider = document.querySelector('input')!
  const loader = new STLLoader()
  const objects = await Promise.all(
    parts.map(async (p) => {
      const response = await fetch('/r45/' + p.name + '.stl.gz')
      if (!response.ok || !response.body) throw Error(p.name)
      const raw = await response.arrayBuffer()
      const bytes =
        new DataView(raw).getUint16(0) === 0x1f8b
          ? await new Response(
              new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip')),
            ).arrayBuffer()
          : raw
      const g = loader.parse(bytes)
      g.computeVertexNormals()
      const model = new T.Mesh(
        g,
        new T.MeshStandardMaterial({ color: p.color, roughness: 0.48, metalness: 0.1 }),
      )
      // Case CAD uses rear-positive depth. Mirrored transforms preserve winding in Three.
      model.scale.z = -1
      scene.add(model)
      return model
    }),
  )
  const draw = () => renderer.render(scene, camera)
  function update() {
    const amount = Number(slider.value) / 100
    const focused = parts.findIndex((p) => p.name === select.value)
    slider.disabled = focused >= 0
    const portrait = canvas.clientWidth < canvas.clientHeight
    camera.zoom = 1.16 / (1 + amount * 0.27)
    const center = new T.Vector3()
    objects.forEach((m, i) => {
      const p = parts[i],
        v = p.translation
      const depth: Record<string, number> = {
        glass: 104,
        display: 87,
        'purple-body': 49,
        'battery-tray': -19,
        battery: 2,
        'purple-rear-cover': -66,
      }
      const dz =
        depth[p.name] ??
        (p.role === 'speaker' ? -42 : p.role === 'rear' ? -80 : p.role === 'carrier' ? 22 : 0)
      m.position.set(v[0] + p.explode[0] * amount * 2, v[1], 16 - v[2] + dz * amount)
      m.visible = focused < 0 || i === focused
      if (focused === i) {
        const bounds = new T.Box3().setFromObject(m)
        bounds.getCenter(center)
        camera.zoom =
          (Math.min(camera.right, camera.top) * 1.45) / bounds.getSize(new T.Vector3()).length()
      }
    })
    camera.position.sub(controls.target).add(center)
    controls.target.copy(center)
    camera.updateProjectionMatrix()
    controls.update()
    document.querySelector('output')!.textContent =
      parts[focused]?.description ??
      (portrait
        ? 'Swipe to rotate. Tap a part to isolate it.'
        : 'Drag to orbit. Click a part to isolate it.')
    draw()
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.right = Math.max(119, (59 * w) / h)
    camera.left = -camera.right
    camera.top = (camera.right * h) / w
    camera.bottom = -camera.top
    update()
  }
  let animation = 0
  function stopMotion() {
    cancelAnimationFrame(animation)
  }
  const ray = new T.Raycaster()
  let down: PointerEvent | undefined
  canvas.addEventListener('pointerdown', (e) => {
    stopMotion()
    down = e
  })
  canvas.addEventListener('pointercancel', () => (down = undefined))
  canvas.addEventListener('pointerup', (e) => {
    if (
      !down ||
      e.pointerId !== down.pointerId ||
      Math.hypot(down.clientX - e.clientX, down.clientY - e.clientY) > 5
    )
      return
    down = undefined
    const rect = canvas.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - rect.left) * 2) / rect.width - 1,
        1 - ((e.clientY - rect.top) * 2) / rect.height,
      ),
      camera,
    )
    const target = ray.intersectObjects(
      objects.filter((o) => o.visible),
      false,
    )[0]
    const i = target ? objects.findIndex((o) => o === target.object) : -1
    select.value = select.value || i < 0 ? '' : parts[i].name
    update()
  })
  function reset() {
    stopMotion()
    controls.target.set(0, 0, 0)
    camera.position.set(330, 145, 250)
    slider.value = '74'
    select.value = ''
    resize()
  }
  slider.oninput = select.onchange = () => {
    stopMotion()
    update()
  }
  document.getElementById('reset')!.onclick = reset
  canvas.onkeydown = (e) => {
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    const yaw = e.key === 'ArrowRight' || e.key === 'ArrowLeft'
    const axis = yaw
      ? new T.Vector3(0, 1, 0)
      : new T.Vector3(1, 0, 0).applyQuaternion(camera.quaternion)
    camera.position
      .sub(controls.target)
      .applyAxisAngle(axis, ['ArrowUp', 'ArrowLeft'].includes(e.key) ? -0.12 : 0.12)
      .add(controls.target)
    controls.update()
  }
  controls.addEventListener('change', draw)
  new ResizeObserver(resize).observe(canvas)
  document.getElementById('loading')!.hidden = true
  reset()
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) {
    const start = performance.now()
    const reveal = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / 1250))
      slider.value = String(74 * t * t * (3 - 2 * t))
      update()
      if (t < 1) animation = requestAnimationFrame(reveal)
    }
    animation = requestAnimationFrame(reveal)
  }
}
