import { cineticFrame } from './cinetic.js'
import { cinemaFrame } from './cinema.js'
import { matte, motionFrame } from './motion.js'
import { DIRECTIONS, posterFor } from './campaign.js'
import { FORMATS, IMAGE_DATA, outputDimensions } from './project.js'

export const escape = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]))

export function words(value, columns) {
  const lines = []
  for (const paragraph of value.split('\n')) {
    let line = ''
    for (const token of paragraph.trim().split(/\s+/)) {
      const chunks = Array.from(token.matchAll(new RegExp(`.{1,${columns}}`, 'gu')), match => match[0])
      for (const part of chunks) {
        if (line && [...line, ' ', ...part].length > columns) {
          lines.push(line)
          line = ''
        }
        line += line ? ` ${part}` : part
      }
    }
    if (line) lines.push(line)
  }
  return lines
}

export function textBlock(lines, { x, y, size, fill, weight = 400, align = 'start', leading = 1.14 }) {
  return `<text x="${x}" y="${y}" fill="${fill}" font-family="DejaVu Sans, sans-serif" font-size="${size}" font-weight="${weight}" text-anchor="${align}">${lines.map((line, index) =>
    `<tspan x="${x}" dy="${index ? size * leading : 0}">${escape(line)}</tspan>`).join('')}</text>`
}

export function imageTag(src, x, y, width, height, { allowBlob = false, fit = 'xMidYMid meet' } = {}) {
  if (!IMAGE_DATA.test(src ?? '') && !(allowBlob && src?.startsWith('blob:'))) return ''
  return `<image xlink:href="${escape(src)}" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="${fit}"/>`
}

function fitCopy(scene, { x, top, width, height, fill, bodyColor, size, bodySize, centered }) {
  const align = centered ? 'middle' : 'start'
  const wrap = (text, pixels, factor) => words(text, Math.max(1, Math.floor(width / (pixels * factor))))
  let title, body, used
  for (;;) {
    title = wrap(scene.headline, size, .565)
    body = wrap(scene.body, bodySize, .60)
    used = title.length * size + (body.length ? 21 + body.length * bodySize * 1.23 : 0)
    if (used <= height || size <= 14) break
    size -= 2
    bodySize = Math.min(bodySize, size * .62)
  }
  const y = top + (height - used) / 2
  return `<g letter-spacing="${-size*.06}">${textBlock(title, { x, y: y + size*.8, size, weight: 700, fill, leading: .99, align })}</g>
    ${textBlock(body, { x, y: y + title.length * size + bodySize + 21, size: bodySize, fill: bodyColor, leading: 1.23, align })}`
}

