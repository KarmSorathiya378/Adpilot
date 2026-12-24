import { PACES } from './direction.js'
import { materials, pilot, cube, device, portal, group, place, ellipse, rect, round, clamp, ease } from './stage.js'

const {sin,cos,PI}=Math
const tau=2*PI
const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const dark='#0a0c20', light='#fffaf3'

// Entry mattes are generated at the same timestamp in the editor and exporter.
export function matte(transition,w,h,progress,accent) {
  const p=clamp(progress)
  if(p>=1)return ''
  if(transition==='bands'||transition==='sweep'||transition==='shutter'){
    return range(6,i=>{
      const k=ease((p-.045*i)/.775)
      const flip=transition==='shutter'&&i%2
      return rect(i*w/6,flip?0:h*k,w/6+1,h*(1-k),0,[dark,accent,'#ff785b','#a2f2d8'][i%4])
    })
  }
  if(transition==='iris'){
    const r=round(Math.hypot(w,h)*.54*(1-(1-p)**2))
    return `<path fill="${dark}" fill-rule="evenodd" d="M0 0H${w}V${h}H0Z M${w/2-r} ${h/2}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0"/>
      <circle cx="${w/2}" cy="${h/2}" r="${r}" fill="none" stroke="${accent}" stroke-width="${14*(1-p)}"/>`
  }
  return ''
}

// Fit the headline and its supporting copy as one unit, then animate each
// line separately. Long product names must not escape the title-safe area.
function lettering(scene,area,helpers,elapsed,foreground,accent) {
  const {words,textBlock}=helpers
  const {x,y,w,h}=area
  const longest=Math.max(1,...scene.headline.split(/\s+/).map(token=>[...token].length))
  const limit=w/(Math.min(17,longest)*.64)
  let size=Math.min(limit,110,w*.194), small=Math.min(29,w*.057),title,body,label,height
  const wrap=(s,px)=>words(s, Math.max(2,Math.floor(w/(px*.63))))
  for(let step=0;step<36;step++){
    title=wrap(scene.headline,size)
    body=wrap(scene.body,small)
    label=wrap(scene.label,small*.68)
    height=title.length*size+body.length*small*1.3+label.length*small+(body.length?18:0)+(label.length?13:0)
    if(height<h && title.length<=Math.max(3,Math.ceil(scene.headline.length/18)))break
    if(height<h && size<45)break
    size*=.94
    if(height>=h)small*=.97
  }
  let top=y-height/2
  const row=(content,px,weight,fill,delay,leading)=>{
    const e=ease((elapsed-delay)/.36)
    const shift=(1-e)*px*.58
    const result=textBlock([content],{x:0,y:0,size:px,fill,weight,align:'middle'})
    const tracking=weight===700?-px*.054:0
    top+=leading
    return `<g opacity="${round(e)}" letter-spacing="${tracking}">${place(x,top-.18*px+shift,.92+.08*e,0,result)}</g>`
  }
  let text=label.map(s=>row(s,small*.68,700,accent,0,small)).join('')
  if(label.length)top+=13
  text+=title.map((s,i)=>row(s,size,700,foreground,.043*i,size)).join('')
  if(body.length)top+=18
  return text+body.map(s=>row(s,small,400,foreground,.135,small*1.3)).join('')
}

function fleet(m,time,count,flying) {
  // Sweep around a common axis with perspective scaling and depth ordering.
  const angle=time*.66+.26*sin(time*1.4)
  const slots=Array.from({length:count},(_,i)=>{
    const theta=i*tau/count+angle
    const z=sin(theta+time*.85)
    const k=850/(970-165*z)
    const x=cos(theta)*217*k, y=sin(theta)*172*k
    const scale=(count<=3 ? .88:count<=4 ? .72:.55)*k
    const trail=range(2,j=>{
      const a=2*j-1, color=m.palette[i]
      const path=`M${round(x+scale*24*a)} ${round(y+scale*120)} Q${round(x*.5-70*sin(theta))} ${round(y*.55+62)} ${round(a*4)} 0`
      return `<path d="${path}" stroke="${color}" fill="none" stroke-width="13" opacity=".21"/>
        <path d="${path}" stroke="${color}" fill="none" stroke-width="4"/>`
    })
    return {z,trail,object:place(x,y,scale,-x*.074,pilot(m,i,time,-x*.0017,flying))}
  }).sort((a,b)=>a.z-b.z)
  return slots.map(s=>s.trail).join('')+slots.map(s=>s.object).join('')
}

