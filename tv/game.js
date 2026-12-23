// Traces are drawn here, then phosphor.js lights them on the scope's screen.
const traces=document.createElement('canvas')
traces.width=800;traces.height=320
const s=traces.getContext('2d')
let swapping=0
// The scope always shows the picked part's output and, if it has one, its input.
let probes=[0,-1],selected=0,job=0,dual=false,closed=false,m
const tp=i=>'TP'+(i+1).toString().padStart(2,'0')
const say=msg=>$('status').textContent=msg
function board(){
 showPath()
 $('part').textContent=parts[selected][0]+' / '+parts[selected][1]
 $('inPoint').textContent=probes[1]<0?'No input':'In · '+tp(probes[1])
 $('jackIn').classList.toggle('unused',probes[1]<0)
 $('outPoint').textContent='Out · '+tp(selected)
}
function pick(i){selected=i;probes=[i,parts[i][9]];board();measure();scope()}
// Hidden calibrated values shared by the front panel and the scope renderer.
function dial(id,name,options,initial=0){
 const label=document.createElement('label')
 label.innerHTML=name+'<select id="'+id+'">'+options.map(o=>'<option>'+o+'</option>').join('')+'</select>'
 $('instruments').append(label);$(id).selectedIndex=initial;$(id).onchange=scope
}
const volts=[.01,.05,.2,.5,1,2,5,10],times=[.05,.1,.2,.5,1,5,10,20,100,500,1000,2000,5000]
dial('time','Time/div',times.map(t=>t>=1000?t/1000+' ms':t+' µs'),11)
dial('va','A V/div',volts,3);dial('vb','B V/div',volts,2)
dial('trigger','Trigger',['Out rising','Out falling','In rising','Free run'])
dial('ca','A input',['AC','DC','GND']);dial('cb','B input',['AC','DC','Off'],2)
const index=id=>$(id).selectedIndex
let automatic=true,overlay=false,savedManual
const dials=['time','va','vb','trigger','ca','cb']
const nominalNodes=parts.map(([,,dc,pp,hz,shape])=>({dc,pp,hz,shape,delay:0}))
// TP05 also carries wide pulses once per field, which set the vertical timing. They
// last about .19 ms. The scope draws them wider so they can be seen.
const syncTap=4,fieldPulse=.0006
const carriesFields=(i,span)=>i===syncTap&&power&&m[i].pp&&H*span>200
// Cache the graticule so free-running traces only redraw the signal.
const graticule=document.createElement('canvas')
graticule.width=800;graticule.height=320
{
 const g=graticule.getContext('2d')
 const tint=g.createRadialGradient(400,160,20,400,160,445)
 tint.addColorStop(0,'#112e29');tint.addColorStop(1,'#071a18')
 g.fillStyle=tint;g.fillRect(0,0,800,320)
 g.fillStyle='#30504a'
 for(let x=0;x<800;x+=80)g.fillRect(x,0,1,320)
 for(let y=0;y<320;y+=40)g.fillRect(0,y,800,1)
 g.fillStyle='#53736a'
 for(let y=0;y<320;y+=8)g.fillRect(396,y,9,1)
 for(let x=0;x<800;x+=16)g.fillRect(x,156,1,9)
 g.fillRect(400,0,1,320);g.fillRect(0,160,800,1)
}
function scope(){
 window.keepTrail?.()
 s.clearRect(0,0,800,320)
 const paired=probes[1]>=0
 if(automatic)autoRange()
 if(paired)rangeTrace(1)
 if(typeof window.syncPanel==="function")window.syncPanel()
 const span=times[index('time')]*1e-5,chosen=index('trigger'),tr=chosen===2&&!paired?0:chosen,source=m[probes[tr===2?1:0]]
 const showRef=power&&overlay
 // Say why the overlay can't be read. Otherwise stay quiet.
 const hint=!showRef?'':index('ca')===2?'Input grounded':nominalNodes[selected].hz*span>200?'Reduce time/div':''
 $('refStatus').textContent=hint
 $('refStatus').hidden=!hint
 const fields=probes.some((p,i)=>carriesFields(p,span)&&index(i?'cb':'ca')!==2)
 // Hold the comparison steady when the active signal cannot trigger.
 let start=automatic&&!source.pp&&showRef?0:clock
 // Trigger on the field pulses. A trace at any other rate drifts past them.
 if(fields&&tr!==3){
  const hz=source===m[syncTap]?F:source.hz
  start=Math.floor(clock*hz)/hz-.12*span
 }else if(tr!==3&&source.pp&&index(tr===2?'cb':'ca')!==2){
 for(let k=0;k<=256;k++){
 const t=k/256/source.hz,sign=tr===1?-1:1
 if(wave(source,t-1e-4/source.hz)*sign<0&&wave(source,t)*sign>=0){start=t;break}
 }
 }
 function drawTrace(node,i,ghost=false){
 const couple=index(i?'cb':'ca'),scale=volts[index(i?'vb':'va')]
 const base=!paired?160:i?80:240
 const dense=power&&couple!==2&&node.hz*span>200
 s.beginPath();s.strokeStyle=i?'#ffbe62':'#71ffb0';s.lineWidth=2.4
 if(ghost){
  if(couple===2||dense)return
  s.setLineDash([15,11]);s.strokeStyle='#84d8ff';s.lineWidth=4
 }
 if(dense){
 let lo=0,hi=0
 // Span several cycles so a beat reaches its full height.
 for(let q=0;q<2048;q++){const w=wave(node,q/256/node.hz);lo=Math.min(lo,w);hi=Math.max(hi,w)}
 const center=base-(couple?node.dc*40/scale:0)
 const ticks=carriesFields(probes[i],span)
 s.fillStyle=s.strokeStyle;s.globalAlpha=ticks?.13:.34
 s.fillRect(0,center-40*hi*node.pp/scale,800,Math.max(2,40*(hi-lo)*node.pp/scale))
 s.globalAlpha=1
 // Between line pulses the beam rests at the bottom. In a field pulse it rests at the top.
 if(ticks)for(let x=0;x<=1600;x++){
  const t=start+x*span/1600,high=t-Math.floor(t*F)/F<fieldPulse
  s.lineTo(x/2,center-40*(high?hi:lo)*node.pp/scale)
 }
 }else for(let x=0;x<=1600;x++){
 const val=!power||couple===2?0:wave(node,start+x*span/1600)*node.pp+(couple?node.dc:0)
 s.lineTo(x/2,base-40*val/scale)
 }
 if(ghost){
  s.save();s.strokeStyle='#061a22';s.lineWidth=7;s.stroke();s.restore()
 }
 if(!ghost&&!dense){
  s.save();s.shadowBlur=8;s.shadowColor=s.strokeStyle;s.globalAlpha=.38;s.lineWidth=5;s.stroke();s.restore()
 }
 s.stroke();s.setLineDash([])
 if(!ghost){s.fillStyle=s.strokeStyle;s.fillRect(0,base-3,10,6)}
 }
 probes.forEach((p,i)=>{if(p>=0)drawTrace(m[p],i)})
 if(showRef)drawTrace(nominalNodes[selected],0,true)
}
// Place the channel indicators at each input's zero-voltage baseline.
function scopeTags(s){
 const paired=probes[1]>=0
 probes.forEach((p,i)=>{
  if(p<0)return
  const y=!paired?160:i?80:240
  s.save();s.translate(0,y);s.scale(1.8,1.25);s.fillStyle=i?'#ffbe62':'#71ffb0'
  s.beginPath();s.moveTo(0,-15);s.lineTo(i?31:46,-15);s.lineTo(i?42:57,0);s.lineTo(i?31:46,15);s.lineTo(0,15);s.fill()
  s.font='bold 22px monospace';s.fillStyle='#091e1b';s.fillText(i?'IN':'OUT',5,8);s.restore()
 })
}
// Count trigger crossings, so a second pulse on each line doubles the reading.
function hertz({pp,hz,shape}){
 if(!pp)return '— Hz'
 const f=shape==='double'?2*hz:hz
 return f>=1e6?(f/1e6).toFixed(4)+' MHz':f>=1000?(f/1000).toFixed(3)+' kHz':f.toFixed(2)+' Hz'
}
function ohm(v){return !isFinite(v)?'OPEN':v>=1000?v/1000+' kΩ':v+' Ω'}
const rms={sine:.35355,ramp:.288675,stairs:.32733,pulse:.3,double:.4,mixed:.263,fold:.27,bow:.29}
function reference(){
 const [,,dc,pp,hz,shape,res]=parts[selected]
 const freq=hz>=1e6?hz/1e6+' MHz':hz>=1000?hz/1000+' kHz':hz+' Hz'
 $('nominal').innerHTML=shape+' · '+freq+'<br>'+pp+' Vpp · '+dc+' V DC'
 const expected=[dc.toFixed(3)+' V',(pp*rms[shape]).toFixed(3)+' V',ohm(res),hertz({pp,hz,shape})]
 $('expected').textContent='Normal '+tp(selected)+' · '+expected[index('meter')]
 const pen=$('ideal').getContext('2d')
 pen.clearRect(0,0,200,76)
 pen.beginPath()
 for(let x=0;x<=200;x++){
  const y=wave({hz,shape,delay:0},x/100/hz)
  pen.lineTo(x,38-54*(y-(shape==='pulse'?.4:0)))
 }
 pen.lineWidth=3;pen.strokeStyle='#84d8ff';pen.stroke()
}
$('overlay').onclick=()=>{
 overlay=!overlay
 $('overlay').setAttribute('aria-pressed',overlay)
 scope()
}
const choose=(values,target)=>values.findIndex(v=>v>=target)
function rangeTrace(i){
 const {pp,shape,dc}=nominalNodes[probes[i]]
 $(i?'vb':'va').selectedIndex=choose(volts,pp?pp/(shape==='pulse'?1.9:3.5):Math.max(1,dc/1.6))
 $(i?'cb':'ca').selectedIndex=pp?0:1
}
function autoRange(){
 $('time').selectedIndex=choose(times,2e5/parts[selected][4])
 rangeTrace(0)
 // A dead output can't hold the trace still, so follow the input when it's alive.
 $('trigger').selectedIndex=probes[1]>=0&&m[probes[1]].pp?2:0
}
function setMode(auto){
 if(auto===automatic)return
 if(auto)savedManual=dials.map(index)
 else if(savedManual)dials.forEach((id,i)=>$(id).selectedIndex=savedManual[i])
 automatic=auto
 $('auto').setAttribute('aria-pressed',auto)
 $('manualScope').setAttribute('aria-pressed',!auto)
 scope()
}
$('auto').onclick=()=>setMode(true)
$('manualScope').onclick=()=>setMode(false)
function measure(){
 const node=m[selected],mode=index('meter')
 reference()
 $('reading').textContent=mode===3?(power?hertz(node):'— Hz'):mode===2?(power?'—':ohm(node.ohms)):power?(mode?node.pp*rms[node.shape]:node.dc).toFixed(3)+' V':'0 V'
}
// Resistance needs the set off, so the meter handles the switch.
const ohms=()=>index('meter')===2
$('meter').onchange=()=>{
 if(swapping||power!==ohms()){measure();return}
 switchSet(!ohms())
 say('')
}
function refresh(){
 m=circuit();encode(m);picture(m);scope();measure();board();showChannel()
 $('power').textContent=power?'● On':'○ Off';$('power').classList.toggle('on',power)
 $('heat').textContent=hot?'Cool down':'Warm up'
 $('heat').disabled=!power
 $('replace').disabled=closed||!!swapping
 $('power').disabled=!!swapping
 $('hint').hidden=closed
}
// Service catalog in ticket order: five for the story, fifteen bonuses, then
// five retired cases. Each row gives the primary part, opening feed,
// warm-only flag, and additional part for the corresponding 100-series job.
const catalog=[
 [6,19,false,9], [20,20,false,1], [21,18,false,3], [8,17,false,3], [7,11,false,3],
 [10,12,false,17], [1,9,false,13], [19,16,false,2], [14,7,false,18], [4,13,false,16],
 [18,6,false,0], [12,12,true,19], [9,13,false,6], [0,5,false,12], [13,15,false,1],
 [5,8,false,11], [2,8,false,8], [22,14,false,11], [23,17,true,0], [24,15,false,9],
 [16,17,true,5], [3,5,true,15], [17,9,true,14], [11,16,true,4], [15,10,true,10]
]
const ticketId=id=>String(id).padStart(3,'0')
// Retired cases remain playable by address.
const hiddenTickets=new Set([21,22,23,24,25])
const doubleFaultsEnabled=false
$('mode').hidden=!doubleFaultsEnabled
const storyTickets=[1,2,3,4,5]
const rotation=catalog.map((_,i)=>i+1).filter(id=>!hiddenTickets.has(id))
for(const base of doubleFaultsEnabled?[0,100]:[0])for(const bonus of [false,true]){
 const group=document.createElement('optgroup')
 group.label=(base?'Two faults · ':'')+(bonus?'Bonus tickets':'Tonight’s tickets')
 for(const id of rotation)if(storyTickets.includes(id)!==bonus)group.append(new Option('Ticket '+ticketId(base+id),base+id))
 $('ticket').append(group)
}
function newJob(id){
 const row=catalog[id%100-1]
 if(!row||!Number.isInteger(id)||id<1||id>=200)id=storyTickets[0]
 if(!doubleFaultsEnabled&&id>100)id-=100
 job=id;dual=id>100
 const [a,feed,warm,extra]=catalog[id%100-1]
 clearTimeout(swapping);swapping=0
 freeze=false;clock=0
 $('pause').textContent='Freeze'
 if(ohms())$('meter').selectedIndex=0
 closed=hot=false;power=true
 faults=new Set(dual?[a,extra]:[a])
 originalFaults=[...faults];thermal=warm?a:-1
 $('ticket').querySelector('[data-retired]')?.remove()
 if(hiddenTickets.has(id%100)){
  const option=new Option('Ticket '+ticketId(id),id)
  option.hidden=true;option.dataset.retired='';$('ticket').append(option)
 }
 $('ticket').value=String(id)
 $('mode').textContent=dual?'Two faults':'Single fault'
 history.replaceState(null,'','#ticket-'+ticketId(id))
 $('story').textContent=Array.from(faults,i=>'“'+(thermal===i?'It starts about twenty minutes after I turn the set on. ':'')+parts[i][8]+'”').join(' ')
 $('verify').textContent='Verify repair'
 $('feed').selectedIndex=feed
 say('')
 refresh()
 window.dispatchEvent(new CustomEvent('ticket-opened'))
}
function nextJob(){
 const next=rotation[(rotation.indexOf(job%100)+1)%rotation.length]
 newJob((dual?100:0)+next)
}
$('next').onclick=nextJob
$('ticket').onchange=()=>newJob(Number($('ticket').value))
if(doubleFaultsEnabled)$('mode').onclick=()=>newJob(job+(dual?-100:100))
const fromLink=()=>{
 if(/^#(lab-00[1-4]|dlp-00[1-4])$/.test(location.hash)){
  if(!job){const hash=location.hash;newJob(1);history.replaceState(null,'',hash)}
  return
 }
 if(location.hash!=='#ticket-'+ticketId(job)||!job)newJob(Number(location.hash.slice(8)))
}
window.addEventListener('hashchange',fromLink)
$('feed').onchange=refresh
$('power').onclick=()=>{switchSet(!power,true);say('')}
$('heat').onclick=()=>{hot=!hot;refresh();say(hot?'Twenty minutes later.':'')}
$('pause').onclick=()=>{freeze=!freeze;$('pause').textContent=freeze?'Resume':'Freeze'}
// A set degausses when it is switched on cold, but not again moments later.
const switchSet=(on,cold=false)=>{
 power=on
 if(on&&ohms())$('meter').selectedIndex=0
 refresh()
 window.dispatchEvent(new CustomEvent('set-switched',{detail:{cold}}))
}
// The set switches itself off, takes the new part and comes back on.
$('replace').onclick=()=>{
 if(closed||swapping)return
 const part=selected
 swapping=setTimeout(()=>{
  swapping=0
  faults.delete(part)
  // A new degaussing coil gets to show that it works.
  switchSet(true,part===20);say('New '+parts[part][0]+' fitted.')
 },750)
 if(power)switchSet(false)
 else refresh()
 window.dispatchEvent(new CustomEvent('part-fitted'))
 say('')
}
$('verify').onclick=()=>{
 if(closed){$('next').click();return}
 if(swapping)return
 if(!power)switchSet(true)
 hot=true;refresh()
 if(faults.size)return say('Still not right.')
 closed=true;refresh()
 $('verify').textContent='Next →'
 window.dispatchEvent(new CustomEvent('ticket-closed',{detail:job}))
 say(originalFaults.map(i=>parts[i][0]+' '+parts[i][7]+'.').join(' ')+' Ready for pickup.')
}
$('hint').onclick=()=>{
 const tips=['Compare ripple frequency at the bridge and reservoir.','Check the horizontal and vertical frequencies on the meter. Is sync present?','Trace the 3.58 MHz signal from the comb filter to the color gate.','Compare both ends of the delay or check the key pulses for duplicates.','Compare all three drive amplitudes, then check convergence bias.']
 const tubeTips=[
  'Check the red, green and blue drives. If they agree, measure the resistance of the winding around the tube.',
  'Look for a vertical ramp that briefly runs backward after retrace. Follow the V output into the boost stage.',
  'Try the crosshatch. Compare the slope of the horizontal ramp before and after the linearity coil.',
  'Compare the dot grid cold and warm. Look for a changing DC reading at the focus monitor.',
  'The beam should go dark on its way back up. Look for the pulse at the vertical rate.'
 ]
 const i=[...faults][0]
 say(i===undefined?'Run the warm test.':i===thermal&&!hot?'Try warming up the chassis.':i>=20?tubeTips[i-20]:tips[Math.floor(i/4)])
}
function page(html){$('pages').innerHTML=html;$('book').showModal();$('book').scrollTop=0}
let originalFaults
const arrivedAt=location.hash // Before the first ticket writes its own link
fromLink()
setInterval(()=>{
 if(document.body.dataset.era||freeze||!power)return
 clock+=.051
 if(m[3].pp>.1||m[7].hz!==F||m[5].pull||m[5].hz!==H||m[8].shape==='mixed')picture(m)
 if((m[5].pull&&probes.includes(5))||(m[6].hz!==F&&probes.includes(6)&&probes.includes(syncTap))||index('trigger')===3||!m[probes[index('trigger')===2&&probes[1]>=0?1:0]].pp)scope()
},50)



