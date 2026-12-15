import { test, expect, type Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from 'node:fs'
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

test('inquiry keeps a steady target across sizes, edges and adjacent controls', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 })
  await page.setContent(`
    <main style="display:flex;gap:4px;margin:60px">
      <button style="width:1240px;height:88px" data-explain="Browse your photos">Library</button>
      <button style="width:80px;height:44px" data-explain="Send a copy">Share</button>
    </main>
  `)
  await loadShowTell(page)
  await page.evaluate(`
    window.clicks=0
    document.querySelector('main').onclick=()=>clicks++
    ST.showTell()
  `)
  const ui = page.locator('[data-show-tell-ui]')
  await ui.locator('.launcher').click()
  await ui.locator('.inspect').click()
  const target = page.locator('main button').first()
  const mark = ui.getByRole('button', { name: 'Library' })
  await expect(mark).toBeFocused()
  expect(await mark.boundingBox()).toEqual(await target.boundingBox())
  await mark.evaluate((button) => {
    button.addEventListener('pointerleave', () => button.setAttribute('data-left', ''))
  })
  for (const [width, height] of [
    [1240, 88],
    [40, 640],
    [16, 16],
    [1240, 88]
  ]) {
    await target.evaluate(
      (button, [w, h]) => {
        button.style.cssText = `width:${w}px;height:${h}px;padding:0;overflow:hidden`
      },
      [width, height]
    )
    const rect = (await target.boundingBox())!
    await expect.poll(() => mark.boundingBox()).toEqual(rect)
    for (const [x, y] of [
      [width - 1, height - 1],
      [1, 1]
    ]) {
      await page.mouse.move(rect.x + x, rect.y + y)
      const drift = await mark.evaluate(async (button) => {
        const rim = button.querySelector('.rim')!
        await Promise.all(
          rim
            .getAnimations()
            .filter((a) => a instanceof CSSTransition)
            .map((a) => a.finished)
        )
        const frame = rim.getBoundingClientRect()
        const hit = button.getBoundingClientRect()
        return Math.max(
          Math.abs(frame.left - hit.left),
          Math.abs(frame.right - hit.right),
          Math.abs(frame.top - hit.top),
          Math.abs(frame.bottom - hit.bottom)
        )
      })
      expect(drift).toBeLessThan(7)
      expect(await mark.boundingBox()).toEqual(rect)
      await expect(mark).toHaveClass(/active/)
    }
  }
  await expect(mark).not.toHaveAttribute('data-left', '')
  const next = (await page.locator('main button').last().boundingBox())!
  await page.mouse.click(next.x + 1, next.y + next.height / 2)
  await expect(ui.locator('.tip')).toContainText('Send a copy')
  expect(await page.evaluate('window.clicks')).toBe(0)
})

