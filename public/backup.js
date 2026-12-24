import { DIRECTIONS, validatePoster } from './campaign.js'
import { OBJECTIVES, normalizeUrl, validateProject } from './project.js'
import { makeReference } from './references.js'

// Receipts and export tokens stay in the original browser.
export function encodeBackup(project) {
  const { exports, ...draft } = project
  return JSON.stringify({ format: 'adpilot-draft-v1', draft })
}

const pick = (object, fields) => Object.fromEntries(fields.split(' ').filter(key => Object.hasOwn(object, key)).map(key => [key, object[key]]))

function check(condition) {
  if (!condition) throw new Error('Choose a valid AdPilot draft backup.')
}
function string(value, limit) {
  check(typeof value === 'string' && value.length <= limit)
  return value
}

export function decodeBackup(text) {
  let file
  try { file = JSON.parse(text) } catch { check(false) }
  check(file?.format === 'adpilot-draft-v1')
  const draft = validateProject(file.draft)
  const project = pick(draft, 'name version accent aspect exampleArtwork motion cinema')
  project.id = crypto.randomUUID()
  project.displayName = `${string(draft.displayName || draft.name, 130).slice(0, 119)} · Restored`
  project.url = normalizeUrl(string(draft.url ?? '', 500))
  project.description = string(draft.description ?? '', 1400)
  project.notes = string(draft.notes ?? '', 700)
  project.audience = string(draft.audience ?? '', 100)
  project.cta = string(draft.cta ?? '', 80)
  check(Boolean(project.description.trim() || project.url))
  check(typeof draft.objective === 'string' && Object.hasOwn(OBJECTIVES, draft.objective))
  project.objective = draft.objective
  if (draft.theme != null) {
    check(typeof draft.theme === 'string' && Object.hasOwn(DIRECTIONS, draft.theme))
    project.theme = draft.theme
  }
  project.assets = draft.assets.map(asset => pick(asset, 'id name kind data'))
  if (draft.audio) project.audio = pick(draft.audio, 'name data volume')
  for (const item of [...project.assets, project.audio].filter(Boolean)) {
    try { atob(item.data.split(',')[1]) } catch { check(false) }
  }
  project.scenes = draft.scenes.map(scene => pick(scene, 'id title label headline body layout assetId transition duration ink'))
  if (draft.poster) {
    check(typeof draft.poster.layout === 'string' && typeof draft.poster.aspect === 'string')
    project.poster = pick(draft.poster, 'layout aspect label headline body cta assetId')
    validatePoster({ ...project, poster: { ...project.poster, headline: string(project.poster.headline, 80).trim() || 'Draft' } })
  }
  if (draft.references) {
    check(Array.isArray(draft.references) && draft.references.length <= 20)
    project.references = draft.references.map(reference => makeReference({ ...reference, thumbnail: null }))
  }
  if (draft.creative) {
    const { concept, approach, assumptions = [], beats = [] } = draft.creative
    check(Array.isArray(assumptions) && assumptions.length <= 12 && Array.isArray(beats) && beats.length <= 12)
    project.creative = {
      source: 'Imported campaign', concept: string(concept, 150), approach: string(approach, 500),
      assumptions: assumptions.map(note => string(note, 240)),
      beats: beats.map(beat => ({ id: string(beat.id, 36), note: string(beat.note, 240) })),
    }
  }
  return project
}
