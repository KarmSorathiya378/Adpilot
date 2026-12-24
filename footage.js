// MiniMax Video v2. The browser receives an opaque ticket, never a provider key,
// signed media URL or credentials. A finished task can be exported again.
import { randomUUID } from 'node:crypto'
import { createWriteStream } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import { validateCinema } from './public/project.js'

const origin='https://api.minimax.io/v2'
const maxBytes=100*1024*1024
const ttl=2*60*60*1000

export function videoRequest({cinema,aspect,seconds}) {
  validateCinema(cinema)
  if (cinema.mode==='local') throw Error('Local previews do not require a provider.')
  if (!Number.isInteger(seconds) || seconds<4 || seconds>15)
    throw Error('MiniMax H3 requires a timeline between 4 and 15 seconds.')
  if (!['16:9','9:16','4:5','1:1'].includes(aspect)) throw Error('Unsupported format.')
  const direction=cinema.mode==='raw' ? cinema.prompt :
    cinema.prompt+'\nCreate a continuous cinematic background plate. Keep the center uncluttered for compositing. No text, logos, interfaces or product screens. No audio.'
  return {
    model:'MiniMax-H3', content:[{type:'text',text:direction}],
    resolution:'768P', duration:seconds, ratio:aspect==='4:5'?'3:4':aspect,
    generate_audio:false, response_format:'task',
  }
}

function trustedMedia(value) {
  let url
  try { url=new URL(value) } catch { throw Error('Missing MiniMax media URL.') }
  const extra=process.env.MINIMAX_MEDIA_HOST
  const match=['minimax.io','hailuoai.com','minimaxi.com'].some(d=>url.hostname===d || url.hostname.endsWith('.'+d))
  if(url.protocol!=='https:' || url.username || url.password || url.port || (!match && url.hostname!==extra))
    throw Error('Unrecognized MiniMax media host. Review MINIMAX_MEDIA_HOST on the server.')
  return url
}

export function videoService(key) {
  const jobs=new Map()
  async function api(path,body) {
    if (!key) throw Error('MiniMax is unavailable. Configure MINIMAX_API_KEY on the server.')
    const res=await fetch(origin+path,{
      method:body?'POST':'GET', headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
      body:body?JSON.stringify(body):undefined,redirect:'error',signal:AbortSignal.timeout(30000),
    }).catch(()=>{throw Error('MiniMax did not respond. Check the provider dashboard before resubmitting.')})
    if (!res.ok) throw Error('MiniMax request failed (HTTP '+res.status+'). Check the provider account.')
    return res.json()
  }
  function lookup(ticket) {
    const job=jobs.get(ticket)
    if (!job || job.expires<Date.now()) throw Error('Unknown or expired video ticket. Check MiniMax before starting another job.')
    return job
  }
  async function start({approved,...params}) {
    const body=videoRequest(params)
    if (approved!==true) throw Error('Confirm provider credit use before generating.')
    for (const [id,job] of jobs) if(job.expires<Date.now()) jobs.delete(id)
    if (jobs.size>=64) throw Error('Too many recent video jobs. Try again later.')
    const {task_id}=await api('/video_generation',body)
    if(typeof task_id!=='string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(task_id))
      throw Error('MiniMax returned no task ID. Check the provider dashboard.')
    const ticket=randomUUID()
    jobs.set(ticket,{id:task_id,request:JSON.stringify(body),expires:Date.now()+ttl})
    return {ticket,status:'queued'}
  }
  async function status({ticket}) {
    const job=lookup(ticket)
    if (job.media) return {status:'succeeded'}
    const {task}=await api('/query/video_generation/'+job.id)
    if (!['queued','running','succeeded','cancelled','failed'].includes(task?.status))
      throw Error('Unexpected MiniMax job status.')
    if (task.status==='succeeded') job.media=trustedMedia(task.content?.url)
    return {status:task.status}
  }
  async function download(ticket,params,target,signal) {
    const job=lookup(ticket)
    if (job.request!==JSON.stringify(videoRequest(params))) throw Error('The prompt or format has changed. Generate a matching clip.')
    if (!job.media) throw Error('The generated video is not ready yet.')
    const res=await fetch(job.media,{redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(120000)])})
    if (!res.ok || !res.body || Number(res.headers.get('content-length'))>maxBytes)
      throw Error('The generated video expired, failed to download or exceeded 100 MB.')
    async function* bounded(stream) {
      let size=0,header=Buffer.alloc(0)
      for await (const bytes of stream) {
        size+=bytes.length
        if(size>maxBytes) throw Error('Generated video exceeds 100 MB.')
        if (header.length<12) {
          header=Buffer.concat([header,bytes.subarray(0,12-header.length)])
          if(header.length>=12 && header.toString('ascii',4,8)!=='ftyp') throw Error('Expected MP4 media.')
        }
        yield bytes
      }
      if(size<12) throw Error('Empty video response.')
    }
    await pipeline(res.body,bounded,createWriteStream(target,{flags:'wx',mode:0o600}),{signal})
  }
  return {start,status,download}
}