export function composition(project, scene, time = 0, {
  width, height, idPrefix = 'frame', assetSources, editing = false, transparent = false,
} = {}) {
  const [w,h] = outputDimensions(project.aspect,720)
  const compact = w/h < 1.3
  const x = compact ? 49 : 83
  const palette = DIRECTIONS[project.theme] || DIRECTIONS.midnight
  const source = item => item && (assetSources?.get(item.data) || item.data)
  const props = { allowBlob: Boolean(assetSources) }
  const image = source(project.assets.find(item => item.id === scene.assetId))
  const logo = source(project.assets.find(item => item.kind === 'logo'))
  const age = Math.max(0,Math.min(scene.duration,time))
  if(project.cinema) {
    return cinemaFrame(project,scene,age,{w,h,width,height,idPrefix,image,logo,props,transparent},{words,textBlock,imageTag,escape})
  }
  if (project.motion?.style==='cinetic' && scene.layout!=='photo') {
    return cineticFrame(project,scene,age,{w,h,width,height,idPrefix,logo,props,source},{words,textBlock,imageTag,escape})
  }
  if (project.motion && project.motion.style!=='classic' && scene.layout!=='photo') {
    return motionFrame(project,scene,age,{w,h,width,height,idPrefix,image,logo,props},{words,textBlock,imageTag,escape})
  }
  const enter = Math.min(1,age/.45)
  const lift = scene.transition === 'rise' ? Math.round((1-enter)**3*34) : 0
  const labelSize = Math.min(29,705/Math.max(1,scene.label.length))
  const accent = project.accent
  let background, copy
  if (scene.layout === 'photo') {
    const light = scene.ink === 'light'
    const fill = light ? '#fffaf4' : '#181512'
    const shade = light ? '#100e16' : '#fff2df'
    const scale = 1 + age / scene.duration * .035
    const src = imageTag(image,0,0,w,h,{...props,fit:compact?'xMaxYMid slice':'xMidYMid slice'})
    const mark = logo ? imageTag(logo,x,50,138,60,props) : !scene.label ? '' : `<g fill="${fill}">
      ${[11,25,38,24,15].map((height,i)=>`<rect x="${x+8*i}" y="${82-height/2}" width="5" height="${height}" rx="2.5"/>`).join('')}
      <g letter-spacing="3">${textBlock([scene.label], { x:x+51, y:82+labelSize*.35, size:labelSize, fill, weight:700 })}</g></g>`
    background = `<rect width="100%" height="100%" fill="${shade}"/>
      <g transform="translate(${(1-scale)*w*.7} ${(1-scale)*h*.5}) scale(${scale})">${src}</g>
      <defs><linearGradient id="${idPrefix}-shade" x2="${compact?0:1}" y2="${compact?1:0}">
        <stop stop-color="${shade}" stop-opacity="${compact?.52:light?.65:.07}"/>
        <stop offset="${compact?.35:.55}" stop-color="${shade}" stop-opacity="0"/>
        ${compact?`<stop offset=".72" stop-color="${shade}" stop-opacity=".74"/>`:''}
        <stop offset="1" stop-color="${shade}" stop-opacity="${compact?.99:0}"/>
      </linearGradient></defs>
      <rect width="100%" height="100%" fill="url(#${idPrefix}-shade)"/>${mark}`
    copy = fitCopy(scene,{x,top:compact?h*.57:150,width:compact?w-2*x:566,height:compact?h*.39:448,
      fill,bodyColor:fill,size:compact?80:98,bodySize:28})
  } else {
    const featured = ['orbit','action','product'].includes(scene.layout)
    const product = scene.layout === 'product'
    const artX = compact ? x : w*.53
    const artY = compact ? 117 : h*.18
    const aw = w-artX-x
    const ah = compact ? h*.43-54 : h*.64
    const drift = Math.sin(age*.7)*9
    const brand = project.name.split(' — ')[0]
    const mark = logo ? imageTag(logo,x,43,130,53,props) :
      textBlock([brand.slice(0,38)],{x,y:78,size:Math.min(27,(w-2*x)/Math.max(1,brand.length*.73)),weight:700,fill:palette.text})
    const art = image ? imageTag(image,artX+9,artY+12,aw-18,ah-24,props) :
      product && editing ? textBlock(['Add a product screenshot'],{x:artX+aw/2,y:artY+ah/2,align:'middle',size:22,fill:palette.text}) :
      `<g fill="none" stroke="${accent}" transform="translate(${artX+aw/2} ${artY+ah/2}) rotate(${drift})">
        ${Array.from({length:18},(_,i)=>`<ellipse rx="${Math.min(aw,ah)*.44}" ry="${Math.min(aw,ah)*.18}" stroke-width="2" stroke-opacity="${.24+i*.03}" transform="rotate(${i*8})"/>`).join('')}
      </g>`
    background = `<defs><radialGradient id="${idPrefix}-wash" cx="78%" cy="35%" r="80%">
      <stop stop-color="${palette.surface}"/><stop offset="1" stop-color="${palette.background}"/></radialGradient></defs>
      <rect width="100%" height="100%" fill="url(#${idPrefix}-wash)"/>
      ${mark}<path d="M${x} ${h-48}H${w-x}" stroke="${palette.muted}" stroke-opacity=".26"/>
      ${featured?`<g transform="translate(0 ${product?0:drift})">
       ${product?`<rect x="${artX}" y="${artY}" width="${aw}" height="${ah}" rx="20" fill="${palette.surface}" stroke="${accent}" stroke-opacity=".42"/>`:''}
       ${art}</g>`:''}`
    const centered = compact || !featured
    const left = centered ? w/2 : x
    const top = compact && featured ? artY+ah+65 : h*.27
    const maxWidth = centered ? w-x*2 : w*.44
    copy = textBlock([scene.label],{x:left,y:top-10,size:18,weight:700,fill:accent,align:centered?'middle':'start'}) +
      fitCopy(scene,{x:left,top:top+10,width:maxWidth,height:h-top-95,centered,size:compact?64:90,bodySize:24,fill:palette.text,bodyColor:palette.muted})
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width||w}" height="${height||h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escape(scene.headline)}">
    ${background}<g transform="translate(0 ${lift})" opacity="${scene.transition==='rise'? .18+.82*enter : 1}">${copy}</g>
    ${scene.transition==='fade'?`<rect width="100%" height="100%" opacity="${1-enter}"/>`:''}
    ${matte(scene.transition,w,h,enter,accent)}
  </svg>`
}

export function posterComposition(project,{quality=1080,assetSources}={}) {
  const poster = posterFor(project)
  const [width,height] = outputDimensions(poster.aspect,quality)
  const layout = {showcase:'product',typography:'statement',split:'orbit',photo:'photo'}[poster.layout]
  const body = [poster.body,poster.cta].filter(Boolean).join('\n')
  return composition({...project,aspect:poster.aspect},{...poster,layout,body,duration:1,transition:'cut'},.8,
    {width,height,idPrefix:'poster',assetSources})
}
