import { shotDirection } from './cinetic.js'
import { directMotion, STYLES } from './direction.js'
import { FORMATS, OBJECTIVES, planProject } from './project.js'

export const DIRECTIONS = {
  midnight: { label: 'Cinematic', accent: '#b8a5ff', background: '#100d19', surface: '#2b204b', text: '#fcf8ff', muted: '#d0c5e6',
    approach: 'Open with a sharp benefit, hold on authentic product imagery, then resolve with one clear action.' },
  editorial: { label: 'Editorial', accent: '#645342', background: '#eee9df', surface: '#dcd2c2', text: '#26231f', muted: '#514b44',
    approach: 'Use generous margins, a deliberate type hierarchy, restrained motion, and one strong composition per frame.' },
  signal: { label: 'High contrast', accent: '#ddf477', background: '#131714', surface: '#263328', text: '#f4f8ed', muted: '#c4d3bd',
    approach: 'Use a short headline, a clean product crop, bold contrast, and a brisk cut into the final action.' },
}

export const POSTER_LAYOUTS = { showcase: 'Product showcase', typography: 'Typography', split: 'Split composition', photo: 'Full bleed' }
export const FEEDBACK_CATEGORIES = {
  message: 'Message and CTA', design: 'Visual design', brand: 'Brand fit', product: 'Product accuracy',
  pacing: 'Timing and readability', format: 'Export and format',
}
export const FEEDBACK_ACTIONS = {
  message: 'Put the strongest supported benefit in the headline and use one direct call to action.',
  design: 'Give the headline more space, increase contrast, and remove competing visual elements.',
  brand: 'Use the brand colors, authentic imagery, and words the product team already uses.',
  product: 'Replace unclear product visuals with a current screenshot and verify every product claim.',
  pacing: 'Shorten the copy or hold the affected video scene longer.',
  format: 'Check the aspect ratio, output resolution, and safe margins for the destination.',
}
const trim = (value, length) => typeof value === 'string' ? value.trim().slice(0, length) : ''
const within = (value, cap) => typeof value === 'string' && value.length <= cap
const choice = (map, key, fallback) => typeof key === 'string' && Object.hasOwn(map,key) ? key : fallback

export function normalizeBrief(input = {}) {
  const description = trim(input.description,1400)
  const notes = trim(input.notes,700)
  const text = (description + ' ' + notes).toLowerCase()
  const aspect = /9:16|reel|shorts|tiktok|vertical/.test(text) ? '9:16' : /4:5|instagram|portrait/.test(text) ? '4:5' : /1:1|square/.test(text) ? '1:1' : '16:9'
  const seconds = Number(/\b(15|30|60)\s*(?:s\b|sec)/.exec(text)?.[1] || 15)
  const objective = /walkthrough|tutorial|demo\b|how to/.test(text) ? 'demo' : /feature|update/.test(text) ? 'feature' : 'launch'
  const theme = /editorial|minimal|luxury|print|calm|refined/.test(text) ? 'editorial' : /bold|high contrast|energy|energetic/.test(text) ? 'signal' : 'midnight'
  const name = /^(?:launch|introducing|meet|promote|announce)\s+([^,.!\n]{1,60})/i.exec(description)?.[1] ||
    /^([A-Z][\w-]*(?: [A-Z][\w-]*){0,2})\s+(?:is|helps|gives|lets|makes)\b/.exec(description)?.[1]
  return {
    description, notes, name: trim(input.name,80) || trim(name,80), url: trim(input.url,500),
    cta: trim(input.cta,80) || trim(/(?:^|\n)(?:cta|call to action)\s*:\s*([^\n]+)/i.exec(description)?.[1],80),
    audience: trim(input.audience,100) || trim(/(?:^|\n)(?:audience|target audience)\s*:\s*([^\n]+)/i.exec(description)?.[1],100),
    objective: choice(OBJECTIVES,input.objective,objective), theme: choice(DIRECTIONS,input.theme,theme),
    seconds: [15,30,60].includes(Number(input.seconds)) ? Number(input.seconds) : seconds, aspect: choice(FORMATS,input.aspect,aspect),
  }
}

const shorten = (text, length) => text.length <= length ? text : text.slice(0,length-1).replace(/\s+\S*$/,'') + '…'
function productSentence(description) {
  const lines = description.split(/(?<=[.!?])\s+|\n/).filter(line => !/^(?:create|make|build|design|cta:|audience:|i need|i want)\b/i.test(line))
  return (lines.find(line => /\b(helps|lets|gives|makes|keeps|turns)\b/i.test(line)) || lines[0] || '').trim()
}
function benefitHeadline(sentence) {
  const outcome = /\b(?:manage|schedule|organize|keep|track|share|build|plan|send|collect|create|find|book|review|ship|publish|compare|run|automate)\b[^.!?]*/i.exec(sentence)?.[0]
  if (!outcome || outcome.length < 12 || outcome.length > 70) return ''
  return outcome.charAt(0).toUpperCase() + outcome.slice(1)
}
function campaignCopy(description, name) {
  const sentence=productSentence(description)
  const outcome=benefitHeadline(sentence)?.replace(/ in (?:a|one|the|your) (?:desktop |shared )?workspace$/i,'')
  const headline=outcome || (sentence.length<=58 && sentence ? sentence.replace(/[.!?]$/,'') : name)
  const rest=description.split(/(?<=[.!?])\s+|\n/).map(s=>s.trim()).find(s=>s && s!==sentence &&
    !/^(?:launch|introducing|create|make|build|design|use|show|add|include|silent|no music|no narration|cta|audience|i need|i want)\b/i.test(s))
  const repeated=sentence.toLowerCase().includes(headline.toLowerCase())
  const body=repeated ? rest||'' : sentence
  return {headline,body:shorten(body, Math.max(0,100-headline.length))}
}

