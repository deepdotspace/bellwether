/**
 * Two signed-in users. Needs two test accounts:
 *   npx deepspace test accounts list
 */
import { test, expect, loadAllTestAccounts } from 'deepspace/testing'
import { callIntegration } from './helpers/api'
import { captureConsoleErrors } from './helpers/errors'

const usable = loadAllTestAccounts().length
test.skip(usable < 2, `Needs 2 usable test accounts, found ${usable}.`)

test('two users stay signed in as themselves and cannot call unlisted integrations', async ({ users }) => {
  const both = await users(2)
  const errors = both.map((u) => captureConsoleErrors(u.page))
  await Promise.all(both.map((u) => u.page.goto('/home')))
  for (const u of both) await expect(u.page.getByTestId('nav-user-name')).toBeVisible({ timeout: 15_000 })
  const names = await Promise.all(both.map((u) => u.page.getByTestId('nav-user-name').innerText()))
  expect(names[0]).not.toBe(names[1])
  expect(errors).toEqual([[], []])

  for (const u of both) {
    const res = await callIntegration(u.page, 'openai/chat-completion')
    expect(res.status).toBe(404)
    expect(res.body).toContain('not enabled for this app')
  }
})

test('email settings are saved per user', async ({ users }) => {
  const both = await users(2)
  const save = (i: number) => both[i].page.getByRole('button', { name: 'Save preferences' })
  const toggle = (i: number) => both[i].page.getByRole('switch', { name: 'Enable the Edition email' })
  await Promise.all(both.map((u) => u.page.goto('/email')))
  for (const i of [0, 1]) await expect(save(i)).toBeEnabled({ timeout: 15_000 })

  if ((await toggle(0).getAttribute('aria-checked')) !== 'true') await toggle(0).click()
  await both[0].page.getByLabel('Deliver to').fill('someone@example.com')
  await save(0).click()
  await expect(both[0].page.getByText('Email on', { exact: true }).first()).toBeVisible()

  await both[0].page.reload()
  await expect(toggle(0)).toHaveAttribute('aria-checked', 'true', { timeout: 15_000 })
  await expect(both[0].page.getByLabel('Deliver to')).toHaveValue('someone@example.com')
  await both[1].page.reload()
  await expect(save(1)).toBeEnabled({ timeout: 15_000 })
  await expect(toggle(1)).toHaveAttribute('aria-checked', 'false')

  await toggle(0).click()
  await save(0).click()
  await expect(both[0].page.getByText('Email off', { exact: true }).first()).toBeVisible()
})

test('API status page renders loading success and error states', async ({ users }) => {
  const [user] = await users(1)
  let shouldFail = false
  let requestCount = 0

  await user.page.route('**/api/integrations', async (route) => {
    requestCount += 1
    if (shouldFail) {
      await route.fulfill({
        status: 502,
        contentType: 'application/json',
        body: JSON.stringify({ success: false, error: 'Catalog unavailable' }),
      })
      return
    }

    await new Promise((resolve) => setTimeout(resolve, 100))
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, data: { integrations: { openai: {}, wikipedia: {} } } }),
    })
  })

  await user.page.goto('/api-status')
  await expect(user.page.getByText('Loading integration catalog...')).toBeVisible()
  await expect(user.page.getByText('Integration catalog ready')).toBeVisible()
  await expect(user.page.getByText('2 integrations available.')).toBeVisible()

  shouldFail = true
  await user.page.getByRole('button', { name: 'Refresh' }).click()
  await expect(user.page.getByText('Catalog unavailable')).toBeVisible()
  await expect(user.page.getByText('Showing the last loaded catalog')).toBeVisible()
  await expect(user.page.getByText('Integration catalog ready')).toBeVisible()

  const urlAfterFailure = user.page.url()
  const requestsAfterFailure = requestCount
  await user.page.getByRole('button', { name: 'Refresh' }).click()
  await expect.poll(() => requestCount).toBeGreaterThan(requestsAfterFailure)
  expect(user.page.url()).toBe(urlAfterFailure)
})

test('API status page shows local retry after first-load API failure', async ({ users }) => {
  const [user] = await users(1)
  let requestCount = 0

  await user.page.route('**/api/integrations', async (route) => {
    requestCount += 1
    await route.fulfill({
      status: 502,
      contentType: 'application/json',
      body: JSON.stringify({ success: false, error: 'Catalog unavailable' }),
    })
  })

  await user.page.goto('/api-status')
  await expect(user.page.getByText('Loading integration catalog...')).toBeVisible()
  await expect(user.page.getByText('Could not load API data')).toBeVisible()
  await expect(user.page.getByText('Retried 1 time automatically.')).toBeVisible()

  const retryButton = user.page.getByRole('button', { name: 'Retry' })
  await expect(retryButton).toBeVisible()

  const urlAfterFailure = user.page.url()
  const requestsAfterFailure = requestCount
  await retryButton.click()
  await expect.poll(() => requestCount).toBeGreaterThan(requestsAfterFailure)
  expect(user.page.url()).toBe(urlAfterFailure)
})
