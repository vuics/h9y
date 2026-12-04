import axios from 'axios'
import { transliterate } from 'transliteration'

// A user's XMPP localpart is built from their name. It is also passed to
// prosodyctl, so keep only characters that are safe both in a JID and in a
// shell word: a stray space would be dropped by the shell, leaving the stored
// login and the Prosody account out of step.
export function xmppLocalpart (firstName, lastName) {
  const base = transliterate(`${firstName || ''}${lastName || ''}`)
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '')
    .replace(/^[._-]+|[._-]+$/g, '')
  return base || 'user'
}

// Calls the Prosody commander with a form body. Parameters (passwords among
// them) go in the POST body, so they never appear in request URLs or in the
// commander's access log.
export function commanderPost (url, params) {
  return axios.post(url, new URLSearchParams(params).toString(), {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  })
}