function lineup(m,time,count,landing) {
  const gap=624/Math.max(count,2)
  return range(count,i=>{
    const x=gap*(i-(count-1)/2)
    const jump=Math.max(0,sin(time*3.2+i*1.7))**2
    const k=Math.min(1.16,gap/231)
    const lift=landing?jump*56:26*sin(time*2.2+i)
    const tile=landing?place(x,104,1,0,
      ellipse(0,40,gap*.43,15,'#151634',.12)+
      rect(-gap*.47,-6,gap*.94,40,12,m.paint('edge'))+
      rect(-gap*.47,-18,gap*.94,36,12,m.paint('shell'+i))+
      ellipse(0,0,gap*.29,8,dark,.34-jump*.19)):''
    return tile+place(x,98-k*141-lift,k,4*sin(time*3+i),pilot(m,i,time,-x*.001+.17*sin(time*2+i),jump*.38))
  })
}

function satellites(m,time,radius) {
  return range(10,i=>{
    const phase=i*tau/10+time*.33
    return place(cos(phase)*radius,sin(phase)*radius*.82,.36+.22*(1+sin(i+time)),phase*53,
      cube(m,i%6,time*1.8+i,.51+.28*sin(i+time)))
  })
}

function kinetic(m,time) {
  return range(23,i=>{
    const theta=i/23*tau+time*.72
    const h=166+sin(i*.54+time*2.2)*95
    return place(0,0,1,theta*180/PI,
      rect(-10,52,20,h,10,m.paint('shell'+(Math.floor(i/4)%6))))
  })
}

function speedLines(time) {
  return range(54,i=>{
    const theta=i*2.39996
    const z=(i*.619+time*.74)%1
    return place(0,0,1,theta*180/PI+time*3,
      rect(-1,36+z*z*565,2,5+z*z*88,1,'#dcf9ff',`opacity="${round(.1+z*.45)}"`))
  })
}