test('the same 3D lift fits a wide action, a group and a live editor', async ({ page }) => {
  await page.setViewportSize({ width: 1500, height: 810 })
  await page.setContent(`
    <main style="padding:24px">
      <a href="#opened" data-show-tell="open" data-explain="Browse your library"
          style="display:flex;align-items:center;width:min(1240px,100%);height:88px">Open album</a>
      <section aria-label="Details" data-show-tell="details" data-explain="Edit your album" data-show-tell-presentation="anchor">
        <input aria-label="Title" value="Dunes" data-show-tell="title">
        <button role="combobox" aria-expanded="false">Print size</button>
      </section>
    </main>
  `)
  await loadShowTell(page)
  await page.evaluate(`
    window.help=ST.showTell({tutorials:[{
      id:'edit', question:'Edit album',steps:[{target:'open',advance:'click'},{target:'details'},{target:'title'}]
    }]})
  `)
  const ui = page.locator('[data-show-tell-ui]')
  const face = ui.locator('.stage:not(.leaving) .face')
  const group = page.locator('section[data-show-tell]')
  const input = page.locator('main input')
  const link = page.locator('main a')
  const start = await link.boundingBox()
  await ui.locator('.launcher').click()
  await ui.locator('.inspect').click()
  await ui.getByRole('button', { name: 'Details' }).click()
  await expect(face).toContainText('Dunes')
  await expect(ui.locator('.stage input')).toHaveCount(0)
  await expect(input).not.toBeFocused()
  await page.keyboard.press('Escape')
  await page.evaluate('help.start("edit")')
  await expect(link).toBeFocused()
  await expect(link).toHaveAttribute('data-show-tell-lift', /./)
  await face.evaluate(async (el) => Promise.all(el.getAnimations().map((a) => a.finished)))
  expect((await link.boundingBox())!.y).toBeGreaterThan(start!.y + start!.height)
  await link.click()
  await expect(page).toHaveURL(/#opened$/)
  await expect(link).not.toHaveAttribute('popover')
  await expect(group).not.toHaveAttribute('popover')
  await expect(ui.locator('.anchor')).toBeVisible()
  const combo = page.getByRole('combobox')
  await combo.evaluate((el) => el.setAttribute('aria-expanded', 'true'))
  await expect(ui.locator('.tip')).toBeHidden()
  await expect(face).toHaveCount(0)
  await combo.evaluate((el) => el.setAttribute('aria-expanded', 'false'))
  await ui.locator('.primary').click()
  await expect(ui.locator('.anchor')).toBeVisible()
  await input.fill('Blue hour')
  await expect(face).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(input).toHaveValue('Blue hour')
  expect(await link.boundingBox()).toEqual(start)
})

test('lifted controls keep their container size under important rules and return to responsive layout', async ({
  page
}) => {
  await page.setContent(`
    <style>
      main { width: 24vw; height: 72px; margin: 80px 0 }
      main .tile { width: 100% !important; height: 100% !important }
    </style>
    <main><button class="tile" data-show-tell="print">Print</button></main>
  `)
  await loadShowTell(page)
  await page.evaluate(`
    window.help = ST.showTell({tutorials:[{
      id:'print', question:'Print an album?', steps:[{target:'print',advance:'click'}]
    }]})
  `)
  const button = page.getByRole('button', { name: 'Print', exact: true })
  const size = () => button.evaluate((el) => [el.offsetWidth, el.offsetHeight])
  const face = page.locator('[data-show-tell-ui] .stage:not(.leaving) .face')
  for (const width of [1200, 1800]) {
    await page.setViewportSize({ width, height: 800 })
    const before = await size()
    expect(before).toEqual([width * 0.24, 72])
    await page.evaluate('help.start("print")')
    await expect(button).toHaveAttribute('data-show-tell-lift', /./)
    expect(await size()).toEqual(before)
    await face.evaluate(async (el) => Promise.all(el.getAnimations().map((a) => a.finished)))
    const lifted = (await button.boundingBox())!
    expect(lifted.width).toBeGreaterThan(before[0])
    expect(lifted.width).toBeLessThan(before[0] * 1.55)
    if (width === 1200) {
      await page.keyboard.press('Escape')
      await expect(button).not.toHaveAttribute('style')
      await button.evaluate((el) => {
        el.style.setProperty('min-inline-size', '100%', 'important')
        el.style.setProperty('max-height', '100%', 'important')
        el.style.setProperty('box-sizing', 'content-box', 'important')
        el.style.setProperty('padding', '0')
        el.style.setProperty('border', 'none')
      })
    } else {
      await button.evaluate((el) => el.style.setProperty('color', 'red'))
      await button.click()
      await expect(button).toHaveCSS('color', 'rgb(255, 0, 0)')
      await expect(button).toHaveCSS('box-sizing', 'content-box')
      expect(await button.evaluate((el) => el.style.getPropertyPriority('max-height'))).toBe('important')
    }
    await expect(button).not.toHaveAttribute('data-show-tell-lift')
    expect(await size()).toEqual(before)
  }
})

test('CSS zoom keeps the lifted button aligned and closing preserves declaration order', async ({ page }) => {
  const style = 'max-width:100px!important;max-inline-size:100%!important'
  await page.setContent(`
    <style>
      body { zoom: 1.2 }
      section { margin: 40px; width: 240px }
      button { zoom: 1.25; width: 100%; height: 40px }
    </style>
    <section><button style="${style}" data-show-tell="share">Share</button></section>
  `)
  await loadShowTell(page)
  const source = page.locator('button[data-show-tell="share"]')
  const before = (await source.boundingBox())!
  await page.evaluate(`
    window.help = ST.showTell({tutorials:[{
      id:'share', question:'Share an album?', steps:[{target:'share',advance:'click'}]
    }]})
    help.start('share')
  `)
  const ui = page.locator('[data-show-tell-ui]')
  const face = ui.locator('.stage .face')
  await face.evaluate(async (el) => Promise.all(el.getAnimations().map((a) => a.finished)))
  const socket = (await ui.locator('.socket').boundingBox())!
  const frame = (await face.boundingBox())!
  const lifted = (await source.boundingBox())!
  for (const key of ['width', 'height', 'x', 'y'] as const)
    expect(Math.abs(socket[key] - before[key])).toBeLessThan(2)
  expect(Math.abs(lifted.x - frame.x)).toBeLessThan(10)
  expect(Math.abs(lifted.y - frame.y)).toBeLessThan(10)
  expect(Math.abs(lifted.width - frame.width)).toBeLessThan(14)
  expect(Math.abs(lifted.height - frame.height)).toBeLessThan(14)
  await page.keyboard.press('Escape')
  await expect(source).toHaveAttribute('style', style)
  expect(await source.boundingBox()).toEqual(before)
})

test('a flexible control leaves a placeholder at its measured size', async ({ page }) => {
  await page.setContent(`
    <style>
      footer { display:flex; width:80vw }
      footer button { flex:0.2 1 auto }
    </style>
    <footer><button>Cancel</button><button data-show-tell="save">Save</button></footer>
  `)
  await loadShowTell(page)
  const button = page.getByRole('button', { name: 'Save', exact: true })
  const before = (await button.boundingBox())!
  await page.evaluate(`
    ST.showTell({tutorials:[{id:'save',question:'Save?',steps:[{target:'save',advance:'click'}]}]}).start('save')
  `)
  const socket = page.locator('[data-show-tell-ui] .socket')
  await expect(socket).toBeVisible()
  expect(Math.abs((await socket.boundingBox())!.width - before.width)).toBeLessThan(1)
  await button.click()
  await expect(button).not.toHaveAttribute('data-show-tell-lift')
  expect(await button.boundingBox()).toEqual(before)
})

test('a large inspection fits the viewport at peak lift and on resize', async ({ page }) => {
  await page.setViewportSize({ width: 1320, height: 800 })
  await page.setContent(
    '<div style="width:min(1240px,95vw);height:180px" data-explain="A collection of prints">Prints</div>'
  )
  await loadShowTell(page)
  await page.evaluate('ST.showTell()')
  const ui = page.locator('[data-show-tell-ui]')
  await ui.locator('.launcher').click()
  await ui.locator('.inspect').click()
  await ui.locator('.mark').click()
  const face = ui.locator('.stage .face')
  const peak = await face.evaluateHandle((el) => {
    const motion = el.getAnimations()[0]
    motion.pause()
    motion.currentTime = Number(motion.effect!.getTiming().duration) * 0.48
    return motion
  })
  for (const [width, height] of [
    [1320, 800],
    [390, 740],
    [740, 330]
  ]) {
    await page.setViewportSize({ width, height })
    await expect
      .poll(async () =>
        face.evaluate((el) => {
          const box = el.getBoundingClientRect()
          const visual = el.firstElementChild!.getBoundingClientRect()
          return [box, visual].every(
            (r) => r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight
          )
        })
      )
      .toBe(true)
    await expect(face).toHaveCSS('transform', /^matrix3d/)
  }
  await peak.evaluate((animation) => animation.finish())
  await page.keyboard.press('Escape')
  await expect(face).toHaveCount(0)
})

test('inspection preserves generated glyphs without activating the control', async ({ page }) => {
  await page.setContent(`<style>
    i::before { content:attr(data-icon); font-family:monospace; font-feature-settings:'liga' }
    i::after { content:'★' / ''; color:tomato }
  </style>
  <button aria-label="Tools" data-explain="More tools" onclick="this.hidden=true">
    <i aria-hidden="true" data-icon="⋮"></i>
  </button>`)
  await loadShowTell(page)
  await page.evaluate('ST.showTell()')
  const ui = page.locator('[data-show-tell-ui]')
  await ui.locator('.launcher').click()
  await ui.locator('.inspect').click()
  await ui.getByRole('button', { name: 'Tools' }).click()
  const glyphs = ui.locator('.face .generated')
  await expect(glyphs).toHaveCount(2)
  const painted = await glyphs.evaluateAll((nodes) =>
    nodes.map((node) => getComputedStyle(node, '::before').content)
  )
  expect(painted).toEqual(['"⋮"', '"★"'])
  await expect(glyphs.first()).toHaveCSS('font-feature-settings', '"liga"')
  await expect(glyphs.last()).toHaveCSS('color', 'rgb(255, 99, 71)')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Tools' })).toBeVisible()
})

test('a nested selector keeps its entire surface and a short label gets room', async ({ page }) => {
  await page.setContent(`<main style="margin:50px;width:360px;padding:20px;background:#24324a;color:white" data-explain="Group">
    <div data-explain="Print identifier" style="margin-bottom:25px">A123</div>
    <span data-explain="Choose a size" aria-label="Format"><button style="height:44px;width:100%">Print sizes</button></span>
  </main>`)
  await loadShowTell(page)
  await page.evaluate('ST.showTell()')
  const ui = page.locator('[data-show-tell-ui]')
  await ui.locator('.launcher').click()
  await ui.locator('.inspect').click()
  const label = ui.getByRole('button', { name: 'A123', exact: true })
  const rim = (await label.locator('.rim').boundingBox())!
  const text = await page.locator('main div').evaluate((el) => {
    const r = document.createRange()
    r.selectNodeContents(el)
    return r.getBoundingClientRect().toJSON()
  })
  expect(rim.x).toBeLessThan(text.x)
  expect(rim.width).toBeGreaterThan(text.width)
  expect(rim.width).toBeLessThan(text.width + 20)
  const area = (await page.locator('main button').boundingBox())!
  expect(await ui.getByRole('button', { name: 'Format' }).boundingBox()).toEqual(area)
  await page.mouse.move(area.x + 25, area.y - 10)
  await page.mouse.click(area.x + 25, area.y + 2)
  await expect(ui.locator('.tip')).toContainText('Choose a size')
  await expect(ui.locator('.face')).toContainText('Print sizes')
})

test('inquiry follows the visible rows under a sticky footer and inside a scroller', async ({ page }) => {
  await page.setContent(`<style>
    body{margin:0}
    main {height:120px;overflow:auto}
    main button,footer{display:block;height:40px;width:160px}
    footer{position:sticky;bottom:0;background:white}
  </style>
  <main>
    <button data-explain="First">One</button><button data-explain="Second">Two</button>
    <button data-explain="Third">Three</button><button data-explain="Fourth">Four</button>
    <footer>Navigation</footer>
  </main>
  <button style="opacity:0" data-explain="Invisible">Five</button>`)
  await loadShowTell(page)
  await page.evaluate('ST.showTell()')
  const ui = page.locator('[data-show-tell-ui]')
  await ui.locator('.launcher').click()
  await ui.locator('.inspect').click()
  const names = () =>
    ui.locator('.mark').evaluateAll((nodes) => nodes.map((n) => n.getAttribute('aria-label')))
  await expect.poll(names).toEqual(['One', 'Two'])
  await page.mouse.move(40, 55)
  await page.mouse.wheel(0, 80)
  await expect.poll(names).toEqual(['Three', 'Four'])
  await page.locator('footer').evaluate((el) => (el.style.display = 'none'))
  await expect.poll(names).toEqual(['Two', 'Three', 'Four'])
  await page.mouse.wheel(0, -80)
  await expect.poll(names).toEqual(['One', 'Two', 'Three'])
})

test('a late tooltip cannot cover a lifted action or steal its click', async ({ page }) => {
  await page.setContent(`<button data-show-tell="open" data-explain="Open the picker" data-question="Choose a print?">Choose</button>
    <aside popover="manual" style="inset:10px auto auto 10px">Picker</aside>`)
  await loadShowTell(page)
  await page.evaluate(`
    const trigger=document.querySelector('button')
    const tooltip=document.querySelector('aside')
    trigger.onpointerenter=()=>setTimeout(()=>tooltip.showPopover(),120)
    trigger.onclick=()=>{tooltip.hidePopover();trigger.textContent='Opened'}
    ST.showTell()
  `)
  const ui = page.locator('[data-show-tell-ui]')
  await ui.locator('.launcher').click()
  await ui.locator('.question').click()
  const button = page.getByRole('button', { name: 'Choose', exact: true })
  await button.hover()
  await expect(page.locator('aside')).toBeVisible()
  await page.waitForTimeout(500)
  const rect = (await button.boundingBox())!
  await page.mouse.click(rect.x + rect.width / 2, rect.y + rect.height / 2)
  await expect(page.getByRole('button', { name: 'Opened' })).toBeVisible({ timeout: 1200 })
  await expect(ui.locator('.tip')).toHaveCount(0)
})

test('a live choice only advances to an enabled action and permits revision before the click', async ({
  page
}) => {
  await page.setContent(`
    <section data-show-tell="options"><input aria-label="Search"><label><input type="checkbox">Include cover</label></section>
    <button data-show-tell="save" disabled>Save</button>
    <input data-show-tell="finish" aria-label="Finish">
  `)
  await loadShowTell(page)
  await page.evaluate(`
    document.querySelector('section').onchange=e=>document.querySelector('button').disabled=!e.target.checked
    window.saved=0
    document.querySelector('button').onclick=()=>saved++
    ST.showTell({tutorials:[{id:'choose',question:'Create an album',steps:[
      {target:'options'}, {target:'save',advance:'click'}, {target:'finish'}
    ]}]}).start('choose')
  `)
  const ui = page.locator('[data-show-tell-ui]')
  const next = ui.getByRole('button', { name: 'Next' })
  const back = ui.getByRole('button', { name: '← Back', exact: true })
  const checkbox = page.getByRole('checkbox')
  await expect(next).toBeDisabled({ timeout: 1500 })
  await checkbox.check()
  await expect(next).toBeEnabled()
  await next.click()
  await back.click()
  await expect(checkbox).toBeChecked()
  await checkbox.uncheck()
  await expect(next).toBeDisabled()
  await checkbox.check()
  await next.click()
  expect(await page.evaluate('saved')).toBe(0)
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(ui.getByRole('button', { name: 'Done' })).toBeVisible()
  await expect(back).toHaveCount(0)
  expect(await page.evaluate('saved')).toBe(1)
})

test('a dialog keeps the form usable from a slow hover to the downloaded file', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.setContent(`
    <style>
      section { position:fixed; width:min(696px,94vw); height:56vh; inset:26vh 0 auto; margin:auto }
      fieldset { position:fixed; top:20vh; right:25vw; border:none; padding:0 }
      label { position:absolute; bottom:0; left:0 }
    </style>
    <button data-show-tell="open">Prints</button>
    <aside popover="manual" style="inset:10px auto auto 10px">Choose prints</aside>
    <div role="dialog" hidden>
      <section data-show-tell="options" aria-busy="true" aria-label="Choose prints" data-explain="Search by title and choose the photographs to include in your album.">
        <input disabled><input aria-label="Search"><label><input type="checkbox">Include cover</label>
      </section>
      <fieldset disabled><button data-show-tell="save">Save</button></fieldset>
    </div>
  `)
  await loadShowTell(page)
  await page.evaluate(`
    const dialog=document.querySelector('[role=dialog]')
    const tooltip=document.querySelector('aside')
    const open=document.querySelector('button')
    const save=document.querySelector('fieldset button')
    open.onpointerenter=()=>setTimeout(()=>tooltip.showPopover(),120)
    open.onclick=()=>{tooltip.hidePopover(); dialog.hidden=false}
    document.querySelector('[type=checkbox]').onchange=e=>save.parentElement.disabled=!e.target.checked
    save.onclick=()=>{
      save.disabled=true
      const file=document.createElement('a')
      file.href=URL.createObjectURL(new Blob([document.querySelector('[aria-label=Search]').value]))
      file.download='album.txt'
      file.click()
      dialog.remove()
    }
    ST.showTell({tutorials:[{id:'album',question:'Create an album',steps:[
      {target:'open', advance:'click'}, {target:'options'}, {target:'save',advance:'click'}
    ]}]})
  `)
  const ui = page.locator('[data-show-tell-ui]')
  const search = page.getByLabel('Search')
  const next = ui.getByRole('button', { name: 'Next' })
  const downloads: string[] = []
  page.on('download', (file) => downloads.push(file.suggestedFilename()))
  await ui.locator('.launcher').click()
  await ui.locator('.question').click()
  const open = page.getByRole('button', { name: 'Prints', exact: true })
  await open.hover()
  await expect(page.locator('aside')).toBeVisible()
  await open.click({ timeout: 2500 })
  await expect(search).toBeVisible()
  await page.waitForTimeout(240)
  await expect(ui.locator('.anchor')).toHaveCount(0)
  await page.locator('[data-show-tell=options]').evaluate((group) => group.setAttribute('aria-busy', 'false'))
  await expect(search).toBeFocused()
  await page.keyboard.type('Dawn')
  await page.keyboard.press('Tab')
  const cover = page.getByRole('checkbox')
  await expect(cover).toBeFocused()
  await expect(next).toBeDisabled()
  const group = page.locator('[data-show-tell=options]')
  async function tipPosition() {
    return (await ui.locator('.tip').boundingBox())!.x > 640
  }
  const initial = await tipPosition()
  for (const offset of [0.25, -0.25]) {
    await group.evaluate((el, x) => (el.style.translate = x + 'px'), offset)
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    )
    expect(await tipPosition()).toBe(initial)
  }
  for (const [width, height] of [
    [1280, 720],
    [667, 375],
    [375, 667]
  ]) {
    await page.setViewportSize({ width, height })
    await expect
      .poll(() =>
        ui.locator('.tip').evaluate((tip) => {
          const a = tip.getBoundingClientRect()
          const b = document.querySelector('section')!.getBoundingClientRect()
          return (
            tip.scrollHeight <= tip.clientHeight &&
            (a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom)
          )
        })
      )
      .toBe(true)
  }
  await cover.check()
  await next.click()
  await ui.getByRole('button', { name: '← Back', exact: true }).click()
  await expect(search).toBeFocused()
  await expect(search).toHaveValue('Dawn')
  await expect(cover).toBeChecked()
  await next.click()
  const save = page.getByRole('button', { name: 'Save', exact: true })
  await save.evaluate((button) => button.setAttribute('aria-disabled', 'true'))
  await expect(next).toBeDisabled()
  await save.evaluate((button) => button.removeAttribute('aria-disabled'))
  await next.click()
  expect(downloads).toEqual([])
  const file = page.waitForEvent('download')
  await save.click()
  expect(readFileSync(await (await file).path(), 'utf8')).toEqual('Dawn')
  await expect(ui.locator('.tip')).toHaveCount(0)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(downloads).toEqual(['album.txt'])
})

