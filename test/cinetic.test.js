import { test } from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { planCampaign, updateBrief, reviseCreative } from '../public/campaign.js'
import { composition, posterComposition } from '../public/composition.js'
import { directMotion } from '../public/direction.js'
import { bands, shotDirection } from '../public/cinetic.js'
import { exportManifest } from '../public/workshop.js'
import { encodeBackup, decodeBackup } from '../public/backup.js'
import { FORMATS, validateProject } from '../public/project.js'

const brief={name:'Beam',description:'Beam lets teams run checks in parallel in one shared workspace.',
  notes:'Cinematic launch with Cinetic Studio',cta:'Get Beam',url:'https://example.com/download',aspect:'9:16'}

test('Cinetic is opt-in, directs the campaign and survives brief edits',()=>{
  const p=planCampaign(brief)
  assert.equal(p.motion.style,'cinetic')
  assert.equal(p.cinema,undefined)
  assert.equal(directMotion('cimetic launch').style,'cinetic')
  assert.equal(directMotion('without Cinetic').style,'classic')
  assert.equal(p.scenes[0].body,'checks')
  assert.equal(p.scenes[2].headline,'Run them in parallel')
  assert.equal(p.scenes.at(-1).body,'example.com/download')
  assert.equal(p.creative.beats[1].note,shotDirection.product)
  assert.deepEqual(p.scenes.map(s=>s.transition),['cut','bands','bands','bands'])
  assert.equal(reviseCreative({scope:'scene',instruction:'Use bands',scene:p.scenes[0]}).patch.transition,'bands')
  const restored=decodeBackup(encodeBackup(p))
  for(const kind of ['poster','video']) assert.deepEqual(exportManifest(restored,kind),exportManifest(p,kind))
  p.scenes[1].headline='Edited title'
  updateBrief(p,{notes:'Fast kinetic typography.'})
  assert.equal(p.motion.style,'kinetic')
  assert.equal(p.scenes[1].headline,'Edited title')
  assert.equal(p.scenes[0].body,'')
})

test('band boundaries exchange two complete plates at exact endpoints',async()=>{
  const one='<rect width="120" height="80" fill="#ff0000"/>'
  const two='<rect width="120" height="80" fill="#0000ff"/>'
  const frame=t=>bands(120,80,t,6,'swap',one,two)
  assert.equal(frame(0),one)
  assert.equal(frame(1),two)
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="120" height="80">${frame(.5)}</svg>`
  const pixels=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer()
  let red=0,blue=0
  for(let i=0;i<pixels.length;i+=4) {
    red+=Number(pixels[i]===255)
    blue+=Number(pixels[i+2]===255)
  }
  assert.ok(red>2000 && blue>2000)
})

test('capture fidelity, escaping, phone typography and steady CTA across ratios',async()=>{
  const p=planCampaign({...brief,name:'Northsea'})
  const bytes=await sharp({create:{width:48,height:27,channels:3,background:'#e12252'}}).png().toBuffer()
  const data='data:image/png;base64,'+bytes.toString('base64')
  const id=crypto.randomUUID()
  p.assets=[{id,data,name:'capture.png',kind:'image'}]
  p.scenes[0].assetId=p.scenes[1].assetId=p.poster.assetId=id
  p.scenes[2].headline='Review <changes> & ship'
  validateProject(p)
  for(const aspect of Object.keys(FORMATS)) {
    p.aspect=p.poster.aspect=aspect
    const paint=(i,t)=>composition(p,p.scenes[i],t,{width:180,height:320})
    assert.match(paint(0,1.6),/>Northsea<\/tspan>/)
    assert.match(paint(1,1.6),/>workspace<\/tspan>/)
    assert.ok(paint(1,1).includes(data))
    assert.ok(posterComposition(p).includes(data))
    assert.ok(!paint(2,2).includes('<changes>'))
    assert.equal(paint(3,1.81),paint(3,2.98))
    for(const [i,t] of [[0,.85],[1,.22],[1,2.3],[2,1.2],[3,2.6]]) {
      const svg=paint(i,t)
      assert.doesNotMatch(svg,/NaN|Infinity|undefined/)
      await sharp(Buffer.from(svg)).png().toBuffer()
    }
  }
})
