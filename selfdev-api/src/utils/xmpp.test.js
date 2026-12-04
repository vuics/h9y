import { test } from 'node:test'
import assert from 'node:assert/strict'

import { xmppLocalpart } from './xmpp.js'

test('drops a trailing space in the last name', () => {
  assert.equal(xmppLocalpart('Jakob', 'Renpening '), 'jakobrenpening')
})

test('transliterates Cyrillic names', () => {
  assert.equal(xmppLocalpart('Яков', 'Иванов'), 'yakovivanov')
})

test('drops characters unsafe in a JID or a shell word', () => {
  assert.equal(xmppLocalpart("Anna Maria", "O'Neil-Smith"), 'annamariaoneil-smith')
  assert.equal(xmppLocalpart('a@b', 'c/d*e'), 'abcde')
})

test('handles a missing last name', () => {
  assert.equal(xmppLocalpart('Jakob', undefined), 'jakob')
})

test('falls back when nothing usable is left', () => {
  assert.equal(xmppLocalpart('', ''), 'user')
  assert.equal(xmppLocalpart('-', '.'), 'user')
})
