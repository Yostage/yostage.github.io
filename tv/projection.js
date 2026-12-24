// Projection bench. Timing and tolerances are illustrative design targets.
const projectionCases=[
 ['Recycling light',
  'Every time the wheel changes color, two colors mix for a moment. Keep that mixed light out of the pure colors, but leave enough light for a bright white.',
  'Drag a colored bar to move all three. Drag its gold end to make them wider or narrower. The white bars are mixed light that the mirrors save for white.',
  5,[['Wheel phase · °',-24,24,11,.5],['Exposure · °',30,60,41,.5]],
  'The dark stripes are where two filters share the beam. That mixed light would dull a pure red, but it’s fine for white, so the mirrors save it for that. Light outside the bars and the stripes is wasted. The wheel has six filters, so the graph shows half a turn.',
  'Texas Instruments patented a way to use the mixed light at each filter boundary.',
  'https://patents.google.com/patent/US6324006B1/en','TI · Spoke light recapture · US 6,324,006'],
 ['Mirror timing',
  'These two grays are almost the same, but a line shows up between them when your eyes move. Rearrange the mirror pulses to hide it.',
  'Drag the gold blocks to spread them out.',
  6,[['First pulse · ticks',0,31,2],['Pulse span · ticks',96,192,105]],
  'The mirrors make gray by flicking on and off very fast. Gray 128 is on for 128 of 255 ticks, in four equal pulses. Gray 127 is on for the other 127. If your eye crosses from one gray to the other partway through, it can catch both sets of pulses or miss both. The graph shows the error for every possible crossing time.',
  'Texas Instruments patented splitting the long mirror pulses to hide lines like this one.',
  'https://patents.google.com/patent/US5969710A/en','TI · Bit splitting · US 5,969,710'],
 ['Reducing fringe',
  'When your eye moves across the screen, white letters break up into colored edges. Spinning faster reduces fringe but costs brightness.',
  'This is what your eye sees as it moves. Drag the gold marker to change the wheel speed. Drag the round one to move your eye faster or slower.',
  4,[['Wheel motor · rpm',3600,10800,4200,50],['Speed · px/s',0,1440,720,10]],
  'The wheel has six filters, so each turn shows red, green and blue twice. The light goes dark for 0.30 ms at every color change, so a faster wheel loses more of it. The scope zooms in 18 times on one white edge. The fringe is the gap between its red and blue images.',
  'A 2004 review of the RCA Scenium HDLP50W151 reported intermittent rainbows.',
  'https://www.soundandvision.com/content/rca-scenium-hdlp50w151','Sound & Vision · RCA Scenium review, 2004'],
 ['Tilting plate',
  'A glass plate tilts to shift stripes of red, green and blue pixels across the screen. Over three passes, each pixel needs to get R, G and B.',
  'Drag the gold handle to tilt the plate. Watch the edges of the white E, and compare the three passes below it.',
  8,[['Horizontal stroke · µm',-15,25,5,.1],['Vertical stroke · µm',-12,12,6,.1]],
  'The scope zooms in on one row of pixels. The E shows where the three passes land. Each pass should move over one column and stay on the same row. The picture data moves with it, so every column gets its own red, green and blue.',
  'Donald Willis, Billy Beyers, Estill Hall and Michael Deiss proposed a shifting plate for Thomson. Figure 9 shows successive colors reaching each site.',
  'https://patents.google.com/patent/US20070109502A1/en#description','Thomson · Pixel shifting · Fig. 9']
]
function projectionBench({graph:g,W,H,preview,axis}){
 const canvas=$('labplot'),tv=$('labtv')
 const ink='#c5e4eb',gold='#ffca68',rgb=['#ff7869','#59d79c','#68a8ff']
 let mode=-1,controls=[],drag
 const current=()=>controls.map(el=>+el.value)
 function set(values){
  let change
  for(const [i,value] of Object.entries(values)){
   const el=controls[i],step=+el.step
   const before=el.value
   el.value=Math.round(value/step)*step
   if(before!==el.value){el.refreshReadout();change=el}
  }
  if(change)change.oninput()
 }
 const wheel=Array.from({length:6},(_,j)=>{
  const a=j*Math.PI/3,b=(j+1)*Math.PI/3
  return '<path d="M0 0L'+36*Math.cos(a)+' '+36*Math.sin(a)+'A36 36 0 0 1 '+36*Math.cos(b)+' '+36*Math.sin(b)+'Z" fill="'+rgb[j%3]+'"/>'
 }).join('')
 // Every lab shows the same set, with each part in the same place. The tilting
 // plate design has a striped filter in place of the wheel.
 function diagram(){
  const mirrors='<g id="mirrorTiles">'+Array.from({length:9},(_,i)=>'<rect x="'+(i%3*19-27)+'" y="'+(Math.floor(i/3)*19-27)+'" width="16" height="16" rx="2" fill="#c9e9eb"/>').join('')+'</g>'
  const lamp='<circle r="25" fill="#fff5bc"/><path d="M-12 9l6-17 6 17 6-17 6 17M-13 29h26m-23 6h20" stroke="#bd8a34" fill="none" stroke-width="3"/>'
  const prism='<g id="disc" transform="rotate(-90)">'+wheel+'</g><circle r="6" fill="#183042"/><path d="M0 -30V-44" stroke="#fff" stroke-width="4"/>'
  const lens='<path d="M0 -38Q31 0 0 38Q-31 0 0 -38" stroke="#93e6fc" fill="#5daec280" stroke-width="3"/>'
  const screen='<rect x="-36" y="-28" width="72" height="56" fill="#152d40" stroke="#b9d4e0" stroke-width="3"/><g id="displaySample"></g>'
  const plate='<rect id="tilt" x="-9" y="-36" width="18" height="72" fill="#90e7ff99" stroke="#a9eafa" stroke-width="3"/>'
  const filter='<g id="filter"></g>',tilting=mode===3
  const parts=[
   [66,'Lamp',lamp],
   tilting?[212,'RGB filter',filter]:[212,'Color wheel',prism],
   [350,'Mirrors',mirrors],
   ...tilting?[[460,'Tilting plate',plate]]:[],
   [570,'Lens',lens],[730,'Screen',screen]
  ]
  $('labroute').innerHTML='<svg viewBox="0 0 800 138" role="img" aria-label="'+parts.map(part=>part[1]).join(', ')+'"><path d="M66 54H730" stroke="#97c9d3" stroke-width="2" stroke-dasharray="5 5"/><path id="beamRay" fill="#fef4b333" stroke="#ffee9544" d="M66 47H570L730 26V82L570 61H66Z"/>'+
   parts.map(([x,name,icon])=>'<g transform="translate('+x+' 54)">'+icon+'<text y="70">'+name+'</text></g>').join('')+'</svg>'
 }
 function textAt(str,x,y,color=ink){
  g.fillStyle=color;g.fillText(str,x,y)
 }
 function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
 function handle(x,y,height){
  rect(x-2,y,4,height,gold)
  rect(x-8,y,16,12,gold)
  rect(x-8,y+height-12,16,12,gold)
 }
 function line(x1,y1,x2,y2,color){
  g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2)
  g.strokeStyle=color;g.lineWidth=2;g.stroke()
 }
 function stripes(id,colors){
  $(id).innerHTML=colors.map((col,i)=>'<rect x="'+(-30+i*60/colors.length)+'" y="-22" width="'+60/colors.length+'" height="44" fill="'+col+'"/>').join('')
 }
 function wheelLab([turn,arc],input,out){
  $('disc').setAttribute('transform','rotate('+(turn-90)+')')
  // Work in steps of half a degree, so one run of red, green and blue is 360.
  const phase=2*turn,width=2*arc
  const unit=740/360
  const mix=Array.from({length:3},()=>[0,0,0])
  let recovered=0
  for(let t=0;t<360;t++){
   const c=Math.floor(t/120),u=t%120+.5
   const pos=(t+.5-phase+360)%360,data=Math.floor(pos/120)
   const open=pos%120>=60-width/2&&pos%120<60+width/2
   const spill=Math.max(0,10-Math.min(u,120-u))/20
   if(open){
    mix[c][data]+=1-spill
    mix[(c+(u<60?2:1))%3][data]+=spill
   }else if(spill)recovered+=1/3
   const x=160+unit*t
   rect(x,25,unit+.4,56,rgb[c])
   if(spill&&t%4<2)rect(x,25,unit+.4,56,'#081a22bb')
   if(open)rect(x,119,unit+.4,60,rgb[data])
   if(open&&(c!==data||spill))rect(x,216,unit+.4,32,'#ff956c')
   if(!open&&spill)rect(x,262,unit+.4,32,'#e7ffff')
  }
  textAt('Filter',12,59);textAt('Exposure',12,156);textAt('Spill',12,241,'#ff956c');textAt('Auto white',12,286,'#e7ffff')
  for(let j=0;j<3;j++){
   const x=160+(60+120*j+phase)*unit
   textAt('RGB'[j],x-6,155,'#102433')
   const end=x+width/2*unit
   if(end<=900)handle(end,114,70)
  }
  axis('0°','90°','180°')
  let cross=0
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(i!==j)cross+=mix[i][j]
  const leak=100*cross/(3*width),flux=(width+recovered)*100/120
  const norm=1/120
  for(let p=0;p<input.length;p+=4){
   const a=input[p],b=input[p+1],c=input[p+2],white=recovered*Math.min(a,b,c)
   for(let j=0;j<3;j++){
    const w=mix[j];out[p+j]=(w[0]*a+w[1]*b+w[2]*c+white)*norm
   }
   out[p+3]=255
  }
  const whiteLevel=Math.round(flux*2.55)
  stripes('displaySample',mix.map((_,i)=>'rgb('+mix.map(row=>Math.round(255*row[i]/120)).join(',')+')').concat('rgb('+[whiteLevel,whiteLevel,whiteLevel].join(',')+')'))
  return [...gauges('Test patches','RGB + white',[
   ['Mixed color',leak,'%',2,'≤',.5,0,50],
   ['White light',flux,'%',1,'≥',96,50,100]]),
   leak>.5?'Look for orange. The colored bars are running into the next filter.':'White is too dim. Make the colored bars wider.']
 }

 // What a moving eye sees. It reads one pixel early in the field and its
 // neighbor later, so it mixes the pulses of two grays.
 function track(input,out,error,travel){
  // Estimate the crossing instant from the two ends of a linear luminance ramp.
  const chart=labFeed()===6
  const gray=p=>(input[p]*77+input[p+1]*150+input[p+2]*29)/256
  for(let y=0,p=0;y<H;y++)for(let x=0;x<W;x++,p+=4){
   const a=gray(p+4*Math.max(-x,Math.min(W-1-x,-Math.floor(travel/2))))
   const b=gray(p+4*Math.max(-x,Math.min(W-1-x,Math.ceil(travel/2))))
   let delta=0
   if(chart&&y<H/2&&travel){
    const t=.5+(W/2-x-.5)/travel
    if(t>0&&t<1)delta=Math.sign(travel)*error[Math.round(255*t)]
   }else if((a<128)!==(b<128))delta=Math.sign(b-a)*error[Math.round(255*(127.5-Math.floor(a))/(Math.floor(b)-Math.floor(a)))]
   for(let c=0;c<3;c++)out[p+c]=input[p+c]+delta
   out[p+3]=255
  }
 }
 // Eye movement during one field, in pixels.
 const eyeTravel=24
 function mirrorLab([first,span],input,out){
  const high=new Uint8Array(255),error=[0],unit=740/255
  for(let i=0;i<4;i++){
   const start=first+Math.round(span*i/3)
   high.fill(1,start,start+32)
   if(i===0||i===3)handle(160+start*unit,16,70)
  }
  let peak=0
  rect(160,211,740,40,'#347b6244')
  textAt('Gray 128',8,60);textAt('Gray 127',8,120);textAt('Eye error',8,236)
  for(let t=0;t<255;t++){
   const x=160+t*unit
   rect(x,high[t]?32:96,unit+.3,38,high[t]?gold:ink)
   const e=error[t]+(high[t]?-1:1)
   error.push(e);peak=Math.max(peak,Math.abs(e))
   line(x,231-error[t],x+unit,231-e,Math.abs(e)>20?rgb[0]:rgb[1])
  }
  axis('0','128 ticks','255')
  stripes('displaySample',[127,128+error[128],128].map(v=>'rgb('+[v,v,v].join(',')+')'))
  stopGlance()
  $('pupil').setAttribute('cx',0)
  track(input,out,error,eyeTravel)
  replayView=()=>prepareTracking(input,error)
  return [...gauges('Eye travel','Both directions',[
   ['Peak error',peak,' levels',0,'≤',20,0,128]]),
   'You can still see the line. Keep the trace inside the green band.']
 }
 // Bilinear sampling with replicated borders. For the plate, the pass carrying
 // each color depends on which of the three filter columns lands at this site.
 function sample(input,out,dx,dy,plate,light){
  for(let y=0,p=0;y<H;y++)for(let x=0;x<W;x++,p+=4){
   for(let c=0;c<3;c++){
    const k=plate?(Math.floor(x/5)+3-c)%3:c-1
    const u=Math.min(W-1,Math.max(0,x-k*dx)),v=Math.min(H-1,Math.max(0,y-k*dy))
    const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
    const q=4*(j*W+i)+c,r=q+(i<W-1?4:0),s=j<H-1?4*W:0
    out[p+c]=light*((1-b)*(input[q]*(1-a)+input[r]*a)+b*(input[q+s]*(1-a)+input[r+s]*a))
   }
   out[p+3]=255
  }
 }
 function gauges(label,condition,metrics){
  let passed=true
  const cards=metrics.map(([name,value,unit,digits,op,limit,min,max])=>{
   const lower=op!=='≥'
   const pass=op==='<'?value<limit:lower?value<=limit+1e-9:value>=limit-1e-9
   if(!pass)passed=false
   // Expand the low end for small error tolerances.
   function pos(n){
    const fraction=Math.min(1,Math.max(0,(n-min)/(max-min)))
    return 100*(lower&&limit/max<.1?Math.sqrt(fraction):fraction)+'%'
   }
   const color=pass?' style="color:#75efb6"':''
   return '<div class="wheelGauge" style="--limit:'+pos(limit)+';--now:'+pos(value)+';--zones:'+(lower?'#30866b var(--limit),#496073 var(--limit)':'#496073 var(--limit),#30866b var(--limit)')+'">'+
    '<div>'+name+' <small>Target '+(op==='<'?'&lt;':op)+' '+limit+unit+'</small></div>'+
    '<span'+color+'>'+value.toFixed(digits)+unit+(pass?' ✓':'')+'</span>'+
    '<div class="wheelTrack" aria-hidden="true"></div></div>'
  })
  const panel=$('labread')
  panel.innerHTML='<div class="wheelCheck"><div>'+label+' <b>'+condition+'</b></div>'+cards.join('')+'</div>'
  return [passed,panel.textContent]
 }
 // Integrate a moving pixel in linear light. Build three small sampling
 // kernels once per setting, then reuse them across the whole picture.
 const linear=Float32Array.from({length:256},(_,i)=>(i/255)**2.2)
 const encoded=Uint8ClampedArray.from({length:4097},(_,i)=>255*(i/4096)**(1/2.2))
 function expose(input,out,d,light){
  const steps=16
  for(let c=0;c<3;c++){
   const weights=new Float32Array(15)
   for(let t=0;t<steps;t++){
    const pos=7+d*(c-1+light*((t+.5)/steps-.5))
    const i=Math.floor(pos),f=pos-i
    weights[i]+=(1-f)*light/steps
    weights[i+1]+=f*light/steps
   }
   const first=weights.findIndex(n=>n>0),last=weights.findLastIndex(n=>n>0)
   for(let y=0,p=c;y<H;y++)for(let x=0;x<W;x++,p+=4){
    let sum=0
    for(let k=first;k<=last;k++){
     const offset=Math.max(-x,Math.min(W-1-x,k-7))
     sum+=weights[k]*linear[input[p+4*offset]]
    }
    out[p]=encoded[Math.round(sum*4096)]
    if(c===0)out[p+3]=255
   }
  }
 }
 let replayId=0,replayView
 function stopGlance(){
  cancelAnimationFrame(replayId)
  replayId=0
 }
 function layer(pixels){
  const surface=document.createElement('canvas')
  surface.width=W;surface.height=H
  surface.getContext('2d').putImageData(new ImageData(pixels,W,H),0,0)
  return surface
 }
 // Label the button for its state. Returns whether the glance is running.
 function glancing(){
  const button=$('playGlance')
  const looping=button.getAttribute('aria-pressed')==='true'
  button.textContent=looping?'Stop':'Glance across'
  button.onclick=()=>{
   button.setAttribute('aria-pressed',String(!looping))
   button.phase=0
   preview()
  }
  return looping
 }
 // The line turns from dark to light as the eye reverses, and is gone while it pauses.
 function prepareTracking(input,error){
  if(!glancing())return
  const button=$('playGlance'),screen=tv.getContext('2d'),views=new Map()
  let previous=performance.now()
  function tick(now){
   button.phase=((button.phase||0)+Math.max(0,now-previous)*2*Math.PI/3200)%(2*Math.PI)
   previous=now
   const travel=2*Math.round(eyeTravel/2*Math.cos(button.phase)),shift=-40*Math.sin(button.phase)
   if(!views.has(travel)){
    const pixels=new Uint8ClampedArray(input.length)
    track(input,pixels,error,travel);views.set(travel,layer(pixels))
   }
   screen.fillStyle='black';screen.fillRect(0,0,W,H)
   screen.drawImage(views.get(travel),shift,0)
   $('pupil').setAttribute('cx',-shift*.45)
   $('monitorName').textContent=travel<0?'Glance ←':'Glance →'
   replayId=requestAnimationFrame(tick)
  }
  tick(performance.now())
 }
 function prepareGlance(input,out,light,gaze,d){
  const button=$('playGlance'),looping=glancing()
  button.disabled=!gaze
  if(!looping||!gaze)return
  let previous=performance.now(),edgeDirection=1
  const screen=tv.getContext('2d')
  // Cache both color orders. Keep the sweep position when the controls change.
  const reverse=new Uint8ClampedArray(input.length)
  expose(input,reverse,-d,light)
  const forward=layer(out),backward=layer(reverse)
  function tick(now){
   // One sweep spans 80 pixels. Integrate speed at 1/12 real time.
   const elapsed=Math.max(0,now-previous)
   previous=now
   button.phase=((button.phase||0)+elapsed*gaze/12000)%160
   const p=button.phase
   const direction=p<40||p>=120?1:-1
   const shift=p<40?-p:p<120?p-80:160-p
   screen.save()
   screen.fillStyle='black';screen.fillRect(0,0,W,H)
   screen.drawImage(direction===1?forward:backward,shift,0)
   screen.restore()
   if(direction!==edgeDirection){drawEdge(direction*d,light);edgeDirection=direction}
   $('pupil').setAttribute('cx',-shift*.45)
   $('monitorName').textContent=direction===1?'Glance →':'Glance ←'
   replayId=requestAnimationFrame(tick)
  }
  tick(performance.now())
 }
 function drawEdge(d,light){
  const width=Math.max(1,Math.abs(d)*18*light)
  for(let x=160;x<900;x++){
   const color=[0,1,2].map(c=>{
    const coverage=Math.max(0,Math.min(1,.5+(x+.5-530+(c-1)*d*18)/width))
    return encoded[Math.round(4096*light*coverage)]
   })
   rect(x,110,1,115,'rgb('+color.join(',')+')')
  }
 }
 function rainbowLab([rpm,gaze],input,out){
  const rate=rpm/30,d=gaze/(3*rate),test=480/rate,light=1-.0009*rate
  const beyond=Math.abs(gaze)>720
  stripes('displaySample',['#111','#eee'])
  $('pupil').setAttribute('cx',gaze/75)
  textAt('Motor',10,52,gold);line(160,46,900,46,ink)
  handle(160+(rpm-3600)*740/7200,21,50)
  // The lab only tests the blue half. The rest is there to play with.
  const viewer=beyond?'#ffb35c':'#77e2ff',thumb=160+gaze*740/1440
  textAt('Viewer',10,284,viewer)
  textAt('Tested',160,254,beyond?'#5f8595':'#77e2ff')
  textAt('Beyond the test',544,254,beyond?'#ffb35c':'#a5814a')
  rect(160,268,370,20,'#2b6478');rect(530,268,370,20,'#6b4a1f')
  g.save();g.beginPath();g.rect(530,268,370,20);g.clip()
  for(let x=520;x<900;x+=16)line(x,288,x+20,268,'#94682c')
  g.restore()
  line(530,258,530,298,ink)
  g.beginPath();g.arc(thumb,278,15,0,2*Math.PI);g.fillStyle=viewer;g.fill()
  g.lineWidth=3;g.strokeStyle=document.activeElement===controls[1]?'#fff':'#10273b';g.stroke()
  textAt('3600',160,89);textAt('10800 rpm',790,89)
  textAt('Edge ×18',10,173)
  drawEdge(d,light)
  axis('Still','720 px/s','1440 px/s')
  stopGlance()
  expose(input,out,d,light)
  replayView=()=>prepareGlance(input,out,light,gaze,d)
  return [...gauges('Test speed','720 px/s',[
   ['Fringe',test,' px',2,'<',2.4,1,4.5],
   ['Light',100*light,'%',1,'≥',78,65,90]]),
   test>=2.4?'There’s still too much color at the edges. Your eye moves too far between red and blue.':'The picture is too dim. The wheel changes color so often that the light is off too much of the time.']
 }
 function shiftLab([h,v],input,out){
  const dx=h/12,dy=v/12
  $('tilt').setAttribute('transform','rotate('+(-h*1.4)+')')
  stripes('filter',[...rgb,...rgb,...rgb])
  // Accumulate the three passes at the center of each screen column.
  stripes('displaySample',Array.from({length:9},(_,i)=>{
   const color=[0,0,0]
   for(let k=0;k<3;k++){
    const site=i+6-k*dx,j=Math.floor(site),gain=255*Math.max(0,1-Math.abs(k*dy))
    color[j%3]+=gain*(1-site+j);color[(j+1)%3]+=gain*(site-j)
   }
   return 'rgb('+color.map(Math.round).join(',')+')'
  }))
  const x=410+dx*100,y=112+dy*86
  textAt('One step',10,111)
  // Magnify the registration of a white test character at one filter site.
  rect(660,12,240,194,'#02090d')
  g.save()
  g.globalCompositeOperation='lighter'
  for(let k=0;k<3;k++){
   const left=751+(k-1)*(dx-1)*34,top=69+(k-1)*dy*34
   const color=['#fe0000','#0000f6','#00f600'][k]
   rect(left,top,16,80,color)
   for(const offset of [0,32,64])rect(left+16,top+offset,offset===32?32:42,16,color)
  }
  g.restore()
  line(410,112,x,y,gold);rect(405,107,10,10,ink);handle(x,y-14,28)
  for(let k=0;k<3;k++){
   textAt('Pass '+(k+1),10,246+k*36)
   for(let i=0;i<16;i++){
    const left=255+30*(i+k*dx),top=227+k*36+k*dy*9
    rect(left,top,28,19,rgb[i%3])
   }
  }
  sample(input,out,5*(dx-1),5*dy,true,1)
  const a=Math.abs(2*(dx-1)),b=Math.abs(2*dy)
  return [...gauges('Registration','Third pass',[
   ['Column error',a,' pitch',3,'≤',.1,0,4.5],
   ['Row error',b,' pitch',3,'≤',.1,0,2]]),
   'Some pixels are missing a color. Check that the rows line up, not just the columns.']
 }

 function bind(el){
  function move(e){
   if(!drag||drag.id!==e.pointerId)return
   const box=el.getBoundingClientRect()
   drag.fn(920*(e.clientX-box.left)/box.width,350*(e.clientY-box.top)/box.height)
  }
  el.addEventListener('pointerdown',e=>{
   if(mode<0||drag||e.button!==0)return
   const box=el.getBoundingClientRect(),x=920*(e.clientX-box.left)/box.width,y=350*(e.clientY-box.top)/box.height
   const [a,b]=current()
   let fn
   if(mode===0){
    if(y<88||y>207)return
    const start=(x-160)*180/740
    const edge=Math.round((start-30-a-b/2)/60)*60+30+a+b/2
    fn=Math.abs(edge-start)<4.5?u=>set({1:b+360*(u-x)/740}):u=>set({0:a+180*(u-x)/740})
   }else if(mode===1){
    if(y>95)return
    const t=(x-160)*255/740
    fn=t<a+b/2+16?u=>set({0:a+(u-x)*255/740}):u=>set({1:b+(u-x)*255/740})
   }else if(mode===2){
    if(y<110)fn=u=>set({0:3600+(u-160)*7200/740})
    else if(y>=240)fn=u=>set({1:(u-160)*1440/740})
    else return
   }else{
    if(x>650||y>215)return
    fn=(u,w)=>set({0:(u-410)*12/100,1:(w-112)*12/86})
   }
   e.preventDefault();el.setPointerCapture(e.pointerId)
   drag={id:e.pointerId,fn};move(e)
  })
  el.addEventListener('pointermove',move)
  el.addEventListener('lostpointercapture',()=>{drag=null})
 }
 bind(canvas)
 return {
  mount(i,els){
   mode=i;controls=els;diagram()
   canvas.style.cursor=i===3?'move':'ew-resize'
   const title=document.createElement('strong')
   title.textContent='Projector settings'
   $('labparams').prepend(title)
   if(i===1||i===2){
    const panel=document.createElement('div')
    panel.id='viewerMotion'
    panel.innerHTML='<button type="button" id="playGlance" aria-pressed="false"></button><svg id="eye" viewBox="-45 -24 90 48" aria-hidden="true"><path d="M-43 0Q0 -43 43 0Q0 43 -43 0" fill="#d8f3f4"/><circle id="pupil" r="16" fill="#17475e"/></svg>'
    if(i===2){
     // The slider lives on the graph. Keep the real input for the keyboard.
     const viewer=els.at(-1)
     viewer.parentElement.className='offscreen'
     viewer.onfocus=viewer.onblur=()=>preview()
     viewer.oninput=()=>{viewer.refreshReadout();preview()}
     panel.append(viewer.parentElement)
    }
    $('monitor').append(panel)
    // The fringe only makes sense while the eye moves, so start with a glance.
    if(i===2&&!matchMedia('(prefers-reduced-motion:reduce)').matches)$('playGlance').setAttribute('aria-pressed','true')
   }
  },
  replay(){if(mode===1||mode===2)replayView()},
  render(v,input,out){return [wheelLab,mirrorLab,rainbowLab,shiftLab][mode](v,input,out)},
  stop(){stopGlance();$('viewerMotion')?.remove();mode=-1;drag=null;canvas.style.cursor=''}
 }
}