export function posterFor(project) {
  const copy = campaignCopy(project.description || '',project.name)
  return project.poster || {
    layout: 'showcase', aspect: project.aspect === '16:9' ? '4:5' : project.aspect,
    label: project.objective === 'feature' ? 'WHAT’S NEW' : 'PRODUCT INTRODUCTION',
    ...copy, cta: project.cta,
    assetId: project.assets.find(asset => asset.kind === 'image')?.id ?? null,
  }
}
const beatNotes = {
  orbit: 'Introduce the product with one short headline and a purposeful opening movement.',
  statement: 'Set context quickly with a clear message and generous type spacing.',
  product: 'Show an authentic product image. Keep the important interface readable on mobile.',
  benefits: 'Show one concrete outcome supported by the brief.',
  action: 'Hold on a single call to action long enough to read.',
}

export function planCampaign(input) {
  const brief = normalizeBrief(input)
  const project = planProject(brief)
  const sentence = productSentence(brief.description)
  const motion = directMotion(brief.description+'\n'+brief.notes)
  const cinetic=motion.style==='cinetic'
  const prompt=brief.notes||brief.description
  const optical=/\b(?:cinematic|cinema|film look)\b/i.test(prompt) && motion.style!=='arcade' && !cinetic
  const animated = optical || motion.style!=='classic'
  const copy = campaignCopy(brief.description,project.name)
  const parallel=cinetic && brief.objective==='launch' && /^run (.{3,32}s) in parallel$/i.exec(copy.headline)
  const requestedTransition = /\b(bands|iris|sweep|shutter|cut|fade|rise) transitions?\b/i.exec(brief.notes)?.[1].toLowerCase()
  const assumptions = []
  if (!brief.name && !brief.url) assumptions.push('Confirm the product name. The brief did not identify one.')
  if (!brief.audience) assumptions.push('Audience is open. The draft uses broadly readable product language.')
  if (!sentence) assumptions.push('Add one verifiable product benefit to replace general introductory copy.')
  if (brief.url) assumptions.push('The website is saved as a product reference. Confirm claims and upload current imagery.')
  project.scenes = project.scenes.map((scene,index) => {
    const benefit = scene.layout==='benefits'
    const headline = benefit ? copy.headline : scene.headline
    let body = benefit ? copy.body : scene.body
    if (scene.layout==='product' && brief.objective==='demo') body=shorten(sentence,100)
    if (!animated) return {...scene,headline,body,transition:index && requestedTransition || scene.transition}
    const transition=index && requestedTransition || (cinetic ? ['cut','bands','bands','bands'] : ['cut','sweep','iris','shutter'])[index]
    const label=scene.layout==='action' ? '' : scene.layout==='product' ? 'PRODUCT VIEW' :
      benefit ? '' : scene.label
    const title=scene.layout==='product' && brief.objective==='launch' ?
      (/\bworkspace\b/i.test(sentence)?'One workspace':'A closer look.') : headline
    if (parallel && scene.layout==='orbit') body=parallel[1]
    if (cinetic) return {...scene,headline:parallel && benefit?'Run them in parallel':title,body,label:'',transition}
    return {...scene,headline:title,body,label,transition}
  })
  return {
    ...project, motion, ...(optical?{cinema:{mode:'local',prompt}}:{}), theme: brief.theme, accent: DIRECTIONS[brief.theme].accent, notes: brief.notes,
    poster: cinetic ? {...posterFor(project),label:project.name.slice(0,40)} : posterFor(project),
    creative: {
      source: 'Studio planner',
      concept: `${optical ? 'Cinematic' : animated ? STYLES[motion.style] : DIRECTIONS[brief.theme].label} ${brief.objective === 'demo' ? 'product walkthrough' : 'product campaign'}`,
      approach: cinetic ? 'Start inside the product image. Transfer it into a close view, connect the benefit to the real screen, then leave the action still for reading.' : optical ? 'Preview the lighting locally. Choose MiniMax in Visuals to generate footage from the prompt.' : animated ? `${STYLES[motion.style]} with ${motion.pace} pacing and a ${motion.device} reveal. Use the Visuals controls to adjust the motion.` : DIRECTIONS[brief.theme].approach, assumptions,
      beats: project.scenes.map(scene => ({ id: scene.id, note: cinetic ? shotDirection[scene.layout] : beatNotes[scene.layout] })),
    },
  }
}

