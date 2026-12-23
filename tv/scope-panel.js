// Mechanical controls mirror the calibrated ranges used by the trace renderer.
const syncPanel=(()=>{
 const controls=[]
 const showVolts=v=>v<1?Math.round(v*1000)+' mV':v+' V'
 function knob(key,title,values,initial=0){
  const small=key==='beam'||key==='focus'
  const box=document.createElement('div')
  box.className='control'
  const angle=n=>-140+280*n/(values.length-1)
  const ticks=values.map((_,i)=>'<path transform="rotate('+angle(i)+' 50 50)" d="M50 5V'+(i%2?12:15)+'" stroke="#2b3f48" stroke-width="2.2"/>').join('')
  box.innerHTML=title+'<div tabindex="0" role="slider" aria-label="'+title+'" aria-valuemin="0" aria-valuemax="'+(values.length-1)+'" class="dial" id="dial-'+key+'"><svg viewBox="0 0 100 100">'+ticks+'</svg><div class="cap"><div class="pointer"></div></div></div><output></output>'
  $(small?'smallControls':'knobs').append(box)
  const dial=box.querySelector('.dial'),hand=dial.querySelector('.pointer')
  const read=()=>small?initial:index(key)
  let last=-1
  function sync(){
   const n=read()
   if(n===last)return
   last=n
   hand.style.transform='rotate('+angle(n)+'deg)'
   box.querySelector('output').textContent=values[n]
   dial.setAttribute('aria-valuenow',n)
   dial.setAttribute('aria-valuetext',values[n])
   dial.title=title+' · '+values[n]+' · Drag up or down, click either side, or use arrow keys'
  }
  function turn(n){
   n=Math.max(0,Math.min(n,values.length-1))
   if(small){
    initial=n
    if(key==='beam')$('scope').style.setProperty('--beam',.5+n*.1)
    else $('scope').style.setProperty('--blur',(10-n)*.18+'px')
    sync()
   }else{
    if(automatic){savedManual=null;setMode(false)}
    $(key).selectedIndex=n
    scope()
   }
  }
  let start
  dial.onpointerdown=e=>{
   if(e.button!==0)return
   dial.setPointerCapture(e.pointerId)
   start={x:e.clientX,y:e.clientY,n:read(),moved:false}
  }
  dial.onpointermove=e=>{
   if(!start)return
   const dx=e.clientX-start.x,dy=start.y-e.clientY
   const delta=Math.abs(dx)>Math.abs(dy)?dx:dy
   if(Math.abs(delta)>5)start.moved=true
   if(start.moved)turn(start.n+Math.round(delta/10))
  }
  dial.onpointerup=e=>{
   if(start&&!start.moved){
    const b=dial.getBoundingClientRect()
    turn(start.n+(e.clientX<b.left+b.width/2?-1:1))
   }
   start=null
  }
  dial.onlostpointercapture=()=>start=null
  dial.onkeydown=e=>{
   const n=read(),moves={ArrowUp:n+1,ArrowRight:n+1,ArrowDown:n-1,ArrowLeft:n-1,Home:0,End:values.length-1}
   if(Object.hasOwn(moves,e.key)){e.preventDefault();turn(moves[e.key])}
  }
  controls.push(sync)
 }
 knob('va','VOLTS/DIV',volts.map(showVolts))
 knob('time','TIME/DIV',Array.from($('time').options,o=>o.text))
 knob('trigger','TRIGGER',['OUT ↑','OUT ↓','IN ↑','FREE'])
 knob('beam','INTENSITY',Array.from({length:11},(_,i)=>i*10+'%'),5)
 knob('focus','FOCUS',Array.from({length:11},(_,i)=>i*10+'%'),10)
 const coupling=document.createElement('div')
 coupling.className='control'
 coupling.innerHTML='INPUT<button id=switch-ca aria-label="Cycle input coupling"></button>'
 $('knobs').append(coupling)
 $('switch-ca').onclick=()=>{
  if(automatic){savedManual=null;setMode(false)}
  $('ca').selectedIndex=(index('ca')+1)%3
  scope()
 }
 return ()=>{
  for(const sync of controls)sync()
  const el=$('switch-ca'),value=$('ca').value
  if(el.textContent!==value)el.textContent=value
 }
})()
syncPanel()

window.syncPanel=syncPanel
