import { readFileSync, writeFileSync, mkdirSync, cpSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
const path = (process.env.GLIMDOCK || '../glimdock') + '/enclosure/public/portable-r45/'
mkdirSync('public/r45', { recursive: true })
const { parts } = JSON.parse(readFileSync(path + 'viewer/scene.json', 'utf8'))
const body = parts.filter(
  (p) =>
    p.name !== 'landscape-stand' &&
    p.group === 'portable' &&
    p.role !== 'accessory-cap' &&
    p.role !== 'accessory',
)
for (const part of body) {
  const file = path + 'viewer/' + part.file
  writeFileSync('public/r45/' + part.name + '.stl.gz', gzipSync(readFileSync(file), { level: 9 }))
  cpSync(file + '.license', 'public/r45/' + part.name + '.stl.license')
}
cpSync(path + 'LICENSE', 'public/r45/LICENSE.txt')
cpSync(path + 'LICENSES', 'public/r45/LICENSES', { recursive: true })
writeFileSync(
  'src/parts.json',
  JSON.stringify(
    body.map(({ name, color, description, label, translation, explode, role }) => ({
      name,
      color,
      description,
      label,
      translation,
      explode,
      role,
    })),
    null,
    2,
  ) + '\n',
)
