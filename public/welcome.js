import { createDemo } from './demo.js'
import { composition } from './composition.js'
import { sceneAt } from './project.js'

const sample=document.getElementById('sample')
const play=document.getElementById('sample-play')
const navigation=document.getElementById('sample-nav')
const project=createDemo()
const audio=new Audio(project.audio.data)
audio.volume=project.audio.volume
const assetSources=new Map(project.assets.map(item=>{
  const bytes=Uint8Array.from(atob(item.data.split(',')[1]),c=>c.charCodeAt(0))
  return [item.data,URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'}))]
}))
function draw() {
  const {scene,index,start}=sceneAt(project,audio.currentTime)
  const age=audio.currentTime-start
  sample.innerHTML=composition(project,scene,audio.paused&&!age?.45:age,{assetSources})
  Array.from(navigation.children).forEach((button,i)=>button.setAttribute('aria-pressed',index===i))
}
let frame
function animate() {
  draw()
  if(!audio.paused)frame=requestAnimationFrame(animate)
}
project.scenes.forEach((scene,index)=>{
  const button=document.createElement('button')
  button.title=scene.title
  button.setAttribute('aria-label',scene.title)
  button.innerHTML=`<img alt="" src="${assetSources.get(project.assets[index].data)}">`
  button.onclick=()=>{
    audio.currentTime=project.scenes.slice(0,index).reduce((sum,item)=>sum+item.duration,0)
    draw()
  }
  navigation.append(button)
})
play.disabled=false
play.onclick=()=>audio.paused?audio.play():audio.pause()
audio.onplay=()=>{
  play.setAttribute('aria-label','Pause sample')
  play.textContent='Ⅱ'
  animate()
}
audio.onpause=()=>{
  cancelAnimationFrame(frame)
  play.setAttribute('aria-label','Play sample')
  play.textContent='▶'
}
draw()
