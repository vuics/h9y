import session from 'express-session'
import MongoStore from 'connect-mongo'
import { MongoClient } from 'mongodb'

import conf from '../conf.js'
import db, { mongoOptions } from '../mongo.js'
import { log, error } from '../services.js'
import { retryUntilDone } from '../utils/retry.js'

export const sessionCollection = 'sessions'

let sessionClient = null

// NOTE: connect-mongo given a URL connects once and keeps the outcome for good:
//       a database that started later than the server left every request that
//       carries a session with an error until the server was restarted. It is
//       given a promise that settles only once connected instead.
//       The index is part of the attempt, because connect-mongo creates it on
//       the same terms: one refusal, remembered.
const clientPromise = retryUntilDone(async () => {
  const client = new MongoClient(conf.db.url, mongoOptions)
  try {
    await client.connect()
    await client.db().collection(sessionCollection)
      .createIndex({ expires: 1 }, { background: true, expireAfterSeconds: 0 })
  } catch (err) {
    await client.close().catch(() => {})
    throw err
  }
  return client
}, {
  onFailure: (err, delayMs) => error(
    `Session store is not connected, next attempt in ${delayMs / 1000} seconds:`, err.message),
}).then(client => {
  sessionClient = client
  log('Session store connected!')
  return client
})

export const sessionStore = MongoStore.create({
  clientPromise,
  collectionName: sessionCollection,
  autoRemove: 'disabled', // the index above does it
})

export const pingSessionStore = async () => {
  if (!sessionClient) throw new Error('Session store is not connected')
  await sessionClient.db().command({ ping: 1 })
}

// Until the store is connected a request would wait for it with no end.
export const requireSessionStore = (req, res, next) => {
  if (sessionClient) return next()
  res.set('Retry-After', '5')
  return res.status(503).json({ message: 'The service is starting, try again in a few seconds' })
}

// NOTE: Sign every browser of one account out, for when the password behind
//       them is no longer the password that was used to sign in.
//       connect-mongo keeps the session as a JSON string, so there is no field
//       to match on and the id has to be found inside it. What sits under
//       `passport.user` is what serializeUser hands the session: the user id.
export const destroyUserSessions = async ({ userId }) => {
  const id = String(userId)
  if (!/^[0-9a-f]{24}$/.test(id)) {
    throw new Error(`Refusing to match sessions against ${id}, which is not a user id`)
  }
  const { deletedCount } = await db.collection(sessionCollection)
    .deleteMany({ session: { $regex: `"user":"${id}"` } })
  return deletedCount
}

export default session({
  key: conf.session.key,
  secret: conf.session.secret,
  proxy: conf.session.proxy,
  cookie: {
    maxAge: conf.session.maxAge, // 1000 * 60 * 60 * 24 * 7, // 7 days
    httpOnly: conf.session.httpOnly,
    sameSite: conf.session.sameSite,
    secure: conf.ssl.enable, // Enable for HTTPS only
    path: '/',
    domain: conf.session.domain,
  },
  resave: true,
  saveUninitialized: false, // do not save session before login
  store: sessionStore
})
