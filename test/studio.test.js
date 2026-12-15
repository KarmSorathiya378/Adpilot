import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { promisify } from 'node:util'
import { execFile } from 'node:child_process'
import sharp from 'sharp'
import { durationOf, validateProject, sceneAt, outputDimensions } from '../public/project.js'
import { planCampaign, reviseCreative, updateBrief } from '../public/campaign.js'
import { encodeBackup, decodeBackup } from '../public/backup.js'
import { editHistory } from '../public/history.js'
import { makeReference } from '../public/references.js'
import { composition } from '../public/composition.js'
import { createFeedback } from '../feedback.js'
import { renderPoster, renderProject, normalizeAssets } from '../render.js'

const campaign = () => planCampaign({description:'Launch Relay, a refined scheduling tool. Relay helps clinics track appointments in one place. Create an Instagram ad.'})
test('short briefs infer settings and support manual durations',()=>{
  const draft=campaign()
  assert.equal(draft.name,'Relay')
  assert.equal(draft.theme,'editorial')
  assert.equal(draft.aspect,'4:5')
  for (const seconds of [15,30,60]) {
    const project=validateProject(planCampaign({...draft,seconds}))
    assert.equal(durationOf(project),seconds)
    assert.equal(sceneAt(project,project.scenes[0].duration).index,1)
  }
})
test('revisions, brief propagation and undo preserve custom edits and receipts',()=>{
  const draft=campaign()
  const scene=draft.scenes[0]
  Object.assign(scene,reviseCreative({scope:'scene',instruction:'headline: Book easily',scene}).patch)
  const history=editHistory()
  history.reset(draft)
  updateBrief(draft,{cta:'Reserve a spot'})
  history.record(draft)
  assert.equal(scene.headline,'Book easily')
  assert.equal(draft.scenes.at(-1).headline,'Reserve a spot')
  draft.exports=[{token:'private'}]
  const previous=history.restore(draft,false)
  assert.equal(previous.exports[0].token,'private')
  assert.equal(previous.cta,'Learn more')
  assert.equal(history.restore(previous,true).cta,'Reserve a spot')
})
test('portable drafts keep permitted links, omit receipts and reject malformed input',()=>{
  const draft=campaign()
  draft.references=[makeReference({url:'https://example.com/p?utm_source=test',notes:'Study type.'})]
  draft.exports=[{token:'private-token'}]
  const encoded=encodeBackup(draft)
  assert.doesNotMatch(encoded,/private-token/)
  const result=decodeBackup(encoded)
  assert.notEqual(result.id,draft.id)
  assert.deepEqual(result.scenes,draft.scenes)
  assert.equal(result.references[0].url,'https://example.com/p')
  assert.throws(()=>decodeBackup('invalid'))
  draft.references[0].url='javascript:alert(1)'
  assert.throws(()=>decodeBackup(encodeBackup(draft)))
  draft.scenes[0].ink='invalid'
  assert.throws(()=>validateProject(draft))
})
test('full bleed text and image render in all four ratios',async()=>{
  const draft=campaign()
  const id=crypto.randomUUID()
  const img=await sharp({create:{width:320,height:180,channels:3,background:'#fa8960'}}).jpeg().toBuffer()
  draft.assets=[{id,kind:'image',name:'sample',data:'data:image/jpeg;base64,'+img.toString('base64')}]
  Object.assign(draft.scenes[0],{assetId:id,layout:'photo',label:'A < B',headline:'Sound,\nredefined.'})
  const normalized=await normalizeAssets(validateProject(draft))
  for (const aspect of ['16:9','9:16','1:1','4:5']) {
    normalized.aspect=aspect
    const svg=composition(normalized,normalized.scenes[0])
    assert.match(svg,/>redefined\.<\/tspan>/)
    assert.match(svg,/A &lt; B/)
    assert.doesNotMatch(svg,/NaN/)
    const {width,height}=await sharp(Buffer.from(svg)).metadata()
    assert.deepEqual([width,height],outputDimensions(aspect,720))
  }
})
test('PNG, H.264 MP4 and durable feedback',async()=>{
  const directory=await mkdtemp(join(tmpdir(),'adpilot-test-'))
  try {
    const manifest=campaign()
    manifest.scenes=[{...manifest.scenes[0],duration:1}]
    const file=join(directory,'test.mp4')
    await renderProject(manifest,720,file)
    const {stdout}=await promisify(execFile)('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height','-of','json',file])
    assert.deepEqual(JSON.parse(stdout).streams[0],{codec_name:'h264',width:720,height:900})
    const png=await sharp(await renderPoster(manifest,1080)).metadata()
    assert.deepEqual([png.format,png.width,png.height],['png',1080,1350])
    const store=createFeedback(directory)
    for (const kind of ['poster','video']) {
      const {token}=store.issue({manifest,kind,quality:720})
      const response={token,rating:3,category:'design',reason:'Improve spacing above the headline.'}
      store.submit(response)
      assert.throws(()=>store.submit(response))
    }
    store.close()
    const reopened=createFeedback(directory)
    assert.equal(reopened.report().reviews.length,2)
    reopened.close()
  } finally {await rm(directory,{recursive:true,force:true})}
})
