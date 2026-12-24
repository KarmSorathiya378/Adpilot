import { validDirection } from './direction.js'
export const FORMATS = {
  '16:9': { label: 'Landscape', dimensions: [16, 9] },
  '9:16': { label: 'Portrait', dimensions: [9, 16] },
  '1:1': { label: 'Square', dimensions: [1, 1] },
  '4:5': { label: 'Social', dimensions: [4, 5] },
}
export const OBJECTIVES = { launch: 'Launch a product', demo: 'Show how it works', feature: 'Announce a feature' }
export const LAYOUTS = {
  photo: 'Full bleed', orbit: 'Orbit reveal', statement: 'Title card',
  product: 'Product frame', benefits: 'Benefits', action: 'Call to action',
}
export const TRANSITIONS = { cut: 'Cut', bands:'Cinetic bands', fade: 'Fade in', rise: 'Rise in', iris:'Iris', sweep:'Color sweep', shutter:'Split shutter' }
export const MAX_SCENES = 12
export const MAX_DURATION = 90
export const MAX_ASSETS = 6
export const MAX_ASSET_BYTES = 450_000
export const IMAGE_DATA = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/
export const MAX_AUDIO_BYTES = 2_000_000
export const AUDIO_DATA = /^data:audio\/(mpeg|wav);base64,([A-Za-z0-9+/]+={0,2})$/
const identifier = /^[a-f\d-]{8,36}$/i
export const IMAGE_LAYOUTS = new Set(['photo', 'orbit', 'product', 'action'])
export const lengths = { label: 40, headline: 80, body: 130 }

export function makeScene(patch = {}) {
  return {
    id: crypto.randomUUID(), title: 'New scene', duration: 3, layout: 'statement', transition: 'rise',
    label: '', headline: 'Your story continues.', body: '', assetId: null, ...patch,
  }
}

export function normalizeUrl(value) {
  if (!value.trim()) return ''
  let url
  try {
    url = new URL(value.includes('://') ? value : `https://${value}`)
  } catch {
    throw new Error('Enter a valid website URL.')
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || !url.hostname.includes('.')) {
    throw new Error('Enter a public HTTP or HTTPS website URL without credentials.')
  }
  return url.href
}

const storyboards = {
  launch: [
    ['The hook', 3, 'orbit', 'INTRODUCING', 'name'],
    ['Product reveal', 4, 'product', 'A CLOSER LOOK', 'meet'],
    ['Key benefits', 5, 'benefits', 'THE PRODUCT', 'benefit', 'description'],
  ],
  demo: [
    ['Open the demo', 3, 'statement', 'PRODUCT DEMO', 'name', 'audience'],
    ['Show the workflow', 5, 'product', 'THE WORKFLOW', 'meet', 'description'],
    ['Recap', 4, 'benefits', 'THE TAKEAWAY', 'benefit'],
  ],
  feature: [
    ['Feature announcement', 3, 'orbit', 'WHAT’S NEW', 'name', 'audience'],
    ['Why it matters', 4, 'benefits', 'THE FEATURE', 'benefit', 'description'],
    ['See it in action', 5, 'product', 'A CLOSER LOOK', 'meet'],
  ],
}

export function planProject({
  name = '', url = '', description = '', cta = '', seconds = 15, aspect = '16:9', objective = 'launch', audience = '',
} = {}) {
  url = normalizeUrl(url)
  description = description.trim()
  if (!url && !description) throw new Error('Add a website URL or describe your product.')
  const domain = url ? new URL(url).hostname.replace(/^www\./, '') : ''
  name = (name.trim() || domain || 'Untitled product').slice(0, 80)
  cta = (cta.trim() || (domain ? `Visit ${domain}` : 'Learn more')).slice(0, 80)
  audience = audience.trim().slice(0, 100)
  if (!Object.hasOwn(storyboards, objective)) throw new Error('Choose a valid video objective.')
  if (![15, 30, 60].includes(seconds) || !Object.hasOwn(FORMATS, aspect)) throw new Error('Choose a supported duration and aspect ratio.')
  const path = url ? new URL(url).pathname : ''
  const destination = path && path !== '/' && (domain+path).length <= lengths.body ? domain+path : domain
  const copy = {
    name, meet: `Meet ${name}`, benefit: description ? 'What it does' : name,
    description, audience: audience ? `For ${audience}` : '', cta, domain: destination,
  }
  const rows = [...storyboards[objective], ['Call to action', 3, 'action', 'NEXT STEP', 'cta', 'domain']]
  const scenes = rows.map(([title, duration, layout, label, headline, body]) =>
    makeScene({ title, duration: duration * (seconds / 15), layout, label, headline: copy[headline].slice(0, lengths.headline),
      body: (copy[body] || '').slice(0, lengths.body), transition: layout === 'orbit' ? 'cut' : 'rise' }))
  return {
    version: 1, id: crypto.randomUUID(), name, description, objective, audience, url, cta, aspect,
    accent: '#a58aff', assets: [], scenes,
  }
}

export function durationOf(project) {
  return project.scenes.reduce((sum, scene) => sum + scene.duration, 0)
}

