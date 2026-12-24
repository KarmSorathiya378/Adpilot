// Local optical study and the transparent campaign layer for generated footage.
// All time values are absolute in the campaign so the camera never resets on cuts.
import { clamp, ease, round, place, ellipse, rect, materials, device } from './stage.js'

const { sin, cos, PI } = Math
const repeat = (n, fn) => Array.from({length:n}, (_,i)=>fn(i)).join('')
const colors = {
  amber:'#ff7a27', gold:'#ffbe56', copper:'#ff7537', orange:'#ff7437',
  cyan:'#38dbff', blue:'#457fff', violet:'#9864ff', purple:'#b273ff',
  red:'#ff3859', pink:'#fb72bf', green:'#71ffad', teal:'#45ffdf', silver:'#c7def8',
}

function optics(prompt, accent) {
  let seed=17
  for (const c of prompt) seed=(Math.imul(31,seed)+c.codePointAt(0))>>>0
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  const text=prompt.toLowerCase()
  const palette=text.match(/#[a-f0-9]{6}\b|\b(?:amber|gold|copper|orange|cyan|blue|violet|purple|red|pink|green|teal|silver)\b/g)
     ?.map(c=>colors[c]||c) || []
  const strands=/\b(one|two|three|four|five|six|[1-6]) (?:light |glowing )?(?:ribbons?|beams?|streams?|trails?)\b/.exec(text) ?.[1]
  const count=Number(strands)||['one','two','three','four','five','six'].indexOf(strands)+1||3
  const speed=/slow|gentle|drift/.test(text) ? .62 : /fast|race|rapid/.test(text) ? 1.52 : 1
  const roll=/spiral|roll|vortex/.test(text) ? .53 : .14
  return {a:palette[0]||accent,b:palette[1]||'#68cfff',phase:random()*6.28,count,speed,roll,random}
}

function lightField(o,t,w,h,prefix) {
  const {a,b,phase,count,random}=o
  const gradient=(name,color)=>`<radialGradient id="${prefix}-${name}">
    <stop stop-color="${color}"/><stop offset=".26" stop-color="${color}" stop-opacity=".32"/>
    <stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`
  const glow=(x,y,rx,ry,color,k=1)=>ellipse(x,y,rx,ry,'url(#'+prefix+'-'+color+')',k)
  const defs=gradient('a',a)+gradient('b',b)+gradient('white','#fffaf0')
  const time=t*o.speed
  const size=Math.hypot(w,h)
  const yaw=time*o.roll+.37*sin(.8*time+phase)
  const cosY=cos(yaw), sinY=sin(yaw)
  // Fly through twisting bundles. Project filament samples at increasing depths
  // along the optical axis. Vary pitch and radius independently for each strand.
  const trace=(j,k)=>{
    const theta=j*2*PI/count+phase
    const wind=.9+sin(phase+j)*.18
    const wave=k*.012
    const samples=[]
    for (let i=0;i<=42;i++) {
      const z=.075+Math.exp(i*.125)*.066
      const s=z+time*1.46
      const r=155+68*cos(s*.87+j)+67*sin(s*.44+theta)+k*2.3
      const turn=theta+wind*s*.65+wave*cos(s*1.3+j)+.2*sin(time)
      const x=r*cos(turn)+84*sin(.48*s+phase)
      const y=r*sin(turn)+91*cos(.41*s-phase)
      samples.push([round((x*cosY-y*sinY)*2.65/z),round((x*sinY+y*cosY)*2.65/z)])
    }
    return samples
  }
  const paths=repeat(count,j=>{
    const c=j%2?b:a
    const points=trace(j,0)
    const curve=pts=>'M'+pts.map(x=>x.join(',')).join(' ')
    const path=(d,stroke,width,opacity,extra='')=>`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" opacity="${opacity}" ${extra}/>`
    const line=curve(points)
    const highlight=points[24]
    let out=glow(...highlight,265,265,j%2?'b':'a',.42)
    for(const width of [110,72,46,29,16,8]) out+=path(line,c,width,.062)
    out+=repeat(25,i=>{
      const d=curve(trace(j,i-12))
      const dash=round(-time*(410+i*6)+i*95)
      return path(d,c,i%4===0?1.6:.64,.14+random()*.56)+
        (i%3?'':path(d,'#fff7e8',1.2,.78,`stroke-dasharray="64 815" stroke-dashoffset="${dash}"`))
    })
    return out+path(line,'#fff8df',2,.95)
  })
  const sparks=repeat(260,i=>{
    const z=.1+((random()+1-(time*.14)%1)%1)
    const angle=6.28*random()+yaw
    const r=(80+random()*416)/z
    const x=r*cos(angle), y=r*sin(angle)
    const alpha=clamp((1.1-z)*5)*clamp((z-.1)*8)
    const radius=(random()**5*1.7+.4)/z
    return radius>3 ? glow(x,y,radius*2,radius*2,i%2?'a':'b',.7*alpha) :
      ellipse(x,y,radius,radius,i%4?'#fff8ef':b,.75*alpha)
  })
  const flare=.46+.26*sin(time*2.4+phase)
  const fx=w/2+cos(.8*time+phase)*w*.16,fy=h/2+sin(.68*time)*h*.13
  return `<defs>${defs}</defs>`+rect(0,0,w,h,0,'#03050c')+
    glow(w*.16,h*.24,size*.65,size*.53,'a',.17)+glow(w*.87,h*.83,size*.62,size*.56,'b',.22)+
    place(fx,fy,size/1430,0,paths+sparks)+glow(fx,fy,155,155,'a',flare)+
    glow(fx,fy,360,2,'white',flare)+glow(fx,fy,24,24,'white',.92)
}

function titles(scene,x,y,width,height,time,tools,accent) {
  const {textBlock,words}=tools
  const {headline,body}=scene
  const travel=72
  let px=Math.min(width*.205,132), small=30, lines, details, used
  const longest=Math.min(18,Math.max(...headline.split(/\s+/).map(s=>s.length)))
  for(let i=0;i<40;i++) {
    const cols=Math.floor(width/(.655*px))
    lines=words(headline,Math.max(1,cols))
    details=words(body,Math.max(2,Math.floor(width/(small*.62))))
    used=lines.length*px+details.length*small*1.29+(details.length?25:0)
    if(used<=height && cols>=longest && lines.length<=Math.max(3,Math.ceil(headline.length/18)))break
    px*=.935
    if(used>height) small*=.96
  }
  let top=y-used*.5
  const line=(str,i)=>{
    const reveal=ease((time-.055*i)/.56)
    top+=px
    const label=textBlock([str],{x:0,y:0,align:'middle',size:px,weight:700,fill:'#fffaf0'})
    return `<g opacity="${round(reveal)}" letter-spacing="${-px*.064}">${place(x,top-px*.17+(1-reveal)*travel,.86+reveal*.14,0,label)}</g>`
  }
  const heading=lines.map(line).join('')
  const sub=textBlock(details,{x,y:top+small+22,size:small,weight:400,fill:'#fffaf2',align:'middle',leading:1.29})
  const dash=57*ease(time/.6)
  return heading+`<g opacity="${ease((time-.16)/.52)}">${sub}</g>`+
    rect(x-dash,y-used/2-32,dash*2,3,2,accent)
}

export function cinemaFrame(project,scene,age,frame,tools) {
  const {w,h,width,height,idPrefix,image,logo,props,transparent}=frame
  const {imageTag,escape}=tools
  const {mode,prompt}=project.cinema
  const m=materials(idPrefix,project.accent)
  const opticsPlan=optics(prompt,project.accent)
  const index=project.scenes.findIndex(s=>s.id===scene.id)
  const t=age+(index<0?0:project.scenes.slice(0,index).reduce((total,s)=>total+s.duration,0))
  const wide=w>h, compact=h<=w*1.3
  const hasScreen=Boolean(image)
  const cx=hasScreen&&wide?w*.265:w*.5
  const cy=hasScreen&&!wide?h*(compact ? .24:.258):h*.5
  const textWidth=hasScreen&&wide?w*.42:w*.852
  const textHeight=hasScreen&&!wide?h*(compact ? .282:.32):h*.56
  const bg=transparent?'':lightField(opticsPlan,t,w,h,idPrefix)
  const enter=index<=0?age+.33:age
  const exit=index===project.scenes.length-1||index<0?1:clamp((scene.duration-age)/.24)
  const alpha=exit*ease(enter/.25)
  const focus=idPrefix+'-focus'
  const shade=`<defs>${m.defs}<radialGradient id="${focus}">
    <stop stop-color="#02040c" stop-opacity=".91"/><stop offset=".47" stop-color="#02040c" stop-opacity=".68"/>
    <stop offset="1" stop-color="#02040c" stop-opacity="0"/></radialGradient></defs>`
  const focusLight=ellipse(cx,cy,textWidth*.92,textHeight*.98,'url(#'+focus+')')
  const card=titles(scene,cx,cy,textWidth,textHeight,enter,tools,opticsPlan.a)
  let art=''
  if (hasScreen) {
    const laptop=scene.layout==='product' && project.motion?.device==='laptop'
    const screen=(sw,sh)=>imageTag(image,-sw/2,-sh/2,sw,sh,props)
    const reveal=ease(enter/.89)
    const yaw=(laptop?1:-1)*(.33*cos(age*.85)-.81*(1-reveal))
    const tilt=laptop ? .32+.05*cos(age*1.4):.06*sin(age)
    const model=device(m,screen,laptop?'laptop':'panel',yaw,tilt,.93*(1-reveal)-.085)
    const size=Math.min((wide ? .45*w:.92*w)/720,h*(compact&&!wide ? .51:.67)/580)
    const offset=laptop?-135*sin(yaw)*size:0
    const x=(wide ? .73:.5)*w+offset,y=h*(wide ? .51:.65)+size*(11*cos(age*1.75)+(1-reveal)*120)
    art=place(x,y,size*(.76+reveal*.23),-3.4*cos(age*1.2),model)
  }
  const logoTag=logo?imageTag(logo,w/2-64,40,128,48,props):''
  const foreground=mode==='raw'?'':`${shade}<g opacity="${alpha}">${focusLight}${art}${card}${logoTag}</g>`
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width||w}" height="${height||h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escape(scene.headline)}">${bg}${foreground}</svg>`
}
