// Orthographic 3D stage. Coordinates are in model units, +Z faces the viewer.
// Project the local XY and XZ planes with the same basis so the hinge,
// keycaps, screen artwork and case stay registered as the camera turns.
export const clamp = x => Math.min(1,Math.max(0,x))
export const ease = x => 1-(1-clamp(x))**4
const {sin,cos,PI}=Math
export const round = n => Math.round(n*1000)/1000
export const group = (transform,content) => `<g transform="${transform}">${content}</g>`
export const place = (x,y,k,angle,content) => group(`translate(${round(x)} ${round(y)}) rotate(${round(angle)}) scale(${round(k)})`,content)
export const rect = (x,y,w,h,r,fill,extra='') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`
export const ellipse = (x,y,rx,ry,fill,opacity=1) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" opacity="${opacity}"/>`
const vec = (u,v,a,b) => u.map((n,i)=>n*a+v[i]*b)

export function basis(yaw,pitch) {
  const x=[cos(yaw),sin(pitch)*sin(yaw),-cos(pitch)*sin(yaw)]
  const y=[0,cos(pitch),sin(pitch)]
  const z=[sin(yaw),-sin(pitch)*cos(yaw),cos(pitch)*cos(yaw)]
  return {x,y,z}
}
function plane({x,y,z},a,b,c,content) {
  const m=[x[0],x[1],y[0],y[1],x[0]*a+y[0]*b+z[0]*c,x[1]*a+y[1]*b+z[1]*c]
  return group('matrix('+m.map(round).join(' ')+')',content)
}

// Extrude a rounded face along its local Z axis. Back-to-front edge
// slices keep bevels continuous even when the viewing angle changes.
function block(b,w,h,depth,r,face,edge,details='',slices=7) {
  let result=''
  for(let i=0;i<slices;i++) {
    const z=depth*(i/slices-.5)
    result+=plane(b,0,0,z,rect(-w/2,-h/2,w,h,r,edge))
  }
  return result+plane(b,0,0,depth/2,
    rect(-w/2,-h/2,w,h,r,face,'stroke="#fff" stroke-opacity=".36" stroke-width="1.3"')+details)
}

const stops=colors=>colors.map((color,i)=>
  `<stop offset="${i/(colors.length-1)}" stop-color="${color}"/>`).join('')
export function materials(prefix,accent) {
  const palette=['#ff7044',accent,'#77f1ca','#ffbb44','#ff80c2','#81afff']
  const paint=name=>'url(#'+prefix+'-'+name+')'
  const linear=(name,colors)=>`<linearGradient id="${prefix}-${name}" x2=".14" y2="1">${stops(colors)}</linearGradient>`
  const radial=(name,colors)=>`<radialGradient id="${prefix}-${name}" cx=".31" cy=".17" r=".88">${stops(colors)}</radialGradient>`
  const defs=linear('metal',['#fafbff','#8a95b4','#555e78','#d8e0fa','#5c647b'])+
    linear('base',['#4c546d','#979fb4','#c7cdd8'])+
    linear('edge',['#101221','#586178','#171b2c','#080c18'])+
    linear('glass',['#4b5979','#19213e','#080c1d','#010512','#1c2040'])+
    linear('reflection',['#dadfff','#2b3750','#202134'])+
    radial('pearl',['#ffffff','#f3f5ff','#b4c3e3','#6d759d'])+
    radial('black',['#414467','#131934','#05081b'])+
    palette.map((color,i)=>radial('shell'+i,['#fff7f2',color,color,'#34284c'])).join('')
  return {defs,paint,palette}
}

function keys() {
  let markup=rect(-292,18,584,198,12,'#343647')
  for(let row=0;row<6;row++)for(let col=0;col<15;col++){
    if(row===5&&col>4&&col<10)continue
    const x=-286+col*38.4,y=23+row*32
    const w=row===5&&col===4?226:34
    markup+=rect(x,y,w,28,4,'#070b19')+rect(x,y,w,25,4,'#202432')
    if(row<5)markup+=rect(x+13,y+10,7,3,1,'#7c8395')
  }
  return markup+rect(-122,228,244,120,9,'#a7afc4','stroke="#70798f" stroke-width="2"')
}
const keyboard=keys()

export function device({paint},screen,kind,yaw,pitch,open) {
  const b=basis(yaw,-pitch)
  // Looking down on the deck, the hinge is the origin and the front edge
  // lies on +Z. Opening the lid carries its screen around the local X axis.
  if(kind==='panel'){
    return block(b,640,408,32,24,paint('edge'),paint('metal'),screen(610,378),9)
  }
  const deck={x:b.x,y:b.z,z:b.y.map(n=>-n)}
  const lid={x:b.x,y:vec(b.y,b.z,cos(open),-sin(open)),z:vec(b.z,b.y,cos(open),sin(open))}
  const base=group(`translate(${round(b.z[0]*182)} ${round(b.z[1]*182)})`,
    block(deck,660,364,17,19,paint('base'),paint('metal'),group('translate(0 -182)',keyboard)))
  const top=group(`translate(${round(-lid.y[0]*194)} ${round(-lid.y[1]*194)})`,
    block(lid,660,388,14,16,'#090c18',paint('metal'),
      screen(636,360)+ellipse(0,-187,2.7,2.7,'#6476a2')))
  return group('translate(0 116)',base+top)
}

