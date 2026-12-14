import { test, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build } from 'vite'

test('installed packages support independent rendering, cancellation and live walkthroughs', async ({
  page
}) => {
  const dir = mkdtempSync(join(tmpdir(), 'show-tell-'))
  try {
    const packages = ['core', 'default', 'show-tell', 'themes'].map((name) => {
      const archive = execFileSync(
        'npm',
        ['pack', '--silent', '--pack-destination', dir, './packages/' + name],
        { encoding: 'utf8' }
      ).trim()
      return './' + archive
    })
    writeFileSync(join(dir, 'package.json'), '{"private":true,"type":"module"}')
    execFileSync(
      'npm',
      ['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', ...packages],
      { cwd: dir }
    )
    const entry = join(dir, 'app.js')
    writeFileSync(
      entry,
      `
      import {showTell,createTheme} from 'show-tell'
      import {createShowTell} from '@show-tell/core'
      import crane from '@show-tell/themes/crane'
      const root=document.querySelector('main')
      const button=root.querySelector('button')
      const guide=api=>view=>{
        const item=document.createElement('button')
        item.textContent=view.kind==='closed'?'Ask':view.kind==='menu'?view.questions[0].question:view.kind
        item.onclick=()=>view.kind==='closed'?api.menu():view.kind==='menu'?api.start(view.questions[0].id):api.close()
        api.host.replaceChildren(item)
      }
      window.count=0
      button.onclick=()=>window.count++
      window.help=createShowTell({root,theme:guide})
      window.install=()=>{
        help.destroy()
        window.help=showTell({
          root,theme:createTheme(crane),timeout:500,
          tutorials:[{id:'delayed',question:'Find the new control',steps:[{target:'later'}]}]
        })
      }
    `
    )
    await build({
      root: dir,
      configFile: false,
      logLevel: 'error',
      build: { lib: { entry, formats: ['iife'], name: 'app', fileName: () => 'app.js' } }
    })
    await page.setContent(
      '<main><button data-explain="Save once" data-question="How do I save?" data-show-tell="save">Save</button></main>'
    )
    await page.addScriptTag({ path: join(dir, 'dist', 'app.js') })
    const app = page.locator('main button').first()
    await page.getByText('Ask').click()
    await page.getByText('How do I save?').click()
    await app.click()
    await expect(page.getByText('Ask')).toBeVisible()
    await page.evaluate('window.install()')
    const ui = page.locator('[data-show-tell-ui]')
    await expect(ui).toHaveCount(1)
    await ui.locator('.launcher').click()
    await ui.locator('.inspect').click()
    await app.evaluate((button) => button.click())
    await expect(ui.locator('.tip')).toContainText('Save once')
    await expect(ui.locator('.winch')).toBeAttached()
    await page.keyboard.press('Escape')
    await expect(app).not.toHaveAttribute('popover')
    await expect.poll(() => page.evaluate('window.count')).toBe(1)
    await page.evaluate('help.start("delayed")')
    await expect(ui.locator('.notice')).toContainText('isn’t available')
    await ui.getByText('Try again').click()
    await page.locator('main').evaluate((root) => {
      const next = document.createElement('button')
      next.dataset.showTell = 'later'
      next.textContent = 'Ready'
      root.append(next)
    })
    await expect(ui.locator('.tip')).toContainText('Ready')
    await page.evaluate('help.destroy()')
    await expect(ui).toHaveCount(0)
    await expect(page.locator('main [popover], main span')).toHaveCount(0)
    await app.click()
    await expect.poll(() => page.evaluate('window.count')).toBe(2)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
