import { expect, test } from '@playwright/test'
import { build } from 'vite'

test.beforeEach(async ({ page }) => {
  const dist = await build({
    configFile: false,
    logLevel: 'error',
    build: { write: false, lib: { entry: 'packages/core/src/index.ts', name: 'ST', formats: ['iife'] } }
  })
  const result = Array.isArray(dist) ? dist[0] : dist
  if (!('output' in result)) throw new Error('Expected an in-memory library build')
  await page.setContent(
    '<main><button data-show-tell="first">First</button><input hidden data-show-tell="last"></main>'
  )
  await page.addScriptTag({ content: result.output[0].code })
  await page.evaluate(`
    window.start = steps => {
      window.help = ST.createShowTell({
        tutorials: [{ id: 'edit', question: 'Edit?', steps }],
        theme: api => view => {
          api.host.textContent = view.kind
          if (view.kind !== 'focus') return
          api.host.textContent = [view.question, view.control.id, view.index + 1, view.total].join(' ')
          api.host.title = view.control.label
          if (view.canGoBack) {
            const back = document.createElement('button')
            back.textContent = 'Back'
            back.onclick = api.previous
            api.host.append(back)
          }
          if (view.advance !== 'next') return
          const button = document.createElement('button')
          button.textContent = view.index + 1 === view.total ? 'Done' : 'Next'
          button.onclick = api.next
          api.host.append(button)
        }
      })
      help.start('edit')
    }
  `)
})

test('manual progress omits missing controls and checks availability again on restart', async ({ page }) => {
  await page.evaluate(`
    start([
      { target: 'missing', ifAvailable: true },
      { target: 'first' },
      { target: 'last', ifAvailable: true },
      { target: 'absent', ifAvailable: true }
    ])
  `)
  const ui = page.locator('[data-show-tell-ui]')
  await expect(ui).toContainText('Edit? first 1 1')
  await ui.getByText('Done').click()
  await expect(ui).toHaveText('closed')
  await page.evaluate("document.querySelector('input').hidden = false; help.start('edit')")
  await expect(ui).toContainText('Edit? first 1 2')
  await ui.getByText('Next').click()
  await expect(ui).toContainText('Edit? last 2 2')
  await ui.getByText('Done').click()
  await expect(ui).toHaveText('closed')
})

test('actions and preparation defer later targets and callbacks until their turn', async ({ page }) => {
  await page.evaluate(`
    const input = document.querySelector('input')
    document.querySelector('button').onclick = () => requestAnimationFrame(() => input.hidden = false)
    window.calls = []
    start([
      { target: 'first', advance: 'click' },
      { target: () => { calls.push('input'); return input }, advance: 'change', ifAvailable: true },
      { target: 'first', skip: () => { calls.push('skip'); return true } },
      { target: 'first' },
      {
        target: () => { calls.push('prepared'); return input },
        ifAvailable: true,
        prepare: signal => new Promise(resolve => {
          calls.push('prepare')
          signal.onabort = () => calls.push('abort')
          window.finish = resolve
        })
      }
    ])
  `)
  const ui = page.locator('[data-show-tell-ui]')
  await expect(ui).toContainText('Edit? first 1 5')
  expect(await page.evaluate('calls')).toEqual([])
  await page.locator('main button').click()
  await expect(ui).toContainText('Edit? last 2 5')
  expect(await page.evaluate('calls')).toEqual(['input'])
  await page.locator('input').fill('test')
  await page.locator('input').blur()
  await expect(ui).toContainText('Edit? first 3 4')
  expect(await page.evaluate('calls')).toEqual(['input', 'skip'])
  await ui.getByText('Next').click()
  await expect(ui).toHaveText('waiting')
  await page.evaluate('help.close(); finish()')
  await expect(ui).toHaveText('closed')
  expect(await page.evaluate('calls')).toEqual(['input', 'skip', 'prepare', 'abort'])
})

test('optional fields follow a switch without replaying callbacks', async ({ page }) => {
  await page.evaluate(`
    const input = document.querySelector('input')
    document.querySelector('button').onclick = () => input.hidden = !input.hidden
    window.calls = []
    start([
      { target: 'first', prepare: () => { calls.push('prepare') } },
      { target: 'last', ifAvailable: true },
      { target: () => { calls.push('lookup'); return null }, ifAvailable: true }
    ])
  `)
  const ui = page.locator('[data-show-tell-ui]')
  const toggle = page.locator('main button')
  await expect(ui).toContainText('Done')
  await toggle.click()
  await expect(ui).toContainText('Edit? first 1 2')
  await toggle.click()
  await expect(ui).toContainText('Done')
  await toggle.click()
  await expect(ui).toContainText('Next')
  expect(await page.evaluate('calls')).toEqual(['prepare', 'lookup'])
  await ui.getByText('Next').click()
  await expect(ui).toContainText('Edit? last 2 2')
  await ui.getByText('Done').click()
  await expect(ui).toHaveText('closed')
})

