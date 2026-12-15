// Display one native 240×240 frame per request. At most one frame in transit.
let module, width
self.onmessage = async ({ data }) => {
  try {
    if (data.boot) {
      if (!['ridgeback', 'lampwork'].includes(data.boot)) throw Error('Unknown engine')
      module = await (await import('./' + data.boot + '.mjs')).default()
    }
    if (data.reset) width = module._init(1, Number(data.auto), data.example)
    const start = performance.now()
    const offset = module._frame(data.x, data.y, 0)
    const pixels = module.HEAPU8.slice(offset, offset + width * width * 4)
    self.postMessage({ pixels, width, ms: performance.now() - start }, [pixels.buffer])
  } catch (e) {
    self.postMessage({ error: String(e) })
  }
}
