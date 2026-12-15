import { test, expect, type Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build } from 'vite'

test('the release package supports independent rendering, cancellation and live walkthroughs', async ({
  page
}) => {
  const dir = mkdtempSync(join(tmpdir(), 'show-tell-'))
  try {
    const archive = execFileSync(process.execPath, ['scripts/pack.mjs', dir], { encoding: 'utf8' }).trim()
    writeFileSync(join(dir, 'package.json'), '{"private":true,"type":"module"}')
    execFileSync(
      'npm',
      ['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', './' + archive],
      { cwd: dir }
    )
    const entry = join(dir, 'app.js')
    writeFileSync(
      entry,
      `
      import {showTell,createTheme} from 'show-tell'
      import {createShowTell} from 'show-tell/core'
      import crane from 'show-tell/themes/crane'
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

async function loadShowTell(page: Page) {
  const dist = await build({
    configFile: false,
    logLevel: 'error',
    build: { write: false, lib: { entry: 'packages/show-tell/dist/index.js', name: 'ST', formats: ['iife'] } }
  })
  const result = Array.isArray(dist) ? dist[0] : dist
  if (!('output' in result)) throw new Error('Expected an in-memory library build')
  await page.addScriptTag({ content: result.output[0].code })
}

test('help stays above a host popover and follows controls mounted during the next frame', async ({
  page
}) => {
  await page.setContent(
    '<button id="open" data-show-tell="open">Options</button><div id="overlay" popover="manual" style="inset:0;width:100vw;height:100vh;padding:0;margin:0"><section></section></div>'
  )
  await loadShowTell(page)
  await page.evaluate(`
    const overlay=document.querySelector('#overlay')
    document.querySelector('#open').onclick=()=>{
      requestAnimationFrame(()=>{
        overlay.showPopover()
        overlay.querySelector('section').innerHTML='<input data-show-tell="name" placeholder="Name">'
      })
    }
    ST.showTell({
      discover:()=>[...document.querySelectorAll('[data-show-tell]')].map(element=>({
        element,id:element.dataset.showTell,label:element.id||element.placeholder,
        presentation:'anchor',explanation:'Choose an option',question:element.id?'How do I choose?':undefined,
        steps:[{target:'open',advance:'click'},{target:'name',skip:()=>!document.querySelector('input')}]
      })),
      theme:ST.createTheme({messages:{done:'OK'}})
    })
  `)
  await page.locator('#open').click()
  await expect(page.locator('#overlay')).toBeVisible()
  await page.locator('.launcher').click({ timeout: 3000 })
  await page.keyboard.press('Escape')
  await page.locator('#overlay').evaluate((el) => el.hidePopover())
  await expect(page.locator('[data-show-tell-ui]')).not.toHaveAttribute('popover')
  await page.locator('.launcher').click()
  await page.locator('.question').click()
  await page.locator('#open').click()
  await page.getByRole('button', { name: 'OK' }).click({ timeout: 3000 })
  await expect(page.locator('.tip')).toHaveCount(0)
  await expect(page.locator('#overlay')).toBeVisible()
})

test('a walkthrough follows the real fields, supports Back and returns to a filtered menu', async ({
  page
}) => {
  await page.setViewportSize({ width: 375, height: 660 })
  await page.setContent(`<main style="display:grid;padding:40px;gap:70px">
    <button data-show-tell="open">Edit</button>
    <input data-show-tell="name" data-show-tell-presentation="anchor" aria-label="Name">
    <input data-show-tell="email" data-show-tell-presentation="anchor" aria-label="Email">
  </main>`)
  await loadShowTell(page)
  await page.evaluate(`
    window.opened=0
    document.querySelector('main button').onclick=()=>window.opened++
    ST.showTell({
      theme:ST.createTheme({searchLabel:'Search'}),
      tutorials:[
        {id:'account',question:'Edit my profile',steps:[
          {target:'open',advance:'click'},
          {target:'name',text:'Pick a name'},
          {target:'extra',ifAvailable:true},
          {target:'email',text:'Enter an email'}
        ]},
        ...Array.from({length:6},(_,i)=>({id:'item'+i,question:'Other '+i,steps:[{target:'email'}]}))
      ]
    })
  `)
  const ui = page.locator('[data-show-tell-ui]')
  await ui.locator('.launcher').click()
  await ui.locator('.search').fill('nonexistent')
  await expect(ui.locator('.empty')).toBeVisible()
  await ui.locator('.search').fill('profile')
  await ui.locator('.question:visible').click()
  await expect(ui.locator('.status')).toHaveText('Step 1')
  await expect(ui.locator('.cue')).toBeVisible()
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await expect(ui.locator('.tip')).toContainText('Step 2 of 3')
  await expect(ui.locator('.previous')).toHaveCount(0)
  const name = page.getByLabel('Name', { exact: true }).first()
  await name.click()
  await name.fill('Sam')
  await ui.locator('.primary').click()
  await expect(ui.locator('.tip')).toContainText('Step 3 of 3')
  await expect(ui.locator('.primary')).toHaveText('Done')
  await ui.locator('.previous').click()
  await expect(ui.locator('.tip')).toContainText('Pick a name')
  await expect(name).toHaveValue('Sam')
  await ui.locator('.home').click()
  await expect(ui.locator('.search')).toHaveValue('profile')
  await expect(ui.locator('.question:visible')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(ui.locator('.veil')).toHaveCount(0)
  expect(await page.evaluate('window.opened')).toEqual(1)
})
