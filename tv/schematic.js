/* M-80 service drawing. Coordinates are centers of the replaceable stages.
   Each signal wire joins the preceding output to a stage's left terminal. */
const locations=[
 [140,76],[350,76],[550,76],[760,76],
 [140,210],[350,210],[350,322],[550,322],
 [140,546],[310,546],[478,546],[650,546],
 [140,666],[350,666],[350,434],[550,434],
 [926,434],[926,546],[926,666],[550,210],
 [121,861],[331,861],[541,861],[751,861],[961,861]
]
const nets=[
 'M35 76H92','M204 76H302','M414 76H502','M614 76H712',
 'M38 210H92','M204 210H302','M204 210H244V322H302','M414 322H502',
 'M38 210V546H92','M204 546H262','M374 546H430','M542 546H602',
 'M38 210V666H92','M204 666H302','M204 210H244V434H302','M414 434H502',
 'M844 434H878','M844 546H878','M844 666H878','M414 210H502',
 'M31 861H73','M241 861H283','M451 861H493','M661 861H703','M871 861H913'
]
const wire=d=>'<path d="'+d+'"/>'
const label=(x,y,t,cls='')=>'<text class="'+cls+'" x="'+x+'" y="'+y+'">'+t+'</text>'
const ground=(x,y)=>wire('M'+x+' '+y+'v6m-11 0h22m-18 5h14m-10 5h6')
const dot=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="currentColor" stroke="none"/>'
function device(i){
 const type=parts[i][0][0]
 if(i===0)return wire('M-48 0H-29L0 -22 29 0 0 22 -29 0M29 0H64')+label(0,6,'~ +')
 if(i===1)return wire('M-48 0H64M0 0V14M-15 14H15M-15 21H15M0 21V31')+dot(0,0)+ground(0,31)+label(-25,21,'+')
 if(i===21)return wire('M-48 0H-5M-5 -16V16M5 -16V16M5 0H64')+label(-18,-8,'+')
 if(type==='C')return wire('M-48 0H-34V-14H4V14H-34V0M-26 8L-14 -8V8L-3 -8M4 0H64M22 0V14M10 14H34M10 21H34M22 21V28')+dot(22,0)+ground(22,28)
 if(type==='L')return wire('M-48 0H-32a8 10 0 0 1 16 0a8 10 0 0 1 16 0a8 10 0 0 1 16 0a8 10 0 0 1 16 0H64')
 if(type==='R')return wire('M-48 0H-32l5 -9 10 18 10 -18 10 18 10 -18 10 18 5 -9H64')
 if(type==='D')return wire('M-48 0H-12V-13L12 0 -12 13V0M12 -14V14M12 0H64')
 if(i===2)return wire('M-48 0H-19L-8 13M8 13L19 0H64M-16 13H16M0 13V24H-20M9 4L19 0 17 10')+label(-40,30,'REF','aux')
 if(type==='Q')return '<circle r="23"/>'+wire('M-48 0H-8M-8 -16V16M-8 -7L12 -21H33V0H64M-8 7L12 21V23M3 19L12 21 9 12')+ground(12,23)
 return wire('M-48 0H-31V-19H31V19H-31V0M31 0H64')+label(0,6,({4:'SYNC',7:'V',8:'Y/C',11:'ACC',15:'KEY'})[i])
}
function makeDrawing(){
 // Off-page terminals refer to the numbered pads above.
 const tube=wire('M12 740H1068')+label(540,770,'PICTURE TUBE  /  DEFLECTION & BLANKING','caption')+
  ['AC','TP08','TP06','EHT','TP07'].map((name,i)=>{
   const x=31+i*210
   return label(x+7,837,name,'aux')+wire('M'+x+' 861l-9 -6m9 6l-9 6')
  }).join('')
 const outline=tube+wire('M12 145H1068M12 372H28M50 372H226M264 372H1068')+
 label(51,53,'AC','aux')+label(927,66,'+11.8 V BUS','caption')+
 wire('M824 76H1008M997 70L1008 76 997 82')+
 label(937,102,'To all stages','aux')+
 label(60,179,'VIDEO IN','caption')+wire('M12 210H38')+
 dot(38,210)+dot(38,546)+dot(244,210)+dot(244,322)+
 label(825,182,'DEFLECTION  /  YOKE','caption')+
 wire('M614 210H865M614 322H865M865 210q22 8 0 16t0 16h-34M865 322q22 -8 0 -16t0 -16h-34')+
 ground(831,242)+ground(831,290)+label(919,233,'H CORR','aux')+label(919,316,'V OUT','aux')+
 '<rect x="766" y="398" width="78" height="312" fill="#e9e1c8"/>'+
 label(805,389,'MATRIX','caption')+
 label(788,440,'K')+label(788,552,'C')+label(788,672,'Y')+
 label(825,440,'R')+label(825,552,'G')+label(825,672,'B')+
 wire('M990 434H1014M990 546H1014M990 666H1014M1014 412V688L1057 707Q1077 546 1057 393Z')+
 '<g transform="translate(1045 550) rotate(-90)">'+label(0,4,'COLOR CRT','caption')+'</g>'+
 label(683,310,'59.94 Hz','aux')+label(672,198,'H sweep','aux')+
 label(581,655,'LUMINANCE','aux')+
 label(289,115,'Reservoir','aux')+label(313,245,'H timing','aux')
 const links=nets.map((d,i)=>'<path class="net" data-net="'+i+'" d="'+d+'"/>').join('')+
 [15,11,13].map(i=>'<path class="net" data-net="'+i+'" d="M'+(locations[i][0]+64)+' '+locations[i][1]+'H766"/>').join('')
 const stages=locations.map(([x,y],i)=>{
  const [id,name]=parts[i]
  const top=[1,5,6].includes(i)
  return `<g class="stage" data-stage="${i}" transform="translate(${x} ${y})" role="button" aria-label="${id} ${name} ${tp(i)}" tabindex="0">
  <title>${id} · ${name} · ${tp(i)}</title>
  <rect class="hit" x="-55" y="-47" width="139" height="98" rx="8"/>
  ${label(0,-28,id,'ref')}${device(i)}
  ${top?(i===6?label(-37,32,name,'aux'):''):label(i===2?18:0,parts[i][0][0]==='Q'&&i!==2?62:44,name,'aux')}
  <circle class="pad" cx="64" cy="0" r="6"/>${label(62,23,tp(i),'test')}
  <g class="pin" transform="translate(64 -24)"><rect x="-20" y="-13" width="40" height="25" rx="12"/><text y="5"></text></g></g>`
 }).join('')
 $('paths').innerHTML='<svg id="drawing" viewBox="0 0 1080 936" aria-label="M-80 receiver schematic">'+links+outline+stages+'</svg>'
 for(const g of document.querySelectorAll('.stage')){
  g.onclick=()=>pick(+g.dataset.stage)
  g.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();g.onclick()}}
 }
}
function showPath(){
 if(!$('drawing'))makeDrawing()
 const path=new Set()
 function visit(i){
  if(i<0||path.has(i))return
  path.add(i);visit(parts[i][9])
  if([16,17,18].includes(i)){visit(11);visit(15)}
 }
 visit(selected)
 document.querySelectorAll('.net').forEach(el=>{const active=path.has(+el.dataset.net);el.classList.toggle('live',active);if(active)el.parentNode.insertBefore(el,el.parentNode.querySelector('.stage'))})
 document.querySelectorAll('.stage').forEach((g,i)=>{
  g.classList.toggle('live',path.has(i))
  g.classList.toggle('chosen',i===selected)
  const pin=g.querySelector('.pin'),out=i===probes[0],into=i===probes[1]
  pin.style.display=out||into?'':'none'
  pin.style.fill=out?'#006c59':'#a44413'
  pin.querySelector('text').textContent=out?'OUT':'IN'
 })
}
function centerProbe(){
 const box=$('paths'),[x,y]=locations[selected]
 box.scrollLeft=x/1080*box.scrollWidth-box.clientWidth/2
 box.scrollTop=y/936*box.scrollHeight-box.clientHeight/2
}
$('zoom').onclick=()=>{
 const enlarged=$('paths').classList.toggle('zoom')
 $('zoom').textContent=enlarged?'Fit':'Enlarge'
 centerProbe()
}


