// Prompts select bounded geometry and timing parameters, never executable code.
export const STYLES = {classic:'Classic', cinetic:'Cinetic Studio', arcade:'Arcade 3D', dimensional:'Studio 3D', kinetic:'Motion graphics'}
export const PACES = {slow:0.65, normal:1, fast:1.45}
export const DEVICES = {laptop:'Laptop', panel:'Floating panel'}
export const DEFAULT_DIRECTION = {style:'classic', pace:'normal', count:4, device:'panel'}

export function validDirection(d) {
  return d && typeof d==='object' && !Array.isArray(d) &&
    Object.keys(d).every(key=>Object.hasOwn(DEFAULT_DIRECTION,key)) &&
    typeof d.style==='string' && Object.hasOwn(STYLES,d.style) &&
    typeof d.pace==='string' && Object.hasOwn(PACES,d.pace) &&
    typeof d.device==='string' && Object.hasOwn(DEVICES,d.device) &&
    Number.isInteger(d.count) && d.count>=1 && d.count<=6
}

export function directMotion(value) {
  const raw=value.toLowerCase().replace(/\b(?:three[- ]dimensional|3[- ]d)\b/g,'3d')
  if (/\b(?:static (?:shots?|slides?|only)|no (?:animation|motion)|classic only)\b/.test(raw)) return {...DEFAULT_DIRECTION}
  const text=raw.replace(/\b(?:no|without|avoid)\s+(?:any\s+)?(?:3d|gam\w*|arcade|robots?|characters?|laptops?|fast|slow)\b/g,'')
  const flat=/\b(?:2d only|no 3d|without 3d|avoid 3d)\b/.test(raw)
  const noCast=/\b(?:no|without|avoid) (?:any )?(?:robots?|characters?|mascots?)\b/.test(raw)
  const game=/\b(?:arcade|game[- ](?:like|inspired|style)|gaming|gamif\w*|video game|animated (?:agents?|robots?)|pixel art)\b/.test(text)
  const depth=/\b(?:3d|rotating (?:laptop|screen|product)|orbiting|isometric)\b/.test(text)
  const type=/\b(?:kinetic|motion graphics?|animated (?:text|typography)|dynamic transitions?)\b/.test(text)
  let style='classic'
  if(type || game) style='kinetic'
  if(!flat && depth) style='dimensional'
  if(!flat && game && !noCast) style='arcade'
  if(/\b(?:cinetic|cimetic)(?: studio)?\b/.test(text) && !/\b(?:no|without|avoid) (?:cinetic|cimetic)\b/.test(text)) style='cinetic'
  const pace=/\b(?:fast|rapid|energetic|snappy|quick)\b/.test(text)?'fast':
    /\b(?:slow|slower|gentle|calm|relaxed)\b/.test(text)?'slow':'normal'
  const number=/\b(one|two|three|four|five|six|[1-6])\s+(?:(?:animated|ai|coding|3d|robot)\s+)*(?:agents?|bots?|players?|characters?|robots?)\b/.exec(text)?.[1]
  const count=Number(number)||['','one','two','three','four','five','six'].indexOf(number)
  const device=/\b(?:laptop|notebook)\b/.test(text)?'laptop':'panel'
  return {style, pace, count:count>0?count:4, device}
}
