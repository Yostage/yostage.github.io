/* Motor noise. Time is measured in microseconds from the horizontal sync edge.
   Run a preceding line as well so stored charge can affect the next key. */
const horizontalPeriod=63.55
keyingLine.profiles=[
  ['Clean',[]],
  ['One noise pulse',[[26,5.4,1]]],
  ['Repeated noise',[[11,5,1.35],[25,6,.94],[44,5.5,1.15]]],
  ['Noise before sync',[[18,5,1],[57.5,5.9,1.12]]]
 ]
function keyingLine(profile,where,left,right){
  const H=horizontalPeriod,profiles=keyingLine.profiles
  const k={input:[],charge:[],key:[],gate:[],events:[]}
  let v=0,end=-10,last=false
  for(let n=-1271;n<1271;n++){
   const t=n/20,x=t<0?t+H:t
   let signal=x<4.7?1:0
   for(const [at,len,amp] of profiles[profile][1])if(x>=at&&x<at+len)signal=amp
   const window=(x>=left&&x<right)||x>=H+left
   const drive=where===1&&!window?0:signal
   if(n===0)k.initialCharge=v
   const prev=v
   v+=(drive-v)*(1-Math.exp(-.05/(drive?3:.55)))
   if(prev<.75&&v>=.75)end=t+3.7
   const key=t>=end-2.5&&t<end&&(where!==2||window)
   if(n>=0){
    if(key&&!last)k.events.push(t)
    k.input.push(signal);k.charge.push(v);k.key.push(+key);k.gate.push(+(where?window:true))
   }
   last=key
  }
  k.width=k.key.slice(0,200).filter(Boolean).length/20
  k.ok=k.events.length===1&&k.events[0]>=5.1&&k.events[0]<=5.6&&k.width>=2.45
  return k
 }

// Illustrative storage capacitor. Each high sample connects the blue
// channel to the comparator for 50 ns. Hold the correction between keys.
keyingLine.videoClamp=function(width,height){
 let bias=0
 const alpha=1-Math.exp(-.05/40)
 function samples(key){
  const points=[]
  key.forEach((high,n)=>{
   if(high)points.push(n<94?-2:n<200?-1:Math.floor((n-200)*width/1071))
  })
  return points
 }
 function picture(out,src,signal,quiet,phase){
  const packet=samples(signal),normal=samples(quiet)
  let peak=0
  for(let y=0;y<height;y++){
   // Repeat motor interference in bands with quiet lines for recovery.
   const keys=(y+phase)%160<66?packet:normal
   let j=0
   for(let x=0,i=y*width*4;x<width;x++,i+=4){
    while(j<keys.length&&keys[j]<=x){
     const at=keys[j++]
     const blue=at===-2?-100:at===-1?0:src[i+2]
     bias+=alpha*(-blue-bias)
     peak=Math.max(peak,Math.abs(bias))
    }
    out[i]=src[i]+bias
    out[i+1]=src[i+1]+bias
    out[i+2]=src[i+2]+bias
    out[i+3]=255
   }
  }
  return peak
 }
 return {picture,reset(){bias=0}}
}

if(typeof module!=='undefined')module.exports=keyingLine

function switchIcon(fitted){
 return !fitted?'<svg aria-hidden="true" viewBox="0 0 32 20"><path d="M0 10h9m14 0h9M10 10h12M16 4v12"/></svg>':'<svg aria-hidden="true" viewBox="0 0 32 20"><path d="M0 13h7m18 0h7M8 13L23 4"/><circle cx="7" cy="13" r="2"/><circle cx="25" cy="13" r="2"/></svg>'
}

