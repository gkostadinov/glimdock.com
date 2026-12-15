// Public metadata only. Never include the API's identity or account fields.
import { writeFile } from 'node:fs/promises'
import projects from '../src/projects.json' with { type: 'json' }
const rows = []
for (const { id } of projects) {
  for (const kind of ['commits', 'releases']) {
    const response = await fetch(
      'https://api.github.com/repos/gkostadinov/' + id + '/' + kind + '?per_page=5',
      { signal: AbortSignal.timeout(10000) },
    )
    if (!response.ok) throw Error(id + ' ' + response.status)
    for (const entry of await response.json()) {
      if (entry.draft) continue
      rows.push({
        id,
        kind,
        url: entry.html_url,
        title: kind === 'commits' ? entry.commit.message.split('\n')[0] : entry.tag_name,
        date: entry.published_at ?? entry.commit.committer.date,
      })
    }
  }
}
await writeFile(
  'src/activity.json',
  JSON.stringify(
    { updated: new Date().toISOString(), rows: rows.sort((a, b) => b.date.localeCompare(a.date)) },
    null,
    2,
  ) + '\n',
)
