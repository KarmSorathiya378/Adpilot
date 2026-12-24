// AdPilot adaptation of Leonxlnx/cinetic, licensed under MIT. See vendor/cinetic.
import { clamp, place, rect, round } from './stage.js'
import { matte } from './motion.js'
import { PACES } from './direction.js'

export const shotDirection={
  orbit:'Start inside the real artwork. Assemble the full image within two seconds and introduce the name.',
  statement:'Lead with the change a viewer will see. Give the first phrase a clear landing.',
  product:'Bring a detail of the supplied product into view, then show its place in the whole capture.',
  benefits:'Carry the product into the benefit. Give the words a stable reading area while the images move.',
  action:'Resolve on one action and its destination. Keep the final read completely still.',
}
export const directorBrief=Object.values(shotDirection).join(' ')+
  ' Use short, concrete phrases. Remove setup labels. Never invent clicks, results, claims or application states.'

// SVG adaptation of scripts/fx.py bands(). Phases travel from the middle out.
// Each source is defined once. Move the two plates in the same coordinate
// system so the outgoing edge and incoming edge meet on every scanline.
const smooth=t=>{const u=clamp(t);return u*u*(3-2*u)}
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const use=(id,x=0,y=0)=>`<use xlink:href="#${id}" x="${round(x)}" y="${round(y)}"/>`
export function bands(w,h,t,count,id,oldFrame,newFrame) {
  if(t<=0)return oldFrame
  if(t>=1)return newFrame
  const strips=repeat(count,i=>{
    const phase=Math.abs((i+.5)/count-.5)*2
    const progress=smooth((t-.42*phase)/.58)
    const sign=i%2 ? 1 : -1
    const start=Math.floor(i*w/count), end=Math.floor((i+1)*w/count)
    const clip=id+'-column-'+i
    const dy=sign*h*progress
    return `<clipPath id="${clip}">${rect(start,0,end-start,h,0,'white')}</clipPath>
      <g clip-path="url(#${clip})">${use(id+'-out',0,dy)}${use(id+'-in',0,dy-sign*h)}</g>`
  })
  return `<defs><g id="${id}-out">${oldFrame}</g><g id="${id}-in">${newFrame}</g></defs>${strips}`
}

function title(scene,x,y,w,h,fill,accent,time,helpers) {
  const {words,textBlock}=helpers
  const longest=Math.max(1,...scene.headline.split(/\s+/).map(s=>s.length))
  let size=Math.min(126,w/(.67*Math.min(17,longest))), small=Math.min(32,w*.055)
  let rows,body,label,total
  for(let i=0;i<50;i++) {
    const wrap=(s,px)=>words(s,Math.max(1,Math.floor(w/(.65*px))))
    rows=wrap(scene.headline,size)
    body=wrap(scene.body,small)
    label=wrap(scene.label,small*.69)
    total=rows.length*size+body.length*small*1.3+label.length*small+(label.length?14:0)+(body.length?22:0)
    const orphan=rows.length>2 && rows.some(line=>line.length<=2)
    if(total<=h && (!orphan || size<36) && rows.length<=Math.max(3,Math.ceil(scene.headline.length/20)))break
    size*=.93
    if(total>h)small*=.955
  }
  let baseline=y-total/2
  function row(text,px,weight,color,dy,delay) {
    baseline+=dy
    const p=1-(1-clamp((time-delay)/.45))**4
    const ink=textBlock([text],{x:0,y:0,size:px,weight,align:'middle',fill:color})
    return `<g opacity="${round(p)}" letter-spacing="${weight===700?-px*.062:0}">${place(x,baseline-px*.18+px*.72*(1-p),1,0,ink)}</g>`
  }
  let result=label.map(s=>row(s,small*.69,700,accent,small,0)).join('')
  if(label.length)baseline+=14
  result+=rows.map((s,i)=>row(s,size,700,fill,size,i*.055)).join('')
  if(body.length)baseline+=22
  return result+body.map(s=>row(s,small,400,fill,small*1.3,.14)).join('')
}

