;(()=>{
const {W,H,fc}=VideoLab
const ctx=$('labtv').getContext('2d'),frame=ctx.createImageData(W,H)
const src=document.createElement('canvas')
src.width=W;src.height=H
const camera=src.getContext('2d',{willReadFrequently:true})
const graph=$('labplot').getContext('2d')
const inspector=chromaInspector(ctx,src,frame)
const cases=[
 ['Line memory','The original decoder’s notch filter removes fine vertical stripes along with the color carrier. Patch in the replacement and tune out the errors.',
 'Drag the box to sample two adjacent lines. Select a left jack to see its signal on trace 3.',
 4,[['Delay trim · ns',-85,85,0,1],['Detail gain · %',0,160,55,1]],
 'The color signal flips on every line. Adding two neighboring lines cancels the color and leaves the brightness. Subtracting them leaves the color, plus some vertical detail that the low-pass tap recovers. The delay trim corrects a fixed error on the board. Arrow keys make fine adjustments. The checks use their own test lines, so any picture will do.',
 'W. A. Lagoni’s CTC-101 design separated combed luminance, vertical detail and chrominance. Figure 2 shows separate restoration and enhancement paths.','https://www.worldradiohistory.com/ARCHIVE-RCA/RCA-Engineer/RCA-Engineer-1980-04-05-06.pdf#page=14','RCA Engineer · 1980 · Fig. 2'],
 ['Chroma network','Colors smear at the edges, and fine stripes run through the picture. Tune the filters until both are gone.',
 'Drag the box on the picture. Compare the sharp gray step with the color edge below it.',
 7,[['Sideband trim','Flat','Low boost','High boost'],['Equalizer','Bypass','Network A','Network B','Network C'],['Clock trap','Open','Tuned'],['Sweep cursor',308,408,358],['Analyzer','Gain + delay','Spectrum']],
 'The color signal covers a range of frequencies around 3.58 MHz. If some arrive later than others, colors smear. The circuit before this one delays them unevenly, so look for a network that slopes the other way. The center lines mark normal gain and a delay of 550 ns. Spectrum shows clock noise at three times the color frequency. Hold for before shows the faulty decoder. Bypass shows the original picture.',
 'Thomas D. Yost designed cooperating filters to balance the sidebands, flatten group delay and reject CCD clock energy. See Fig. 2 and curves 3–7.','https://patents.google.com/patent/US4371891A/en','US 4,371,891 · Chrominance signal processor'],
 ['Motor noise'],
 ['Warm restart'],
 ...projectionCases
]
let pageIndex=0,active=0,sourcePixels,params=[],bypass=false,lastResult
const states=[],completed=new Set(),markDone=completed.add,remember=[0,0,0,4]
// Checking a solved lab again says nothing new. Reset makes it count again.
completed.add=i=>{
 if(completed.has(i))return completed
 markDone.call(completed,i);window.dispatchEvent(new CustomEvent('lab-passed',{detail:i}));return completed
}
const colors=['#80ffd4','#ffcd70','#92bdff','#fb899e']
// The labs show everything on the shop's menu plus their own test charts. Each
// picture has a fixed number. A shop picture is 100 plus its place in the shop
// menu, apart from four that keep the numbers the labs already used.
const shopFeed={0:13,1:15,2:17,3:18},labFeedOf={13:0,15:1,17:2,18:3}
const projectorOnly=[]
{
 const group=(label,rows)=>{
  const el=document.createElement('optgroup');el.label=label
  for(const [text,id] of rows){
   const option=new Option(text,id);el.append(option)
   if(id===8||id===9)projectorOnly.push([el,option])
  }
  $('labfeed').append(el)
 }
 group('Test patterns',[['Resolution chart',4],['Color bars',5],['Gray ramp',6],['Crosshatch',102],['Dot grid',104],['Chroma delay chart',7]])
 for(const shop of $('feed').querySelectorAll('optgroup')){
  const rows=[...shop.children].filter(o=>o.index>=archive.firstFeed).map(o=>[o.text,labFeedOf[o.index]??100+o.index])
  if(!rows.length)continue
  if(rows.some(([,id])=>id===0))rows.push(['WTHR forecast',8],['WXIN 1994',9])
  group(shop.label,rows)
 }
}
// Pictures load the first time they are chosen.
const labImages={}
function labImage(id){
 if(labImages[id])return labImages[id]
 const image=labImages[id]=new Image()
 image.onload=()=>{
  if(active<2||labFeed()!==id)return
  if(pageIndex===3)return restart.feed()
  if(pageIndex===2)motor.readSource();else source()
  render()
 }
 image.src=id===8?captures[3818274]:id===9?captures[2390112]:archive.file(shopFeed[id]??id-100)
 return image
}
// The 1985 set has a lit channel and buttons that step through the menu.
function showLabChannel(){
 const box=$('labchannel'),g=box.getContext('2d'),id=labFeed(),shop=shopFeed[id]??id-100,channel=shop>0?channelOf(shop):3
 g.clearRect(0,0,box.width,box.height)
 channelWindow(g,3,3,box.width-6,box.height-6,channel,true)
 box.setAttribute('aria-label','Channel '+channel)
}
for(const [id,step] of [['labprev',-1],['labnext',1]])$(id).onclick=()=>{
 const select=$('labfeed'),list=[...select.options].filter(o=>!o.hidden),count=list.length
 select.value=list[(list.indexOf(select.selectedOptions[0])+step+count)%count].value
 select.dispatchEvent(new Event('change'))
}
function source(){
 showLabChannel()
 lastFilter=''
 inspector.position()
 const f=labFeed()
 camera.fillStyle='#111';camera.fillRect(0,0,W,H)
 if(f===8||f===9){
  const image=labImage(f)
  if(image.naturalWidth){
   // Letterbox or pillarbox against the projector's displayed 16:10 aspect.
   const ratio=image.naturalWidth/image.naturalHeight
   const w=W*Math.min(1,ratio/1.6),h=H*Math.min(1,1.6/ratio)
   camera.drawImage(image,(W-w)/2,(H-h)/2,w,h)
  }
 }else if(f===102||f===104){
  camera.fillStyle='#fff'
  for(let x=16;x<W;x+=40)for(let y=20;y<H;y+=40){
   if(f===104)camera.fillRect(x-2,y-2,4,4)
   else{camera.fillRect(x-40,y,80,2);camera.fillRect(x,y-40,2,80)}
  }
 }else if(f<4||f>100){
  const image=labImage(f),w=image.naturalWidth,h=image.naturalHeight
  if(w){
   // Crop to the tube's 4:3 shape.
   const k=Math.max(4/w,3/h),cw=4/k,ch=3/k
   camera.drawImage(image,(w-cw)/2,(h-ch)/2,cw,ch,0,0,W,H)
   if(f===2)weave(camera,W,H,pinstripe)
  }
 }else if(f===7){chromaChart(camera)
 }else if(f===4){
  // The usual NTSC multiburst: a white flag, then packets of rising frequency
  // on gray. The picture is sampled at four times the 3.58 MHz color carrier.
  camera.fillStyle='#808080';camera.fillRect(25,36,702,170)
  camera.fillStyle='white';camera.fillRect(25,36,70,170)
  camera.font='bold 17px Arial';camera.textAlign='center'
  ;[.5,1,2,3,fc,4.2].forEach((mhz,k)=>{
   const left=110+104*k
   for(let x=0;x<92;x++){
    const v=Math.round(128+100*Math.sin(Math.PI*(x+.5)*mhz/(2*fc)))
    camera.fillStyle='rgb('+[v,v,v].join(',')+')';camera.fillRect(left+x,36,1,170)
   }
   camera.fillStyle='white';camera.fillText(mhz===fc?'3.58':mhz.toFixed(1),left+46,226)
  })
  camera.fillText('MHz',60,226)
  for(let k=0;k<7;k++)for(let y=0;y<118;y+=2*(k+1))camera.fillRect(25+k*102,244+y,96,k+1)
  camera.font='bold 52px Arial';camera.textAlign='center';camera.fillText('WTHR   INDIANAPOLIS',W/2,430)
 }else if(f===5){
  smpteBars(camera,W,H)
 }else{
  for(let x=0;x<W;x++){const g=Math.round(x*255/(W-1));camera.fillStyle='rgb('+[g,g,g]+')';camera.fillRect(x,0,1,H)}
 }
 if(pageIndex===5&&f===6){
  // An exact one-code transition above the continuous gray ramp.
  camera.fillStyle='#7f7f7f';camera.fillRect(0,0,W/2,H/2)
  camera.fillStyle='#808080';camera.fillRect(W/2,0,W/2,H/2)
 }
 sourcePixels=camera.getImageData(0,0,W,H).data
 VideoLab.encode(sourcePixels)
 return sourcePixels
}
function grid(){
 graph.fillStyle='#071a21';graph.fillRect(0,0,920,350)
 graph.fillStyle='#203b42'
 for(let x=160;x<=900;x+=37)graph.fillRect(x,0,1,350)
 for(let y=15;y<=345;y+=20)graph.fillRect(160,y,740,1)
 graph.font='bold 19px monospace';graph.textAlign='left'
}
function trace(row,label,data,low=0,high=1,count=3,color=colors[row]){
 const step=310/count,y=10+row*step
 graph.fillStyle=color;graph.fillText(label,10,y+step*.55)
 graph.beginPath();graph.strokeStyle=color;graph.lineWidth=2.5
 data.forEach((v,i)=>graph.lineTo(160+740*i/(data.length-1),y+step-8-(step-16)*(v-low)/(high-low)))
 graph.stroke()
}
function axis(a,b,c){
 graph.fillStyle='#bdd0cd';graph.fillText(a,160,342);graph.fillText(b,475,342);graph.textAlign='right';graph.fillText(c,900,342);graph.textAlign='left'
}
function cursor(p){
 graph.fillStyle='#ffffff88';graph.fillRect(160+p*740,8,2,310)
}
// Coherent sampling puts the two tones exactly on bins 32 and 96.
function spectrum(db){
 const input=Float64Array.from({length:512},(_,i)=>{
  const phase=2*Math.PI*i/16
  return Math.sin(phase)+10**(db/20)*Math.sin(3*phase)
 })
 const bins=Array.from({length:129},(_,n)=>{
  let re=0,im=0
  input.forEach((value,j)=>{
   const phase=n*j*2*Math.PI/512
   re+=value*Math.cos(phase);im-=value*Math.sin(phase)
  })
  return Math.max(-80,20*Math.log10(Math.hypot(re,im)/256))
 })
 trace(0,'dBc',bins,-80,0,1)
 graph.setLineDash([5,6]);graph.strokeStyle='#ffcd70';graph.beginPath()
 graph.moveTo(160,165);graph.lineTo(900,165);graph.stroke();graph.setLineDash([])
 graph.fillStyle='#ffcd70';graph.fillText('−40 limit',12,200)
 graph.fillStyle='#ffffff';graph.fillText('3.58 MHz',355,34)
 graph.fillText('10.74 MHz',720,Math.max(42,8-3.675*bins[96]))
 axis('0','7.16','14.32 MHz')
 return bins[96]
}
let lastFilter=''
const tapNames=['½ (A + B)','½ (A − B)','Low-pass Δ','Notch','Open']
const portNames=['Luma Y','Chroma C','Detail']
let wires=[3,1,4],held=-1,probe=0,scanX=572,scanY=120,errors=[]
function patchPanel(){
 const box=document.createElement('div')
 box.id='patch'
 box.innerHTML='<div class="row"><b>Line memory · 1H</b><button id="unplug">Unplug</button></div><div id="bay"><svg viewBox="0 0 100 120" preserveAspectRatio="none"></svg></div><p id="patchHelp"></p>'
 $('labparams').prepend(box)
 const bay=$('bay')
 function connect(i){
  if(held<0){held=wires[i];if(held===4){held=-1;return}probe=held;wires[i]=4}
  else{wires[i]=held;held=-1}
  paintBay();update()
 }
 function paintBay(){
  bay.querySelector('svg').innerHTML=wires.map((w,i)=>w===4?'':'<path d="M0 '+(15+30*w)+' C36 '+(30+30*w)+' 64 '+(35+i*40)+' 100 '+(20+i*40)+'" stroke="'+['#176588','#af492a','#397043'][i]+'" fill="none" stroke-width="4" vector-effect="non-scaling-stroke"/>').join('')
  for(const el of bay.querySelectorAll('[data-tap]'))el.setAttribute('aria-pressed',+el.dataset.tap===held)
  for(const el of bay.querySelectorAll('[data-port]')){
   const i=+el.dataset.port
   el.setAttribute('aria-label',portNames[i]+' connected to '+tapNames[wires[i]])
   el.classList.toggle('wired',wires[i]!==4)
  }
  $('patchHelp').textContent=held<0?'Pick a left jack, then a destination. Click a wired input to lift its lead.':(held===4?'Unplug':tapNames[held])+' → Choose a right jack.'
 }
 function socket(text,i,left){
  const el=document.createElement('button')
  el.textContent=text
  el.style.top=((i+.5)*100/(left?4:3))+'%'
  if(left){
   el.dataset.tap=i
   el.onclick=()=>{held=held===i?-1:i;probe=i;paintBay();plotLines()}
   el.draggable=true
   el.ondragstart=e=>{e.dataTransfer.setData('text/plain',String(i));held=probe=i;paintBay();plotLines()}
  }else{
   el.dataset.port=i
   el.onclick=()=>connect(i)
   el.ondragover=e=>e.preventDefault()
   el.ondrop=e=>{e.preventDefault();if(held>=0)connect(i)}
  }
  bay.append(el)
 }
 tapNames.slice(0,4).forEach((t,i)=>socket(t,i,true))
 portNames.forEach((t,i)=>socket(t,i,false))
 $('unplug').onclick=()=>{held=held===4?-1:4;paintBay()}
 paintBay()
}
const inRange=value=>value<=5+1e-6
function plotLines(){
 grid()
 const p=scanY*W+scanX-48
 trace(0,'A · Now',VideoLab.V.subarray(p,p+96),-60,320,4)
 trace(1,'B · 1H',VideoLab.delayed.subarray(p,p+96),-60,320,4)
 const centered=probe===0||probe===3
 trace(2,tapNames[probe],VideoLab.taps[probe].subarray(p,p+96),centered?-60:-190,centered?320:190,4)
 trace(3,'Y out',VideoLab.L.subarray(p,p+96),-60,320,4)
 axis('−3.35 µs','Line '+scanY,'+3.35 µs')
 ledPanel('',errors.map((value,i)=>({name:['Stripe error','Detail error','Color leak','Color error'][i],value,unit:'%',digits:1,limit:5,max:100})))
}
function decodePatch(v,out){
 errors=VideoLab.comb(out,wires,v[0],v[1])
 plotLines()
 const msg=['Try the 3.58 MHz stripes on the resolution chart. Which tap keeps them?','Compare the horizontal rules to Bypass. Find the missing information in the difference signal.','Check a solid color bar. Trim the delay until the carrier cancels in Y.','Check the difference signal on a colored area. The color carrier reverses between adjacent lines.']
 const failed=errors.findIndex(x=>!inRange(x))
 return [failed<0,'',msg[failed]]
}
// The scope sees 96 pixels of two adjacent lines. The box adds enough picture
// above and below to recognize the spot, and the lens shows the same area.
const boxW=96,boxH=38
function drawSample(){
 if(bypass)ctx.drawImage(src,0,0)
 else ctx.putImageData(frame,0,0)
 if(pageIndex!==0)return
 const x=scanX-boxW/2,y=scanY-boxH/2,lens=$('lens').getContext('2d')
 lens.imageSmoothingEnabled=false
 lens.drawImage(src,x,y,boxW,boxH,0,0,320,128)
 lens.drawImage($('labtv'),x,y,boxW,boxH,324,0,320,128)
 lens.fillStyle='#ffdc68'
 for(const left of [0,310,324,634])lens.fillRect(left,60,10,8)
 $('beforeLabel').textContent='Source'
 $('afterLabel').textContent=bypass?'Bypassed source':'Decoder output'
 ctx.save()
 ctx.lineWidth=5
 for(const color of ['#0e1824','#ffdc68']){
  ctx.strokeStyle=color;ctx.strokeRect(x,y,boxW,boxH);ctx.lineWidth=2
 }
 ctx.fillStyle='#ffdc68';ctx.fillRect(x,scanY-1,8,2);ctx.fillRect(x+boxW-8,scanY-1,8,2)
 ctx.restore()
}
// Start on the 3.58 MHz stripes of the chart, or on the anchor's jacket.
function aimSample(feed){
 if(feed===4){scanX=572;scanY=120}
 else if(feed===2){scanX=160;scanY=330}
}
function moveSample(x,y){
 scanX=Math.round(Math.max(boxW/2,Math.min(W-boxW/2,x)))
 scanY=Math.round(Math.max(boxH/2,Math.min(H-boxH/2,y)))
 drawSample();plotLines()
}
{
 const tv=$('labtv')
 let grab
 const at=e=>{
  const box=tv.getBoundingClientRect()
  return [(e.clientX-box.left)*W/box.width,(e.clientY-box.top)*H/box.height]
 }
 tv.addEventListener('pointerdown',e=>{
  if(pageIndex!==0||active!==2||e.button)return
  const [x,y]=at(e)
  // Hold the box where it was picked up. A press elsewhere brings it over.
  const inside=Math.abs(x-scanX)<=boxW/2&&Math.abs(y-scanY)<=boxH/2
  grab=inside?[scanX-x,scanY-y]:[0,0]
  tv.setPointerCapture(e.pointerId)
  if(!inside)moveSample(x,y)
 })
 tv.addEventListener('pointermove',e=>{
  if(!grab)return
  const [x,y]=at(e)
  moveSample(x+grab[0],y+grab[1])
 })
 tv.addEventListener('lostpointercapture',()=>{grab=null})
 tv.addEventListener('keydown',e=>{
  const step={ArrowLeft:[-6,0],ArrowRight:[6,0],ArrowUp:[0,-2],ArrowDown:[0,2]}[e.key]
  if(pageIndex!==0||active!==2||!step)return
  e.preventDefault();moveSample(scanX+step[0],scanY+step[1])
 })
}

function evaluateLab(v,out){
 const [a,b,d,e]=v
 if(pageIndex===0)return decodePatch(v,out)
 if(pageIndex===1){
  const args=[[0,-3,3][a],[0,.51,1.02,1.48][b],!!d]
  const signature=args.join(',')+'-'+labFeed()
  if(lastFilter!==signature)inspector.capture(args)
  lastFilter=signature
  const response=f=>VideoLab.response(f,...args)
  const sweep=Array.from({length:201},(_,i)=>response(fc+(i-100)/200))
  const diff=Math.abs(sweep[0].db-sweep[200].db),spread=Math.abs(sweep[0].ns-sweep[200].ns)
  const h=response(e/100)
  if(v[4])spectrum(h.clock)
  else{
  graph.fillStyle='#a7bfbd88';for(const y of [87,242])graph.fillRect(160,y,740,1)
  trace(0,'Gain · dB',sweep.map(t=>t.db),-3,3,2)
  trace(1,'Delay · ns',sweep.map(t=>t.ns),0,1100,2)
  cursor((e-308)/100);axis('3.08','3.58','4.08 MHz')
  }
  ledPanel('Cursor · '+(e/100).toFixed(2)+' MHz · '+(+h.db.toFixed(2)||0).toFixed(2)+' dB · '+Math.round(h.ns)+' ns',[
   {name:'Mismatch',value:diff,unit:'dB',digits:1,op:'<',limit:1,max:6},
   {name:'Delay spread',value:spread,unit:'ns',op:'<',limit:80,max:1100},
   {name:'Clock leak',value:h.clock,unit:'dBc',op:'<',limit:-40,min:-60,max:0,green:7}])
  return [diff<1&&spread<80&&h.clock<-40,'',
   diff>=1?'Sidebands have unequal gain.':spread>=80?'The edges of the passband arrive at different times.':'Clock energy is reaching the decoder.']
 }
}
function preview(){bypass=false;render()}
const projection=projectionBench({graph,W,H,preview,axis})
function projector(v,out){return projection.render(v,sourcePixels,out)}
const restart=restartBench({ctx,src,graph,source,complete(){completed.add(3);tabs()}})
const motor=keyingBench({grid,trace,ctx,frame,source,tabs,completed})
function render(){
 if(pageIndex===3)return restart.feed()
 if(pageIndex===2)return motor.render()
 grid()
 const v=params.map(el=>el.tagName==='SELECT'?el.selectedIndex:Number(el.value))
 states[pageIndex]={v,feed:labFeed()}
 lastResult=(active===2?evaluateLab:projector)(v,frame.data)
 drawSample()
 if(pageIndex===1)params[3].disabled=!!v[4]
 $('monitorName').textContent=bypass?'Source · direct':''
 if(active===3&&!bypass)projection.replay()
 $('compare').textContent=bypass?'Show output':'Bypass'
 $('compare').setAttribute('aria-pressed',bypass)
 inspector.show(pageIndex===1,bypass)
 if(pageIndex===0){
  $('inspection').hidden=false;$('faultTools').hidden=true
  $('labtv').classList.add('inspectable');$('labtv').tabIndex=0
 }
}
let lastPicture=2
function chartButton(){
 const chart=labFeed()===4
 const button=document.createElement('button')
 button.type='button'
 button.className='chartLink'
 button.textContent=chart?'Switch to '+$('labfeed').querySelector('[value="'+lastPicture+'"]').text.split(' · ')[0]:'Use the resolution chart'
 button.onclick=()=>{
  $('labfeed').value=chart?lastPicture:4
  $('labfeed').onchange()
 }
 return button
}
function update(){
 bypass=false
 if(!pageIndex){
  const chart=labFeed()===4
  if(!chart)lastPicture=labFeed()
  $('feedback').replaceChildren(chartButton(),chart?' · Compare vertical stripes and horizontal rules.':' to see what the filter removes.')
 }else $('feedback').textContent=active===3?cases[pageIndex][2]:''
 $('origin').hidden=true
 render()
}
function tabs(){
 const order=labOrder[active]
 document.querySelector('.labtabs').innerHTML=order.map((i,n)=>{
  const stop=stopOf(i)
  const mark=completed.has(i)||campaign.done(stop)?'✓ ':campaign.stops.includes(stop)?'0'+(n+1)+' ':'Bonus · '
  return '<button aria-pressed="'+(i===pageIndex)+'">'+mark+cases[i][0]+'</button>'
 }).join('')
 document.querySelectorAll('.labtabs button').forEach((el,n)=>el.onclick=()=>go(active,order[n]))
}
function setup(){
 $('viewerMotion')?.remove()
 for(const [group,option] of projectorOnly)active===3?group.append(option):option.remove()
 // The RCA dog stays hidden until the shop is finished.
 for(const option of $('labfeed').options)if(option.text.startsWith('His Master'))option.hidden=!campaign.done(campaign.chapters[0].stops.at(-1))
 const isMotor=pageIndex===2
 $('studio').classList.toggle('motor',isMotor||pageIndex===3)
 $('labplot').style.cursor=''
 $('compare').hidden=false
 $('certify').textContent='Run checks'
 $('labtitle').textContent=cases[pageIndex][0]
 if(isMotor||pageIndex===3){
  tabs();inspector.show(false,false)
  $('labguide').open=false;$('labtv').style.cursor='default'
  if(isMotor)motor.mount();else restart.mount()
  return
 }
 const [,desc,route,feed,controls,notes]=cases[pageIndex],state=states[pageIndex]
 tabs()
 $('brief').textContent=desc;$('labroute').textContent=route
 $('labfeed').value=state?.feed??feed
 $('labguide').open=false
 $('guideText').innerHTML='<p>'+notes+'</p>'
 $('labparams').replaceChildren()
 params=controls.map(([name,...choices],k)=>{
  const label=document.createElement('label')
  // Labels are set in capitals, but µm must not turn into MM.
  const [title,unit]=name.split(' · ')
  const caption=document.createElement('span')
  caption.textContent=title
  if(unit){
   const units=document.createElement('span')
   units.style.textTransform='none';units.textContent=' · '+unit
   caption.append(units)
  }
  label.append(caption)
  let el
  if(typeof choices[0]==='number'){
   el=document.createElement('input')
   const read=document.createElement('output')
   el.type='range';el.min=choices[0];el.max=choices[1];el.step=choices[3]||1;el.value=state?.v[k]??choices[2]
   function readout(){read.textContent=name==='Sweep cursor'?(el.value/100).toFixed(2)+' MHz':el.value}
   el.refreshReadout=readout;readout();label.append(read)
   el.oninput=()=>{readout();update()}
  }else{
   el=document.createElement('select')
   choices.forEach(choice=>el.add(new Option(choice,choice)))
   el.selectedIndex=state?.v[k]??0;el.onchange=update
  }
  label.append(el);$('labparams').append(label);return el
 })
 $('labtv').style.cursor=pageIndex===0?'move':pageIndex===1?'crosshair':'default'
 if(pageIndex===0){held=-1;patchPanel()}
 $('labfeed').querySelector('[value="6"]').text=pageIndex===5?'Gray edge':'Gray ramp'
 if(active===3)projection.mount(pageIndex-4,params)
 source();update()
 if(completed.has(pageIndex)&&lastResult[0])reveal()
}
function reveal(){
 const [text,url,link]=cases[pageIndex].slice(6)
 $('origin').innerHTML='<b>Design notes</b><p>'+text+'</p>'+(url?'<a target="_blank" rel="noopener" href="'+url+'">'+link+' ↗</a>':'')
 if(pageIndex===0){
  const photo=document.createElement('button')
  photo.textContent='See Bill Lagoni at the bench'
  photo.onclick=()=>$('lagoni').showModal()
  $('origin').prepend(photo)
 }
 $('origin').hidden=false
}
$('certify').onclick=()=>{
 if(pageIndex===3)return restart.check()
 if(pageIndex===2)return motor.check()
 if(bypass){bypass=false;render()}
 if(lastResult[0]){
  if(pageIndex===0&&!campaign.done(stopOf(0)))$('lagoni').showModal()
  completed.add(pageIndex);tabs();reveal()
  $('feedback').textContent='Passed.'
 }else{
  $('feedback').textContent=lastResult[2]
  if(!pageIndex)$('feedback').append(' ',chartButton())
 }
}
$('labfeed').onchange=()=>{if(pageIndex===3)return restart.feed();if(pageIndex===2)return motor.feed();if(!pageIndex)aimSample(labFeed());source();if(active===3)preview();else update()}
$('compare').onclick=()=>{if(pageIndex===2)return motor.compare();bypass=!bypass;render()}
$('labreset').onclick=()=>{completed.delete(pageIndex);if(pageIndex===3)return restart.reset();if(pageIndex===2)return motor.reset();if(!pageIndex){wires=[3,1,4];probe=0;aimSample(4)}states[pageIndex]=null;setup();campaign.refresh()}
$('advance').onclick=campaign.next
function go(level,i=remember[level]){
 location.hash=level===1?'ticket-'+ticketId(job):stopOf(i)
}
function route(){
 projection.stop()
 document.querySelectorAll('.archivePhoto[open]').forEach(dialog=>dialog.close())
 motor.stopReplay();motor.stopMotion();restart.stop()
 const match=location.hash.match(/^#(lab|dlp)-00([1-4])$/)
 active=match?(match[1]==='lab'?2:3):1
 document.querySelectorAll('h1 img').forEach((logo,i)=>{
  logo.hidden=i+1!==active
  if(!logo.hidden)document.title=logo.alt+' • Indianapolis'
 })
 document.querySelector('header small').textContent=['','Indianapolis / 1980','Engineering lab / 1985','Projection lab / 2004'][active]
 document.querySelectorAll('#eras button').forEach(el=>el.setAttribute('aria-current',+el.dataset.level===active))
 $('studio').hidden=active===1
 if(active===1)delete document.body.dataset.era
 else{
  document.body.dataset.era=active
  pageIndex=remember[active]=labOrder[active][Number(match[2])-1]
  setup()
 }
 campaign.refresh()
}
document.querySelectorAll('#eras button').forEach(el=>el.onclick=()=>go(+el.dataset.level))
window.addEventListener('hashchange',route)
route()
})()

