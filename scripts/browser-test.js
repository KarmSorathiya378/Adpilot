import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { spawn, execFileSync } from 'node:child_process'
import { mkdtemp, mkdir, rm, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const scratch=await mkdtemp(join(tmpdir(),'adpilot-browser-'))
const base='http://127.0.0.1:3914'
const app=spawn(process.execPath,['server.js'],{env:{
  PATH:process.env.PATH,HOST:'127.0.0.1',PORT:'3914',ADPILOT_DATA_DIR:scratch,
},stdio:'inherit'})
let browser
try {
  await mkdir('screenshots',{recursive:true})
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true})
  const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true})
  const errors=[]
  page.on('pageerror',error=>{errors.push(error.message);console.error(error.message)})
  page.setDefaultTimeout(12000)
  const click=selector=>page.locator(selector).click()
  const shot=async name=>{
    await page.waitForTimeout(360)
    await page.screenshot({path:'screenshots/'+name+'.png'})
  }
  for(let i=0;i<40;i++){
    if(await fetch(base+'/api/health').then(r=>r.ok).catch(()=>false))break
    await new Promise(resolve=>setTimeout(resolve,200))
  }
  await page.goto(base+'/welcome')
  await page.waitForSelector('#sample-nav button')
  await shot('welcome')
  await click('#sample-play')
  await page.waitForSelector('[aria-label="Pause sample"]')
  await click('#sample-play')
  await click('.landing-nav a.secondary')
  await page.waitForSelector('.scene-card')
  assert.equal(await page.locator('.scene-card').count(),5)
  await shot('studio')
  await click('[data-mode="light"]')
  await page.reload()
  await page.waitForSelector('.scene-card')
  assert.equal(await page.locator('html').getAttribute('data-theme'),'light')
  await shot('light')
  await click('#play')
  await page.waitForFunction(()=>document.getElementById('preview-audio').currentTime>0)
  await click('#play')
  await page.dragAndDrop('.scene-card[data-scene-index="0"]','.scene-card[data-scene-index="2"]')
  assert.equal(await page.locator('.scene-title').first().textContent(),'The details')
  await click('#undo')
  await click('#redo')
  await click('#undo')
  await page.locator('#scrubber').evaluate(el=>{el.value=2;el.dispatchEvent(new Event('input'))})
  await click('#split')
  assert.equal(await page.locator('.scene-card').count(),6)
  await click('#undo')
  await click('#time-in')
  await click('#fit-timeline')
  await click('#home')
  await click('#projects-dialog summary')
  const backup=page.waitForEvent('download')
  await click('#save-backup')
  await (await backup).saveAs(join(scratch,'draft.json'))
  await page.setInputFiles('#backup-file',join(scratch,'draft.json'))
  await page.waitForSelector('#projects-dialog',{state:'hidden'})
  assert.match(await page.innerText('#project-name'),/Restored/)
  for(const width of [320,390,768,901,1024,1280,1440]){
    await page.setViewportSize({width,height:900})
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width)
    if(width===390)await shot('mobile')
    for(const id of ['#home','#open-direction','#open-references','#open-poster','#quick-campaign','#open-feedback','#open-export']){
      await click(id)
      assert.ok(await page.locator('dialog[open]').evaluate(el=>el.scrollWidth<=el.clientWidth+2),id+' overflow '+width)
      await page.keyboard.press('Escape')
    }
  }
  console.log('Verified the demo, theme persistence, scene operations, backup restore and seven viewport sizes.')
  // Package only the fictional sample and public UI. Never export user drafts from a test.
  await click('#home')
  await click('#aura-example')
  for(const kind of ['poster','video']){
    await click(kind==='poster'?'#open-poster':'#open-export')
    const download=page.waitForEvent('download',{timeout:240000})
    await click(kind==='poster'?'#poster-form button':'#export-submit')
    const filename=kind==='poster'?'screenshots/aura-pro.png':'screenshots/aura-pro.mp4'
    await (await download).saveAs(filename)
    const {streams}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,duration,width,height','-of','json',filename]))
    if(kind==='video'){
      assert.deepEqual(streams.map(s=>s.codec_name),['h264','aac'])
      assert.equal(streams[0].duration,'20.000000')
      assert.deepEqual([streams[0].width,streams[0].height],[1280,720])
    } else assert.deepEqual([streams[0].width,streams[0].height],[1080,1350])
    await page.waitForSelector('#feedback-dialog[open]')
    await page.keyboard.press('Escape')
  }
  console.log('Verified and saved the Aura Pro sample video and poster.')
  await click('#quick-campaign')
  await page.fill('[name=description]','Launch Relay, a refined tool for clinics. Relay helps teams track appointments. Create an Instagram ad.')
  await click('#brief-submit')
  await page.waitForSelector('#brief-dialog',{state:'hidden'})
  assert.equal(await page.inputValue('#aspect'),'4:5')
  await click('#open-references')
  await page.getByText('Add a reference link').click()
  await page.fill('#reference-add [name=url]','https://www.instagram.com/p/creative-example/?utm_source=preview')
  await page.fill('#reference-add [name=notes]','Keep the headline above the product.')
  await click('#reference-add button')
  await page.waitForSelector('#saved-references a')
  await page.keyboard.press('Escape')
  await click('#open-direction')
  await page.fill('#revision-instruction','headline: Book with confidence')
  await click('#revision-form button')
  await click('#apply-revision')
  await page.keyboard.press('Escape')
  await click('.scene-card[data-scene-index="1"]')
  await click('#assets-tab')
  await page.setInputFiles('#asset-file','screenshots/studio.png')
  await page.waitForSelector('#asset-list img')
  const draft=JSON.parse(await readFile(join(scratch,'draft.json'),'utf8')).draft
  await page.setInputFiles('#audio-file',{name:'sample.wav',mimeType:'audio/wav',buffer:Buffer.from(draft.audio.data.split(',')[1],'base64')})
  await page.waitForFunction(()=>document.querySelector('#audio-name').textContent==='sample.wav')
  for(const kind of ['poster','video']){
    await click(kind==='poster'?'#open-poster':'#open-export')
    const file=page.waitForEvent('download',{timeout:210000})
    await click(kind==='poster'?'#poster-form button':'#export-submit')
    const output=join(scratch,kind)
    await (await file).saveAs(output)
    const {streams}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,duration,width,height','-of','json',output]))
    if(kind==='video'){
      assert.deepEqual(streams.map(s=>s.codec_name),['h264','aac'])
      assert.equal(streams[0].duration,'15.000000')
    } else assert.deepEqual([streams[0].width,streams[0].height],[1080,1350])
    const score=kind==='poster'?3:5
    await page.check('#feedback-dialog [name=rating][value="'+score+'"]')
    await page.fill('#feedback-dialog [name=reason]','The opening could use more contrast.')
    await click('#feedback-form button')
    await page.getByText('Saved '+score+'/5',{exact:false}).waitFor()
    await page.keyboard.press('Escape')
  }
  await page.reload()
  await page.waitForSelector('.scene-card')
  assert.equal(await page.inputValue('#scene-headline'),'Book with confidence')
  await click('#open-feedback')
  assert.equal(await page.locator('[name=artifact] option').count(),2)
  await page.keyboard.press('Escape')
  await click('#quick-campaign')
  await page.fill('#brief [name=description]','Relay helps teams track deadlines. Make a fast gamified 3D ad with three robots and a rotating laptop.')
  await click('#brief-submit')
  await page.waitForSelector('#brief-dialog',{state:'hidden'})
  assert.equal(await page.inputValue('#motion-style'),'arcade')
  assert.equal(await page.inputValue('#motion-device'),'laptop')
  assert.equal(await page.inputValue('#motion-count'),'3')
  assert.equal(await page.inputValue('#motion-pace'),'fast')
  assert.equal(await page.locator('#preview-frame svg g[transform^="matrix"]').count()>0,true)
  await page.selectOption('#motion-count','2')
  await click('#undo')
  assert.equal(await page.inputValue('#motion-count'),'3')
  assert.deepEqual(errors,[])
  console.log('Verified revisions, uploads, references, PNG and MP4 exports, audio and ratings.')
} finally {
  if(browser)await browser.close()
  app.kill()
  await rm(scratch,{recursive:true,force:true})
}
