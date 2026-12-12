import test from 'node:test'
import assert from 'node:assert/strict'
import { redactSecrets, REDACTED } from './redact.js'
import { revealConf } from '../conf.js'

test('a key that names a secret loses its value, at any depth', () => {
  const out = redactSecrets({
    xmpp: { host: 'x.example', password: 'AgEnT-pw', commanderUrl: 'http://prosody:8387' },
    arango: { auth: { username: 'root', password: 'r00t' } },
    procurement: { serviceToken: 'abc123' },
    files: { uploadSecret: 'U2Vj' },
    yookassa: { apiKey: 'live_1' },
    stripe: { publishableKey: 'pk_1', webhookSecret: 'whsec' },
    vault: { unsealKeys: ['k1', 'k2'] },
    freeswitch: { sshUsername: 'root', sshPassword: 'pw' },
    list: [{ token: 't' }, 'plain'],
  })
  assert.equal(out.xmpp.password, REDACTED)
  assert.equal(out.xmpp.host, 'x.example')
  assert.equal(out.xmpp.commanderUrl, 'http://prosody:8387')
  assert.equal(out.arango.auth.password, REDACTED)
  assert.equal(out.arango.auth.username, 'root')
  assert.equal(out.procurement.serviceToken, REDACTED)
  assert.equal(out.files.uploadSecret, REDACTED)
  assert.equal(out.yookassa.apiKey, REDACTED)
  assert.equal(out.stripe.publishableKey, REDACTED)
  assert.equal(out.stripe.webhookSecret, REDACTED)
  assert.equal(out.vault.unsealKeys, REDACTED)
  assert.equal(out.freeswitch.sshUsername, REDACTED)
  assert.equal(out.list[0].token, REDACTED)
  assert.equal(out.list[1], 'plain')
})

test('credentials inside a URL are removed, the rest of it kept', () => {
  assert.equal(
    redactSecrets('mongodb://admin:s3cret@mongo:27017/selfdev'),
    'mongodb://***@mongo:27017/selfdev',
  )
  assert.equal(redactSecrets('http://selfdev-prosody:8387'), 'http://selfdev-prosody:8387')
})

test('empty secrets stay visibly empty, so a missing one can still be spotted', () => {
  const out = redactSecrets({ password: '', token: null })
  assert.equal(out.password, '')
  assert.equal(out.token, null)
})

test('the configuration printed at start carries no secret', () => {
  const printed = JSON.stringify(revealConf())
  for (const word of ['"password":"', '"serviceToken":"', '"uploadSecret":"', '"apiKey":"', '"secret":"']) {
    for (const match of printed.split(word).slice(1)) {
      const value = match.slice(0, match.indexOf('"'))
      assert.ok(value === REDACTED || value === '', `${word} printed: ${value ? 'a value' : ''}`)
    }
  }
})

test('settings that only sound like secrets are kept', () => {
  const out = redactSecrets({ maxTokens: 1000, keyboard: 'us', passengers: 2 })
  assert.deepEqual(out, { maxTokens: 1000, keyboard: 'us', passengers: 2 })
})
