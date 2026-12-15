import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import projects from '../src/projects.json' with { type: 'json' }
import activity from '../src/activity.json' with { type: 'json' }

const { rows } = activity
for (const { id } of projects) {
  assert.ok(existsSync('dist/' + id + '/index.html'), id)
  assert.ok(rows.some((row) => row.id === id))
}
for (const row of rows) assert.ok(row.url.startsWith('https://github.com/gkostadinov/' + row.id + '/'))
const pages = readdirSync('dist', { recursive: true }).filter((p) => p.endsWith('.html'))
assert.ok(pages.includes('privacy/index.html'))
for (const file of pages) {
  const html = readFileSync('dist/' + file, 'utf8')
  if (file !== 'demo/index.html') {
    assert.match(html, /id="sound" aria-pressed="false"/, file)
    assert.match(html, /href="\/privacy\/"/, file)
    assert.match(html, /aria-label="Glimdock Workshop"/, file)
  }
  for (const [, path] of html.matchAll(/(?:src|href)="(\/[^"?#]*)/g)) {
    assert.ok(existsSync('dist' + path + (path.endsWith('/') ? 'index.html' : '')), file + ' → ' + path)
  }
}
console.log(pages.length + ' pages, local links and activity URLs checked')

// Run identical fixed-step inputs against independent instances of the release modules.
async function instantiate(name) {
  const binary = new WebAssembly.Module(readFileSync('public/ports/' + name + '.wasm'))
  const create = (await import('../public/ports/' + name + '.mjs')).default
  const mod = await create({
    instantiateWasm(imports, ready) {
      const instance = new WebAssembly.Instance(binary, imports)
      ready(instance, binary)
      return instance.exports
    },
  })
  return mod
}
async function drive(name, scene = 0, x = 0, y = 0) {
  const mod = await instantiate(name)
  assert.equal(mod._init(1, 0, scene), 240)
  let offset
  for (let frame = 0; frame < 145; frame++) offset = mod._frame(x, y, 0)
  const pixels = mod.HEAPU8.slice(offset, offset + 240 * 240 * 4)
  assert.equal(pixels.length, 240 * 240 * 4)
  assert.ok(new Set(new Uint32Array(pixels.buffer)).size > 40)
  return createHash('sha256').update(pixels).digest('hex')
}
for (const name of ['ridgeback', 'lampwork']) {
  const rest = await drive(name)
  const moving = await drive(name, 0, 0, 1)
  const turning = await drive(name, 0, 0.7, 1)
  assert.equal(new Set([rest, moving, turning]).size, 3, name + ' controls')
  console.log(name + ' responded to throttle and steering')
}
assert.notEqual(await drive('lampwork', 1), await drive('lampwork', 2))
console.log('Lampwork model and hills rendered distinct frames')
const drives = await Promise.all([0, 1, 2, 3].map((i) => drive('ridgeback', i)))
assert.equal(new Set(drives).size, 4, 'Four different starting regions')
console.log('Ridgeback rendered all four regions')

// Exercise the actual fixed-size frame bridge used by the audio comparison.
const denoiser = await instantiate('noise')
const ptr = denoiser._malloc(480 * 4)
const block = denoiser.HEAPF32.subarray(ptr / 4, ptr / 4 + 480)
const state = denoiser._rnnoise_create(0)
let seed = 17,
  inputEnergy = 0,
  outputEnergy = 0
for (let n = 0; n < 100; n++) {
  for (let j = 0; j < 480; j++) {
    seed = (seed * 16807) % 2147483647
    block[j] = 3000 * (seed / 2147483647 - 0.5)
    inputEnergy += block[j] ** 2
  }
  denoiser._rnnoise_process_frame(state, ptr, ptr)
  outputEnergy += block.reduce((sum, v) => sum + v * v, 0)
}
denoiser._rnnoise_destroy(state)
denoiser._free(ptr)
assert.ok(outputEnergy > 0 && outputEnergy < inputEnergy * 0.5, 'RNNoise reduces steady noise')
console.log('RNNoise processed 100 frames and attenuated the test signal')
