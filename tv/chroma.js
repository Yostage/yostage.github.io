function chromaChart(g){
 g.save()
 g.fillStyle='#21262b';g.fillRect(0,0,752,480)
 g.fillStyle='#e8e7da';g.font='bold 22px monospace';g.textAlign='center'
 g.fillText('YOST   /   CHROMA DELAY     •     3.58 MHz',376,47)
 const bars=['#f3f3ed','#fbe30e','#00cece','#05c442','#d61fc6','#ed202c','#173fec','#161616']
 bars.forEach((col,i)=>{g.fillStyle=col;g.fillRect(40+i*84,72,84,112)})
 // Each color transition lies on the same column as the neutral edge above.
 for(let i=0;i<8;i++){
  g.fillStyle=i%2?'#111':'#f5f5f5';g.fillRect(40+i*84,184,84,30)
  g.fillStyle=['#154af0','#ffe520','#02cdca','#ed1d32'][i%4]
  g.fillRect(40+i*84,214,84,119)
 }
 g.fillStyle='#aaa';g.fillRect(40,349,672,63)
 for(let j=0;j<4;j++){
  const step=32>>j
  for(let x=0;x<160;x+=2*step){
   g.fillStyle='#faca1e';g.fillRect(44+j*168+x,349,step,63)
   g.fillStyle='#1339c7';g.fillRect(44+j*168+x+step,349,Math.min(step,160-x-step),63)
  }
 }
 g.fillStyle='#f8f4e6';g.font='bold 18px monospace'
 g.fillText('EDGE REGISTRATION     /     COLOR DETAIL',376,442)
 g.restore()
}
function chromaInspector(ctx,source,frame){
 const tv=$('labtv'),feed=$('labfeed'),hold=$('holdFault')
 const lens=$('lens').getContext('2d'),before=document.createElement('canvas')
 before.width=frame.width;before.height=frame.height
 const baseline=ctx.createImageData(frame.width,frame.height)
 let active=false,held=false,direct=false,x=376,y=210,valid=false
 function position(){
  valid=false
  ;[x,y]=labFeed()===3?[300,170]:labFeed()===7?[376,212]:[376,240]
 }
 function capture(args){
  if(!valid){
   VideoLab.filter(baseline.data,0,0,false)
   before.getContext('2d').putImageData(baseline,0,0)
   valid=true
  }
  if(args.every(v=>!v))frame.data.set(baseline.data)
  else VideoLab.filter(frame.data,...args)
 }
 function draw(){
  if(!active)return
  if(direct)ctx.drawImage(source,0,0)
  else ctx.putImageData(frame,0,0)
  lens.imageSmoothingEnabled=false
  lens.drawImage(before,x-40,y-16,80,32,0,0,320,128)
  lens.drawImage(tv,x-40,y-16,80,32,324,0,320,128)
  if(held)ctx.drawImage(before,0,0)
  ctx.save()
  ctx.lineWidth=5;ctx.strokeStyle='#111';ctx.strokeRect(x-40,y-16,80,32)
  ctx.lineWidth=2;ctx.strokeStyle='#fff59c';ctx.strokeRect(x-40,y-16,80,32)
  ctx.restore()
  $('monitorName').textContent=held?'Before · original fault':direct?'Source · direct':''
  $('beforeLabel').textContent='Original fault';$('faultTools').hidden=false
  $('afterLabel').textContent=direct?'Bypassed source':'Current output'
  $('changeScene').textContent=labFeed()===7?'Check weather':'Show test chart'
  hold.setAttribute('aria-pressed',held)
 }
 function aim(e){
  const b=tv.getBoundingClientRect()
  move((e.clientX-b.left)*tv.width/b.width,(e.clientY-b.top)*tv.height/b.height)
 }
 function move(a,b){
  x=Math.round(Math.max(40,Math.min(tv.width-40,a)))
  y=Math.round(Math.max(16,Math.min(tv.height-16,b)))
  draw()
 }
 tv.addEventListener('pointerdown',e=>{
  if(!active)return
  tv.setPointerCapture(e.pointerId);aim(e)
 })
 tv.addEventListener('pointermove',e=>{if(active&&tv.hasPointerCapture(e.pointerId))aim(e)})
 tv.addEventListener('keydown',e=>{
  const delta={ArrowLeft:[-6,0],ArrowRight:[6,0],ArrowUp:[0,-6],ArrowDown:[0,6]}[e.key]
  if(!active||!delta)return
  e.preventDefault();move(x+delta[0],y+delta[1])
 })
 function release(){if(held){held=false;draw()}}
 hold.onpointerdown=e=>{if(e.button===0){hold.setPointerCapture(e.pointerId);held=true;draw()}}
 hold.onpointerup=hold.onlostpointercapture=hold.onpointercancel=hold.onblur=release
 hold.oncontextmenu=e=>e.preventDefault()
 hold.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();held=true;draw()}}
 hold.onkeyup=release
 window.addEventListener('blur',release)
 $('changeScene').onclick=()=>{
  feed.value=labFeed()===7?3:7
  feed.onchange()
 }
 return {position,capture,show(enabled,bypass){
  active=enabled;direct=bypass;held=false
  $('inspection').hidden=!active
  tv.classList.toggle('inspectable',active)
  tv.tabIndex=active?0:-1
  if(active)draw()
 }}
}