export function cineticFrame(project,scene,age,frame,helpers) {
  const {w,h,width,height,idPrefix:id,props,source,logo}=frame
  const {escape,imageTag}=helpers
  const {count,pace}=project.motion
  const index=project.scenes.findIndex(s=>s.id===scene.id)
  const isPoster=index<0
  const speed=PACES[pace],wide=w>h
  const ink='#141413',paper='#f6f4ed',white='#fffef8',accent=project.accent
  const assets=project.assets.filter(a=>a.kind==='image')
  const raw=s=>assets.find(a=>a.id===s?.assetId)
  const product=raw(project.scenes.find(s=>s.layout==='product'))
  const resolve=s=>raw(s)||(s?.layout==='benefits'?product:null)
  const images=new Map()
  // Every copy of an asset is a viewport into the same source. Preserve
  // pixels on both axes, even when a single image is shown at two scales.
  function capture(asset,x,y,sw,sh,fit='meet',angle=0) {
    if(!asset)return ''
    const key=asset.id+'-'+fit+'-'+sw+'-'+sh
    if(!images.has(key)) images.set(key,{asset,name:id+'-p'+images.size,fit,sw,sh})
    const ref=images.get(key).name
    return place(x,y,1,angle,`<svg x="${-sw/2}" y="${-sh/2}" width="${sw}" height="${sh}" overflow="hidden">${use(ref)}</svg>`)
  }
  const block=(color)=>rect(0,0,w,h,0,color)
  function paint(s,seconds) {
    const t=isPoster?2:seconds*speed
    const p=isPoster?1:seconds/s.duration
    const src=resolve(s)
    const card=(x,y,tw,th,color,delay=0)=>title(s,x,y,tw,th,color,accent,t-delay,helpers)
    if(s.layout==='action') {
      const stop=Math.max(.08,s.duration-Math.min(1.2,s.duration*.45))
      const k=smooth(seconds/stop)
      const span=w*.53*(1-k)**4
      const left=repeat(count,i=>{
        const u=i/Math.max(1,count-1)
        return rect(w/2-span+2*span*u-11,h*.265-11,22,22,3,accent)
      })
      const mark=logo||source(src)
      const art=mark?imageTag(mark,w*.36,h*.13,w*.28,h*.18,props):left
      return block(paper)+art+title(s,w/2,h*.53,w*.84,h*.402,ink,accent,Math.min(t,stop*speed),helpers)
    }
    if(s.layout==='product') {
      const cx=w*(wide ? .715:.5),cy=h*(wide ? .51:.625)
      const sw=wide?w*.53:w*.93, sh=wide?h*.70:h*.48
      const first=1-smooth((t-.46)/.62)
      const detail=smooth((p-.42)/.17)*(1-smooth((p-.80)/.18))
      const scale=1+(wide ? .12:.95)*first+(wide ? .18:.96)*detail
      const view=place(cx+sw*(detail*.395-first*.35)*(wide ? .15:1),cy+detail*.064*sh,scale,-4.4*first,
        capture(src,0,0,sw,sh))
      const y=wide?h*.50:h*.198
      const text=card(w*(wide ? .235:.5),y,w*(wide ? .387:.85),h*(wide ? .61:.265),ink)
      const column=repeat(count,i=>{
        const a=(i+.5)/count
        const length=(.16+.82*smooth((t-i*.048)/.79))*(1-.85*detail)
        return rect(w*a-w*.38/count,h*.93,w*.76/count*length,4,2,accent)
      })
      return block(paper)+view+rect(0,0,w,wide?0:h*.347,0,paper)+text+column
    }
    if(s.layout==='benefits') {
      const sw=w*(wide ? .32:.72), sh=sw*.57
      const belt=(sign)=>{
        const y=sign<0?h*.115:h*.885
        const unit=sw*1.04
        const step=sign*((p*.52+t*.157)%1)*unit
        const half=Math.ceil(w/(unit*2))+1
        return place(w*.5,y,1,-8,repeat(half*2+1,i=>{
          const x=(i-half)*unit+step
          return src?capture(src,x,0,sw,sh,'slice'):rect(x-sw*.5,-sh*.5,sw,sh,14,paper)
        }))
      }
      const bar=smooth((t-.25)/.5)*w
      const center=rect(0,h*.279,w,h*.442,0,ink)
      return block(accent)+belt(-1)+belt(1)+center+
        rect(0,h*.278,bar,3,1,white)+rect(w-bar,h*.721,bar,3,1,white)+
        card(w*.5,h*.499,w*.846,h*.337,white,.12)
    }
    // The opening starts inside the supplied image, then resolves to its full bounds.
    const travel=smooth((t-.6)/.81)
    const sw=wide?w*.51:w*.904, sh=wide?h*.75:h*.53
    const cx=w*(wide ? .711:.5),cy=h*(wide ? .5:.625)
    const hero=travel<1?capture(src,w/2,h/2,w,h,'slice'):''
    const full=travel>0?capture(src,cx,cy,sw,sh):''
    const initial=place(w*.5,h*.5,1.50-.22*smooth(t/.76),0,place(-w*.5,-h*.5,1,0,hero))
    const backdrop=block(ink)+`<g opacity="${.76*(1-travel)}">${initial}</g>`
    const settled=block(ink)+place(w/2,h/2,1+.095*(1-smooth((p-.38)/.62)),0,place(-w/2,-h/2,1,0,full))
    const titleX=w*.5+(wide?-.263*w:0)*travel
    const titleY=h*(.50-(wide?0:.288)*travel)
    return bands(w,h,travel,count+2,id+'-open',backdrop,settled)+
      card(titleX,titleY,w*(wide ? .404:.85),h*(wide ? .63:.278),white,-.12)
  }
  const current=paint(scene,age)
  const previous=project.scenes[index-1]
  const transition=age/Math.min(.50/speed,scene.duration*.40)
  let art=current
  if(previous && transition<1 && scene.transition!=='cut') {
    const old=paint(previous,previous.duration)
    if(scene.transition==='bands') art=bands(w,h,transition,count+2,id+'-swap',old,current)
    else if(scene.transition==='fade') art=old+`<g opacity="${smooth(transition)}">${current}</g>`
    else if(scene.transition==='rise') art=old+place(0,h*(1-smooth(transition)),1,0,current)
    else art+=matte(scene.transition,w,h,transition,accent)
  }
  const defs=Array.from(images.values(),({asset,name,sw,sh,fit})=>
    `<g id="${name}">${imageTag(source(asset),0,0,sw,sh,{...props,fit:'xMidYMid '+fit})}</g>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width||w}" height="${height||h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escape(scene.headline)}"><defs>${defs}</defs>${art}</svg>`
}