test('manual steps defer skip and check actionability after preparation', async ({ page }) => {
  await page.evaluate(`
    const input = document.querySelector('input')
    window.calls = []
    start([
      { target: 'first' },
      { target: 'first', skip: () => { calls.push('skip'); return true } },
      {
        target: 'last', ifAvailable: true, advance: 'change',
        prepare: async () => {
          calls.push('prepare')
          input.hidden = false
          input.disabled = true
        }
      },
      { target: 'last', ifAvailable: true }
    ])
  `)
  const ui = page.locator('[data-show-tell-ui]')
  await expect(ui).toContainText('Edit? first 1 4')
  expect(await page.evaluate('calls')).toEqual([])
  await ui.getByText('Next').click()
  await expect(ui).toContainText('Edit? last 2 2')
  await expect(ui).toContainText('Done')
  expect(await page.evaluate('calls')).toEqual(['skip', 'prepare'])
})

test('a required target can mount late and be replaced before its activation closes the dialog', async ({
  page
}) => {
  await page.evaluate(`
    window.calls = []
    start([{ target: 'last' }, { target: () => { calls.push('lookup'); return null }, ifAvailable: true }])
  `)
  const ui = page.locator('[data-show-tell-ui]')
  await expect(ui).toHaveText('waiting')
  await page.locator('main').evaluate((el) => el.setAttribute('title', 'new title'))
  expect(await page.evaluate('calls')).toEqual([])
  await page.locator('input').evaluate((el) => el.removeAttribute('hidden'))
  await expect(ui).toContainText('Edit? last 1 1')
  await page.locator('input').evaluate((el) => el.remove())
  await expect(ui).toHaveText('waiting')
  await page.locator('main').evaluate((el) => {
    el.innerHTML = '<input data-show-tell="last">'
    el.onchange = () => el.setAttribute('hidden', '')
  })
  await expect(ui).toContainText('Edit? last 1 1')
  await page.locator('input').fill('Save')
  await page.locator('input').blur()
  await expect(ui).toHaveText('closed')
})

test('activating a final manual target can replace or remove it', async ({ page }) => {
  await page.evaluate(`
    const button = document.querySelector('button')
    button.onclick = () => {
      button.remove()
      requestAnimationFrame(() => {
        const replacement = button.cloneNode()
        replacement.textContent = 'Save'
        replacement.onclick = () => replacement.remove()
        document.querySelector('main').append(replacement)
      })
    }
    window.prepares = 0
    start([{ target: 'first', advance: 'next', prepare: () => { prepares++ } }])
  `)
  const ui = page.locator('[data-show-tell-ui]')
  await page.getByText('First', { exact: true }).click()
  await expect(ui).toHaveAttribute('title', 'Save')
  expect(await page.evaluate('prepares')).toBe(1)
  await expect(ui).toContainText('Done')
  await page.getByText('Save').click()
  await expect(ui).toHaveText('closed')
})

test('back preserves skipped positions without repeating work or revisiting a removed control', async ({
  page
}) => {
  await page.evaluate(`
    document.querySelector('input').hidden = false
    document.querySelector('main').insertAdjacentHTML('beforeend', '<button data-show-tell="middle">Middle</button>')
    window.calls = []
    start([
      { target: 'first', prepare: () => { calls.push('prepare') } },
      { target: 'missing', ifAvailable: true },
      { target: 'first', skip: () => { calls.push('skip'); return true } },
      { target: 'middle' },
      { target: 'last', skip: () => { calls.push('show'); return false } }
    ])
  `)
  const ui = page.locator('[data-show-tell-ui]')
  const back = ui.getByText('Back')
  await ui.getByText('Next').click()
  await expect(ui).toContainText('Edit? middle 2 3')
  await ui.getByText('Next').click()
  await expect(ui).toContainText('Edit? last 3 3')
  await page.locator('[data-show-tell="middle"]').evaluate((el) => el.remove())
  await back.click()
  await expect(ui).toContainText('Edit? first 1 2')
  await expect(back).toHaveCount(0)
  await ui.getByText('Next').click()
  await expect(ui).toContainText('Edit? last 2 2')
  expect(await page.evaluate('calls')).toEqual(['prepare', 'skip', 'show'])
  await expect(back).toBeVisible()
  await page.locator('main button').evaluate((el) => el.remove())
  await expect(back).toHaveCount(0)
  await expect(ui).toContainText('Done')
})

test('back never crosses an action, preparation or restart', async ({ page }) => {
  await page.evaluate(`
    document.querySelector('input').hidden = false
    start([
      { target: 'first' },
      { target: 'last', advance: 'change' },
      { target: 'first' },
      { target: 'last', prepare: () => {} },
      { target: 'first' }
    ])
  `)
  const ui = page.locator('[data-show-tell-ui]')
  const back = ui.getByText('Back')
  await ui.getByText('Next').click()
  await expect(ui).toContainText('Edit? last 2 5')
  await expect(back).toHaveCount(0)
  await page.locator('input').fill('test')
  await page.locator('input').blur()
  await expect(ui).toContainText('Edit? first 3 5')
  await expect(back).toHaveCount(0)
  await ui.getByText('Next').click()
  await expect(ui).toContainText('Edit? last 4 5')
  await expect(back).toHaveCount(0)
  await ui.getByText('Next').click()
  await expect(back).toBeVisible()
  await page.evaluate("help.start('edit')")
  await expect(ui).toContainText('Edit? first 1 5')
  await expect(back).toHaveCount(0)
})