export function motionFrame(project,scene,age,{w,h,width,height,idPrefix,image,logo,props},helpers) {
  const {style,count,pace,device:kind}=project.motion
  const {textBlock,imageTag,escape}=helpers
  const m=materials(idPrefix,project.accent)
  const arcade=style==='arcade', type=style==='kinetic'
  const product=scene.layout==='product', end=scene.layout==='action'
  const opening=scene.layout==='orbit'||scene.layout==='statement'
  const wide=w>h, square=h/w<1.42&&!wide
  const day=product||end, ink=day?dark:light
  const speed=PACES[pace], time=age*speed
  const portion=age/scene.duration
  const duration=Math.min(.5/speed,scene.duration*.32)
  const p=age/duration
  const entry=ease(p)
  const glow=product?'#eefbff':end?'#ffffff':opening?'#463178':'#283277'
  const edge=product?'#9bb7ff':end?'#e7e1ff':'#070818'
  const spot=idPrefix+'-spot'
  const defs=`<defs>${m.defs}<radialGradient id="${spot}" cx=".48" cy=".54" r=".69">
    <stop stop-color="${glow}"/><stop offset="1" stop-color="${edge}"/></radialGradient></defs>`
  const area=wide?{x:w*.25,y:h*.49,w:w*.418,h:h*.62}:
    {x:w*.5,y:h*(end ? (square ? .743:.665):.235),w:w*.865,h:h*(end ? (square ? .24:.34):square ? .246:.31)}
  const cx=w*(wide ? .733:.5), cy=h*(wide ? .51:end ? (square ? .361:.383):square ? .664:.637)
  const scale=Math.min((wide?w*.475:w*.922)/720,h*(wide ? .76:square ? .54:.506)/595)
  const frame=(s,content)=>place(cx,cy,scale*s,0,content)
  const screen=(sw,sh)=> image ? imageTag(image,-sw/2,-sh/2,sw,sh,props):
    rect(-sw/2,-sh/2,sw,sh,12,m.paint('black'))+
    place(0,0,.56,0,kinetic(m,time))
  const yaw=.42*cos(time*1.06)-.56*(1-entry)
  let art='',backdrop=''
  if(product){
    backdrop=frame(1,range(8,i=>ellipse(0,88,190+i*45+19*sin(time+i*.38),50+i*17,'none')
      .replace('fill="none"','stroke="#fff" stroke-width="2" fill="none"'))+satellites(m,time,405))
    const open=1.2*(1-entry)-.11+.035*sin(time*2)
    art=place(kind==='laptop'?-152*sin(yaw):0,18*sin(time*1.4),.86+.06*entry,-3.5*cos(time),
      device(m,screen,kind,yaw,.29+.09*sin(time),open))
  }else if(end){
    if(image)art=device(m,screen,'panel',yaw,.07,0)
    else if(arcade)art=lineup(m,time,count,true)
    else art=place(0,-18,.65,0,type?kinetic(m,time):satellites(m,time,215)+place(0,0,2.1,0,cube(m,1,time,.48)))
  }else if(opening){
    backdrop=frame(1,range(18,i=>{
      const r=(i*40+time*56)%720
      return `<circle r="${r}" fill="none" stroke="${project.accent}" opacity="${round(.04+.24*(1-r/720))}" stroke-width="${i%4?1:3}"/>`
    }))
    if(image) {
      art=place(0,arcade?-42:0,.91+.036*sin(time*2),-5*cos(time),
        device(m,screen,'panel',yaw,.14*sin(time),0))
      if(arcade)art+=place(0,155,1,0,lineup(m,time,count,false))
    }else if(arcade){
      art=place(0,0,1+sin(time*2)*.047,0,fleet(m,time,count,1))
    }else art=type?kinetic(m,time):satellites(m,time,275)+place(0,0,3.5,12*sin(time),cube(m,1,time*1.25,.53))
  }else{
    backdrop=frame(1,portal(time*2.1,project.accent)+speedLines(time))
    art=arcade?fleet(m,time,count,1):type?kinetic(m,time):satellites(m,time,254)+place(0,0,3,18*time,cube(m,0,time,.56))
  }
  // Suppress background detail in the text area, including during the wipe.
  const shade=idPrefix+'-shade'
  const wash=`<defs><linearGradient id="${shade}" x2="${wide?1:0}" y2="${wide?0:1}">
    <stop offset=".12" stop-color="${edge}"/><stop offset="${wide ? .55:.46}" stop-color="${edge}" stop-opacity="0"/></linearGradient></defs>`
  const brand=logo ? imageTag(logo,39,26,122,44,props) :
    textBlock([project.name.slice(0,34)],{x:40,y:54,size:Math.min(23,435/Math.max(1,project.name.length)),weight:700,fill:ink})
  const primary=day?'#3a3e80':project.accent
  const padding=wide?52:42
  const index=project.scenes.findIndex(s=>s.id===scene.id)
  const progress=(index+portion)/project.scenes.length
  const progressBar=index<0?'':rect(padding,h-58,w-2*padding,4,2,ink,'opacity=".17"')+
    rect(padding,h-58,(w-2*padding)*progress,4,2,day?dark:project.accent)
  const text=lettering(scene,area,helpers,scene.transition==='cut'?time+.23:time,ink,primary)
  const intro=scene.transition==='rise'?group(`translate(0 ${(1-entry)*50})`,text):text
  const fade=scene.transition==='fade'?rect(0,0,w,h,0,dark,`opacity="${1-entry}"`):''
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width||w}" height="${height||h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escape(scene.headline)}">
    ${defs}${wash}${rect(0,0,w,h,0,'url(#'+spot+')')}${backdrop}${rect(0,0,w,h,0,'url(#'+shade+')')}
    ${frame(.84+.16*entry,art)}${brand}${intro}${progressBar}${fade}${matte(scene.transition,w,h,p,project.accent)}
  </svg>`
}