export function cube({paint},i,yaw,pitch) {
  // Use the closest pair of normals for a full turn without back-face flips.
  const b=basis(yaw,pitch)
  const faces=[[b.x,b.y,b.z],[b.z,b.y,b.x],[b.x,b.z,b.y]]
  return faces.map(([a,b,n],k)=>{
    const side=Math.sign(n[2])||1
    const axes={x:a,y:b,z:n}
    const detail=k===0?rect(-21,-21,42,42,11,'none','stroke="#fff" stroke-width="4" stroke-opacity=".8"'):''
    return {z:Math.abs(n[2]),s:plane(axes,0,0,40*side,
      rect(-40,-40,80,80,5,paint('shell'+i))+
      rect(-40,-40,80,80,5,'#0c1021',`opacity="${.48*(1-Math.abs(n[2]))}"`)+detail)}
  }).sort((a,b)=>a.z-b.z).map(face=>face.s).join('')
}

export function pilot(m,i,time,turn,fly=0) {
  const {paint,palette}=m
  const color=palette[i], shell=paint('shell'+i), white=paint('pearl')
  const dark=paint('black'), chrome=paint('metal')
  const b=basis(turn,.085*sin(time*3+i)), sides=[-1,1]
  const blink=1-.94*Math.max(0,cos(4*time+1.4*i))**54
  const cheek=s=>[-1,0,1].map(j=>rect(52*s+j*5-1,13,2,5,1,'#ff9673')).join('')
  const eye=s=>rect(30*s-6,-5-13*blink,12,26*blink,6,i===0?'#ffe789':'#ecffff')+cheek(s)
  const visor=rect(-83,-53,166,106,44,'#0b0c1a')+
    rect(-80,-50,160,100,41,paint('glass'),'stroke="#c1d5ff" stroke-opacity=".29" stroke-width="2"')+
    '<path d="M-70 -20 Q-55 -59 23 -40 Q-6 -34 -70 -20" fill="white" opacity=".20"/>'+
    '<path d="M-9 5 Q0 15 9 5" fill="none" stroke="#fffbea" stroke-width="3" stroke-linecap="round"/>'+
    sides.map(eye).join('')
  const ear=s=>plane({x:b.z,y:b.y,z:b.x},0,0,s*106,
    ellipse(0,0,33,33,dark)+ellipse(0,0,27,27,shell)+ellipse(0,0,18,18,chrome)+ellipse(0,0,13,13,dark)+ellipse(0,0,5,5,color))
  let body='',aerial=''
  for(const s of sides){
    const swing=sin(time*6+i*1.7)*s
    body+=place(s*24,127+7*swing,1,10*s+16*fly,
      rect(-10,-24,20,38,10,dark)+rect(-21,-3,42,23,10,dark)+rect(-21,-8,42,22,9,white)+rect(-12,10,24,3,1,color))
    body+=place(s*37,72,1,-s*(27+26*fly+16*swing),
      rect(-11,-4,22,45,11,dark)+ellipse(0,24,12,12,chrome)+ellipse(0,42,16,18,white)+ellipse(0,42,9,10,shell))
  }
  body+=plane(b,0,79,0,rect(-43,-26,86,67,28,white)+rect(-29,-5,58,26,10,dark)+
    Array.from({length:4},(_,j)=>rect(-20+j*11,2,7,12,3,j<=i?color:'#485273')).join(''))
  if(i%3===0) aerial=place(-46,-51,1,-19+9*sin(time*6),
    rect(-3,-51,6,52,3,chrome)+ellipse(0,-51,11,11,shell)+ellipse(-3,-55,3,3,'#fff'))
  if(i%3===1) aerial=sides.map(s=>place(58*s,-55,1,32*s,rect(-15,-46,30,52,14,shell)+rect(-8,-39,16,27,8,dark))).join('')
  if(i%3===2) aerial=[-1,0,1].map(j=>rect(-7+j*19,-90+Math.abs(j)*9,14,45,7,shell)).join('')
  const head=aerial+ear(turn>0?1:-1)+block(b,192,135,75,57,i? shell:white,chrome,'',12)+
    plane(b,0,0,39,rect(-87,-57,174,114,48,i?dark:shell)+visor)+ear(turn>0?-1:1)
  return body+place(0,0,1,5*sin(time*3+i),head)
}

export function portal(time,color,count=12) {
  let markup=''
  for(let i=0;i<count;i++){
    const z=(i+time%1)/count
    const r=48/(1.017-z)
    const a=z*1.25+time*.14
    const points=Array.from({length:10},(_,j)=>{
      const theta=a+j*PI/5
      return [round(r*cos(theta)),round(r*sin(theta))].join(',')
    }).join(' ')
    markup+=`<polygon points="${points}" stroke="${color}" opacity="${round(.12+.48*z)}" stroke-width="${round(r*.014)}" fill="none"/>`
  }
  return markup
}