export function sceneAt(project, time) {
  let start = 0
  for (const [index, scene] of project.scenes.entries()) {
    if (time < start + scene.duration || index === project.scenes.length - 1) return { scene, index, start }
    start += scene.duration
  }
}

export function outputDimensions(aspect, quality) {
  const [x, y] = FORMATS[aspect].dimensions
  const shortSide = quality === 1080 ? 1080 : 720
  return [Math.round((shortSide * x / Math.min(x, y)) / 2) * 2, Math.round((shortSide * y / Math.min(x, y)) / 2) * 2]
}

export function qualityChecks(project) {
  const checks = project.scenes.flatMap((scene, index) => {
    const prefix = `Scene ${index + 1}`
    const messages = []
    if (!scene.headline.trim()) messages.push(`${prefix} needs a headline.`)
    if (scene.layout === 'photo' && !scene.assetId) messages.push(`${prefix} needs a background image.`)
    if (scene.layout === 'product' && !scene.assetId) messages.push(`${prefix} needs a product screenshot.`)
    if (scene.headline.length + scene.body.length > scene.duration * 22) messages.push(`${prefix} may need more reading time.`)
    const copy = `${scene.headline} ${scene.body}`
    const claim = /(?:\bguaranteed\b|#1\b|\b\d+(?:[.,]\d+)?\s*%)/i.exec(copy)?.[0]
    if (claim && !String(project.description || '').toLowerCase().includes(claim.toLowerCase())) {
      messages.push(`${prefix} contains “${claim}”. Confirm the claim against your product evidence.`)
    }
    return messages
  })
  if (!project.scenes.some(scene => scene.layout === 'action' || (project.cta && [scene.body,scene.headline].includes(project.cta)))) {
    checks.push('Consider a final scene with a clear call to action.')
  }
  return checks
}

const validText = (value, limit) => typeof value === 'string' && value.length <= limit

export function validateCinema(cinema) {
  if (!cinema || !['local','minimax','raw'].includes(cinema.mode) ||
      !validText(cinema.prompt,3000) || !cinema.prompt.trim() ||
      Object.keys(cinema).some(k=>!['mode','prompt'].includes(k))) {
    throw new Error('Choose a cinema mode and enter a visual prompt of up to 3000 characters.')
  }
}
export function validateProject(project) {
  if (project?.cinema!==undefined) validateCinema(project.cinema)
  if (project?.version !== 1 || (project.motion !== undefined && !validDirection(project.motion)) || !validText(project.name, 80) || !project.name.trim() ||
      typeof project.aspect !== 'string' || !Object.hasOwn(FORMATS, project.aspect) ||
      typeof project.accent !== 'string' || !/^#[a-f\d]{6}$/i.test(project.accent) ||
      (project.exampleArtwork !== undefined && typeof project.exampleArtwork !== 'boolean') ||
      !Array.isArray(project.assets) || project.assets.length > MAX_ASSETS ||
      !Array.isArray(project.scenes) || !project.scenes.length || project.scenes.length > MAX_SCENES) {
    throw new Error('This project has an unsupported format.')
  }
  const audio = project.audio
  if (audio != null && (!validText(audio.name, 110) ||
      !validText(audio.data, Math.ceil(MAX_AUDIO_BYTES * 4 / 3) + 32) || !AUDIO_DATA.test(audio.data) ||
      !Number.isFinite(audio.volume) || audio.volume < 0 || audio.volume > 1)) {
    throw new Error('The soundtrack must be an MP3 or WAV under 2 MB with a valid volume.')
  }
  const assets = new Set()
  for (const asset of project.assets) {
    if (!asset || !validText(asset.name, 100) || typeof asset.id !== 'string' || !identifier.test(asset.id) ||
        assets.has(asset.id) || !['logo', 'image'].includes(asset.kind) ||
        !validText(asset.data, Math.ceil(MAX_ASSET_BYTES * 4 / 3) + 32) || !IMAGE_DATA.test(asset.data)) {
      throw new Error('A project image is invalid or too large.')
    }
    assets.add(asset.id)
  }
  const scenes = new Set()
  for (const scene of project.scenes) {
    if (!scene || typeof scene.id !== 'string' || !identifier.test(scene.id) || scenes.has(scene.id) ||
        !validText(scene.title, 48) || !scene.title.trim() ||
        typeof scene.layout !== 'string' || typeof scene.transition !== 'string' ||
        (scene.ink !== undefined && !['dark', 'light'].includes(scene.ink)) ||
        !Object.hasOwn(LAYOUTS, scene.layout) || !Object.hasOwn(TRANSITIONS, scene.transition) ||
        !Number.isInteger(scene.duration) || scene.duration < 1 || scene.duration > 30 ||
        !Object.entries(lengths).every(([key, limit]) => validText(scene[key], limit)) ||
        (scene.assetId !== null && !assets.has(scene.assetId))) {
      throw new Error('A scene contains invalid editing settings.')
    }
    scenes.add(scene.id)
  }
  if (durationOf(project) > MAX_DURATION) throw new Error(`Videos can be up to ${MAX_DURATION} seconds long.`)
  return project
}
