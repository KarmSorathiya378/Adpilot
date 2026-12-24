import { test } from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { planCampaign, updateBrief } from '../public/campaign.js'
import { directMotion } from '../public/direction.js'
import { composition, posterComposition } from '../public/composition.js'
import { FORMATS, validateProject, outputDimensions } from '../public/project.js'
import { encodeBackup, decodeBackup } from '../public/backup.js'
import { exportManifest } from '../public/workshop.js'
import { basis } from '../public/stage.js'

const brief = {
  name:'Relay', description:'Relay lets teams review code in parallel in one desktop workspace.',
  cta:'Download Relay', url:'https://www.example.com/download?source=demo#cta',
}
const notes='Fast gamified 3D with three animated agents and a rotating laptop.'

test('creative notes control animation, speed, cast, device and transitions without changing claims',()=>{
  const control=planCampaign(brief)
  const p=planCampaign({...brief,notes})
  assert.equal(control.motion.style,'classic')
  assert.deepEqual(p.motion,{style:'arcade',pace:'fast',count:3,device:'laptop'})
  assert.deepEqual(p.scenes.map(s=>s.transition),['cut','sweep','iris','shutter'])
  assert.equal(p.scenes[2].headline,'Review code in parallel')
  assert.equal(p.scenes[2].body,'')
  assert.equal(p.poster.headline,p.scenes[2].headline)
  assert.equal(p.scenes.at(-1).body,'example.com/download')
  assert.equal(p.url,brief.url)
  assert.equal(planCampaign({description:'Create a 3D ad. '+brief.description}).motion.style,'dimensional')
  assert.equal(directMotion('motion graphics without 3D').style,'kinetic')
  assert.equal(directMotion('Gamified 3D without characters').style,'dimensional')
  assert.equal(directMotion('No motion, no robots.').style,'classic')
})

test('brief revisions preserve manual copy and unchanged controls',()=>{
  const p=planCampaign({...brief,notes})
  p.scenes[0].headline='Reviewed together'
  p.motion.count=6
  updateBrief(p,{notes:notes.replace('Fast','Slow')+' Use iris transitions.'})
  assert.equal(p.motion.pace,'slow')
  assert.equal(p.motion.count,6)
  assert.equal(p.scenes[0].headline,'Reviewed together')
  assert.equal(p.scenes[1].transition,'iris')
  updateBrief(p,{notes:'Motion graphics with kinetic type.'})
  assert.equal(p.motion.style,'kinetic')
  assert.equal(p.motion.device,'panel')
})

test('restore and export preserve validated motion and accept legacy drafts',()=>{
  const p=planCampaign({...brief,notes})
  const restored=decodeBackup(encodeBackup(p))
  for (const kind of ['video','poster']) {
    const manifest=validateProject(exportManifest(restored,kind))
    assert.deepEqual(manifest.motion,p.motion)
    assert.equal(composition(manifest,manifest.scenes[2],2),composition(p,p.scenes[2],2))
  }
  for(const patch of [{style:'constructor'},{count:0},{count:1.1},{count:7},{pace:'warp'},{device:[]},{custom:'script'}]){
    const invalid={...p,motion:{...p.motion,...patch}}
    assert.throws(()=>decodeBackup(encodeBackup(invalid)))
    assert.throws(()=>validateProject(exportManifest(invalid,'video')))
  }
  const old=planCampaign(brief)
  delete old.motion
  const legacy=decodeBackup(encodeBackup(old))
  assert.equal(legacy.motion,undefined)
  assert.equal(composition(old,old.scenes[1],1),composition(legacy,legacy.scenes[1],1))
})

test('projected model axes stay orthonormal while the camera turns',()=>{
  for(const yaw of [-.52,0,1,Math.PI]){
    const axes=Object.values(basis(yaw,-.36))
    for (const a of axes) for (const b of axes) {
      const dot=a.reduce((sum,v,i)=>sum+v*b[i],0)
      assert.ok(Math.abs(dot-(a===b?1:0))<1e-9)
    }
  }
})

test('animation survives rasterization across all sizes, with safe text and the supplied image', async()=>{
  const input=await sharp({create:{width:20,height:10,channels:3,background:'#ff0000'}}).png().toBuffer()
  const data='data:image/png;base64,'+input.toString('base64')
  const p=planCampaign({...brief,notes})
  const id=crypto.randomUUID()
  p.assets=[{id,kind:'image',name:'source.png',data}]
  p.poster.assetId=id
  p.scenes[1].assetId=id
  p.scenes[2].headline='<x> & y'
  for (const aspect of Object.keys(FORMATS)){
    p.aspect=p.poster.aspect=aspect
    const poster=posterComposition(p,{quality:720})
    assert.ok(poster.includes(data))
    const {width,height}=await sharp(Buffer.from(poster)).metadata()
    assert.deepEqual([width,height],outputDimensions(aspect,720))
    for (const style of ['arcade','dimensional','kinetic']) {
      p.motion.style=style
      for (const s of p.scenes) {
        const svg=composition(p,s,1)
        assert.doesNotMatch(svg,/NaN|Infinity|<x>/)
        if (s.layout==='product') assert.ok(svg.includes(data))
        assert.notEqual(svg,composition(p,s,1.25))
      }
      const raster=t=>sharp(Buffer.from(composition(p,p.scenes[2],t,{width:144,height:144}))).raw().toBuffer()
      const first=await raster(1)
      assert.equal(first.equals(await raster(1.5)),false)
    }
  }
})