function keyingBench({grid,trace,ctx,frame,source,tabs,completed}){
 const H=horizontalPeriod
 const profiles=keyingLine.profiles
 // Picture 107 is the Indy race. Its bright areas make the flicker obvious.
 let stage=0,noise=0,location=0,left=-1,right=23,feed=107,note='',review=false,drag=null
 const scope=$('labplot'),g=scope.getContext('2d')
 const section=$('labparams')
 let tested=false
 const testName=i=>'Test '+(i+1)+' · '+profiles[i][0]
 const run=(profile,where=location)=>keyingLine(profile,where,left,right)
 function results(){
  section.querySelectorAll('[data-trial]').forEach((b,i)=>{
   const state=tested?(run(i,review?0:location).ok?'pass':'fail'):''
   b.dataset.trial=state
   b.textContent=(state==='pass'?'✓ ':state==='fail'?'× ':'')+testName(i)
  })
 }
 function plot(k){
  grid()
  const px=t=>160+740*t/H
  g.fillStyle='#80ffd41c';g.fillRect(160,0,px(10)-160,320)
  g.fillStyle='#f8be5255';g.fillRect(px(5.1),0,px(5.6)-px(5.1),320)
  trace(0,'Sync + noise',k.input,0,1.4,4)
  trace(1,'Switch',k.gate,0,1,4)
  trace(2,'C70',k.charge,0,1.4,4)
  trace(3,'Key out',k.key,0,1,4,'#b4ffe1')
  // Repaint only the portions of the actual output high during picture time.
  for(let i=200;i<k.key.length;i++){
   if(!k.key[i])continue
   const start=i
   while(k.key[i])i++
   const x=px(start/20),width=px(i/20)-x
   g.save()
   g.fillStyle='#ff514433'
   g.fillRect(x-5,243,width+10,77)
   g.beginPath();g.rect(x-3,243,width+6,77);g.clip()
   trace(3,'Key out',k.key,0,1,4,'#ff7769')
   g.restore()
   g.save()
   g.fillStyle='#ff998a';g.font='bold 17px monospace'
   g.fillText('EXTRA',x>830?x-62:x+width+9,286)
   g.restore()
  }
  g.save()
  g.setLineDash([5,6]);g.strokeStyle='#ffcd70';g.beginPath()
  const threshold=165+77.5-8-61.5*.75/1.4
  g.moveTo(160,threshold);g.lineTo(900,threshold);g.stroke()
  g.restore()
  g.fillStyle='#c2d7d4';g.font='17px monospace'
  for(let i=0;i<=60;i+=10)g.fillText(i+'',px(i),342)
  g.fillText('µs',100,342)
  if(stage>=1&&location){
   g.fillStyle='#ffcb62'
   for(const edge of [left<0?H+left:left,right]){
    g.fillRect(px(edge)-2,85,4,78);g.fillRect(px(edge)-7,83,14,10)
   }
  }
 }
 const clamp=keyingLine.videoClamp(frame.width,frame.height)
 let pixels,motion,paused=false,phase=0
 function readSource(){pixels=source()}
 function stopMotion(){clearTimeout(motion)}
 function monitor(k){
  stopMotion()
  if(paused)clamp.reset()
  const quiet=run(0,review?0:location)
  function draw(){
   const peak=clamp.picture(frame.data,pixels,k.key,quiet.key,phase)
   ctx.putImageData(frame,0,0)
   const meter=$('clampValue')
   if(meter)meter.textContent='Peak black shift · '+(peak*100/255).toFixed(1)+'%'
   if(!paused && (noise || peak>.1)){
    motion=setTimeout(()=>{
     if(!live())return
     phase=(phase+3)%160
     draw()
    },75)
   }
  }
  draw()
 }
 function placeSwitch(i){
  location=i;alter();controls()
 }
 function circuit(){
  const route=$('labroute'),where=review?0:location
  const parts=[
   ['T1','Input','M0 22h10V7h12v15h9v-8h4v8h9'],
   ['C70','Capacitor','M0 15h18M18 4v22M26 4v22M26 15h18'],
   ['Q50','Transistor','M0 15h15M15 4v22M15 11L29 2h15M15 19l14 9h15M21 27l8 1-4-7'],
   ['Clamp','Sampler','M0 20h11l4-11 6 14 6-10 5 7h12M5 26h34']
  ]
  const map=document.createElement('div')
  map.className='keyMap'
  parts.forEach(([name,role,path])=>{
   const part=document.createElement('div')
   part.innerHTML='<b>'+name+'</b><svg aria-hidden="true" viewBox="0 0 44 30"><path d="'+path+'"/></svg><strong>'+role+'</strong>'
   map.append(part)
  })
  if(stage>=1&&!review){
   for(const i of [1,2]){
    const b=document.createElement('button')
    b.className=i===1?'beforeCap':'afterKey'
    b.setAttribute('aria-label',i===1?'Switch before capacitor C70':'Switch after transistor Q50')
    b.setAttribute('aria-pressed',where===i)
    b.innerHTML=switchIcon(where===i)
    b.onclick=()=>{placeSwitch(where===i?0:i);route.querySelector('.'+b.className).focus({preventScroll:true})}
    map.append(b)
   }
  }
  route.replaceChildren(map)
 }
 function render(){
  const k=run(noise,review?0:location)
  results()
  monitor(k)
  plot(k)
  $('monitorName').textContent=review?'Original circuit':testName(noise)
  ledPanel('C70 at sync '+Math.round(k.initialCharge*100)+'%',[
   {name:'Key start',value:k.events[0],unit:'µs',digits:2,op:'in',low:5.1,limit:5.6,min:0,max:63.55,green:4,target:'5.1–5.6 µs'},
   {name:'Key width',value:k.width,unit:'µs',digits:2,op:'≥',limit:2.45,max:2.5,green:4},
   {name:'Extra keys',value:Math.max(0,k.events.length-1),unit:'',limit:0,max:5,green:1,target:'none'}])
  $('brief').textContent=[
   '“When I run the vacuum cleaner, the picture flickers.” Start the vacuum and watch Key out on the bottom trace.',
   k.key.includes(1,200)
    ? 'Motor noise triggers extra key pulses, shown in red. Each one makes the set sample the picture instead of black, shifting the brightness.'
    : 'Keep the first pulse intact, then check the circuit against all four signals.',
   'The set holds its black level across all four inputs. Replay the original circuit on the same signal and watch C70 at the start of the line.'
  ][stage]
  circuit()
  $('feedback').textContent=note||[
   'The single pulse in Key out samples black before the picture begins.',
   location?'Drag the amber edges on the Switch trace to adjust when signals can pass.':'Tap + on the diagram to add a switch. Keep the first pulse and block the extra ones.',
   'Switch between Original and Modified to compare the traces.'
  ][stage]
  $('certify').textContent=['Start vacuum','Run all tests','Replay tests'][stage]
  if(replayTimer)$('certify').textContent='Stop replay'
  $('compare').hidden=!location
  $('compare').textContent=review?'Show modified':'Show original'
  $('compare').setAttribute('aria-pressed',review)
  $('origin').hidden=stage!==2
  if(stage===2){
   const unprotected=run(3,0),outputOnly=run(3,2),protectedKey=run(3)
   const edge=z=>z.events.length?z.events[0].toFixed(2)+' µs':'missing'
   $('origin').innerHTML='<b>What changed at the line boundary?</b><p>First key with noise before sync, measured from sync</p><p>Original · '+edge(unprotected)+'<br>Switch after Q50 · '+edge(outputOnly)+'<br>Your circuit · '+edge(protectedKey)+'</p><p>A late pulse can leave C70 charged. Blocking the output can hide that pulse, but the next ramp still starts from the wrong voltage. Thomas D. Yost’s design uses diodes 62 and 64 to isolate the input during picture time while preserving the timing bias.</p><a target="_blank" rel="noopener" href="https://patents.google.com/patent/US4316214A/en">Compare with Dad’s circuit · US 4,316,214 ↗</a>'
  }
 }
 function alter(){
  tested=false
  stopReplay()
  if(stage===2)stage=1
  note='';review=false
  render()
 }
 function button(text,handler,on){
  const b=document.createElement('button');b.textContent=text
  if(on!==undefined)b.setAttribute('aria-pressed',on)
  b.onclick=handler;section.append(b);return b
 }
 function controls(){
  section.replaceChildren()
  const title=document.createElement('b')
  title.textContent='Test signals'
  title.className='wide';if(stage)section.append(title)
  if(stage>=1){
   profiles.forEach((_,i)=>button(testName(i),()=>{stopReplay();noise=i;note='';controls();render()},noise===i).dataset.trial='')
   const tag=document.createElement('b');tag.className='wide';tag.textContent='Insert switch';section.append(tag)
   for(const [i,text] of ['No switch','Before C70','After Q50'].entries()){
    const b=button(text,()=>placeSwitch(i),location===i)
    if(!i)b.className='wide'
   }
   for(const [id,text,value,min,max] of [['opens','Opens',left,-3,3],['closes','Closes',right,3.5,36]]){
    const label=document.createElement('label')
    label.innerHTML=text+' <output>'+value.toFixed(1)+' µs</output><input id="'+id+'" type="range" min="'+min+'" max="'+max+'" step="0.1" value="'+value+'">'
    const input=label.querySelector('input')
    input.disabled=!location
    input.oninput=()=>{
     if(id==='opens')left=+input.value
     else right=+input.value
     label.querySelector('output').textContent=(+input.value).toFixed(1)+' µs'
     alter()
    }
    section.append(label)
   }
  }
  if(stage){
   const meter=document.createElement('output')
   meter.className='wide';meter.id='clampValue';section.append(meter)
   button(paused?'Resume picture':'Pause picture',event=>{
    paused=!paused
    if(paused){
     stopMotion()
     event.currentTarget.textContent='Resume picture'
     event.currentTarget.setAttribute('aria-pressed',true)
    }else{controls();render()}
   },paused).className='wide'
  }
  scope.style.cursor=stage>=1&&location?'ew-resize':'default'
 }
 // Step each test through the unmodified and modified signal paths.
 let replayTimer=0
 function stopReplay(){
  if(!replayTimer)return
  clearInterval(replayTimer);replayTimer=0
  note='';review=false
 }
 function replay(){
  let tick=0
  function step(){
   if(!live()){stopReplay();return}
   if(tick===8){
    stopReplay();note='Replay complete. Compare the last test with Show original.'
   }else{
    noise=Math.floor(tick/2);review=tick%2===0
    note=testName(noise)+' · '+(review?'Original':'Modified')
    tick++
   }
   controls();render()

  }
  replayTimer=setInterval(step,1500);step()
 }
 function check(){
  if(replayTimer){stopReplay();render();return}
  if(stage===2){replay();return}
  note='';review=false
  if(stage===0){noise=1;stage=1}
  else{
   tested=true
   const results=profiles.map((_,i)=>run(i))
   const fail=results.findIndex(z=>!z.ok)
   if(fail<0){
    stage=2;noise=3;completed.add(2);tabs()
    note='Passed 4 of 4.'
   }else{
    noise=fail
    const k=results[fail]
    note='Test '+(fail+1)+' failed. '+
     ['With no motor noise','With one noise pulse','With repeated noise','When noise hits just before sync'][fail]+', '+
     (fail===3?'C70 can start that line with charge left over. Watch it as sync begins.':k.events.length>1?'an extra pulse gets through during the picture.':k.width<2.45?'the main pulse is missing or cut short.':'the pulse starts outside the gold stripe.')
   }
  }
  controls();render()
 }
 function pointer(e){
  const b=scope.getBoundingClientRect()
  return ((e.clientX-b.left)*920/b.width-160)*H/740
 }
 function live(){return document.body.dataset.era==='2'&&window.location.hash==='#lab-003'}
 scope.addEventListener('pointerdown',e=>{
  if(!live())return
  const t=pointer(e)
  if(stage<1||!location)return
  const open=left<0?H+left:left
  if(Math.min(Math.abs(t-open),Math.abs(t-right))>2.5)return
  drag={x:e.clientX,id:Math.abs(t-open)<Math.abs(t-right)?'opens':'closes'}
  drag.initial=+$(drag.id).value
  scope.setPointerCapture(e.pointerId)
 })
 scope.addEventListener('pointermove',e=>{
  if(!live()||!drag)return
  const input=$(drag.id)
  input.value=drag.initial+(e.clientX-drag.x)*H*920/(740*scope.clientWidth)
  input.oninput()
 })
 scope.addEventListener('lostpointercapture',()=>drag=null)
 function mount(){
  stopReplay()
  $('guideText').innerHTML='<p>The input charges C70. At the dashed threshold Q50 produces a delayed key. The receiver uses the key to sample the black level during blanking. The gold stripe marks when the key should start, and the shaded area is the blanked first 10 µs of the line. Negative switch times wrap around to the end of the preceding line.</p><p>Each test includes the preceding line, so capacitor charge can carry over.</p>'
  $('labfeed').value=feed
  paused=false;phase=0;clamp.reset();readSource();controls();render()
 }
 return {mount,render,check,stopReplay,stopMotion,readSource,
  compare(){stopReplay();review=!review;render()},
  feed(){feed=labFeed();readSource();render()},
  reset(){tested=false;stage=noise=location=0;feed=107;left=-1;right=23;note='';review=false;mount()}
 }
}
