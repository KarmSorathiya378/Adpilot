import { planCampaign } from './campaign.js'
import { makeScene } from './project.js'

const shots = [
  ['Opening shot','Sound,\nredefined.','Introducing Aura Pro','dark','Open on the product silhouette at sunset.'],
  ['The details','Closer to\nthe music.','Soft cushions. A precise fit.','light','Move into the ear cushion and let the lighting reveal the edges.'],
  ['In motion','Made to\nmove.','Take your sound with you.','dark','Show a second angle against the evening sky.'],
  ['Soundscape','Find your\nquiet.','Just you and the music.','light','Hold on the mountain horizon for a beat.'],
  ['End card','Aura Pro.','Discover Aura Pro','dark','Return to the warm opening palette for one invitation.'],
]

// Draw the sample in the browser. The resulting JPEGs use the same asset path as uploaded photos.
function art(index) {
  const canvas=document.createElement('canvas')
  canvas.width=1440
  canvas.height=810
  const c=canvas.getContext('2d')
  const ramp=(x,y,X,Y,...colors)=>{
    const gradient=c.createLinearGradient(x,y,X,Y)
    colors.forEach((color,i)=>gradient.addColorStop(i/(colors.length-1),color))
    return gradient
  }
  const around=(x,y,r,...colors)=>{
    const g=c.createRadialGradient(x,y,1,x,y,r)
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
    return g
  }
  const ellipse=(x,y,rx,ry,fill)=>{
    c.beginPath()
    c.ellipse(x,y,rx,ry,0,0,Math.PI*2)
    c.fillStyle=fill
    c.fill()
  }
  const skies=[
    ['#c96b5e','#ff986d','#ffc373','#dd6648'],
    ['#120c12','#261a1c','#431b0d','#110d12'],
    ['#9385c5','#f6b1a5','#f0c6a8','#b883a8'],
    ['#151631','#523a70','#ff7952','#231732'],
    ['#ffa775','#f7caaa','#ffdebf','#ffa377'],
  ]
  c.fillStyle=ramp(0,0,0,810,...skies[index])
  c.fillRect(0,0,1440,810)
  if(index!==1) {
    const horizon=600
    c.fillStyle=around(880,horizon,770,'#fff0a884','#ff8b3a00')
    c.fillRect(0,0,1440,810)
    if(index===3) ellipse(975,482,62,62,'#ffda85')
    for(let j=0;j<5;j++) {
      c.beginPath()
      c.moveTo(0,840)
      for(let x=0;x<=1440;x+=2) {
        const y=570+j*43+40*Math.sin(x*.005+j*1.6)+18*Math.cos(x*.021+j)+6*Math.sin(x*.063)+2*Math.sin(x*.25)
        c.lineTo(x,y)
      }
      c.lineTo(1440,840)
      c.fillStyle=ramp(0,540+j*42,0,840,'rgba(45,24,48,'+(.17+j*.115)+')','rgba(129,46,49,.3)')
      c.fill()
    }
    ellipse(1030,742,281,16,around(1030,742,281,'#2e071b6b','#4c172000'))
  }
  if(index!==3) {
    c.save()
    c.translate(index===1?1080:1030,index===1?275:387)
    c.rotate([.37,-.45,-.28,0,.05][index])
    const scale=[.97,2.25,.91,1,.94][index]
    c.scale(scale,scale)
    const arc=(r,width,stroke,cy)=>{
      c.beginPath()
      c.ellipse(0,cy,r,r*1.03,0,Math.PI-.1,Math.PI*2+.1)
      c.lineWidth=width
      c.strokeStyle=stroke
      c.lineCap='round'
      c.stroke()
    }
    arc(272,67,'#140e0f',-34)
    arc(276,53,ramp(-285,0,282,0,'#231819','#896455','#2c2325','#151216','#080807','#393030','#b58462'),-38)
    arc(305,3,ramp(-210,-260,240,-90,'#ffcc9c','#6e4538','#251718','#ffc089'),-38)
    for (const sign of [-1,1]) {
      c.save()
      c.scale(sign,1)
      c.fillStyle=ramp(248,0,292,0,'#0c090b','#735647','#251b18','#967965')
      c.fillRect(247,-48,44,174)
      c.translate(208,168)
      c.rotate(.21)
      ellipse(-46,5,134,201,ramp(-190,-110,65,170,'#2f2521','#080708','#362622','#100d10','#9c5a39'))
      ellipse(-61,2,111,186,ramp(-158,-57,48,90,'#392c25','#0b090a','#34251e','#0d0a0b'))
      ellipse(-76,3,72,144,around(-100,20,165,'#030304','#191619','#574232'))
      if(sign===1||index===1) {
        ellipse(10,0,131,203,ramp(-62,-175,83,168,'#d29468','#100d0f','#1b1615','#9f7256','#281c18'))
        ellipse(16,0,121,192,ramp(-115,-150,99,136,'#0c0a0b','#574339','#191718','#09080a','#533629'))
        ellipse(23,0,107,178,around(-30,-100,277,'#4a403c','#242021','#100f12','#2a1f1d'))
        c.fillStyle='#eeac7855'
        c.fillRect(81,65,3,22)
      }
      c.restore()
    }
    c.restore()
  }
  let seed=72
  const pixels=c.getImageData(0,0,1440,810)
  for(let i=0;i<pixels.data.length;i+=4) {
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    const noise=(seed/4294967296-.5)*8
    for(let j=0;j<3;j++) pixels.data[i+j]+=noise
  }
  c.putImageData(pixels,0,0)
  return canvas.toDataURL('image/jpeg',.91)
}

