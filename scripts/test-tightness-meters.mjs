import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { createServer } from 'vite'

const vite = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null },
})
after(() => vite.close())

const cronSecret = 'test-cron-secret'
const roleKey = 'test-service-role'
const auth = { authorization: `Bearer ${cronSecret}` }

Object.assign(process.env, {
  CRON_SECRET: cronSecret,
  SUPABASE_URL: 'https://supabase.invalid',
  SUPABASE_SERVICE_ROLE_KEY: roleKey,
  STEAM_API_KEY: 'test-steam-key',
  DYLAN_STEAM_ID: '100',
  PHIL_STEAM_ID: '101',
})

async function invoke(handler, method = 'GET', headers = {}) {
  const responseHeaders = {}
  return handler({ method, headers }, {
    setHeader(name, value) {
      responseHeaders[name] = value
    },
    status(status) {
      return { json: body => ({ status, headers: responseHeaders, body }) }
    },
  })
}

for (const meter of ['phil', 'dylan']) {
  test(`${meter} meter handlers`, async t => {
    const { default: read } = await vite.ssrLoadModule(`/api/${meter}-tightness.ts`)
    const { default: presence } = await vite.ssrLoadModule(`/api/${meter}-tightness-presence.ts`)
    const { default: cron } = await vite.ssrLoadModule(`/api/${meter}-tightness-cron.ts`)
    const previous = new Date(Date.now() - 4 * 60_000).toISOString()
    const samples = []
    let seenAt = null
    let steamRequests = 0
    let sampleError = null

    t.mock.method(globalThis, 'fetch', async (input, init) => {
      const url = new URL(input)
      if (url.hostname === 'api.steampowered.com') {
        steamRequests++
        return Response.json({
          response: { players: [{ steamid: process.env[`${meter.toUpperCase()}_STEAM_ID`], personastate: 1 }] },
        })
      }
      assert.equal(url.hostname, 'supabase.invalid')
      assert.equal(init.headers.Authorization, `Bearer ${roleKey}`)
      assert.equal(init.headers.apikey, roleKey)
      if (url.pathname === `/rest/v1/${meter}_tightness_meta`) {
        if (init.method === 'POST') {
          const row = JSON.parse(init.body)
          assert.equal(row.key, 'last_page_seen_at')
          seenAt = row.value
          return Response.json([row])
        }
        return Response.json(seenAt ? [{ value: seenAt }] : [])
      }
      assert.equal(url.pathname, `/rest/v1/${meter}_tightness_samples`)
      if (init.method === 'POST') {
        assert.equal(init.headers.Prefer, 'return=minimal')
        if (sampleError) return new Response('private upstream response', { status: sampleError })
        samples.push(JSON.parse(init.body))
        return new Response(null, { status: 201 })
      }
      const filter = [...url.searchParams.keys()].find(key => key.startsWith('is_'))
      const rows = filter ? samples.filter(row => row[filter]) : [...samples]
      return Response.json(url.searchParams.has('limit') ? rows.slice(-1) : rows)
    })
    const logError = t.mock.method(console, 'error', () => {})

    assert.equal((await invoke(cron)).status, 401)
    const wrongMethod = await invoke(cron, 'POST', auth)
    assert.equal(wrongMethod.status, 405)
    assert.equal(wrongMethod.headers.Allow, 'GET')
    delete process.env.CRON_SECRET
    try {
      assert.equal((await invoke(cron, 'GET', auth)).status, 503)
    } finally {
      process.env.CRON_SECRET = cronSecret
    }
    delete process.env.SUPABASE_SERVICE_ROLE_KEY
    try {
      const missingDatabase = await invoke(cron, 'GET', auth)
      assert.equal(missingDatabase.status, 503)
      assert.match(missingDatabase.body.setup, /SUPABASE_SERVICE_ROLE_KEY/)
    } finally {
      process.env.SUPABASE_SERVICE_ROLE_KEY = roleKey
    }
    assert.equal(fetch.mock.callCount(), 0)

    const unattended = await invoke(cron, 'GET', auth)
    assert.equal(unattended.status, 200)
    assert.equal(unattended.headers['Cache-Control'], 'no-store')
    assert.equal(unattended.body.sample.tightness, 38)
    assert.equal(samples.length, 1)

    assert.equal((await invoke(presence, 'POST')).body.ok, true)
    const skipped = await invoke(cron, 'GET', auth)
    assert.equal(skipped.body.skipped, true)
    assert.equal(steamRequests, 1)

    samples[0].recorded_at = previous
    const recovered = await invoke(cron, 'GET', auth)
    assert.equal(recovered.status, 200)
    assert.equal(recovered.body.sample.projectedTightness, 38)
    assert.equal(samples.length, 2, 'a heartbeat with stale history cannot prevent sampling')

    const browser = await invoke(read)
    assert.equal(browser.status, 200)
    assert.equal(browser.body.source, 'steam')
    assert.equal(browser.body.current.online, true)
    assert.equal(browser.body.history[0].at, previous)
    assert.equal(browser.body.lastSeen.online, browser.body.now)
    assert.equal(browser.body.error, undefined, 'an empty HTTP 201 must count as a successful write')
    assert.equal(samples.length, 3, 'the public page refresh still stores a sample')

    seenAt = null
    sampleError = 403
    const failed = await invoke(cron, 'GET', auth)
    assert.deepEqual(failed.body, { ok: false, error: 'Could not store tightness sample' })
    assert.equal(failed.status, 502)
    assert.match(logError.mock.calls.at(-1).arguments.join(' '), /Supabase POST .*\(HTTP 403\)/)
    assert.doesNotMatch(logError.mock.calls.at(-1).arguments.join(' '), /private upstream response|test-service-role/)
    assert.equal(samples.length, 3)
  })
}
