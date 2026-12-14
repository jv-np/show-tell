import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import sirv from 'sirv'

const sites = new Map(
  ['angular', 'react', 'solid'].map((name) => {
    const path = new URL(`./${name}/dist/${name === 'angular' ? 'browser/' : ''}`, import.meta.url)
    return [name, sirv(fileURLToPath(path), { dev: true })]
  })
)
const port = Number(process.env.PORT || 4173)
createServer((req, res) => {
  const [, name] = req.url.split('/')
  if (req.url === '/' || (req.url === '/' + name && sites.has(name))) {
    res.writeHead(302, { location: '/' + (name || 'angular') + '/' }).end()
    return
  }
  const site = sites.get(name)
  if (!site) {
    res.writeHead(404).end()
    return
  }
  req.url = req.url.slice(name.length + 1)
  site(req, res)
}).listen(port, '127.0.0.1', () => {
  for (const name of sites.keys()) console.log(`http://127.0.0.1:${port}/${name}/`)
})
