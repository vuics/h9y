import test from 'node:test'
import assert from 'node:assert/strict'
import { isAllowedForWorkspaceOnly, platformAccessGuard } from './platform-access.js'

test('a workspace-only person keeps sign-in, profile, chat and their extension', () => {
  for (const path of ['/v1/login', '/v1/logout', '/v1/available', '/v1/settings', '/v1/profile', '/v1/xmpp/credentials', '/v1/extensions', '/v1/procurement/cards/1']) {
    assert.equal(isAllowedForWorkspaceOnly(path, ['procurement']), true, path)
  }
})

test('a workspace-only person cannot reach platform resources', () => {
  for (const path of ['/v1/agent', '/v1/bridge/1', '/v1/vault', '/v1/apps', '/v1/procurementx', '/v1/signup']) {
    assert.equal(isAllowedForWorkspaceOnly(path, ['procurement']), false, path)
  }
})

function run(guard, { user, path, authenticated = true }) {
  return new Promise((resolve) => {
    const req = { user, path, isAuthenticated: () => authenticated }
    const res = { status: code => ({ json: body => resolve({ code, body }) }) }
    guard(req, res, error => resolve({ next: true, error }))
  })
}

const held = platformAccessGuard({ resolve: async () => ['procurement'] })

test('the guard refuses a platform route to a workspace-only person', async () => {
  const result = await run(held, { user: { _id: 'u1', roles: ['user'] }, path: '/v1/agent' })
  assert.equal(result.code, 403)
  assert.equal(result.body.code, 'WORKSPACE_ONLY')
})

test('the guard lets the same person into their workspace', async () => {
  assert.equal((await run(held, { user: { _id: 'u1', roles: ['user'] }, path: '/v1/procurement/overview' })).next, true)
})

test('administrators and requests without a session are never held', async () => {
  assert.equal((await run(held, { user: { _id: 'a', roles: ['admin'] }, path: '/v1/agent' })).next, true)
  assert.equal((await run(held, { user: undefined, path: '/v1/agent', authenticated: false })).next, true)
})

test('a person no extension holds keeps the platform', async () => {
  const free = platformAccessGuard({ resolve: async () => [] })
  assert.equal((await run(free, { user: { _id: 'u2', roles: ['user'] }, path: '/v1/agent' })).next, true)
})
