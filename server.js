import { timingSafeEqual } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { createFeedback } from './feedback.js'
import { DIRECTIONS, validatePoster } from './public/campaign.js'
import { videoService } from './footage.js'
import { durationOf, validateProject } from './public/project.js'
import { normalizeAssets, renderPoster, renderProject } from './render.js'
import { capabilities, planAI, reviseAI, searchReferences } from './providers.js'

const token=process.env.ADPILOT_ACCESS_TOKEN
if (process.env.NODE_ENV==='production' && (!token || token.length<24)) throw Error('Set a private ADPILOT_ACCESS_TOKEN of at least 24 characters.')
const feedback=createFeedback()
const video=videoService(process.env.MINIMAX_API_KEY)
const scripts = 'cinetic generation cinema direction stage motion project campaign references theme history backup demo composition timeline studio workshop welcome'.split(' ')
const publicFiles = new Map([
  ['/', ['index.html', 'text/html']], ['/welcome',['welcome.html','text/html']],
  ['/style.css',['style.css','text/css']], ['/brand.svg',['brand.svg','image/svg+xml']],
  ...scripts.map(name=>['/'+name+'.js',[name+'.js','text/javascript']]),
])
const json = (res,status,value) => {
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'})
  res.end(JSON.stringify(value))
}
function authorized(req) {
  if (!token) return true
  const expected=Buffer.from('Basic '+Buffer.from('studio:'+token).toString('base64'))
  const actual=Buffer.from(req.headers.authorization||'')
  return expected.length===actual.length && timingSafeEqual(expected,actual)
}
async function readRequest(req, max) {
  if (req.headers['sec-fetch-site']==='cross-site' || req.headers['content-type']?.split(';')[0]!=='application/json') throw Error('Use a same-origin JSON request.')
  const chunks=[]
  let size=0
  for await (const chunk of req.iterator({destroyOnReturn:false})) {
    size+=chunk.length
    if (size>max) throw Error('Request too large.')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}
const limits=new Map()
let busy=false
async function exportArtifact(req,res,kind) {
  if (busy) return json(res,429,{error:'Another render is running. Try again shortly.'})
  busy=true
  const stop = new AbortController()
  res.once('close',()=>stop.abort())
  const signal=AbortSignal.any([stop.signal,AbortSignal.timeout(900000)])
  let directory
  try {
    const {project:manifest,quality,ticket}=await readRequest(req,6_500_000)
    if (![720,1080].includes(quality)) throw Error('Choose 720p or 1080p.')
    validateProject(manifest)
    if (manifest.theme!==undefined && (typeof manifest.theme!=='string'||!Object.hasOwn(DIRECTIONS,manifest.theme))) throw Error('Unknown theme.')
    if (kind==='poster') validatePoster(manifest)
    const project=await normalizeAssets(manifest)
    let output, size, footage
    if (kind==='video' && project.cinema && project.cinema.mode!=='local') {
      directory=await mkdtemp(join(tmpdir(),'adpilot-'))
      footage=join(directory,'source.mp4')
      await video.download(ticket,{cinema:project.cinema,aspect:project.aspect,seconds:durationOf(project)},footage,signal)
    }
    try {
      if (kind==='poster') {
        output=await renderPoster(project,quality)
        size=output.length
      } else {
        directory??=await mkdtemp(join(tmpdir(),'adpilot-'))
        output=join(directory,'video.mp4')
        await renderProject(project,quality,output,signal,footage)
        size=(await stat(output)).size
      }
      signal.throwIfAborted()
    } catch { throw Error('Could not render this project. Check your media and try again.') }
    const {token,revision}=feedback.issue({kind,manifest,quality})
    const base=project.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'adpilot'
    const filename=base+(kind==='poster'?'-poster.png':'.mp4')
    res.writeHead(200,{'Content-Type':kind==='poster'?'image/png':'video/mp4','Content-Length':size,
      'Content-Disposition':'attachment; filename="'+filename+'"','Cache-Control':'no-store',
      'X-AdPilot-Artifact':token,'X-AdPilot-Revision':revision})
    if (kind==='poster') res.end(output)
    else await pipeline(createReadStream(output),res)
  } finally {
    busy=false
    if (directory) await rm(directory,{force:true,recursive:true})
  }
}
const routes = new Map([
  ['/api/cinema/start',[video.start,3]],['/api/cinema/status',[video.status,60]],
  ['/api/references',[searchReferences,20]],['/api/plan',[planAI,12]],['/api/revise',[reviseAI,12]],
  ['/api/feedback',[data=>feedback.submit(data),40]],
])
const server=createServer({requestTimeout:30000},async(req,res)=>{
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: data:; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; form-action 'self'")
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Referrer-Policy','no-referrer')
  const route=req.url.split('?')[0]
  try {
    if (route==='/api/health' && req.method==='GET') return json(res,200,{ok:true})
    if ((route==='/'||route.startsWith('/api/')) && !authorized(req)) {
      res.setHeader('WWW-Authenticate','Basic realm="AdPilot"')
      return json(res,401,{error:'Studio invitation required.'})
    }
    if (req.method==='GET' && route==='/api/capabilities') return json(res,200,capabilities)
    if (req.method==='POST' && (routes.has(route)||['/api/export','/api/export/poster'].includes(route))) {
      const [handler,limit]=routes.get(route)||[null,10]
      const times=(limits.get(route)||[]).filter(t=>Date.now()-t<60000)
      if (times.length>=limit) return json(res,429,{error:'Wait a minute and try again.'})
      limits.set(route,[...times,Date.now()])
      if (!handler) return await exportArtifact(req,res,route.endsWith('poster')?'poster':'video')
      const payload=await readRequest(req,35000)
      return json(res,200,await handler(payload))
    }
    if (['GET','HEAD'].includes(req.method)&&publicFiles.has(route)) {
      const [file,type]=publicFiles.get(route)
      const body=await readFile(new URL('./public/'+file,import.meta.url))
      res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Content-Length':body.length,'Cache-Control':'no-cache'})
      return res.end(req.method==='HEAD'?undefined:body)
    }
    json(res,404,{error:'Page not found.'})
  } catch (error) {
    if (res.destroyed||res.headersSent) return
    json(res,422,{error:error.constructor===Error&&!error.code?error.message:'Check your request and try again.'})
  }
})
server.listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1')
