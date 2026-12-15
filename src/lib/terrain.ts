import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// An explanatory 3D scene. The native Lampwork examples run separately in the player.
export function mount(canvas: HTMLCanvasElement) {
  const gfx = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  gfx.setPixelRatio(Math.min(2, devicePixelRatio))
  const world = new T.Scene(),
    camera = new T.OrthographicCamera(-12, 12, 6, -6, 0.1, 90)
  camera.position.set(0, 8.5, 26)
  camera.lookAt(0, 1.1, 0)
  const parts: T.BufferGeometry[] = []
  let seed = 8123
  function rand() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  function add(g: T.BufferGeometry, color: string, x = 0, y = 0, z = 0) {
    const a = g.index ? g.toNonIndexed() : g
    a.translate(x, y, z)
    a.deleteAttribute('uv')
    a.computeVertexNormals()
    const colors = [],
      c = new T.Color(color)
    for (let i = 0; i < a.attributes.position.count; i++) colors.push(c.r, c.g, c.b)
    a.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    parts.push(a)
  }
  function triangle(a: T.Vector3, b: T.Vector3, c: T.Vector3, tint: string) {
    add(new T.BufferGeometry().setFromPoints([a, b, c]), tint)
  }
  const path = (z: number) => 0.9 + Math.sin(z * 0.79) * 1.6
  const height = (x: number, z: number) => {
    const mountain = (x0: number, z0: number, h: number) =>
      Math.max(0, h - Math.hypot(x - x0, z - z0) * 1.13)
    return Math.max(
      0.25 * Math.sin(x * 1.1 + z * 0.8) + 0.22 * Math.cos(z),
      mountain(5.1, -3.3, 5.9),
      mountain(2.4, -3.8, 4.1),
      mountain(-4, -3.4, 3.8),
      mountain(-7.3, -1.2, 3.4),
      mountain(8.7, -1, 3.1),
    )
  }
  const nx = 43,
    nz = 20,
    grid: T.Vector3[][] = []
  for (let j = 0; j <= nz; j++) {
    const line: T.Vector3[] = []
    for (let i = 0; i <= nx; i++) {
      const z = (j / nz - 0.5) * 10 + (rand() - 0.5) * 0.37
      const x = (i / nx - 0.5) * 21 * (1 - 0.18 * Math.pow(z / 5, 4)) + (rand() - 0.5) * 0.32
      line.push(new T.Vector3(x, height(x, z) + rand() * 0.28, z))
    }
    grid.push(line)
  }
  function ground(a: T.Vector3, b: T.Vector3, c: T.Vector3) {
    const mid = a.clone().add(b).add(c).divideScalar(3)
    const t = mid.y + rand() * 0.43
    const color =
      t > 3.1
        ? '#fff1df'
        : t > 1.3
          ? ['#8d698a', '#82607d', '#b78e93']
          : Math.abs(mid.x - path(mid.z)) < 1.05
            ? ['#faa75a', '#f7a166']
            : ['#b05535', '#a7472c', '#c26733', '#a3733e']
    triangle(a, b, c, typeof color === 'string' ? color : color[Math.floor(rand() * color.length)])
  }
  function cliff(a: T.Vector3, b: T.Vector3) {
    const under = (p: T.Vector3) =>
      new T.Vector3(
        p.x * 0.9,
        -0.9 - Math.cos(p.x) * 0.2 - Math.abs(Math.sin(p.x * 3)) * 0.75,
        p.z * 0.94,
      )
    triangle(a, b, under(a), '#784259')
    triangle(under(a), b, under(b), '#442a48')
  }
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = grid[j][i],
        b = grid[j][i + 1],
        c = grid[j + 1][i],
        d = grid[j + 1][i + 1]
      ground(a, c, b)
      ground(c, d, b)
      if (j === nz - 1) cliff(c, d)
      if (!i) cliff(a, c)
      if (i === nx - 1) cliff(b, d)
    }
  for (let i = 0; i < 180; i++) {
    const x = (rand() - 0.5) * 18,
      z = rand() * 8 - 4,
      y = height(x, z)
    if (y > 2.25 || Math.abs(x - path(z)) < 1.45 || (Math.abs(x - 2) < 2.8 && z > 1)) continue
    const size = 0.39 + rand() * 1.34
    add(new T.CylinderGeometry(0.045, 0.07, size * 0.6, 5), '#753d30', x, y + size * 0.22, z)
    for (let j = 0; j < 3; j++)
      add(
        new T.ConeGeometry(size * (0.32 - j * 0.063), size * 0.55, 6),
        ['#163234', '#284338', '#48603d'][j],
        x,
        y + size * (0.6 + j * 0.22),
        z,
      )
  }
  // Boxy little expedition vehicle, turned into the bend.
  const truck = new T.Vector3(1.82, 0.38, 2.1),
    up = new T.Vector3(0, 1, 0)
  function part(g: T.BufferGeometry, color: string, x: number, y: number, z: number) {
    const pos = new T.Vector3(x, y, z).applyAxisAngle(up, -0.68).add(truck)
    add(g.rotateY(-0.68), color, pos.x, pos.y, pos.z)
  }
  const box = (w: number, h: number, d: number, c: string, x: number, y: number, z: number) =>
    part(new T.BoxGeometry(w, h, d), c, x, y, z)
  box(1.34, 0.55, 2.37, '#fc5e06', 0, 0.52, 0)
  box(1.28, 0.6, 1.7, '#ff7608', 0, 1, 0.28)
  box(1.32, 0.42, 1.74, '#242432', 0, 1, 0.28)
  for (const x of [-0.61, 0.61])
    for (const z of [-0.55, 0.29, 1.12]) box(0.13, 0.5, 0.1, '#ff6200', x, 1, z)
  box(1.32, 0.12, 1.75, '#1b1422', 0, 1.36, 0.3)
  box(1.46, 0.14, 2.49, '#27202c', 0, 0.32, 0)
  for (const x of [-0.67, 0.67])
    for (const z of [-0.75, 0.75]) {
      part(new T.CylinderGeometry(0.375, 0.375, 0.29, 14).rotateZ(Math.PI / 2), '#211825', x, 0.26, z)
      part(new T.CylinderGeometry(0.18, 0.18, 0.32, 10).rotateZ(Math.PI / 2), '#ac8174', x, 0.26, z)
    }
  part(new T.CylinderGeometry(0.37, 0.37, 0.31, 14).rotateX(Math.PI / 2), '#1c1624', 0, 0.78, 1.26)
  for (const x of [-0.55, 0.55]) box(0.14, 0.18, 0.12, '#ff2424', x, 0.6, 1.21)
  add(new T.SphereGeometry(1.05, 32, 12), '#ffbc3d', 7.4, 4.05, -6)
  const mesh = mergeGeometries(parts)
  parts.forEach((p) => p.dispose())
  const shade = new T.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    side: T.DoubleSide,
  })
  const basic = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const paper = new T.MeshBasicMaterial({
    color: 0xfff0de,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  })
  const solid = new T.Mesh<T.BufferGeometry, T.Material>(mesh, shade)
  const wire = new T.LineSegments(
    new T.WireframeGeometry(mesh),
    new T.LineBasicMaterial({ color: 0x493238, opacity: 0.65, transparent: true }),
  )
  const sun = new T.DirectionalLight(0xffcc98, 3.1)
  sun.position.set(7, 4, 2)
  const haze = new T.Fog(0xffb8a2, 23, 39)
  world.add(solid, wire, sun, new T.HemisphereLight(0xffe6ff, 0xd78de5, 1.3))
  return (fraction: number, layer: number, angle: number) => {
    const theta = (angle * Math.PI) / 180
    camera.position.set(26 * Math.sin(theta), 8.5 + Math.abs(theta) * 5, 26 * Math.cos(theta))
    camera.lookAt(0, 1.1, 0)
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    if (
      canvas.width !== Math.floor(w * gfx.getPixelRatio()) ||
      canvas.height !== Math.floor(h * gfx.getPixelRatio())
    )
      gfx.setSize(w, h, false)
    const half = Math.max(11.25, (5.5 * w) / h) - Math.abs(theta) * 1.3
    camera.left = -half
    camera.right = half
    camera.top = (half * h) / w
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    const x = Math.round(w * fraction)
    gfx.setScissorTest(true)
    gfx.setScissor(0, 0, x, h)
    world.fog = null
    wire.visible = true
    solid.material = paper
    gfx.render(world, camera)
    gfx.setScissor(x, 0, w - x, h)
    wire.visible = false
    solid.material = layer === 0 ? basic : shade
    world.fog = layer >= 2 ? haze : null
    sun.color.set(layer === 3 ? 0xffbe83 : 0xfff6f0)
    gfx.render(world, camera)
  }
}
