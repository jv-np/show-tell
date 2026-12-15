import { test, expect, type Page } from '@playwright/test'

const ui = (page: Page) => page.locator('[data-show-tell-ui]')
const target = (page: Page, id: string) => page.locator(`[data-show-tell="${id}"]`)
async function launch(page: Page, name: string) {
  await page.goto('/' + name + '/')
  await expect(ui(page)).toHaveCount(1)
  await expect(ui(page).locator('.menu')).toBeHidden()
  await ui(page).getByRole('button', { name: 'Help' }).click()
}
async function release(page: Page) {
  await ui(page).getByText("What's new").click()
  await ui(page).getByText('Show me how').click()
}

for (const width of [375, 1280]) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 800 }, reducedMotion: width === 375 ? 'reduce' : 'no-preference' })
    test('Angular inquiry, one-step action and release across screens', async ({ page }) => {
      await launch(page, 'angular')
      const favorite = target(page, 'favorite')
      await ui(page).locator('.inspect').click()
      await ui(page).getByRole('button', { name: 'Favorite' }).click()
      await expect(ui(page).locator('.tip')).toContainText('Press the heart')
      await expect(favorite).toHaveAttribute('aria-pressed', 'false')
      await page.keyboard.press('Escape')
      await ui(page).locator('.launcher').click()
      await ui(page).getByText('How do I save a favorite?').click()
      await expect(favorite).toBeFocused()
      await favorite.click()
      await expect(favorite).toHaveAttribute('aria-pressed', 'true')
      await expect(ui(page).locator('.launcher')).toBeVisible()
      await target(page, 'library').click()
      await ui(page).locator('.launcher').click()
      await expect(ui(page).locator('.menu')).not.toContainText('favorite')
      await release(page)
      await expect(target(page, 'album')).toBeFocused()
      await target(page, 'album').click()
      await expect(ui(page).locator('.tip')).toContainText('Choose a print')
      await page.getByRole('button', { name: 'Cape Ember' }).click()
      await ui(page).getByRole('button', { name: 'Next', exact: true }).click()
      await expect(target(page, 'cover')).toBeFocused()
      await target(page, 'cover').click()
      await expect(target(page, 'cover')).toHaveText('Album cover')
      await expect(page.locator('[popover]')).toHaveCount(0)
      await page.reload()
      await expect(ui(page).locator('.launcher')).not.toHaveClass(/unread/)
      await page.getByRole('button', { name: 'Cape Ember' }).click()
      await expect(target(page, 'cover')).toHaveText('Album cover')
    })
    test('React inquiry, mounted targets and playback', async ({ page }) => {
      await launch(page, 'react')
      await ui(page).locator('.inspect').click()
      await ui(page).getByRole('button', { name: 'Mute' }).click()
      await expect(target(page, 'mute')).toHaveAttribute('aria-pressed', 'false')
      await page.keyboard.press('Escape')
      await ui(page).locator('.launcher').click()
      await release(page)
      for (const id of ['patterns', 'breakbeat']) {
        await expect(target(page, id)).toBeFocused()
        await target(page, id).click()
      }
      await expect(target(page, 'transport')).toBeFocused()
      await ui(page).getByText('Done').click()
      await expect(target(page, 'patterns')).toContainText('Breakbeat')
      for (const action of ['play my beat', 'stop the loop']) {
        await ui(page).locator('.launcher').click()
        await ui(page)
          .getByText('How do I ' + action + '?')
          .click()
        await expect(target(page, 'transport')).toBeFocused()
        await page.keyboard.press('Enter')
        await expect(target(page, 'transport')).toHaveAttribute(
          'aria-pressed',
          String(action.startsWith('play'))
        )
      }
    })
    test('SolidJS edits a real select, persists, skips open step', async ({ page }) => {
      await launch(page, 'solid')
      await release(page)
      await expect(target(page, 'schedule')).toBeFocused()
      await target(page, 'schedule').click()
      await expect(target(page, 'interval')).toBeFocused()
      await target(page, 'interval').selectOption('11')
      await ui(page).getByRole('button', { name: 'Next', exact: true }).click()
      await expect(target(page, 'save')).toBeFocused()
      await target(page, 'save').click()
      await expect(ui(page).locator('.launcher')).toBeVisible()
      await page.reload()
      await target(page, 'schedule').click()
      await ui(page).locator('.launcher').click()
      await ui(page).getByText('How do I change the watering interval?').click()
      await expect(target(page, 'interval')).toBeFocused()
      await expect(target(page, 'interval')).toHaveValue('11')
      await expect(ui(page).locator('.tip')).toContainText('Step 1 of 2')
      await page.keyboard.press('Escape')
      await expect(page.locator('[popover]')).toHaveCount(0)
    })
  })
}

test('every theme loads on demand, lifts and releases the same Angular control', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 })
  await page.goto('/angular/')
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  const themes = await page.locator('select option').allTextContents()
  expect(themes).toHaveLength(13)
  for (const [i, name] of themes.entries()) {
    const old = await ui(page).elementHandle()
    await page.locator('select').selectOption({ label: name })
    if (i) await page.waitForFunction((el) => !el?.isConnected, old)
    await ui(page).locator('.launcher').click()
    await ui(page).getByText('How do I save a favorite?').click()
    await expect(target(page, 'favorite')).toBeFocused()
    if (i) await expect(ui(page).locator('.art')).toHaveCount(1)
    await page.waitForTimeout(120)
    await page.keyboard.press('Escape')
    await expect(page.locator('[popover],[data-show-tell-lift]')).toHaveCount(0)
    await expect(target(page, 'favorite')).toHaveAttribute('aria-pressed', 'false')
    await expect(ui(page).locator('.stage')).toHaveCount(0)
  }
  expect(errors).toEqual([])
})

test('dismissing inquiry returns the heart icon without activating it', async ({ page }) => {
  await launch(page, 'angular')
  const heart = target(page, 'favorite')
  await ui(page).locator('.inspect').click()
  await ui(page).getByRole('button', { name: 'Favorite' }).click()
  const result = await page.evaluate(async () => {
    const root = document.querySelector('[data-show-tell-ui]')!.shadowRoot!
    await Promise.all(
      root
        .querySelector('.face')!
        .getAnimations()
        .map((a) => a.finished)
    )
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    const face = root.querySelector('.leaving .face')!
    return { label: face.textContent, icon: face.querySelector('svg path')?.getAttribute('d') }
  })
  expect(result).toEqual({ label: '', icon: await heart.locator('svg path').getAttribute('d') })
  await expect(heart).toHaveAttribute('aria-pressed', 'false')
  await expect(ui(page).locator('.leaving')).toHaveCount(0)
})

test('inquiry leaves native disclosure and focus events alone', async ({ page }) => {
  await launch(page, 'angular')
  await page.locator('folio-app').evaluate((root) => {
    const details = document.createElement('details')
    details.dataset.explain = 'Expand details.'
    details.setAttribute('aria-label', 'Print details')
    details.innerHTML = '<summary>Details</summary>More information'
    for (const event of ['beforetoggle', 'toggle', 'focusin', 'click']) {
      details.addEventListener(event, () => (details.dataset.activated = event))
    }
    root.prepend(details)
  })
  await ui(page).locator('.inspect').click()
  await ui(page).getByRole('button', { name: 'Print details' }).click()
  await expect(ui(page).locator('.tip')).toContainText('Expand details.')
  await page.keyboard.press('Escape')
  await expect(page.locator('details')).not.toHaveAttribute('open')
  expect(await page.locator('details').getAttribute('data-activated')).toBeNull()
})
