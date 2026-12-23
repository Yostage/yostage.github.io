// Simplified warm restart, inspired by Craig and Gurley, US 4,660,093.
// Times in ms. Each trial starts from steady operation before power loss.
const pictureDeadline=850 // Lab requirement for a usable picture, in ms.
const restartTrials=[
 {off:30000,settle:540,when:'After 30 seconds off'},
 {off:450,settle:540,when:'After a split-second power cut'},
 {off:2000,settle:710,when:'When the colors take longer to settle'}
]
function restartModel(trial,delay,diode,blankDrivers){
 const {off,settle}=restartTrials[trial]
 // D58 clamps the falling edge. Without it C54 bleeds through the bias network.
 const tau=delay/Math.log(10)
 const residual=delay?Math.exp(-off/(diode?18:tau*3)):0
 const drive=1-residual
 const hold=drive>.1?Math.round(tau*Math.log(10*drive)):0
 const start=blankDrivers?0:hold
 const ready=start+settle,visible=Math.max(hold,ready)
 const field=t=>t<hold?'Black':t<start+settle*.48?'Blue':t<ready?'Red':'Picture'
 const flash=Math.max(0,ready-hold)
 return {hold,ready,start,drive,tau,visible,flash,field,pass:!flash&&visible<=pictureDeadline}
}
// Slow down only the part of startup the player needs to inspect.
restartModel.playbackTime=(elapsed,visible)=>
 elapsed<2*visible?elapsed/2:elapsed-visible

if(typeof module!=='undefined')module.exports=restartModel

// Illustrative raster. Evaluate by scanline and time so replay and scrubbing
// agree. Only emit light from fields that occurred after the drivers opened.
function restartRaster(ctx,src){
 const w=src.width,h=src.height
 const light=document.createElement('canvas')
 light.width=188;light.height=120
 const brush=light.getContext('2d'),pixels=brush.createImageData(188,120)
 const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
 const shade=[]
 for(let j=0;j<120;j++)for(let i=0;i<188;i++){
  const x=i/94-1,y=j/60-1,r=x*x+y*y
  const falloff=1-.085*r-.042*r*r
  const purity=.04*Math.sin(3*x+1.8*y)+.022*Math.cos(4*y-2*x)
  shade.push(falloff*(1+purity),falloff,falloff*(1-purity))
 }
 return (m,t)=>{
  if(t<m.hold){
   ctx.fillStyle='#0a1014';ctx.fillRect(0,0,w,h)
   return
  }
  ctx.drawImage(src,0,0)
  if(t>=m.ready)return
  const span=m.ready-m.start,edge=m.start+.48*span
  const blueWasOn=m.hold<edge
  for(let j=0,p=0,k=0;j<120;j++){
   // A field takes about 17 ms to scan. Let each primary peak and decay.
   const time=t-16.7*j/120
   const age=Math.max(0,time-m.hold)
   const sinceRed=time-Math.max(edge,m.hold)
   const blue=blueWasOn?(1-.28*(1-Math.exp(-age/115)))*Math.exp(-Math.max(0,time-edge)/19):0
   const red=smooth((sinceRed+10)/32)*(.74+.26*Math.exp(-Math.max(0,sinceRed)/85))
   const gain=(.35+.65*smooth(age/29))*(1+.028*Math.sin(15*j/120-t/46)*Math.exp(-age/180))
   const alpha=255*(1-smooth((t-m.start-.71*span-9*j/120)/(.29*span-9*j/120)))
   const r=12+gain*(214*red+40*blue)
   const g=17+gain*(52*red+86*blue)
   const b=21+gain*(31*red+215*blue)
   for(let i=0;i<188;i++){
    pixels.data[p++]=r*shade[k++]
    pixels.data[p++]=g*shade[k++]
    pixels.data[p++]=b*shade[k++]
    pixels.data[p++]=alpha
   }
  }
  brush.putImageData(pixels,0,0)
  ctx.drawImage(light,0,0,w,h)
  ctx.save()
  ctx.globalAlpha=.025*smooth((m.ready-t)/75)
  ctx.fillStyle='#090e17'
  for(let y=0;y<h;y+=2)ctx.fillRect(0,y,w,1)
  ctx.restore()
 }
}

