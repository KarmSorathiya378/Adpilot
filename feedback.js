import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { createHash, randomBytes } from 'node:crypto'
import { join } from 'node:path'
import { FEEDBACK_CATEGORIES, FEEDBACK_ACTIONS } from './public/campaign.js'

const hash = value => createHash('sha256').update(value).digest('hex')
export function createFeedback(directory = process.env.ADPILOT_DATA_DIR || 'var/adpilot') {
  mkdirSync(directory,{recursive:true,mode:0o700})
  const db = new DatabaseSync(join(directory,'reviews.sqlite'))
  db.exec(`CREATE TABLE IF NOT EXISTS artifacts (
    id TEXT PRIMARY KEY, kind TEXT NOT NULL, revision TEXT NOT NULL, created TEXT DEFAULT CURRENT_TIMESTAMP,
    rating INTEGER, category TEXT, reason TEXT)`)
  const insert = db.prepare('INSERT INTO artifacts (id,kind,revision) VALUES (?,?,?)')
  const update = db.prepare('UPDATE artifacts SET rating=?,category=?,reason=? WHERE id=? AND rating IS NULL')
  return {
    issue({kind,manifest,quality}) {
      const revision = hash(JSON.stringify({kind,manifest,quality}))
      const token = randomBytes(32).toString('hex')
      insert.run(hash(token),kind,revision)
      return {token,revision}
    },
    submit({token,rating,category,reason}) {
      if (typeof token !== 'string' || !/^[0-9a-f]{64}$/.test(token) || !Number.isInteger(rating) ||
          rating < 1 || rating > 5 || typeof category !== 'string' || !Object.hasOwn(FEEDBACK_CATEGORIES,category) ||
          typeof reason !== 'string' || reason.trim().length < 5 || reason.length > 500) throw new Error('Choose a rating, area and specific reason.')
      if (!update.run(rating,category,reason.trim(),hash(token)).changes) throw new Error('This export is unknown or already rated.')
      return {rating,category,reason:reason.trim(),nextStep:rating<=3 ? FEEDBACK_ACTIONS[category] : ''}
    },
    report() {
      return {
        totals: db.prepare('SELECT kind, COUNT(*) AS count, AVG(rating) AS average FROM artifacts WHERE rating IS NOT NULL GROUP BY kind').all(),
        concerns: db.prepare('SELECT category, COUNT(*) AS count FROM artifacts WHERE rating<=3 GROUP BY category ORDER BY count DESC').all(),
        reviews: db.prepare('SELECT revision, kind, rating, category, reason FROM artifacts WHERE rating IS NOT NULL ORDER BY rowid DESC').all(),
      }
    },
    close() { db.close() },
  }
}
