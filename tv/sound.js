// When the game plays each sound. The sounds are in sound-kit.js.
const sound=(()=>{
 const key='yost-sound'
 let on=true,ctx,master,bus,kit,hum
 try{on=localStorage.getItem(key)!=='off'}catch{}
 // Browsers only allow sound after the first click or key.
 function start(){
  if(!on)return false
  if(!ctx){
   ctx=new (window.AudioContext||window.webkitAudioContext)()
   master=ctx.createGain();master.gain.value=.5;master.connect(ctx.destination)
   fresh()
   hum=soundBed(ctx,master,humTones)
  }
  if(ctx.state==='suspended')ctx.resume()
  return true
 }
 function fresh(){bus=ctx.createGain();bus.connect(master);kit=soundKit(ctx,bus)}
 // Cut off anything a skipped scene left playing.
 function hush(){
  stopRecordings()
  if(!ctx)return
  bus.gain.setTargetAtTime(0,ctx.currentTime,.05);fresh()
 }
 function play(name,...rest){if(start())kit[name]?.(ctx.currentTime+.01,...rest)}
 // Background sound follows whatever is running on screen.
 setInterval(()=>{
  if(!ctx)return
  const quiet=!on||document.hidden||document.querySelector('#scene[open]')
  const shop=!document.body.dataset.era
  // The hum grows when ripple reaches the supply rail.
  hum.volume(!quiet&&shop&&power?humLevel(m[3].pp):0)
 },150)
 const toggle=document.createElement('button')
 toggle.id='soundToggle'
 const label=()=>{toggle.textContent=on?'Sound on':'Sound off';toggle.setAttribute('aria-pressed',on)}
 toggle.onclick=()=>{
  on=!on;label()
  try{localStorage.setItem(key,on?'on':'off')}catch{}
  if(on)play('relay')
  else hush()
 }
 label();document.querySelector('footer').append(toggle)
 // The bench handlers run first, so these hear the new state.
 window.addEventListener('set-switched',e=>{
  play(power?'power':'switchOff')
  // A set with an open degaussing coil starts in silence. That is a clue.
  if(power&&e.detail.cold&&isFinite(m[20].ohms))setTimeout(()=>{if(power)play('degauss')},260)
 })
 window.addEventListener('part-fitted',()=>setTimeout(()=>play('part'),280))
 $('feed').addEventListener('change',()=>play('channel'))
 // The 2004 set is digital, so it has no static between channels.
 $('labfeed').addEventListener('change',()=>play(document.body.dataset.era==='3'?'press':'channel'))
 window.addEventListener('ticket-closed',()=>play('bell'))
 window.addEventListener('lab-passed',e=>play(e.detail<4?'pass1985':'pass2004'))
 document.addEventListener('click',e=>{
  const button=e.target.closest('button')
  if(button&&!['power','replace','setPower','sceneGo','soundToggle'].includes(button.id))play('press')
 },true)
 let turned=0
 new MutationObserver(()=>{
  if(automatic||performance.now()-turned<35)return
  turned=performance.now();play('detent')
 }).observe($('knobs'),{subtree:true,attributes:true,attributeFilter:['aria-valuenow']})
 return {play,hush}
})()
window.sound=sound
