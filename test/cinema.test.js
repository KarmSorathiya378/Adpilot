import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtemp,rm,readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {videoRequest,videoService} from '../footage.js'
import {planCampaign} from '../public/campaign.js'
import {decodeBackup,encodeBackup} from '../public/backup.js'
import {exportManifest} from '../public/workshop.js'
import {composition} from '../public/composition.js'
import {renderProject} from '../render.js'

const prompt='Follow a paper glider over a rain-soaked observatory at dusk. A fox uncurls on the roof.'
const params={cinema:{mode:'raw',prompt},aspect:'9:16',seconds:4}
const campaign=()=>planCampaign({name:'Relay',description:'Relay helps teams track deadlines.',aspect:'9:16',notes:'Cinematic copper and cyan trails. Slow camera roll.'})

test('arbitrary prompts pass through to H3, without the scene planner or draft data',()=>{
  const body=videoRequest({...params,assets:['private']})
  assert.deepEqual(body.content,[{type:'text',text:prompt}])
  assert.equal(body.generate_audio,false)
  assert.equal(body.ratio,'9:16')
  const plate=videoRequest({...params,aspect:'4:5',cinema:{mode:'minimax',prompt}})
  assert.ok(plate.content[0].text.startsWith(prompt))
  assert.equal(plate.ratio,'3:4')
  for(const seconds of [1,3,5.5,16,60]) assert.throws(()=>videoRequest({...params,seconds}))
  for(const cinema of [{mode:'raw',prompt:''},{mode:'local',prompt},{mode:'raw',prompt,url:'other'}])
    assert.throws(()=>videoRequest({...params,cinema}))
})

test('cinematic briefs default to a deterministic local render and round-trip',async()=>{
  const p=campaign()
  const restored=decodeBackup(encodeBackup(p))
  assert.equal(restored.cinema.mode,'local')
  assert.deepEqual(exportManifest(restored,'video'),exportManifest(p,'video'))
  const svg=composition(restored,restored.scenes[1],1)
  assert.equal(svg,composition(p,p.scenes[1],1))
  assert.notEqual(svg,composition(p,p.scenes[1],2))
  restored.cinema.prompt='Six ribbons of green light'
  assert.notEqual(svg,composition(restored,restored.scenes[1],1))
  restored.cinema.mode='minimax'
  assert.deepEqual(decodeBackup(encodeBackup(restored)).cinema,restored.cinema)
  await assert.rejects(renderProject(restored,720,'never.mp4'),/Generate footage/)
  restored.cinema.mode='unknown'
  assert.throws(()=>decodeBackup(encodeBackup(restored)))
})

test('unavailable, unapproved, failed and unsafe jobs cannot fall back or fetch arbitrary media',async t=>{
  const service=videoService('fake')
  await assert.rejects(videoService('').start({...params,approved:true}),/MINIMAX_API_KEY/)
  await assert.rejects(service.start(params),/Confirm/)
  await assert.rejects(service.status({ticket:'bad'}),/Unknown/)
  const responses=[{task_id:'1'},{task:{status:'failed'}},{task_id:'2'},{task:{status:'succeeded',content:{url:'https://untrusted.invalid/clip.mp4'}}}]
  t.mock.method(globalThis,'fetch',async()=>Response.json(responses.shift()))
  const first=await service.start({...params,approved:true})
  assert.equal((await service.status(first)).status,'failed')
  const second=await service.start({...params,approved:true})
  await assert.rejects(service.status(second),/host/)
})

test('fixture provider follows the v2 protocol and composites a real MP4 with a silent campaign',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'adpilot-video-'))
  t.after(()=>rm(dir,{force:true,recursive:true}))
  const file=join(dir,'fixture.mp4')
  execFileSync('ffmpeg',['-loglevel','error','-f','lavfi','-i','color=c=red:s=180x320:d=4','-c:v','libx264',file])
  const approved={...params,cinema:{mode:'minimax',prompt},approved:true}
  const service=videoService('fake')
  let polls=0
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    if(String(url)==='https://cdn.hailuoai.com/movie.mp4'){
      assert.ok(!opts.headers)
      return new Response(await readFile(file))
    }
    assert.equal(opts.headers.Authorization,'Bearer fake')
    if(opts.method==='POST'){
      assert.equal(url,'https://api.minimax.io/v2/video_generation')
      assert.deepEqual(JSON.parse(opts.body),videoRequest(approved))
      return Response.json({task_id:'4421'})
    }
    assert.equal(url,'https://api.minimax.io/v2/query/video_generation/4421')
    return Response.json({task:{status:polls++?'succeeded':'running',content:{url:'https://cdn.hailuoai.com/movie.mp4'}}})
  })
  const job=await service.start(approved)
  assert.equal((await service.status(job)).status,'running')
  assert.equal((await service.status(job)).status,'succeeded')
  const clip=join(dir,'generated.mp4')
  const signal=AbortSignal.timeout(60000)
  await assert.rejects(service.download(job.ticket,params,clip,signal),/changed/)
  await service.download(job.ticket,approved,clip,signal)
  const p=campaign()
  p.cinema=approved.cinema
  for(const scene of p.scenes)scene.duration=1
  const path=join(dir,'out.mp4')
  await renderProject(p,720,path,signal,clip)
  const {streams}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,nb_frames,width,height,duration,avg_frame_rate','-of','json',path]))
  assert.deepEqual(streams,[{codec_name:'h264',width:720,height:1280,nb_frames:'120',duration:'4.000000',avg_frame_rate:'30/1'}])
  const pixels=execFileSync('ffmpeg',['-v','error','-ss','0.6','-i',path,'-frames:v','1','-vf','scale=180:320','-pix_fmt','rgb24','-f','rawvideo','-'])
  assert.ok(pixels[0]>200 && pixels[2]<40)
  assert.ok(pixels.some((n,i)=>i%3===2 && n>180),'campaign type over provider plate')
})
