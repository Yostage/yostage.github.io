// The scenes around the puzzles: a dark room, one set, and a few plain words.
const story=(()=>{
 const W=1600,H=900
 const box=document.createElement('dialog')
 box.id='scene'
 box.innerHTML='<div id=stageBox><canvas width=1600 height=900 aria-hidden=true></canvas><button id=setPower aria-label="Power switch"><span></span></button></div><div id=caption><h2></h2><p aria-live=polite></p><button id=sceneGo></button></div><button id=sceneSkip>Skip</button>'
 document.body.append(box)
 const g=box.querySelector('canvas').getContext('2d')
 const knob=box.querySelector('#setPower'),go=box.querySelector('#sceneGo'),skip=box.querySelector('#sceneSkip')
 const calm=matchMedia('(prefers-reduced-motion:reduce)').matches
 // Without motion the timeline is over at once, so its sounds would all pile up.
 let rushing=false
 const cue=(name,...rest)=>{if(!rushing)window.sound?.play(name,...rest)}
 const clamp=x=>Math.max(0,Math.min(1,x))
 const ease=x=>(x=clamp(x),x*x*(3-2*x))
 let draw=null,began=0,leave=null,due=[]

 function loop(now){
  if(!draw)return
  // The first frame can carry a timestamp from just before the scene began.
  const t=Math.max(0,(now-began)/1000)
  rushing=calm
  const start=began,ready=due.filter(event=>event[0]<=t)
  due=due.filter(event=>event[0]>t)
  for(const event of ready)event[1]()
  rushing=false
  // An event can start the next scene, which draws from its own first frame.
  if(draw&&began===start)draw(t)
  requestAnimationFrame(loop)
 }
 function say(title='',text=''){
  const [h,p]=box.querySelectorAll('#caption h2,#caption p')
  h.textContent=title;p.textContent=text
  h.hidden=!title
  const caption=box.querySelector('#caption')
  caption.classList.remove('fresh');void caption.offsetWidth;caption.classList.add('fresh')
 }
 function offer(label,action){
  go.hidden=!label
  if(!label)return
  go.textContent=label;go.onclick=action;go.focus({preventScroll:true})
 }
 // Start a new timeline. Each event is [seconds, action].
 function scene(picture,events=[]){
  const running=!!draw
  // Without motion, land on the final frame.
  began=performance.now()-(calm?60000:0);due=events;draw=picture
  if(!box.open)box.showModal()
  if(!running)requestAnimationFrame(loop)
 }
 function open(after){
  leave=after;say();offer();knob.hidden=true;skip.hidden=false
 }
 function close(){
  window.sound?.hush()
  draw=null;due=[]
  if(box.open)box.close()
  const after=leave;leave=null
  after?.()
 }
 skip.onclick=close
 box.oncancel=e=>{e.preventDefault();close()}

 // The set on the bench. The picture is a function so a scene can animate it.
 const glass={x:452,y:226,w:580,h:435}
 const grain=Array.from({length:4},()=>{
  const noise=document.createElement('canvas');noise.width=160;noise.height=120
  const n=noise.getContext('2d'),data=n.createImageData(160,120)
  for(let i=0;i<data.data.length;i+=4){data.data[i]=data.data[i+1]=data.data[i+2]=Math.random()*210;data.data[i+3]=255}
  n.putImageData(data,0,0);return noise
 })
 function room(light,tint='150,190,225'){
  g.globalAlpha=1;g.fillStyle='#040709';g.fillRect(0,0,W,H)
  const night=g.createLinearGradient(0,0,0,H)
  night.addColorStop(0,'#0c1720');night.addColorStop(.8,'#080d11');night.addColorStop(.81,'#0f0b09');night.addColorStop(1,'#050404')
  g.fillStyle=night;g.fillRect(0,0,W,H)
  // Streetlight through the blinds.
  g.fillStyle='rgba(112,140,166,.055)'
  for(let i=0;i<9;i++){g.beginPath();g.moveTo(120,120+i*34);g.lineTo(340,86+i*34);g.lineTo(340,104+i*34);g.lineTo(120,138+i*34);g.fill()}
  if(light>0){
   const spill=g.createRadialGradient(742,450,120,742,450,900)
   spill.addColorStop(0,'rgba('+tint+','+.42*light+')');spill.addColorStop(1,'rgba('+tint+',0)')
   g.fillStyle=spill;g.fillRect(0,0,W,H)
  }
 }
 function cabinet(light,on,channel=13){
  const {x,y,w,h}=glass
  g.fillStyle='rgba(0,0,0,.6)';g.beginPath();g.ellipse(800,742,460,28,0,0,7);g.fill()
  const wood=g.createLinearGradient(400,0,1200,0)
  const lit=(a,b)=>Math.round(a+(b-a)*(.16+.34*light))
  const shade=(r,gr,b)=>'rgb('+lit(8,r)+','+lit(8,gr)+','+lit(9,b)+')'
  wood.addColorStop(0,shade(132,67,34));wood.addColorStop(.5,shade(206,134,80));wood.addColorStop(1,shade(117,65,37))
  g.fillStyle=wood;g.beginPath();g.roundRect(400,176,800,560,24);g.fill()
  g.fillStyle=shade(52,48,43);g.beginPath();g.roundRect(424,200,752,512,14);g.fill()
  g.fillStyle='#030404';g.beginPath();g.roundRect(x-12,y-12,w+24,h+24,64);g.fill()
  channelWindow(g,1064,224,96,60,channel,on)
  g.fillStyle=shade(225,206,170);g.textAlign='center';g.font='bold 12px Arial';g.letterSpacing='4px';g.fillText('MONUMENT',800,729);g.letterSpacing='0px'
  for(const [ky,turn] of [[330,-.6],[428,.9]]){
   g.fillStyle=shade(150,146,136);g.beginPath();g.arc(1112,ky,34,0,7);g.fill()
   g.fillStyle=shade(38,37,34);g.beginPath();g.arc(1112,ky,27,0,7);g.fill()
   g.save();g.translate(1112,ky);g.rotate(turn);g.fillStyle=shade(190,180,155);g.fillRect(-3,-25,6,22);g.restore()
  }
  g.fillStyle=shade(18,18,17);for(let i=0;i<8;i++)g.fillRect(1078,492+i*11,68,5)
  g.fillStyle=on?'#ff6a3c':'#2b1712';g.beginPath();g.arc(1112,604,5,0,7);g.fill()
 }
 function tube(paintPicture){
  const {x,y,w,h}=glass
  g.save();g.beginPath();g.roundRect(x,y,w,h,54);g.clip()
  g.fillStyle='#0a0e0f';g.fillRect(x,y,w,h)
  g.save();paintPicture(x,y,w,h);g.restore()
  g.globalAlpha=1;g.globalCompositeOperation='source-over'
  g.fillStyle='rgba(0,0,0,.17)';for(let i=0;i<h;i+=4)g.fillRect(x,y+i,w,1.6)
  const edge=g.createRadialGradient(x+w/2,y+h/2,h*.42,x+w/2,y+h/2,w*.62)
  edge.addColorStop(0,'rgba(0,0,0,0)');edge.addColorStop(1,'rgba(0,0,0,.62)')
  g.fillStyle=edge;g.fillRect(x,y,w,h)
  g.fillStyle='rgba(255,255,255,.028)';g.beginPath();g.moveTo(x,y);g.lineTo(x+w*.55,y);g.lineTo(x+w*.12,y+h);g.lineTo(x,y+h);g.fill()
  g.restore()
 }
 const snow=(x,y,w,h,t)=>{g.imageSmoothingEnabled=false;g.drawImage(grain[Math.floor(t*24)%4],x,y,w,h);g.imageSmoothingEnabled=true}
 // Switching off: the raster falls into a line, the line into a dot.
 function shrink(x,y,w,h,image,s){
  const tall=Math.max(.006,1-ease(s/.18)),wide=Math.max(.008,1-ease((s-.14)/.24))
  g.globalAlpha=1-clamp((s-.5)/1.3)
  if(s<.2)g.drawImage(image,x+w*(1-wide)/2,y+h*(1-tall)/2,w*wide,h*tall)
  g.fillStyle='rgba(236,246,255,'+clamp(s/.14)+')'
  g.shadowBlur=30;g.shadowColor='#cfe9ff'
  g.fillRect(x+w*(1-wide)/2,y+h/2-Math.max(3,h*tall/2),Math.max(6,w*wide),Math.max(6,h*tall))
 }
 function switchOn(pressed){knob.classList.toggle('on',pressed)}

 function opening(){
  open(()=>{location.hash=campaign.stops[0];if(job!==storyTickets[0])newJob(storyTickets[0])})
  // The same broadcast that is on the bench for the first ticket.
  const image=document.createElement('canvas');image.width=640;image.height=480
  const broadcast=new Image()
  broadcast.onload=()=>{
   const w=broadcast.naturalWidth,h=broadcast.naturalHeight,k=Math.max(640/w,480/h)
   image.getContext('2d').drawImage(broadcast,(640-w*k)/2,(480-h*k)/2,w*k,h*k)
  }
  broadcast.src=captures[646185]
  scene(()=>{room(0);cabinet(0,false);tube(()=>{})})
  switchOn(false);knob.hidden=false;knob.focus({preventScroll:true})
  const power=()=>{
   knob.onclick=null;switchOn(true);cue('power');knob.blur()
   say()
   const fault=9
   scene(t=>{
    const warm=ease((t-1)/1.5),broken=t>fault
    const light=warm*(t<3.1?.45+.08*Math.sin(t*31):.8)
    room(light);cabinet(light,true,channelOf(catalog[storyTickets[0]-1][1]))
    tube((x,y,w,h)=>{
     if(broken){
      // Vertical hold lets go. The picture slides down with a black bar above it.
      const s=t-fault,roll=Math.max(0,s-arcTime)
      if(s<arcTime){
       // The arc climbs the glass and tears the lines around it, then snaps.
       const climb=1-s/arcTime,step=Math.floor(t*30),strips=48
       for(let i=0;i<strips;i++){
        const near=Math.exp(-((((i+.5)/strips-climb)/.13)**2))
        const shift=w*(.012+.17*near)*Math.sin(i*2.7+step*1.9)*Math.sin(i*.9+step*3.1)
        g.drawImage(image,0,i*10,640,10,x+shift,y+i*h/strips,w,h/strips+1)
       }
       g.fillStyle='rgba(226,240,255,'+.5*(1-ease(s/.16))+')';g.fillRect(x,y,w,h)
       return
      }
      const turn=h*1.09,down=turn*(1.16*(roll<1?roll*roll/2:roll-.5)%1)
      g.drawImage(image,x,y+down,w,h);g.drawImage(image,x,y+down-turn,w,h)
      return
     }
     // A cold tube starts dim and small, then fills the glass.
     const size=.8+.2*ease((t-1)/2)
     g.globalAlpha=warm
     const bw=w*size,bh=h*size,bx=x+(w-bw)/2,by=y+(h-bh)/2
     if(t<3.1)snow(bx,by,bw,bh,t)
     else{
      const slip=t<3.45?(3.45-t)*h*1.9:0
      g.drawImage(image,bx,by+slip,bw,bh)
      if(slip)g.drawImage(image,bx,by+slip-bh-14,bw,bh)
     }
    })
   },[
    [.9,()=>cue('degauss')],
    [3.1,()=>cue('channel')],
    [4.4,()=>say(words.opening.title,words.opening.subtitle)],
    [fault,()=>{cue('zap');say()}],
    [fault+arcTime+1.2,()=>{say('','“'+parts[catalog[storyTickets[0]-1][0]][8]+'”');offer('Pick up a probe',close)}]
   ])
  }
  knob.onclick=power
 }
 const years=(from,to,x)=>Math.round(from+(to-from)*ease(x))
 function date(year,alpha,y=790){
  g.globalAlpha=alpha;g.fillStyle='#f6ecd6';g.textAlign='center';g.font='bold 74px "Courier New"'
  g.fillText(year,800,y);g.globalAlpha=1
 }
 const primaries=[[255,75,62],[70,224,122],[77,125,255]],white=[244,247,255]
 const mix=(rgb,x)=>'rgb('+rgb.map((v,i)=>Math.round(v+(white[i]-v)*x))+')'
 // The eye fuses the colors as the wheel speeds up. This also avoids a strobe.
 const fusion=speed=>ease((speed-2.5)/3)
 // The wheel itself smears more slowly and turns white near full speed. The beam
 // blends early so that it never flashes quickly.
 const smear=speed=>ease((speed-1.5)/16)
 // Lamp, color wheel and screen. Spin is the wheel angle, blend mixes the colors to white.
 function projector(spin,lamp,blend,shown=1,smeared){
  g.save();g.globalAlpha=shown
  const now=((-spin/(2*Math.PI)*3+.5)%3+3)%3|0
  const color=mix(primaries[now],blend)
  const housing=(x,w)=>{g.fillStyle='#1b2b3a';g.beginPath();g.roundRect(x,372,w,156,14);g.fill();g.strokeStyle='#3e5a72';g.lineWidth=2;g.stroke()}
  housing(150,150)
  // Light leaves the lamp white and passes the wheel as one color.
  g.globalAlpha=shown*lamp*.55;g.fillStyle='#fff6da'
  g.beginPath();g.moveTo(290,442);g.lineTo(560,446);g.lineTo(560,454);g.lineTo(290,458);g.fill()
  const beam=g.createLinearGradient(560,0,1240,0);beam.addColorStop(0,color);beam.addColorStop(1,color.replace(')',' / .33)').replaceAll(',',' '))
  g.fillStyle=beam;g.beginPath();g.moveTo(560,446);g.lineTo(1240,250);g.lineTo(1240,650);g.lineTo(560,454);g.fill()
  g.globalAlpha=shown
  g.save();g.shadowBlur=70*lamp;g.shadowColor='#ffe7a8';g.fillStyle=lamp>.02?'rgba(255,240,196,'+(.12+.88*lamp)+')':'#2b2a26'
  g.beginPath();g.arc(236,450,26,0,7);g.fill();g.restore()
  g.save();g.translate(560,526);g.scale(.42,1);g.rotate(spin)
  // The eye averages the colors along a longer arc as the wheel speeds up. A
  // whole turn averages to white.
  const disc=g.createConicGradient(-Math.PI*5/6,0,0),stops=180,samples=24
  for(let k=0;k<=stops;k++){
   const sum=[0,0,0]
   for(let j=0;j<samples;j++){
    const turn=(k+.5)/stops+smeared*((j+.5)/samples-.5),filter=primaries[Math.floor(((turn%1+1)%1)*3)]
    filter.forEach((v,n)=>{sum[n]+=v/samples})
   }
   disc.addColorStop(k/stops,mix(sum,smeared**2))
  }
  g.fillStyle=disc;g.globalAlpha=shown*(.26+.5*lamp+.22*lamp*smeared)
  g.beginPath();g.arc(0,0,118,0,7);g.fill()
  g.globalAlpha=shown;g.fillStyle='#9fb3c2';g.beginPath();g.arc(0,0,24,0,7);g.fill();g.restore()
  g.fillStyle='#070c12';g.fillRect(1240,250,14,400)
  g.save();g.globalAlpha=shown*lamp;g.shadowBlur=50;g.shadowColor=color;g.fillStyle=color;g.fillRect(1240,250,10,400);g.restore()
  g.restore()
 }
 function lab(light,tint){
  g.globalAlpha=1;g.fillStyle='#03060b';g.fillRect(0,0,W,H)
  const glow=g.createRadialGradient(1240,450,60,1240,450,1100)
  glow.addColorStop(0,'rgba('+tint+','+.3*light+')');glow.addColorStop(1,'rgba('+tint+',0)')
  g.fillStyle=glow;g.fillRect(0,0,W,H)
 }
 function forward(after){
  open(after)
  const image=document.createElement('canvas');image.width=640;image.height=480;image.getContext('2d').drawImage(raster,0,0)
  let spin=0,last=0
  scene(t=>{
   const off=t-2.4
   if(t<4.6){
    const light=off<0?.8:.8*(1-ease(off/.4))
    room(light);cabinet(light,off<0)
    tube((x,y,w,h)=>off<0?g.drawImage(image,x,y,w,h):shrink(x,y,w,h,image,off))
    const out=ease((t-3.7)/.9)
    g.globalAlpha=out;g.fillStyle='#03060b';g.fillRect(0,0,W,H);g.globalAlpha=1
    last=t;return
   }
   const u=t-4.6,speed=.8+20*ease(u/4.5)
   spin+=Math.min(.1,t-last)*speed;last=t
   lab(ease(u/2),'150,190,255')
   projector(spin,ease(u/1.4),fusion(speed),ease(u/1),smear(speed))
   if(u<5.4)date(years(1980,2004,u/4),ease(u/.8)*(1-ease((u-4.5)/.9)))
  },[
   [2.4,()=>{cue('switchOff');say()}],
   [4.8,()=>cue('wheelUp')],
   [10,()=>say(words.forward.title,words.forward.subtitle)],
   [11,()=>offer(words.forward.go,close)]
  ])
 }
 // A drafting table under one lamp. The pencil finishes a stage from Motor noise.
 const strokes=[
  [[-300,0],[-190,0]],[[-190,-34],[-190,34]],[[-170,-34],[-170,34]],[[-170,0],[-20,0]],
  [[-90,0],[-90,-30],[-104,-38],[-76,-52],[-104,-66],[-76,-80],[-104,-94],[-90,-102],[-90,-136]],[[-116,-136],[-64,-136]],
  [[-20,-44],[-20,44]],[[-20,-18],[50,-60],[50,-136]],[[-20,18],[50,60],[50,122]],[[36,38],[50,60],[24,56]],
  [[24,122],[76,122]],[[32,132],[68,132]],[[42,142],[58,142]],[[50,-60],[190,-60]],
  [[190,-60],[210,-60],[210,-100],[250,-100],[250,-60],[290,-60]]
 ]
 const lengths=strokes.map(points=>points.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p[0]-points[i][0],p[1]-points[i][1]),0))
 const inkTotal=lengths.reduce((a,b)=>a+b)
 // The hand in pencil.mp3 lifts twice. The drawing rests there too, after the
 // fifth and ninth strokes. Each entry is [seconds, share of the ink].
 const share=count=>lengths.slice(0,count).reduce((a,b)=>a+b)/inkTotal
 const hand=[[.3,0],[2,share(5)],[2.55,share(5)],[3.93,share(9)],[4.48,share(9)],[6.36,1]]
 function drawnAt(t){
  const k=hand.findIndex(([at])=>at>t)
  if(k<1)return k?1:0
  const [[a,from],[b,to]]=[hand[k-1],hand[k]]
  return from+(to-from)*(t-a)/(b-a)
 }
 function desk(light,drawn){
  g.globalAlpha=1;g.fillStyle='#050403';g.fillRect(0,0,W,H)
  const pool=g.createRadialGradient(800,400,60,800,430,760)
  pool.addColorStop(0,'rgba(255,205,128,'+.5*light+')');pool.addColorStop(.55,'rgba(150,88,38,'+.26*light+')');pool.addColorStop(1,'rgba(40,20,8,0)')
  g.fillStyle=pool;g.fillRect(0,0,W,H)
  g.save();g.translate(800,410);g.rotate(-.045);g.globalAlpha=light
  g.fillStyle='rgba(0,0,0,.45)';g.fillRect(-425,-246,870,520)
  g.fillStyle='#e9e2c6';g.fillRect(-435,-260,870,520)
  g.strokeStyle='#b9c4a855';g.lineWidth=1;g.beginPath()
  for(let x=-420;x<435;x+=20){g.moveTo(x,-260);g.lineTo(x,260)}
  for(let y=-240;y<260;y+=20){g.moveTo(-435,y);g.lineTo(435,y)}
  g.stroke()
  g.strokeStyle='#6d6a5a';g.lineWidth=2;g.strokeRect(-415,-240,830,480)
  g.scale(1.25,1.25);g.translate(-10,0);g.strokeStyle='#26313a';g.lineWidth=3.4;g.lineCap=g.lineJoin='round'
  let ink=drawn*inkTotal,tip
  strokes.forEach((points,i)=>{
   if(ink<=0)return
   g.beginPath();g.moveTo(...points[0]);tip=points[0]
   let left=ink;ink-=lengths[i]
   for(let k=1;k<points.length&&left>0;k++){
    const [a,b]=[points[k-1],points[k]],span=Math.hypot(b[0]-a[0],b[1]-a[1]),f=Math.min(1,left/span)
    tip=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];g.lineTo(...tip);left-=span
   }
   g.stroke()
  })
  if(tip){
   if(drawn>=1)tip=[214,86]
   g.translate(...tip);g.rotate(drawn>=1?.35:-.75)
   g.fillStyle='#d99b2b';g.fillRect(22,-6,190,12);g.fillStyle='#ecd6ae';g.beginPath();g.moveTo(0,0);g.lineTo(24,-6);g.lineTo(24,6);g.fill()
   g.fillStyle='#26313a';g.beginPath();g.moveTo(0,0);g.lineTo(8,-2);g.lineTo(8,2);g.fill();g.fillStyle='#b4584a';g.fillRect(212,-6,16,12)
  }
  g.restore()
  // Hold the edges of the room in the dark.
  const dark=g.createRadialGradient(800,420,330,800,430,900)
  dark.addColorStop(0,'rgba(3,2,1,0)');dark.addColorStop(1,'rgba(3,2,1,.96)');g.globalAlpha=1;g.fillStyle=dark;g.fillRect(0,0,W,H)
 }
 function back(after){
  open(after)
  let spin=0,last=0
  scene(t=>{
   if(t<7){
    // The wheel coasts down until each color can be seen on its own.
    const run=1-ease((t-1)/4.4),lamp=1-ease((t-4.6)/1.7)
    const speed=.35+20*run*run
    spin+=Math.min(.1,t-last)*speed;last=t
    lab(lamp,'150,190,255');projector(spin,lamp,fusion(speed),1-ease((t-5.4)/1.4),smear(speed))
    return
   }
   last=t
   if(t<15){
    g.globalAlpha=1;g.fillStyle='#03060b';g.fillRect(0,0,W,H)
    date(years(2004,1985,(t-8.2)/4.2),ease((t-7.2)/.8)*(1-ease((t-13.8)/1)),476)
    return
   }
   desk(t<15.12?.25:t<15.25?.06:ease((t-15.2)/1.6),drawnAt(t-16))
  },[
   [1,()=>cue('wheelDown')],
   ...Array.from({length:19},(_,i)=>{
    // Tick exactly when the displayed year changes.
    let x=0;while(years(2004,1985,x)>2003-i)x+=.002
    return [8.2+4.2*x,()=>cue('tick',i/18)]
   }),
   [15,()=>cue('lamp')],
   [16,()=>cue('pencil')],
   [18,()=>say(words.back.title,words.back.subtitle)],
   [20.5,()=>offer(words.back.go,close)]
  ])
 }
 function wrap(p,text,x,y,width,lead){
  let row=''
  for(const word of text.split(' ')){
   if(row&&p.measureText(row+' '+word).width>width){p.fillText(row,x,y);y+=lead;row=word}
   else row+=(row?' ':'')+word
  }
  p.fillText(row,x,y);return y+lead
 }
 // The message to Dad. It keeps its line breaks and uses the largest type that fits.
 function letter(p,text,signed){
  for(let size=46;;size-=2){
   const lead=size*1.4,rows=[]
   p.font='italic '+size+'px Georgia'
   for(const line of text.trim().split('\n')){
    let row=''
    for(const word of line.trim().split(/\s+/)){
     if(row&&p.measureText(row+' '+word).width>740){rows.push(row);row=word}
     else row+=(row?' ':'')+word
    }
    rows.push(row)
   }
   const tall=rows.length*lead+(signed?size*1.3:0),fits=tall<=570
   if(!fits&&size>28)continue
   const top=Math.max(75,(720-tall)/2)+size
   p.fillStyle='#f6ecd6';p.textAlign='left'
   rows.forEach((row,i)=>p.fillText(row,110,top+i*lead))
   p.font=Math.round(size*.74)+'px Georgia';p.fillText(signed,110,top+rows.length*lead+size*.3)
   return {size,fits,over:Math.ceil((tall-570)/lead)}
  }
 }
 function slide(drawOn){
  const page=document.createElement('canvas');page.width=960;page.height=720
  const p=page.getContext('2d');p.fillStyle='#0b0d0e';p.fillRect(0,0,960,720);drawOn(p);return page
 }
 // Fit a picture inside the visible part of the tube, or fill the glass and
 // trim the excess, mostly from the bottom.
 const picture=(src,fill)=>slide(p=>{
  const image=new Image()
  image.onload=()=>{
   const k=fill?Math.max(960/image.width,720/image.height):Math.min(900/image.width,660/image.height)
   p.drawImage(image,480-image.width*k/2,(720-image.height*k)*(fill?.15:.5),image.width*k,image.height*k)
  }
  image.src=src
 })
 const patentCard=patent=>patent.figure?picture(patent.figure):slide(p=>{
  p.fillStyle='#ece6d2';p.fillRect(0,0,960,720)
  p.fillStyle='#22282b';p.font='bold 34px "Courier New"';p.fillText('United States Patent',90,120)
  p.textAlign='right';p.fillText(patent.number,870,120);p.textAlign='left'
  p.fillRect(90,146,780,4)
  p.font='bold 44px Georgia'
  const y=wrap(p,patent.title,90,216,780,54)
  p.font='bold 30px "Courier New"'
  ;[['Inventor',words.ending.inventor],['Assignee','RCA Corporation'],['Filed',patent.filed],['Granted',patent.granted]].forEach(([name,value],i)=>{
   p.fillStyle='#7a4a30';p.fillText(name,90,y+44+i*46);p.fillStyle='#22282b';p.fillText(value,270,y+44+i*46)
  })
 })
 function ending(){
  open(()=>{location.hash=campaign.stops[0];scrollTo(0,0)})
  switchOn(true);knob.hidden=false
  const e=words.ending
  const pages=[
   ...e.patents.map(patent=>({page:patentCard(patent),caption:'',timed:true})),
   {page:picture(e.award),caption:''},
   ...(e.dedication?[{page:slide(p=>letter(p,e.dedication,e.signed)),caption:''}]:[]),
   {page:picture(e.photo,true),caption:''}
  ]
  let at=0
  function off(){
   knob.onclick=null;switchOn(false);knob.hidden=true;cue('switchOff');say();offer()
   const last=pages.at(-1).page
   scene(t=>{
    const light=.7*(1-ease(t/.4))
    room(light);cabinet(light,false);tube((x,y,w,h)=>shrink(x,y,w,h,last,t))
    g.globalAlpha=.8*ease((t-2.5)/2);g.fillStyle='#030506';g.fillRect(0,0,W,H);g.globalAlpha=1
   },[[4,()=>say(e.title,e.subtitle)],[7,()=>{skip.hidden=true;offer(e.go,close)}]])
  }
  function show(){
   const {page,caption,timed}=pages[at],final=at===pages.length-1
   const next=()=>{offer();at++;show()}
   cue('channel')
   scene(t=>{
    room(.7);cabinet(.7,true)
    tube((x,y,w,h)=>t<.28?snow(x,y,w,h,t):g.drawImage(page,x,y,w,h))
   },[
    [.3,()=>say('',caption)],
    // The patents move along by themselves, unless motion is turned off.
    timed&&!calm?[4.5,next]:[1.2,()=>final?finish():offer('Next',next)]
   ])
  }
  function finish(){
   offer('Switch off',off)
   knob.onclick=off;knob.classList.add('ready')
  }
  knob.classList.remove('ready');knob.onclick=null
  show()
 }
 campaign.finale=ending
 campaign.travel=(from,to)=>{
  const [a,b]=[from,to].map(stop=>campaign.chapterOf(stop)?.level)
  const arrive=()=>{location.hash=to;scrollTo(0,0)}
  if(a===1&&b===3)forward(arrive)
  else if(a===3&&b===2)back(arrive)
  else arrive()
 }
 const scenes={
  opening,
  ending,
  forward:()=>campaign.travel(campaign.chapters[0].stops.at(-1),'dlp-001'),
  back:()=>campaign.travel('dlp-003','lab-001')
 }
 const again=document.createElement('button')
 again.id='again';again.textContent='Play from the start'
 // Loading the page again also clears every bench. With no progress, it opens on
 // the first scene.
 again.onclick=()=>{campaign.restart();location.assign(location.pathname)}
 document.querySelector('footer').append(again)
 // ?scene=opening jumps straight to a scene.
 const asked=new URLSearchParams(location.search).get('scene')
 if(!asked&&!arrivedAt&&!campaign.stops.some(campaign.done))setTimeout(opening)
 else if(asked)setTimeout(()=>scenes[asked]?.())
 return {scenes}
})()
