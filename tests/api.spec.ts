import { test, expect } from '@playwright/test'

test.describe('API tests (signed out)', () => {
  test('auth proxy forwards to auth worker', async ({ request }) => {
    expect((await request.get('/api/auth/ok')).ok()).toBeTruthy()
  })

  test('integrations that are not listed answer 404', async ({ request }) => {
    for (const path of ['openai/chat-completion', 'fal/run-model', 'google/gmail-send', 'not-a-real-integration/none']) {
      const res = await request.post(`/api/integrations/${path}`, { data: {} })
      expect(res.status(), path).toBe(404)
      expect((await res.json()).error, path).toContain('not enabled for this app')
    }
  })

  test('listed integrations need sign-in', async ({ request }) => {
    for (const path of ['polymarket/markets', 'newsapi/search-everything', 'anthropic/chat-completion', 'email/send']) {
      const res = await request.post(`/api/integrations/${path}`, { data: {} })
      expect(res.status(), path).toBe(401)
    }
  })

  test('an encoded path cannot reach another API route', async ({ request }) => {
    const res = await request.post('/api/integrations/polymarket/..%2F..%2Fusers%2Fme', { data: {} })
    expect(res.status()).toBe(404)
  })

  test('actions and debug routes need sign-in', async ({ request }) => {
    expect((await request.post('/api/actions/constructor', { data: {} })).status()).toBe(401)
    expect((await request.get('/api/debug/state')).status()).toBe(401)
  })

  // These spend the owner's integration credits.
  test('brief, results and analysis actions need sign-in', async ({ request }) => {
    for (const name of ['buildBrief', 'resolveCalls', 'analyzeMarket']) {
      expect((await request.post(`/api/actions/${name}`, { data: {} })).status(), name).toBe(401)
    }
  })

  test('missing API routes and files are 404, client routes load the app', async ({ request }) => {
    const api = await request.post('/api/nope', { data: {} })
    expect(api.status()).toBe(404)
    expect(await api.json()).toEqual({ error: 'not_found' })
    expect((await request.get('/assets/missing-abc123.js')).status()).toBe(404)
    const page = await request.get('/edition')
    expect(page.status()).toBe(200)
    expect(await page.text()).toContain('<div id="root">')
  })
})