function afterglow() {
  const rate=22050
  const wave=new Uint8Array(44+rate*20*2)
  const view=new DataView(wave.buffer)
  const write=(offset,text)=>[...text].forEach((letter,i)=>wave[offset+i]=letter.charCodeAt())
  write(0,'RIFF')
  view.setUint32(4,wave.length-8,true)
  write(8,'WAVEfmt ')
  view.setUint32(16,16,true)
  view.setUint16(20,1,true)
  view.setUint16(22,1,true)
  view.setUint32(24,rate,true)
  view.setUint32(28,rate*2,true)
  view.setUint16(32,2,true)
  view.setUint16(34,16,true)
  write(36,'data')
  view.setUint32(40,wave.length-44,true)
  const chords=[[130.81,164.81,196,246.94],[110,130.81,164.81,196],[87.31,110,130.81,164.81],[98,123.47,146.83,196]]
  const sine=(f,t)=>Math.sin(2*Math.PI*f*t)
  for(let i=0;i<20*rate;i++){
    const t=i/rate, bar=t%2, beat=t%.5, note=t%.25
    const chord=chords[Math.floor(t/2)%4]
    const pad=chord.reduce((sum,f)=>sum+sine(f,bar)+.22*sine(f*2.003,bar),0)*Math.min(1,bar*4,(2-bar)*3)
    const bell=sine(chord[[0,2,1,3,2,1,2,3][Math.floor(bar*4)]]*4,note)*Math.exp(-13*note)
    const kick=sine(49+60*Math.exp(-25*beat),beat)*Math.exp(-14*beat)
    const value=(pad*.074+bell*.21+kick*.32)*Math.min(1,t*4,20-t)
    view.setInt16(44+i*2,Math.round(32767*value),true)
  }
  let bytes=''
  for(let i=0;i<wave.length;i+=8192) bytes+=String.fromCharCode(...wave.subarray(i,i+8192))
  return 'data:audio/wav;base64,'+btoa(bytes)
}

export function createDemo() {
  const project=planCampaign({name:'Aura Pro',description:'Aura Pro over-ear headphones pair soft cushions with a quiet listening experience.',
    audience:'Music lovers',cta:'Discover Aura Pro',theme:'editorial'})
  project.displayName='Aura Pro — Launch Film'
  project.accent='#ff7949'
  project.audio={name:'Afterglow.wav',volume:.55,data:afterglow()}
  project.assets=shots.map(([title],i)=>({id:crypto.randomUUID(),name:title+'.jpg',kind:'image',data:art(i)}))
  project.scenes=shots.map(([title,headline,body,ink],i)=>makeScene({
    title,headline,body,ink,duration:4,layout:'photo',transition:i?'rise':'cut',label:'AURA',assetId:project.assets[i].id}))
  project.creative={source:'Sample campaign',concept:'The sound of golden hour',approach:'Move from warm sunset to cool evening. Match each shot to eight beats.',
    assumptions:[],beats:project.scenes.map(({id},i)=>({id,note:shots[i][4]}))}
  Object.assign(project.poster,{aspect:'4:5',layout:'photo',label:'AURA',headline:shots[0][1],body:shots[0][2],assetId:project.assets[0].id})
  return project
}