export function validatePoster(project) {
  const poster = project?.poster
  if (!poster || !choice(POSTER_LAYOUTS,poster.layout) || !choice(FORMATS,poster.aspect) ||
      !within(poster.label,40) || !within(poster.headline,80) || !poster.headline.trim() ||
      !within(poster.body,160) || !within(poster.cta,80) ||
      (poster.assetId !== null && !project.assets.some(asset => asset.id === poster.assetId && asset.kind === 'image'))) {
    throw new Error('The poster has invalid text, layout, or imagery.')
  }
  return poster
}

export function reviseCreative({ scope, instruction, scene, poster }) {
  const request = trim(instruction, 500)
  const text = request.toLowerCase()
  let patch = {}
  let reason = ''
  const headline = /(?:headline|title)\s*(?:to|:|=)\s*["“]?(.+?)["”]?$/i.exec(request)?.[1]
  const cta = /(?:cta|call to action)\s*(?:to|:|=)\s*["“]?(.+?)["”]?$/i.exec(request)?.[1]
  const seconds = /\b(\d{1,2})\s*(?:seconds?\b|s\b)/.exec(text)?.[1]
  if (headline) {
    patch = { headline: shorten(headline, 80) }
    reason = 'Use the headline you supplied.'
  } else if (scope === 'poster' && cta) {
    patch = { cta: shorten(cta,80) }
    reason = 'Use the call to action you supplied.'
  } else if (scope === 'poster' && /cleaner|minimal|typograph|no image/.test(text)) {
    patch = { layout: 'typography' }
    reason = 'Give the headline a clear hierarchy and remove the image from the composition.'
  } else if (scope === 'poster' && /larger imag|product|screenshot|split/.test(text)) {
    patch = { layout: /split/.test(text) ? 'split' : 'showcase' }
    reason = 'Give the product visual a dedicated area.'
  } else if (scope==='scene' && /\b(?:bands|iris|sweep|shutter)\b/.test(text)) {
    patch={transition:text.match(/\b(?:bands|iris|sweep|shutter)\b/)[0]}
    reason='Use the selected animated transition.'
  } else if (scope === 'scene' && (seconds || /slower|faster|longer|shorter|speed up/.test(text))) {
    const duration = seconds ? Number(seconds) : scene.duration + (/slower|longer/.test(text) ? 1 : -1)
    patch = { duration: Math.max(1, Math.min(30, duration)) }
    reason = 'Adjust the selected scene’s hold time.'
  } else if (scope === 'scene' && /fade|transition|hard cut/.test(text)) {
    patch = { transition: /fade/.test(text) ? 'fade' : /cut/.test(text) ? 'cut' : 'rise' }
    reason = 'Adjust the way the selected scene enters.'
  }
  if (!reason) return null
  const current = scope === 'poster' ? poster : scene
  if (Object.entries(patch).every(([key, value]) => current[key] === value)) return null
  return { patch, reason }
}

export function updateBrief(project, fields) {
  const oldBrief = { ...project, seconds: 15 }
  const previous = planCampaign(oldBrief)
  const next = planCampaign({ ...oldBrief, ...fields })
  const changed = previous.description!==next.description || previous.notes!==next.notes
  if (changed) {
    if (project.cinema && project.cinema.prompt===(previous.notes||previous.description)) {
      if (next.notes||next.description) project.cinema.prompt=next.notes||next.description
      if (!next.cinema && project.cinema.mode==='local') delete project.cinema
    } else if (!project.cinema && next.cinema && !previous.cinema) project.cinema=next.cinema
    const settings=project.motion||previous.motion
    project.motion={...settings}
    for (const key of Object.keys(next.motion)) {
      if (previous.motion[key]!==next.motion[key]) project.motion[key]=next.motion[key]
    }
  }
  for (const scene of project.scenes) {
    const original = previous.scenes.find(item => item.layout === scene.layout)
    const revised = next.scenes.find(item => item.layout === scene.layout)
    if (!original || !revised) continue
    for (const key of ['headline', 'body', 'label','transition']) {
      if (scene[key] === original[key]) scene[key] = revised[key]
    }
  }
  if (project.poster) {
    for (const key of ['headline', 'body', 'label', 'cta']) {
      if (project.poster[key] === previous.poster[key]) project.poster[key] = next.poster[key]
    }
  }
  if (project.creative?.source === 'Studio planner') {
    project.creative.assumptions = next.creative.assumptions
    project.creative.concept = next.creative.concept
    project.creative.approach = next.creative.approach
    if (previous.motion.style!==next.motion.style) {
      for (const beat of project.creative.beats||[]) {
        const layout=project.scenes.find(s=>s.id===beat.id)?.layout
        if (beat.note===(previous.motion.style==='cinetic'?shotDirection:beatNotes)[layout])
          beat.note=(next.motion.style==='cinetic'?shotDirection:beatNotes)[layout]||beat.note
      }
    }
  }
  if (project.displayName && project.name !== next.name) delete project.displayName
  for (const key of ['name','objective','description','audience','notes','url','cta']) project[key] = next[key]
}
