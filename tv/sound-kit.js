// The sounds themselves, shared by the game and soundboard.html.
// The recordings are in the sounds folder. The rest is built from noise and a few
// oscillators.
const arcTime=2.06 // Seconds from the zap's first strike until the arc breaks
const recordings={}
for(const name of ['zap','channel','switchOff','degauss','bell','pencil']){
 recordings[name]=new Audio('sounds/'+name+'.mp3');recordings[name].preload='auto'
}
const waiting=new Set()
// Each recording plays once at a time. A new start cuts off the last one.
function playRecording(name,delay,volume){
 const go=()=>{
  if(name==='switchOff')recordings.degauss.pause()
  const player=recordings[name]
  player.volume=volume;player.currentTime=0;player.play().catch(()=>{})
 }
 if(delay<.02)return go()
 const timer=setTimeout(()=>{waiting.delete(timer);go()},delay*1000);waiting.add(timer)
}
function stopRecordings(){
 waiting.forEach(clearTimeout);waiting.clear()
 for(const player of Object.values(recordings))player.pause()
}
function soundKit(ctx,out){
 const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
 {const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const level=(at,points)=>{
  const g=ctx.createGain();g.gain.setValueAtTime(0,at)
  for(const [t,v] of points)g.gain.linearRampToValueAtTime(v,at+t)
  g.connect(out);return g
 }
 // A short burst of filtered noise: contacts, detents and switches.
 function click(at,freq,gain,length=.03,q=1.2){
  const n=ctx.createBufferSource(),f=ctx.createBiquadFilter()
  n.buffer=noise;f.type='bandpass';f.frequency.value=freq;f.Q.value=q
  n.connect(f);f.connect(level(at,[[.001,gain],[length,0]]))
  n.start(at,Math.random());n.stop(at+length+.02)
 }
 function tone(at,from,to,gain,length,type='sine',attack=.004){
  const o=ctx.createOscillator();o.type=type
  o.frequency.setValueAtTime(from,at);o.frequency.exponentialRampToValueAtTime(to,at+length)
  o.connect(level(at,[[attack,gain],[length,0]]));o.start(at);o.stop(at+length+.02)
 }
 function hiss(at,length,gain,from,to){
  const n=ctx.createBufferSource(),f=ctx.createBiquadFilter()
  n.buffer=noise;n.loop=true;f.type='bandpass';f.Q.value=.8
  f.frequency.setValueAtTime(from,at);f.frequency.exponentialRampToValueAtTime(to,at+length)
  n.connect(f);f.connect(level(at,[[length*.3,gain],[length*.7,gain*.8],[length,0]]))
  n.start(at);n.stop(at+length+.02)
 }
 const recording=(name,at,volume)=>playRecording(name,at-ctx.currentTime,volume)
 return {
  power(at){click(at,1700,.7,.02);click(at+.016,620,.6,.05);tone(at,120,58,.5,.13)},
  switchOff(at){recording('switchOff',at,.3)},
  degauss(at){recording('degauss',at,.4)},
  channel(at){recording('channel',at,.3)},
  zap(at){recording('zap',at,.4)},
  detent(at){click(at,2500,.22,.012,2)},
  press(at){click(at,1300,.2,.016);click(at+.012,2100,.1,.01)},
  part(at){click(at,3100,.3,.02);click(at+.09,1900,.35,.03);tone(at+.09,260,150,.14,.07)},
  relay(at){click(at,2100,.4,.014);click(at+.028,1500,.3,.02)},
  // A success sound for each chapter: the bell on the shop counter, a bench
  // beeper and a chime.
  bell(at){recording('bell',at,.375)},
  pass1985(at){[880,1175,1760].forEach((f,i)=>tone(at+i*.11,f,f,.08,i<2?.1:.28,'square',.003))},
  pass2004(at){[523.25,659.25,783.99,1046.5].forEach((f,i)=>{tone(at+i*.1,f,f,.15,1.3-i*.1,'triangle',.012);tone(at+i*.1,2*f,2*f,.03,.7,'sine',.012)})},
  tick(at,slow=0){click(at,1100-450*slow,.35+.2*slow,.03);tone(at,150-50*slow,80,.12+.2*slow,.08)},
  lamp(at){click(at,1900,.5,.02);click(at+.12,1400,.2,.02);click(at+.25,1700,.3,.02)},
  pencil(at){recording('pencil',at,.25)},
  wheelUp(at){tone(at,40,220,.07,6.4,'triangle',4);hiss(at,6.4,.05,300,1700)},
  wheelDown(at){tone(at,220,38,.07,5.4,'triangle',.4);hiss(at,5.4,.05,1700,240)}
 }
}
// A steady background tone. Its volume follows whatever is running.
function soundBed(ctx,out,partials){
 const volume=ctx.createGain();volume.gain.value=0;volume.connect(out)
 for(const [f,g] of partials){
  const o=ctx.createOscillator(),v=ctx.createGain();o.frequency.value=f;v.gain.value=g
  o.connect(v);v.connect(volume);o.start()
 }
 return {volume:v=>volume.gain.setTargetAtTime(v,ctx.currentTime,.12)}
}
const humTones=[[60,.3],[120,.6],[240,.16]]
const humLevel=ripple=>.018+.11*Math.min(1,ripple)
