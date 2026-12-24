import { exportOptions, obtainFootage } from './generation.js'
import { DIRECTIONS, FEEDBACK_CATEGORIES, POSTER_LAYOUTS, planCampaign, posterFor, reviseCreative, validatePoster } from './campaign.js'
import { escape, posterComposition } from './composition.js'
import { MAX_DURATION, durationOf, outputDimensions } from './project.js'
import { makeReference, REFERENCE_FORMATS, REFERENCE_SOURCES } from './references.js'

const $=id=>document.getElementById(id)
const data=form=>Object.fromEntries(new FormData(form))
const entries=list=>Object.fromEntries(list.map(a=>[a.id,a.name]))

async function post(path,payload,signal) {
  const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal})
  if(!response.ok) {
    const problem=await response.json().catch(()=>({}))
    throw new Error(problem.error||'The request failed. Try again.')
  }
  return response
}
export async function request(path,payload,signal) {
  return (await post(path,payload,signal)).json()
}
export function exportManifest(project,kind) {
  const {version,name,aspect,accent,theme,motion,cinema,exampleArtwork,assets,scenes,poster,audio}=project
  return {version,name,aspect,accent,theme,motion,cinema,exampleArtwork,assets,scenes,...(kind==='poster'?{poster}:{audio})}
}
export function setupWorkshop({getProject,current,selectScene,show,dialog,assetSources,options,formats,save,persist,refresh,loadProject,announce}) {
  const status=(key,message)=>dialog(key).querySelector('.message').textContent=message
  const poster=$('poster-form'), feedback=$('feedback-form'), revision=$('revision-form')
  const palettes=Object.fromEntries(Object.entries(DIRECTIONS).map(([k,v])=>[k,v.label]))
  let proposal
  function direction(target=current().id,instruction='') {
    const project=getProject()
    const plan=project.creative
    $('direction-theme').innerHTML=options(palettes,project.theme)
    $('concept').innerHTML=`<small>${escape(plan?.source||'Studio planner')}</small>
      <h3>${escape(plan?.concept||project.name)}</h3><p>${escape(plan?.approach||'')}</p>
      <ul>${(plan?.assumptions||[]).map(note=>`<li>${escape(note)}</li>`).join('')}</ul>
      <details><summary>Shot notes</summary>${project.scenes.map(scene=>{
        const note=plan?.beats.find(b=>b.id===scene.id)?.note||scene.headline
        return `<p><b>${escape(scene.title)}</b> ${escape(note)}</p>`
      }).join('')}</details>`
    $('revision-target').innerHTML=options({...Object.fromEntries(project.scenes.map((scene,i)=>[scene.id,(i+1)+' · '+scene.title])),poster:'Campaign poster'},target)
    $('revision-instruction').value=instruction
    $('revision-proposal').hidden=true
    proposal=null
    if(!dialog('direction').open)show('direction')
  }
  $('open-direction').onclick=()=>direction()
  $('direction-theme').onchange=e=>{
    const p=getProject()
    p.theme=e.target.value
    p.accent=DIRECTIONS[p.theme].accent
    if(p.creative) {
      p.creative.approach=DIRECTIONS[p.theme].approach
      p.creative.concept=planCampaign(p).creative.concept
    }
    save()
    refresh()
    direction()
  }
  $('create-variant').onclick=async event=>{
    const p=getProject()
    const themes=Object.keys(DIRECTIONS)
    const theme=themes[(themes.indexOf(p.theme)+1)%themes.length]
    const {name,description,objective,audience,cta,url,aspect,notes}=p
    const brief={name,description,objective,audience,cta,url,aspect,notes,theme,seconds:durationOf(p)<=20?15:durationOf(p)<=40?30:60}
    const button=event.currentTarget
    let next
    button.disabled=true
    try {
      const references=(p.references||[]).map(item=>({notes:item.notes}))
      next=$('variant-mode').value==='ai'?await request('/api/plan',{brief,references}):planCampaign(brief)
      if(p!==getProject()||!dialog('direction').open)return
    } catch(err){status('direction',err.message);return} finally {button.disabled=false}
    next.displayName=p.name+' · '+DIRECTIONS[theme].label+' variant'
    next.references=p.references||[]
    next.motion=p.motion||next.motion
    if(p.cinema) next.cinema={...p.cinema}
    next.assets=p.assets
    next.audio=p.audio
    next.poster.assetId=p.poster?.assetId||p.assets.find(a=>a.kind==='image')?.id||null
    for(const scene of next.scenes) {
      const match=p.scenes.find(s=>s.layout===scene.layout && s.assetId)
      if(match) scene.assetId=match.assetId
      else if(scene.layout==='product') scene.assetId=next.poster.assetId
    }
    dialog('direction').close()
    loadProject(next)
    announce('Campaign variant created.')
  }
  revision.oninput=()=>{proposal=null;$('revision-proposal').hidden=true;status('direction','')}
  revision.onsubmit=async e=>{
    e.preventDefault()
    const p=getProject()
    const target=$('revision-target').value
    const scope=target==='poster'?'poster':'scene'
    const item=scope==='poster'?posterFor(p):p.scenes.find(scene=>scene.id===target)
    const instruction=$('revision-instruction').value
    const ai=revision.elements.mode.value==='ai'
    const button=revision.querySelector('button')
    button.disabled=true
    try {
      const result=ai?await request('/api/revise',{current:item,instruction}):reviseCreative({scope,instruction,scene:item,poster:item})
      if(!dialog('direction').open||p!==getProject()||target!==$('revision-target').value||instruction!==$('revision-instruction').value)return
      if(!result)return status('direction','Try “make this 5 seconds”, “headline: Book a demo” or “use a typography poster”.')
      proposal={target,...result}
      $('revision-proposal').querySelector('p').textContent=result.reason+' '+Object.entries(result.patch).map(([key,value])=>key+' → '+value).join(' · ')
      $('revision-proposal').hidden=false
    } catch(err){status('direction',err.message)} finally {button.disabled=false}
  }
  $('apply-revision').onclick=()=>{
    if(!proposal)return
    const {target,patch}=proposal
    const p=getProject()
    if(target==='poster') p.poster={...posterFor(p),...patch}
    else {
      const i=p.scenes.findIndex(scene=>scene.id===target)
      if(patch.duration&&durationOf(p)-p.scenes[i].duration+patch.duration>MAX_DURATION)return status('direction','The video can be up to 90 seconds.')
      Object.assign(p.scenes[i],patch)
      selectScene(i)
    }
    proposal=null
    $('revision-proposal').hidden=true
    refresh()
    save()
    status('direction','Revision applied.')
  }

  const search=$('reference-search')
  search.elements.source.innerHTML=options(REFERENCE_SOURCES)
  search.elements.format.innerHTML=options(REFERENCE_FORMATS)
  let results=[]
  function references() {
    const saved=getProject().references||[]
    const render=(item,i,pinned)=>`<article><a href="${escape(item.url)}" target="_blank" rel="noreferrer">${escape(item.title)}</a>
      <p>${escape(REFERENCE_SOURCES[item.source])} · ${escape(item.publisher||'')} ${escape(item.publishedAt?.slice(0,10)||'Date unavailable')}</p>
      ${pinned?`<label>Design notes<textarea data-note="${i}" rows="2" maxlength="400">${escape(item.notes)}</textarea></label>`:''}
      <button class="secondary" data-index="${i}">${pinned?'Remove':'Save'}</button></article>`
    $('saved-references').innerHTML=saved.map((v,i)=>render(v,i,true)).join('')||'<p>No references saved yet.</p>'
    $('reference-results').innerHTML=results.map((v,i)=>render(v,i,false)).join('')
  }
  function pin(item) {
    const p=getProject()
    p.references||=[]
    if(p.references.some(v=>v.url===item.url))return status('references','Already saved.')
    if(p.references.length>=20)return status('references','This project already has 20 references.')
    p.references.push(item)
    references()
    save()
    status('references','Reference saved.')
  }
  $('open-references').onclick=()=>{
    search.elements.query.value=getProject().name
    results=[]
    references()
    show('references')
  }
  search.onsubmit=async e=>{
    e.preventDefault()
    const p=getProject()
    const button=search.querySelector('button')
    button.disabled=true
    $('reference-status').textContent='Looking for recent ads…'
    try {
      const response=await request('/api/references',data(search))
      if(p!==getProject())return
      results=response.results.map(makeReference)
      references()
      $('reference-status').textContent=response.configured?[results.length+' results · checked '+response.searchedAt.slice(0,10),...response.errors].join(' '):'No provider is configured for this search. You can add a public link below.'
    } catch(err){$('reference-status').textContent=err.message} finally {button.disabled=false}
  }
  $('reference-add').onsubmit=e=>{
    e.preventDefault()
    try {pin(makeReference(data(e.target)));e.target.reset()} catch(err){status('references',err.message)}
  }
  $('saved-references').onclick=e=>{
    const i=e.target.dataset.index
    if(i!==undefined){getProject().references.splice(Number(i),1);references();save()}
  }
  $('saved-references').oninput=e=>{
    const i=e.target.dataset.note
    if(i!==undefined){getProject().references[i].notes=e.target.value;save('notes'+i)}
  }
  $('reference-results').onclick=e=>{if(e.target.dataset.index!==undefined)pin(results[e.target.dataset.index])}

  function renderPoster() {
    $('poster-preview').innerHTML=posterComposition(getProject(),{quality:720,assetSources})
  }
  $('open-poster').onclick=()=>{
    const p=getProject()
    p.poster=posterFor(p)
    poster.elements.assetId.innerHTML=options({'':'None',...entries(p.assets.filter(a=>a.kind==='image'))})
    poster.elements.layout.innerHTML=options(POSTER_LAYOUTS)
    poster.elements.aspect.innerHTML=options(formats)
    for(const [key,value] of Object.entries(p.poster))if(poster.elements[key])poster.elements[key].value=value??''
    renderPoster()
    show('poster')
  }
  poster.oninput=e=>{
    const form=data(poster)
    getProject().poster={...form,assetId:form.assetId||null}
    renderPoster()
    save('poster'+e.target.name)
  }
  $('open-export').onclick=()=>{
    show('export')
    exportOptions(getProject(),durationOf(getProject()),$('export-form').dataset.minimax==='true')
    $('quality').onchange=()=>{
      const p=getProject()
      const size=outputDimensions(p.aspect,Number($('quality').value))
      $('export-details').textContent=size.join(' × ')+' · '+durationOf(p)+'s · 30 fps · '+(p.audio?'with soundtrack':'silent')
    }
    $('quality').onchange()
  }
  async function download(e,kind) {
    e.preventDefault()
    const key=kind==='poster'?'poster':'export'
    const el=dialog(key)
    const button=kind==='video'?$('export-submit'):e.target.querySelector('button')
    const controller=new AbortController()
    const cancel=()=>controller.abort()
    el.addEventListener('close',cancel)
    const p=getProject()
    try {
      if(kind==='poster')validatePoster(p)
      button.disabled=true
      if(kind==='video') $('credit-new').disabled=true
      const ticket=kind==='video'?await obtainFootage(p,durationOf(p),request,message=>status(key,message),controller.signal):undefined
      controller.signal.throwIfAborted()
      status(key,'Rendering… Keep this dialog open. Closing cancels the render.')
      const quality=kind==='poster'?1080:Number($('quality').value)
      const response=await post('/api/export'+(kind==='poster'?'/poster':''),{quality,ticket,project:exportManifest(p,kind)},controller.signal)
      const link=document.createElement('a')
      link.href=URL.createObjectURL(await response.blob())
      link.download=/filename="([^"]+)"/.exec(response.headers.get('Content-Disposition'))[1]
      link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),30000)
      el.close()
      const artifact={kind,filename:link.download,token:response.headers.get('X-AdPilot-Artifact'),revision:response.headers.get('X-AdPilot-Revision'),createdAt:new Date().toISOString()}
      p.exports=[artifact,...p.exports||[]].slice(0,30)
      void persist()
      openFeedback()
    } catch(err){status(key,err.message)} finally {
      el.removeEventListener('close',cancel)
      if(kind==='video') {
        $('credit-new').disabled=false
        exportOptions(getProject(),durationOf(getProject()),$('export-form').dataset.minimax==='true')
      } else button.disabled=false
    }
  }
  poster.onsubmit=e=>download(e,'poster')
  $('export-form').onsubmit=e=>download(e,'video')
  feedback.elements.category.innerHTML=options(FEEDBACK_CATEGORIES)
  const artifact=()=>getProject().exports?.[feedback.elements.artifact.value]
  function review() {
    const receipt=artifact()?.receipt
    $('feedback-fields').hidden=Boolean(receipt)
    $('revise-from-feedback').hidden=!receipt?.nextStep
    status('feedback',receipt?`Saved ${receipt.rating}/5 · ${receipt.reason} ${receipt.nextStep||''}`:'')
  }
  function openFeedback() {
    const exports=getProject().exports||[]
    show('feedback')
    feedback.hidden=!exports.length
    $('revise-from-feedback').hidden=true
    if(!exports.length)return status('feedback','Export a video or poster to rate that version.')
    feedback.reset()
    feedback.elements.artifact.innerHTML=options(Object.fromEntries(exports.map((v,i)=>[i,v.filename+' · '+new Date(v.createdAt).toLocaleString()])))
    review()
  }
  $('open-feedback').onclick=openFeedback
  feedback.elements.artifact.onchange=review
  feedback.onsubmit=async e=>{
    e.preventDefault()
    const selected=artifact()
    const {rating,reason,category}=data(feedback)
    const button=feedback.querySelector('button')
    button.disabled=true
    try {
      selected.receipt=await request('/api/feedback',{token:selected.token,rating:Number(rating),reason,category})
      void persist()
      review()
    } catch(err){status('feedback',err.message)} finally {button.disabled=false}
  }
  $('revise-from-feedback').onclick=()=>{
    const selected=artifact()
    dialog('feedback').close()
    direction(selected.kind==='poster'?'poster':current().id,selected.receipt.reason)
  }
}
