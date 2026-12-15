import { execFileSync } from 'node:child_process'
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const destination = resolve(process.argv[2] ?? 'dist')
const stage = mkdtempSync(join(tmpdir(), 'show-tell-package-'))
const { name, version, type, license, sideEffects } = JSON.parse(
  readFileSync('packages/show-tell/package.json')
)
const entry = (path) => ({ types: './' + path + '.d.ts', default: './' + path + '.js' })
const manifest = {
  name,
  version,
  type,
  license,
  sideEffects,
  description: 'Contextual help, interactive walkthroughs and a changelog for the web.',
  author: 'jv.n (jv-np)',
  repository: 'github:jv-np/show-tell',
  homepage: 'https://github.com/jv-np/show-tell#readme',
  types: './show-tell/index.d.ts',
  exports: {
    '.': entry('show-tell/index'),
    './core': entry('core/index'),
    './default': entry('default/index'),
    './themes': entry('themes/index'),
    './themes/*': entry('themes/*')
  }
}

try {
  for (const part of ['show-tell', 'core', 'default', 'themes']) {
    const dir = join('packages', part, 'dist')
    mkdirSync(join(stage, part))
    for (const file of readdirSync(dir)) {
      if (!file.endsWith('.js') && !file.endsWith('.d.ts')) continue
      const source = readFileSync(join(dir, file), 'utf8')
      const standalone = source.replace(/(['"])@show-tell\/(core|default)\1/g, '$1../$2/index.js$1')
      if (standalone.includes('@show-tell/')) throw new Error('Unresolved workspace import in ' + file)
      writeFileSync(join(stage, part, file), standalone)
    }
  }
  copyFileSync('LICENSE', join(stage, 'LICENSE'))
  const repo = 'https://github.com/jv-np/show-tell'
  const readme = readFileSync('README.md', 'utf8')
    .replaceAll('src="docs/', `src="https://raw.githubusercontent.com/jv-np/show-tell/v${version}/docs/`)
    .replace(/(href="|\]\()(?=[a-zA-Z][^:")]*[")])/g, `$1${repo}/blob/v${version}/`)
  writeFileSync(join(stage, 'README.md'), readme)
  writeFileSync(join(stage, 'package.json'), JSON.stringify(manifest, null, 2) + '\n')
  mkdirSync(destination, { recursive: true })
  execFileSync('npm', ['pack', '--silent', '--pack-destination', destination], {
    cwd: stage,
    stdio: 'inherit'
  })
} finally {
  rmSync(stage, { recursive: true, force: true })
}