test('help opened on an expanded picker stays readable and dismissible', async ({ page }) => {
  await page.setContent(`
    <input role="combobox" aria-expanded="true" data-show-tell="format" data-explain="Pick a format">
  `)
  await loadShowTell(page)
  await page.evaluate(`
    ST.showTell({tutorials:[{id:'format',question:'Format?',steps:[{target:'format'}]}]}).start('format')
  `)
  const ui = page.locator('[data-show-tell-ui]')
  await expect(ui.locator('.tip')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(ui.locator('.launcher')).toBeVisible()
  await expect(page.getByRole('combobox')).toHaveAttribute('aria-expanded', 'true')
})

test('a popup field waits for the user and Escape dismisses its picker first', async ({ page }) => {
  await page.setContent(`
    <div data-show-tell="when" data-explain="Choose a date">
      <input aria-label="When" role="combobox" aria-haspopup="dialog" aria-expanded="false">
    </div>
    <aside hidden>Choose day</aside>
  `)
  await loadShowTell(page)
  await page.evaluate(`
    const field=document.querySelector('input')
    const popup=document.querySelector('aside')
    field.onfocus=()=>{popup.hidden=false;field.setAttribute('aria-expanded','true')}
    field.onkeydown=e=>{
      if(e.key==='Escape'){popup.hidden=true;field.setAttribute('aria-expanded','false')}
    }
    ST.showTell({tutorials:[{id:'dates',question:'Choose a date?',steps:[{target:'when'}]}]}).start('dates')
  `)
  const ui = page.locator('[data-show-tell-ui]')
  const field = page.getByRole('combobox')
  await expect(field).toHaveAttribute('aria-expanded', 'false', { timeout: 1000 })
  await expect(ui.locator('.tip')).toBeVisible()
  await field.click()
  await expect(page.locator('aside')).toBeVisible()
  await expect(ui.locator('.tip')).toBeHidden()
  await page.keyboard.press('Escape')
  await expect(page.locator('aside')).toBeHidden()
  await expect(ui.locator('.tip')).toBeVisible()
  await ui.getByText('Done').click()
  await expect(ui.locator('.launcher')).toBeVisible()
})

test('after a disclosure, optional fields may appear as the section opens', async ({ page }) => {
  await page.setContent(`
    <button data-show-tell="more" aria-expanded="false">Details</button>
    <section hidden><input data-show-tell="title" aria-label="Title"></section>
  `)
  await loadShowTell(page)
  await page.evaluate(`
    const button=document.querySelector('button')
    button.onclick=()=>{
      button.setAttribute('aria-expanded','true')
      setTimeout(()=>document.querySelector('section').hidden=false,200)
    }
    ST.showTell({tutorials:[{id:'details',question:'Edit details?',steps:[
      {target:'more',advance:'click'},{target:'title',ifAvailable:true},{target:'notes',ifAvailable:true}
    ]}]}).start('details')
  `)
  await page.getByRole('button', { name: 'Details', exact: true }).click()
  await expect(page.getByRole('textbox')).toBeFocused({ timeout: 1800 })
  const ui = page.locator('[data-show-tell-ui]')
  await ui.getByText('Done').click()
  await expect(ui.locator('.launcher')).toBeVisible()
})

test('opening help preserves contextual tools that dismiss on an outside press', async ({ page }) => {
  await page.setContent(
    `<nav><button data-show-tell="wrap" data-explain="Wrap the selected text" data-question="Wrap a line?">Wrap</button></nav>`
  )
  await loadShowTell(page)
  await page.evaluate(`
    const toolbar=document.querySelector('nav')
    toolbar.onfocusout=e=>{if(!toolbar.contains(e.relatedTarget)) toolbar.hidden=true}
    document.addEventListener('pointerdown',e=>{ if(!toolbar.contains(e.target)) toolbar.hidden=true })
    ST.showTell({tutorials:[{id:'wrap',question:'Wrap a line?',steps:[{target:'wrap'}]}]})
  `)
  const ui = page.locator('[data-show-tell-ui]')
  await ui.locator('.launcher').click()
  await expect(ui.getByText('Wrap a line?')).toBeVisible({ timeout: 1300 })
  await ui.getByText('Wrap a line?').click()
  await expect(ui.locator('.tip')).toContainText('Wrap the selected text')
  await expect(page.getByRole('button', { name: 'Wrap', exact: true })).toBeFocused()
  await ui.locator('.tip .primary').click({ delay: 90 })
  await expect(ui.locator('.launcher')).toBeVisible({ timeout: 1000 })
  await expect(ui.locator('.notice')).toHaveCount(0)
})

test('an idle guide leaves the page status alone and announces instructions during a tour', async ({
  page
}) => {
  await page.setContent(
    '<output>Saved</output><button data-show-tell="save" data-explain="Save your edits" data-question="How do I save?">Save</button>'
  )
  await loadShowTell(page)
  await page.evaluate('ST.showTell()')
  const status = page.getByRole('status')
  await expect(status).toHaveCount(1, { timeout: 1000 })
  const ui = page.locator('[data-show-tell-ui]')
  await ui.locator('.launcher').click()
  await ui.locator('.question').click()
  await expect(ui.locator('[aria-live=polite]')).toHaveText('Save your edits')
  await page.keyboard.press('Escape')
  await expect(status).toHaveText('Saved')
  await expect(ui.locator('[aria-live=polite]')).toBeEmpty()
})
