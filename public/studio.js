import { STYLES, DEVICES, PACES, DEFAULT_DIRECTION } from './direction.js'
import { FORMATS, IMAGE_LAYOUTS, LAYOUTS, OBJECTIVES, TRANSITIONS, MAX_ASSETS, MAX_DURATION, MAX_SCENES, durationOf, makeScene, qualityChecks, sceneAt, validateProject } from './project.js'
import { composition, escape } from './composition.js'
import { planCampaign, updateBrief } from './campaign.js'
import { editHistory } from './history.js'
import { decodeBackup, encodeBackup } from './backup.js'
import { createDemo } from './demo.js'
import { timeline, timecode } from './timeline.js'
import { setupWorkshop, request } from './workshop.js'

const icons = {
  "undo": "m9 5-6 6 6 6M4 11h10a6 6 0 0 1 6 6v2",
  "redo": "m15 5 6 6-6 6m5-6H10a6 6 0 0 0-6 6v2",
  "chat": "M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-1-2V6a2 2 0 0 1 2-2ZM8 9h8m-8 4h5",
  "grid": "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  "list": "M9 6h12M9 12h12M9 18h12M3 6h1m-1 6h1m-1 6h1",
  "music": "M9 17V6l12-3v11M9 10l12-3M9 18a3 2.5 0 1 1 0-.1M21 15a3 2.5 0 1 1 0-.1",
  "video": "M2 5h13v14H2zM15 10l6-4v12l-6-4",
  "compass": "M21.5 12a9.5 9.5 0 1 1 0-.1M17 7l-3 7-7 3 3-7Z",
  "poster": "M5 3h14v18H5zM9 7h6m-6 4h3m-7 6 4-3 3 2 3-3 4 3",
  "help": "M21 12a9 9 0 1 1 0-.1M9 9c0-4 6-4 6 0 0 2-3 2-3 5m0 3v.1",
  "minus": "M5 12h14",
  "volume": "M3 9h4l5-4v14l-5-4H3Zm13 0q3 3 0 6m3-9q6 6 0 12",
  "muted": "M3 9h4l5-4v14l-5-4H3Zm13 0 6 6m0-6-6 6",
  "type": "M5 8V5h14v3m-7-3v14m-4 0h8",
  "cut": "M9 6a3 3 0 1 1 0-.1M9 18a3 3 0 1 1 0-.1M8 8l12 12M8 16 20 4",
  "copy": "M8 8h12v13H8zM16 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2",
  "trash": "M3 6h18M9 6V3h6v3m-9 0 1 15h10l1-15m-8 4v7m4-7v7",
  "fit": "M4 5v14M20 5v14M7 12h10m-7-3-3 3 3 3m4-6 3 3-3 3",
  "cloud": "M7 18H6a4 4 0 0 1-.9-7.9 6 6 0 0 1 11.6-2A5 5 0 0 1 18 18h-1M9 16l2 2 4-4",
  "download": "M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4",
  "chevron": "m9 6 6 6-6 6",
  "layers": "m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5",
  "image": "M3 4h18v16H3zM10.5 9A1.5 1.5 0 1 1 10.5 8.9M4 17l5-4 3 2 4-5 5 5",
  "plus": "M12 5v14M5 12h14",
  "upload": "M12 16V4m-4 4 4-4 4 4M4 16v4h16v-4",
  "ratio": "M3 5h18v14H3zM7 11V9h3m7 4v2h-3",
  "previous": "M5 6v12m13-12-9 6 9 6V6Z",
  "next": "M19 6v12M6 6l9 6-9 6V6Z",
  "play": "m9 5 11 7-11 7Z",
  "pause": "M8 5h2v14H8zM15 5h2v14h-2z",
  "fullscreen": "M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5",
  "sliders": "M4 7h4m4 0h8M4 17h8m4 0h4M12 7a2 2 0 1 1 0-.1M16 17a2 2 0 1 1 0-.1",
  "check": "M21 12a9 9 0 1 1 0-.1M8 12l2.5 2.5L16 9",
  "more": "M6 12a1 1 0 1 1 0-.1M13 12a1 1 0 1 1 0-.1M20 12a1 1 0 1 1 0-.1",
  "close": "m6 6 12 12M18 6 6 18",
  "sparkles": "m10 3 2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6Zm9 12v6m-3-3h6"
}
const $ = id=>document.getElementById(id)
const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="${['previous','play','pause','next'].includes(key)?'currentColor':'none'}"><path d="${icons[key]}"/></svg>`
document.querySelectorAll('[data-icon]').forEach(node=>{ node.innerHTML=icon(node.dataset.icon) })
const options=(map,value)=>Object.entries(map).map(([k,v])=>`<option value="${escape(k)}"${k===value?' selected':''}>${escape(v)}</option>`).join('')
const formats=Object.fromEntries(Object.keys(FORMATS).map(ratio=>[ratio,ratio]))
const small=i=>String(i+1).padStart(2,'0')
const history=editHistory()
const drafts=new Map()
const assetSources=new Map()
let project, selected=0, position=0, animation, playbackStart, playing=false, audioSource=null, toastTimer
const current=()=>project.scenes[selected]
const audio=$('preview-audio')
const tracks=timeline({assetSources,getProject:()=>project,showAudio:()=>library('audio')})
const database=new Promise((resolve,reject)=>{
  const db=indexedDB.open('adpilot',1)
  db.onupgradeneeded=()=>db.result.createObjectStore('projects',{keyPath:'project.id'})
  db.onsuccess=()=>resolve(db.result)
  db.onerror=()=>reject(db.error)
})
async function transaction(action) {
  const db=await database
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('projects','readwrite')
    const result=action(tx.objectStore('projects'))
    tx.oncomplete=()=>resolve(result.result)
    tx.onabort=()=>reject(tx.error)
  })
}
function announce(message) {
  const el=$('toast')
  clearTimeout(toastTimer)
  el.textContent=message
  el.hidden=false
  toastTimer=setTimeout(()=>{el.hidden=true},4000)
}
let saveVersion=0
async function persist() {
  $('undo').disabled=!history.canUndo
  $('redo').disabled=!history.canRedo
  const version=++saveVersion
  const record={project:structuredClone(project),updated:Date.now()}
  drafts.set(project.id,record)
  $('save-text').textContent='Saving…'
  try {
    await transaction(store=>store.put(record))
    if(version===saveVersion) $('save-text').textContent='Saved locally'
  } catch {
    $('save-text').textContent='Session only'
    announce('Storage unavailable. Back up your draft from Projects before leaving.')
  }
}
function save(field) {
  history.record(project,field)
  void persist()
}
function restore(redo) {
  pause()
  const id=current().id
  project=history.restore(project,redo)
  const found=project.scenes.findIndex(scene=>scene.id===id)
  selected=found<0?Math.min(selected,project.scenes.length-1):found
  refresh()
  selectScene(selected)
  void persist()
}
function library(key) {
  for (const item of ['scenes','assets','audio']) {
    $(item+'-tab').classList.toggle('active',item===key)
    $(item+'-panel').hidden=item!==key
  }
}
for (const key of ['scenes','assets','audio']) $(key+'-tab').onclick=()=>library(key)
function inspector(key) {
  for (const item of ['checks','inspector']) {
    $(item+'-tab').classList.toggle('active',item===key)
    $(item+'-panel').hidden=item!==key
  }
}
for(const key of ['checks','inspector']) $(key+'-tab').onclick=()=>inspector(key)
function resize() {
  if(!project) return
  const [x,y]=FORMATS[project.aspect].dimensions
  const area=$('preview-body')
  const w=Number($('zoom').value)*Math.max(0,Math.min(area.clientWidth-(area.clientWidth<500?24:56),(area.clientHeight-10)*x/y))
  Object.assign($('preview-frame').style,{width:w+'px',height:w*y/x+'px'})
}
new ResizeObserver(resize).observe($('preview-body'))
function zoom(n) {
  const picker=$('zoom')
  picker.selectedIndex=Math.max(0,Math.min(picker.length-1,picker.selectedIndex+n))
  resize()
  const area=$('preview-body')
  area.scrollTo((area.scrollWidth-area.clientWidth)/2,(area.scrollHeight-area.clientHeight)/2)
}
$('zoom').onchange=()=>zoom(0)
$('zoom-out').onclick=()=>zoom(-1)
$('zoom-in').onclick=()=>zoom(1)
function draw() {
  const {scene,start}=sceneAt(project,position)
  const previewAge=project.motion?.pace==='slow' ? .8 : .5
  const age=!playing && position===start && scene.transition!=='cut' ? previewAge : position-start
  $('preview-frame').innerHTML=composition(project,scene,age,{idPrefix:'preview',assetSources,editing:true})
  $('current-time').textContent=timecode(position)
  $('scrubber').value=position
  $('playhead').style.left=position/durationOf(project)*100+'%'
  if(playing) tracks.follow()
}
function seekAudio() {
  if(audioSource&&Number.isFinite(audio.duration)) audio.currentTime=Math.min(position,audio.duration)
}
function pause() {
  audio.pause()
  playing=false
  cancelAnimationFrame(animation)
  $('play').innerHTML=icon('play')
  $('play').setAttribute('aria-label','Play')
  $('play').title='Play'
}
function tick(time) {
  if(!playing) return
  const end=durationOf(project)
  position=Math.min(end,Math.max(0,(time-playbackStart)/1000))
  const {index}=sceneAt(project,position)
  if(index!==selected) {
    selected=index
    updateSelection()
    renderInspector()
  }
  draw()
  if(position>=end) pause()
  else animation=requestAnimationFrame(tick)
}
function toggle() {
  if(playing) return pause()
  if(position>=durationOf(project)) position=0
  playing=true
  playbackStart=performance.now()-position*1000
  seekAudio()
  if(audioSource&&(!Number.isFinite(audio.duration)||position<audio.duration)) audio.play().catch(()=>announce('Could not play the soundtrack.'))
  $('play').innerHTML=icon('pause')
  $('play').setAttribute('aria-label','Pause')
  $('play').title='Pause'
  animation=requestAnimationFrame(tick)
}
function updateSelection() {
  for(const node of document.querySelectorAll('[data-scene-index]')) {
    const active=Number(node.dataset.sceneIndex)===selected
    node.classList.toggle('selected',active)
    node.setAttribute('aria-current',String(active))
  }
}
function selectScene(index,time) {
  pause()
  selected=Math.max(0,Math.min(index,project.scenes.length-1))
  position=time??project.scenes.slice(0,selected).reduce((total,s)=>total+s.duration,0)
  seekAudio()
  inspector('inspector')
  updateSelection()
  renderInspector()
  draw()
  tracks.follow()
}
$('play').onclick=toggle
$('previous').onclick=()=>selectScene(selected-1)
$('next').onclick=()=>selectScene(selected+1)
$('scrubber').oninput=event=>{
  const time=Number(event.target.value)
  selectScene(sceneAt(project,time).index,time)
}
$('fullscreen').onclick=async()=>{
  try {
    if(document.fullscreenElement) await document.exitFullscreen()
    else await document.querySelector('.preview').requestFullscreen()
  } catch {announce('Full screen unavailable in this view.')}
}
$('mute').onclick=()=>{
  audio.muted=!audio.muted
  $('mute').innerHTML=icon(audio.muted?'muted':'volume')
  $('mute').title=audio.muted?'Unmute preview':'Mute preview'
  $('mute').setAttribute('aria-label',$('mute').title)
}
function media() {
  for (const [data,url] of assetSources) if(!project.assets.some(a=>a.data===data)) {
    URL.revokeObjectURL(url)
    assetSources.delete(data)
  }
  for (const {data} of project.assets) if(!assetSources.has(data)) {
    const [header,encoded]=data.split(',')
    const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
    assetSources.set(data,URL.createObjectURL(new Blob([bytes],{type:header.slice(5,-7)})))
  }
  $('asset-list').innerHTML=project.assets.map(item=>`<div><img alt="" src="${escape(assetSources.get(item.data))}"><span>${escape(item.name)}</span>
    <button class="icon" aria-label="Remove ${escape(item.name)}" data-remove="${item.id}">${icon('close')}</button></div>`).join('')
  const track=project.audio
  if(audioSource!==track?.data) {
    audio.pause()
    audioSource=track?.data
    if(track) audio.src=track.data
    else {audio.removeAttribute('src');audio.load()}
    void tracks.setAudio(track?Uint8Array.from(atob(track.data.split(',')[1]),c=>c.charCodeAt(0)):null,track?.name)
  }
  $('audio-controls').hidden=!track
  $('audio-name').textContent=track?.name||''
  $('audio-volume').value=(track?.volume??.45)*100
  audio.volume=track?.volume??.45
}
for (const [field,values] of Object.entries({
  style:STYLES, device:DEVICES, pace:Object.fromEntries(Object.keys(PACES).map(v=>[v,v])),
  count:{1:'1',2:'2',3:'3',4:'4',5:'5',6:'6'}
})) {
  const input=$('motion-'+field)
  input.innerHTML=options(values)
  input.onchange=()=>{
    pause()
    project.motion={...DEFAULT_DIRECTION,...project.motion,[field]:field==='count'?Number(input.value):input.value}
    refresh()
    save()
  }
}

function describeCinema() {
  const mode=project.cinema?.mode
  $('cinema-mode').value=mode||''
  $('cinema-options').hidden=!mode
  $('cinema-prompt').value=project.cinema?.prompt||''
  $('cinema-info').textContent=mode==='local'
    ? 'Procedural preview of colors, light trails and camera motion. Choose MiniMax for free-form video.'
    : 'Preview and poster use local lighting. MiniMax generates footage at export for 4–15 seconds. '+(mode==='raw'?'No titles or images will be added.':'AdPilot adds your titles and real images over the footage.')
  $('style-field').hidden=Boolean(mode)
  $('pace-field').hidden=Boolean(mode)
  $('motion-options').hidden=mode?mode==='raw':(project.motion||DEFAULT_DIRECTION).style==='classic'
  const cinetic=project.motion?.style==='cinetic'
  $('device-field').hidden=cinetic&&!mode
  $('crew-size').hidden=Boolean(mode)||(!cinetic&&project.motion?.style!=='arcade')
  $('count-name').textContent=cinetic?'Extra bands':'Characters'
}
$('cinema-mode').onchange=e=>{
  pause()
  const mode=e.target.value
  if (mode) project.cinema={mode,prompt:project.cinema?.prompt||project.notes||project.description||project.name}
  else delete project.cinema
  refresh()
  save()
}
$('cinema-prompt').onchange=e=>{
  if (!project.cinema) return
  const prompt=e.target.value.trim()
  if (!prompt) {
    e.target.value=project.cinema.prompt
    return announce('Enter a visual prompt.')
  }
  project.cinema.prompt=prompt
  refresh()
  save()
}
function renderInspector() {
  const motion=project.motion||DEFAULT_DIRECTION
  for (const field of Object.keys(DEFAULT_DIRECTION)) $('motion-'+field).value=motion[field]
  describeCinema()
  const scene=current()
  $('scene-number').textContent=small(selected)
  for(const key of ['title','label','headline','body','layout','transition','duration']) $('scene-'+key).value=scene[key]
  $('ink-control').hidden=scene.layout!=='photo'
  $('scene-ink').value=scene.ink||'dark'
  $('scene-asset').innerHTML=options({'':'None',...Object.fromEntries(project.assets.filter(a=>a.kind==='image').map(a=>[a.id,a.name]))},scene.assetId)
  $('scene-asset').disabled=!IMAGE_LAYOUTS.has(scene.layout)
  $('brand-accent').value=project.accent
  $('scene-menu').hidden=true
  $('act-0').disabled=selected===0
  $('act-1').disabled=selected===project.scenes.length-1
  $('act-2').disabled=$('duplicate').disabled=project.scenes.length>=MAX_SCENES||durationOf(project)+scene.duration>MAX_DURATION
  $('act-3').disabled=$('delete').disabled=project.scenes.length===1
  $('split').disabled=scene.duration<2||project.scenes.length>=MAX_SCENES
}
function refresh(fields=true) {
  media()
  $('project-name').textContent=project.displayName||project.name
  $('aspect').value=project.aspect
  $('scene-count').textContent=project.scenes.length
  $('scene-list').innerHTML=project.scenes.map((scene,i)=>{
    const item=project.assets.find(a=>scene.assetId===a.id)
    const thumb=scene.layout==='photo'&&item?`<img alt="" draggable="false" src="${escape(assetSources.get(item.data))}">`:
      composition(project,scene,project.motion?.pace==='slow' ? .8 : .5,{idPrefix:'thumb'+i,assetSources})
    return `<button draggable="true" class="scene-card" data-scene-index="${i}"><span class="scene-thumb">${thumb}<small>${small(i)}</small></span>
      <span class="scene-info"><span class="scene-title">${escape(scene.title)}</span><small>${scene.duration}.0s</small></span></button>`
  }).join('')
  $('add-scene').disabled=project.scenes.length>=MAX_SCENES||durationOf(project)>=MAX_DURATION
  const checks=qualityChecks(project)
  $('quality-list').innerHTML=(checks.length?checks:['All storyboard checks passed.']).map(m=>`<li>${escape(m)}</li>`).join('')
  $('checks-tab').lastElementChild.textContent='Checks'+(checks.length?' · '+checks.length:'')
  tracks.render()
  updateSelection()
  if(fields) renderInspector()
  resize()
  draw()
}
function loadProject(next) {
  pause()
  project=structuredClone(validateProject(next))
  history.reset(project)
  selected=position=0
  library('scenes')
  inspector('inspector')
  tracks.reset()
  refresh()
  void persist()
}
function changeScene(key,value) {
  pause()
  const scene=current()
  if(key==='duration') {
    const start=sceneAt(project,position).start
    value=Math.max(1,Math.min(30,MAX_DURATION-durationOf(project)+scene.duration,Math.round(Number(value)||scene.duration)))
    position=Math.min(position,start+value-.01)
  }
  if(key==='title') value=value.trim()||'Untitled scene'
  scene[key]=value
  if(key==='layout'&&!IMAGE_LAYOUTS.has(value)) scene.assetId=null
  refresh(!['headline','body','label'].includes(key))
  save(scene.id+key)
}
for(const key of ['headline','body','label']) $('scene-'+key).oninput=e=>changeScene(key,e.target.value)
for(const key of ['layout','duration','transition','title','ink']) $('scene-'+key).onchange=e=>changeScene(key,e.target.value)
$('scene-asset').onchange=e=>changeScene('assetId',e.target.value||null)
$('brand-accent').oninput=e=>{project.accent=e.target.value;refresh(false);save('accent')}
$('aspect').innerHTML=options(formats)
$('aspect').onchange=e=>{pause();project.aspect=e.target.value;refresh();save()}
$('scene-transition').innerHTML=options(TRANSITIONS)
$('scene-layout').innerHTML=options(LAYOUTS)
function changeOrder(action,to) {
  pause()
  const scene=current()
  const scenes=project.scenes
  if(action==='move') {
    scenes.splice(to,0,...scenes.splice(selected,1))
    selected=to
  } else if(action==='delete') {
    scenes.splice(selected,1)
    selected=Math.min(selected,scenes.length-1)
  } else if(action==='split') {
    const cut=Math.round(position-sceneAt(project,position).start)
    if(cut<1||cut>=scene.duration) return announce('Move the playhead inside the scene before splitting.')
    scenes.splice(++selected,0,makeScene({...scene,id:crypto.randomUUID(),duration:scene.duration-cut,transition:'cut'}))
    scene.duration=cut
  } else if(action==='duplicate') {
    scenes.splice(++selected,0,makeScene({...scene,id:crypto.randomUUID(),title:scene.title.slice(0,43)+' copy'}))
  } else scenes.splice(++selected,0,makeScene({duration:Math.min(3,MAX_DURATION-durationOf(project))}))
  selectScene(selected)
  refresh()
  save()
}
$('act-0').onclick=()=>changeOrder('move',selected-1)
$('act-1').onclick=()=>changeOrder('move',selected+1)
$('act-2').onclick=$('duplicate').onclick=()=>changeOrder('duplicate')
$('act-3').onclick=$('delete').onclick=()=>changeOrder('delete')
$('split').onclick=()=>changeOrder('split')
$('add-scene').onclick=()=>changeOrder('add')
$('scene-menu-button').onclick=()=>$('scene-menu').hidden=!$('scene-menu').hidden
document.addEventListener('click',event=>{if(!event.target.closest('#scene-menu-button')) $('scene-menu').hidden=true})
$('scene-view').onclick=()=>{
  const grid=$('scene-list').classList.toggle('grid')
  $('scene-view').innerHTML=icon(grid?'list':'grid')
  $('scene-view').setAttribute('aria-pressed',String(grid))
}
for(const id of ['scene-list','timeline-clips']) $(id).onclick=e=>{
  const node=e.target.closest('[data-scene-index]')
  if(node) selectScene(Number(node.dataset.sceneIndex))
}
const list=$('scene-list')
let moving
list.ondragstart=e=>{moving=e.target.closest('.scene-card')?.dataset.sceneIndex;e.dataTransfer.effectAllowed='move'}
list.ondragover=e=>{if(moving!=null)e.preventDefault()}
list.ondragend=()=>{moving=null}
list.ondrop=e=>{
  e.preventDefault()
  const target=e.target.closest('.scene-card')
  if(moving==null||!target) return
  selected=Number(moving)
  moving=null
  changeOrder('move',Number(target.dataset.sceneIndex))
}
$('undo').onclick=()=>restore(false)
$('redo').onclick=()=>restore(true)
document.addEventListener('keydown',e=>{
  if(!project||document.querySelector('dialog[open]')||e.target.closest('input,textarea,select'))return
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();restore(e.shiftKey)}
  if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();toggle()}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();selectScene(selected+(e.key==='ArrowLeft'?-1:1))}
  if(e.key==='Escape') $('scene-menu').hidden=true
})

function dataURL(blob) {
  return new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result)
    reader.onerror=()=>reject(reader.error)
    reader.readAsDataURL(blob)
  })
}
let kind='image'
for(const key of ['image','logo']) $('upload-'+key).onclick=()=>{kind=key;$('asset-file').click()}
$('asset-file').onchange=async e=>{
  const file=e.target.files[0]
  e.target.value=''
  if(!file)return
  const target=project, scene=current(), type=kind
  let bitmap
  try {
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>10000000) throw Error('Use a PNG, JPEG or WebP under 10 MB.')
    bitmap=await createImageBitmap(file)
    const ratio=Math.min(1,1440/Math.max(bitmap.width,bitmap.height))
    const canvas=document.createElement('canvas')
    canvas.width=Math.max(1,Math.round(bitmap.width*ratio))
    canvas.height=Math.max(1,Math.round(bitmap.height*ratio))
    canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
    const data=canvas.toDataURL('image/webp',.82)
    if(data.length>600000) throw Error('Choose a smaller image.')
    if(target!==project) return
    const assets=project.assets.filter(a=>type!=='logo'||a.kind!=='logo')
    if(assets.length>=MAX_ASSETS)throw Error('Remove an image to make room.')
    const id=crypto.randomUUID()
    project.assets=[...assets,{id,kind:type,name:file.name.slice(0,100),data}]
    if(type==='image'&&IMAGE_LAYOUTS.has(scene.layout)) scene.assetId=id
    if(type==='image'&&project.poster&&!project.poster.assetId) project.poster.assetId=id
    refresh()
    save()
    announce('Image added.')
  } catch(error){announce(error.message)} finally {bitmap?.close()}
}
$('asset-list').onclick=e=>{
  const id=e.target.closest('[data-remove]')?.dataset.remove
  if(!id)return
  project.assets=project.assets.filter(item=>item.id!==id)
  for(const scene of [...project.scenes,project.poster])if(scene?.assetId===id)scene.assetId=null
  refresh()
  save()
}
$('upload-audio').onclick=()=>$('audio-file').click()
$('audio-file').onchange=async e=>{
  const file=e.target.files[0], target=project
  e.target.value=''
  if(!file)return
  if(file.size>2000000)return announce('Choose music under 2 MB.')
  try {
    const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer())
    const header=new TextDecoder().decode(bytes)
    const format=header.startsWith('RIFF')&&header.endsWith('WAVE')?'wav':header.startsWith('ID3')||(bytes[0]===255&&(bytes[1]&224)===224)?'mpeg':null
    if(!format)throw Error('Use an MP3 or WAV file.')
    const data=await dataURL(new Blob([file],{type:'audio/'+format}))
    if(target!==project)return
    pause()
    project.audio={name:file.name.slice(0,110),data,volume:.45}
    media()
    save()
    announce('Soundtrack added.')
  } catch(error){announce(error.message)}
}
audio.onloadedmetadata=seekAudio
$('audio-volume').oninput=e=>{
  if(project.audio){audio.volume=project.audio.volume=Number(e.target.value)/100;save('volume')}
}
$('remove-audio').onclick=()=>{project.audio=null;media();save()}

const dialog=key=>$(key+'-dialog')
function show(key) {
  pause()
  const d=dialog(key)
  d.querySelector('.message').textContent=''
  d.showModal()
}
for(const d of document.querySelectorAll('dialog')) d.querySelector('.close').onclick=()=>d.close()
$('help').onclick=()=>show('help')
$('home').onclick=$('open-projects').onclick=()=>{
  $('project-filter').value=''
  $('project-list').innerHTML=[...drafts.values()].sort((a,b)=>b.updated-a.updated).map(({project:item})=>
    `<button data-project="${escape(item.id)}">${icon('video')} <strong>${escape(item.displayName||item.name)}</strong><small>${item.aspect} · ${timecode(durationOf(item))}</small></button>`).join('')
  show('projects')
}
$('project-list').onclick=e=>{
  const id=e.target.closest('[data-project]')?.dataset.project
  if(!id)return
  dialog('projects').close()
  loadProject(drafts.get(id).project)
}
$('project-filter').oninput=e=>{
  for(const node of $('project-list').children)node.hidden=!node.textContent.toLowerCase().includes(e.target.value.toLowerCase())
}
$('aura-example').onclick=()=>{dialog('projects').close();loadProject(createDemo())}
$('orbit-example').onclick=()=>{
  dialog('projects').close()
  loadProject(planCampaign({name:'Orbit',description:'Orbit helps teams plan releases and track progress in a shared workspace.',cta:'Start your free trial'}))
}
$('save-backup').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([encodeBackup(project)],{type:'application/json'}))
  a.download=project.name.replace(/[^a-z0-9]+/ig,'-').toLowerCase()+'.adpilot.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('restore-backup').onclick=()=>$('backup-file').click()
$('backup-file').onchange=async e=>{
  const file=e.target.files[0]
  e.target.value=''
  if(!file)return
  try {
    if(file.size>7000000)throw Error('Choose a backup up to 7 MB.')
    const next=decodeBackup(await file.text())
    if(!dialog('projects').open)return
    dialog('projects').close()
    loadProject(next)
    announce('Restored as a separate project.')
  } catch (err){dialog('projects').querySelector('.message').textContent=err.message}
}
const form=$('brief')
let editing=false, ai=false
form.elements.aspect.innerHTML=options({auto:'Choose for me',...formats})
form.elements.objective.innerHTML=options({auto:'Choose for me',...OBJECTIVES})
function brief(edit) {
  editing=edit
  form.reset()
  $('brief-details').open=edit
  $('brief-title').textContent=edit?'Campaign brief':'New campaign'
  $('brief-submit').textContent=edit?'Save brief':'Create campaign'
  $('brief-options').hidden=edit
  form.querySelector('.ai-mode').hidden=edit||!ai
  if(edit)for(const key of ['description','name','audience','cta','objective','url','notes'])form.elements[key].value=project[key]||''
  show('brief')
}
$('quick-campaign').onclick=()=>brief(false)
$('project-name').onclick=()=>brief(true)
$('new-project').onclick=()=>{dialog('projects').close();brief(false)}
form.onsubmit=async event=>{
  event.preventDefault()
  const fields=Object.fromEntries(new FormData(form))
  $('brief-submit').disabled=true
  try {
    if(editing) {
      updateBrief(project,fields)
      refresh()
      save()
    } else {
      const next=fields.mode==='ai'&&ai?await request('/api/plan',{brief:fields}):planCampaign(fields)
      if(!dialog('brief').open)return
      loadProject(next)
      announce('Video storyboard and poster draft created.')
    }
    dialog('brief').close()
  } catch(error) {dialog('brief').querySelector('.message').textContent=error.message}
  finally {$('brief-submit').disabled=false}
}
async function start() {
  try {
    const records=await transaction(store=>store.getAll())
    for(const item of records) drafts.set(item.project.id,item)
  } catch { /* Storage failure is reported on first save. */ }
  const latest=[...drafts.values()].sort((a,b)=>b.updated-a.updated)[0]?.project
  loadProject(latest||createDemo())
  setupWorkshop({getProject:()=>project,current,selectScene,show,dialog,assetSources,options,formats,save,persist,refresh,loadProject,announce})
  document.querySelector('.workspace').inert=false
  document.querySelector('.topbar').inert=false
  if(location.hash==='#new') {
    window.history.replaceState(null,'',location.pathname)
    brief(false)
  }
  fetch('/api/capabilities').then(r=>r.json()).then(data=>{
    ai=Boolean(data.ai)
    $('export-form').dataset.minimax=String(Boolean(data.minimax))
    $('reference-status').textContent=data.references?.web||data.references?.youtube?'Search the last 30 days of public references.':'Live search requires a configured search provider. You can add a public link below.'
    for(const label of document.querySelectorAll('.ai-mode')) label.hidden=!ai||(label.closest('#brief')&&editing)
  }).catch(()=>{})
}
document.querySelector('.workspace').inert=true
document.querySelector('.topbar').inert=true
start().catch(error=>announce(error.message))