function restartBench({ctx,src,graph:g,source,complete}){
 const raster=restartRaster(ctx,src)
 const duration=1800
 const scope=$('labplot'),panel=$('labparams')
 let trial,delay,diode,drivers,started,passed,feed,position,report,anim,drag
 function reset(){
  trial=delay=feed=0
  diode=drivers=started=passed=false
  position=duration;report=''
 }
 reset()
 const model=()=>restartModel(trial,delay,diode,drivers)
 const x=t=>155+t*740/duration
 function plot(m){
  g.fillStyle='#081a22';g.fillRect(0,0,920,350)
  g.font='bold 18px monospace';g.textAlign='left'
  for(let i=0;i<duration/100;i++){
   const u=x(i*100)
   g.fillStyle=i%2?'#16323b':'#21424a';g.fillRect(u,20,1,280)
   if(!(i%2)){g.fillStyle='#aecac7';g.fillText(i*100,u-6,332)}
  }
  g.fillStyle='#aecac7';g.fillText('ms',104,332)
  const label=(name,y,color)=>{g.fillStyle=color;g.fillText(name,12,y)}
  label('C54 drive',66,'#ffc669')
  label('RGB bias',151,'#83f7dc')
  label('Screen',246,'#eef8e8')
  const curve=(fn,y,color)=>{
   g.strokeStyle=color;g.lineWidth=3;g.beginPath()
   for(let t=0;t<=duration;t+=2)g.lineTo(x(t),y-58*fn(t))
   g.stroke()
  }
  g.fillStyle='#ffd58766';g.fillRect(155,86,740,1)
  curve(t=>m.tau?m.drive*Math.exp(-t/m.tau):0,92,'#ffc669')
  curve(t=>Math.min(1,Math.max(0,(t-m.start)/(m.ready-m.start))),178,'#83f7dc')
  for(const [a,b,name,color] of [[0,m.hold,'BLACK','#172127'],[m.hold,m.start+(m.ready-m.start)*.48,'BLUE','#31589d'],[Math.max(m.hold,m.start+(m.ready-m.start)*.48),m.ready,'RED','#a14344'],[m.visible,duration,'PICTURE','#226455']]){
   if(b<=a)continue
   const width=x(b)-x(a)
   g.fillStyle=color;g.fillRect(x(a),210,width,58)
   if(width>name.length*11+14){g.fillStyle='#fff';g.fillText(name,x(a)+(width-g.measureText(name).width)/2,246)}
  }
  g.fillStyle='#80f6ce';g.fillRect(x(m.ready),108,2,88)
  g.fillText('Stable',x(m.ready)+(m.ready>1600?-73:6),156)
  const limit=x(pictureDeadline)
  g.fillStyle='#f3fff8';g.fillRect(x(position)-1,201,2,84)
  if(started){
   g.fillStyle='#ffbf56';g.fillRect(x(delay)-2,12,4,259)
   g.fillRect(x(delay)-11,9,22,15)
   g.fillText(delay+' ms',x(delay)+(delay>pictureDeadline-200&&delay<pictureDeadline?-83:10),41)
  }
  // Fixed deadline stays visible even when the timer is exactly on target.
  g.save()
  g.strokeStyle=g.fillStyle='#ff9fbe'
  g.lineWidth=3;g.setLineDash([8,6])
  g.beginPath();g.moveTo(limit,26);g.lineTo(limit,282);g.stroke()
  g.beginPath();g.moveTo(limit,276);g.lineTo(limit-8,287);g.lineTo(limit+8,287);g.fill()
  g.textAlign='center'
  g.fillText('PICTURE BY '+pictureDeadline+' ms',limit,306)
  g.restore()
 }
 function screen(m){
  const field=m.field(position)
  raster(m,position)
  $('monitorName').textContent=field+' / '+Math.round(position)+' ms'
  $('restartRate').textContent=position<m.visible?'½ speed':'1× speed'
  $('scrub').value=position
  plot(m)
 }
 function stop(){
  cancelAnimationFrame(anim);anim=0;drag=false
  if($('restartPlay'))$('restartPlay').textContent='Replay start'
 }
 function play(){
  stop()
  const begin=performance.now(),m=model()
  $('restartPlay').textContent='Pause'
  function tick(now){
   position=Math.min(duration,restartModel.playbackTime(now-begin,m.visible))
   screen(m)
   if(position<duration)anim=requestAnimationFrame(tick)
   else stop()
  }
  tick(begin)
 }
 function status(){
  const m=model()
  $('delay').value=delay
  $('delayValue').textContent=delay+' ms'
  $('diode').setAttribute('aria-pressed',diode)
  $('timerBranch').hidden=!started
  $('diode').title=diode?'Remove D58':'Fit D58'
  $('diode').innerHTML=diode?'<svg aria-hidden="true" viewBox="0 0 32 30"><path d="M16 0v6M16 23v7M6 6h20M16 6L7 23h18Z"/></svg>':'+'
  $('stored').textContent='C54 charge at restart ' + Math.round((1-m.drive)*100)+'%'
  for(const id of ['supply','outputStage']){
   const button=$(id),selected=drivers===(id==='outputStage')
   button.hidden=!started
   button.setAttribute('aria-pressed',selected)
   button.innerHTML=switchIcon(selected)
  }
  ledPanel('',[
   {name:'Color flash',value:m.flash,unit:'ms',limit:0,max:710,green:1,target:'none'},
   {name:'Picture',value:m.visible,unit:'ms',limit:pictureDeadline,max:1710,green:10}])
  $('feedback').textContent=report||(!started?'Restart the set while the tube is still warm.':
   m.hold<delay-10?'The timer released early. Check how much charge C54 kept while the set was off.':
   m.flash?'The screen is on before the colors settle. Hide the colored bands without delaying the bias adjustment.':
   m.pass?'This start looks clean. Test the other two starts.':'The picture returns too late. Shorten the delay.')
  $('origin').hidden=!passed
  $('certify').textContent=started?'Test all starts':'Restart TV'
  $('designControls').hidden=!started
  $('scrub').parentElement.hidden=!started
  $('labplot').style.cursor=started?'ew-resize':'default'
  $('brief').textContent=started?'Keep the screen black until the colors settle, then bring up the picture quickly. Tap + to move Q52 or fit D58.':'Customers report a flash of blue, then red, when they switch the set off and right back on.'
  panel.querySelectorAll('[data-start]').forEach((el,i)=>el.setAttribute('aria-pressed',trial===i))
  if(!started)$('labread').textContent=''
  screen(m)
 }
 function change(){
  stop();passed=false;report=''
  const m=model()
  position=m.flash?m.hold+m.flash/2:m.visible
  status()
 }
 function mount(){
  stop()
  document.querySelector('header small').textContent='Engineering lab / 1985'
  $('labfeed').value=feed
  source()
  $('compare').hidden=true
  $('guideText').innerHTML='<p>On a warm restart the tube can light up immediately. The automatic bias circuit needs time to balance red, green and blue. Q52 can hold the screen dark while that happens.</p><p>The amber handle sets the delay for a discharged C54. The timer releases when the gold curve falls below the horizontal line. A partly charged capacitor produces a smaller pulse. D58 gives it a fast discharge path at power-off.</p><p>Playback runs at half speed until the picture appears, then at normal speed.</p>'
  $('origin').innerHTML='<b>Indianapolis · 1986</b><p>Randy W. Craig and Thomas D. Gurley described a blue field followed by red on a warm restart. Their circuit let automatic bias adjustment run while transistor 52 held the three display drivers off. Diode 58 prepared the timer for the next start.</p><a href="https://patents.google.com/patent/US4660093A/en" target="_blank" rel="noopener">Television receiver with delayed display · US 4,660,093 ↗</a>'
  panel.innerHTML='<div class="wide"><b>Restart playback · <span id="restartRate"></span></b><input aria-label="Inspect restart time" id="scrub" type="range" min="0" max="'+duration+'"><button id="restartPlay">Replay start</button></div>'+
   '<div class="wide" id="designControls">'+
   '<label>Timer delay <output id="delayValue"></output><input id="delay" type="range" min="0" max="1000" step="10"></label>'+
   '<b>Restart tests</b>'+restartTrials.map((t,i)=>'<button data-start="'+i+'">Test '+(i+1)+' · off '+t.off/1000+' s'+(t.settle>540?', slow colors':'')+'</button>').join('')+'</div>'
  $('scrub').oninput=e=>{stop();position=+e.target.value;screen(model())}
  $('restartPlay').onclick=()=>anim?stop():play()
  $('labroute').innerHTML=`
   <div class="keyMap restartMap">
    <div><b>Power</b><svg aria-hidden="true" viewBox="0 0 44 30"><path d="M0 24h14V6h30"/></svg><strong>Switch on</strong></div>
    <div><b>RGB bias</b><svg aria-hidden="true" viewBox="0 0 44 30"><path d="M0 25H6L29 5H44M0 15H9L29 5M0 5H44"/></svg><strong>Settle colors</strong></div>
    <div><b>Drivers</b><svg aria-hidden="true" viewBox="0 0 44 30"><rect x="5" y="2" width="34" height="24" rx="5"/><path d="M13 29h18M10 10h24M10 15h24M10 20h24"/></svg><strong>Light screen</strong></div>
    <button id="supply" aria-label="Hold back entire receiver" title="Hold back entire receiver"></button>
    <button id="outputStage" aria-label="Hold back screen drivers" title="Hold back screen drivers"></button>
   </div>
   <div id="timerBranch">
    <div class="timerWire">
     <svg viewBox="0 0 280 86" aria-hidden="true">
      <path d="M37 18H70M70 7v22M78 7v22M78 18H155l5-6 8 12 8-12 8 12 8-12 5 6h36M126 18v55m-13 0h26m-22 5h18m-14 5h10"/>
      <circle cx="126" cy="18" r="3"/>
      <text x="3" y="23">VCC</text><text x="61" y="45">C54</text><text x="237" y="23">Q52</text>
      <text x="154" y="56">D58</text>
     </svg>
     <button id="diode" aria-label="D58 discharge diode"></button>
    </div>
    <span id="stored"></span>
   </div>`
  $('supply').onclick=()=>{if(drivers){drivers=false;change()}}
  $('outputStage').onclick=()=>{if(!drivers){drivers=true;change()}}
  $('diode').onclick=()=>{diode=!diode;change()}
  $('delay').oninput=e=>{delay=+e.target.value;change()}
  panel.querySelectorAll('[data-start]').forEach((el,i)=>el.onclick=()=>{trial=i;report='';status();play()})
  status()
 }
 function check(){
  if(!started){started=true;status();play();return}
  const results=restartTrials.map((_,i)=>restartModel(i,delay,diode,drivers))
  const fail=results.findIndex(m=>!m.pass)
  passed=fail<0
  if(passed){
   complete()
   report='Passed all three starts. The picture returns cleanly, even after a brief power cut.'
  }else{
   trial=fail
   const m=results[fail]
   report='Test '+(trial+1)+' failed. '+restartTrials[trial].when+', '+
    (m.hold<delay-10?'C54 is still charged and the delay ends early.':m.flash?'the screen lights up too soon.':'the picture arrives too late.')
  }
  status();play()
 }
 function adjust(e){
  const pixel=scope.width*(e.clientX-scope.getBoundingClientRect().left)/scope.clientWidth
  const value=Math.round((pixel-x(0))/(x(10)-x(0)))*10
  delay=Math.max(0,Math.min(1000,value))
  change();drag=true
 }
 scope.addEventListener('pointerdown',e=>{
  if(!started||!$('scrub'))return
  scope.setPointerCapture(e.pointerId);adjust(e)
 })
 scope.addEventListener('pointermove',e=>{if(drag&&scope.hasPointerCapture(e.pointerId))adjust(e)})
 scope.addEventListener('lostpointercapture',()=>drag=false)
 return {mount,check,stop,reset(){reset();mount()},feed(){feed=labFeed();source();screen(model())}}
}

