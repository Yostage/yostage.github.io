// The parts that make the screens look like glass: glow, afterglow and jitter.
// The traces and pictures underneath stay exact.
const phosphor=(()=>{
 const layer=(w,h)=>{
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
  return canvas.getContext('2d')
 }
 const view=$('scope').getContext('2d')
 const trail=layer(800,320),beam=layer(800,320)
 // Shaped like the scope's face, so the blur is round on screen.
 const soft=layer(220,160)
 const calm=matchMedia('(prefers-reduced-motion:reduce)').matches
 // Called just before the traces change. The old ones fade out behind.
 window.keepTrail=()=>trail.drawImage(traces,0,0)
 function fade(amount){
  trail.globalCompositeOperation='destination-out'
  trail.fillStyle='rgba(0,0,0,'+amount+')';trail.fillRect(0,0,800,320)
  trail.globalCompositeOperation='source-over'
 }
 function drawScope(t){
  const move=calm?0:1
  fade(calm?1:.42)
  beam.clearRect(0,0,800,320)
  beam.globalAlpha=.3;beam.drawImage(trail.canvas,0,0);beam.globalAlpha=1
  // Stray hum bends the trace a little as it crosses the screen.
  const lift=move*(Math.random()-.5)*.9
  for(let x=0;x<800;x+=8)beam.drawImage(traces,x,0,8,320,x,lift+move*(1.1*Math.sin(x/130+t*2.3)+(Math.random()-.5)*.7),8,320)
  soft.clearRect(0,0,220,160)
  soft.filter='blur(5px)';soft.drawImage(beam.canvas,0,0,220,160);soft.filter='none'
  view.globalCompositeOperation='source-over';view.globalAlpha=1
  view.drawImage(graticule,0,0)
  view.drawImage(beam.canvas,0,0)
  view.globalCompositeOperation='lighter'
  view.globalAlpha=.85+move*(.05*Math.sin(t*41)+.06*Math.random())
  view.drawImage(soft.canvas,0,0,800,320)
  // A hot core inside the line.
  view.globalAlpha=.35;view.drawImage(beam.canvas,0,0)
  view.globalCompositeOperation='source-over';view.globalAlpha=1
  scopeTags(view)
 }
 // Changing channels on an analog set: snow, then the new picture rolls into place.
 // The times follow channel.mp3, which has static until snowEnds and a click at locked.
 const snowEnds=.3,locked=.55
 const grains=Array.from({length:4},()=>{
  const g=layer(320,240),image=g.createImageData(320,240)
  for(let i=0;i<image.data.length;i+=4){
   image.data[i]=image.data[i+1]=image.data[i+2]=235*Math.random()**1.6;image.data[i+3]=255
  }
  g.putImageData(image,0,0);return g.canvas
 })
 function tuning(screen,feed,analog,flat=()=>false){
  const cover=layer(320,240),snow=cover.canvas
  snow.className='snow';snow.hidden=true;screen.after(snow)
  let began=0,frame=0
  function draw(now){
   const t=(now-began)/1000
   if(t>=locked||!analog()){snow.hidden=true;frame=0;return}
   frame=requestAnimationFrame(draw)
   cover.globalAlpha=1
   if(flat()){
    // With no vertical sweep, all of the snow lands on one line.
    cover.clearRect(0,0,320,240)
    cover.globalAlpha=t<snowEnds?1:(locked-t)/(locked-snowEnds)
    for(let x=3;x<317;x+=2){
     const light=Math.round(110+145*Math.random())
     cover.fillStyle='rgb('+light+','+light+','+light+')';cover.fillRect(x,119.25,2,1.5)
    }
    return
   }
   if(t>=snowEnds){
    const left=1-(t-snowEnds)/(locked-snowEnds),roll=Math.round(150*left*left)
    cover.fillStyle='#050607';cover.fillRect(0,0,320,240)
    // The black bar between pictures rolls past, and the top lines bend sideways.
    for(let y=0;y<240;y+=4){
     const from=(y+roll)%258,bend=26*left*Math.exp(-y/60)*Math.sin(y/17+t*40)
     if(from<240)cover.drawImage(screen,0,from*screen.height/240,screen.width,4*screen.height/240,bend,y,320,4)
    }
    cover.globalAlpha=.55*left
   }
   const flip=Math.random()<.5?-1:1
   cover.save();cover.scale(flip,1)
   cover.drawImage(grains[Math.floor(Math.random()*4)],flip<0?-320:0,0);cover.restore()
  }
  feed.addEventListener('change',()=>{
   if(calm||!analog())return
   Object.assign(snow.style,{left:screen.offsetLeft+'px',top:screen.offsetTop+'px',width:screen.offsetWidth+'px',height:screen.offsetHeight+'px',borderRadius:getComputedStyle(screen).borderRadius})
   began=performance.now();snow.hidden=false
   cancelAnimationFrame(frame);draw(began)
  })
 }
 tuning($('tv'),$('feed'),()=>power&&!document.body.dataset.era,()=>!m[7].pp)
 tuning($('labtv'),$('labfeed'),()=>document.body.dataset.era==='2')
 let last=0
 function loop(now){
  requestAnimationFrame(loop)
  if(now-last<32||document.body.dataset.era||$('scene')?.open)return
  last=now
  drawScope(now/1000)
  if(!calm){tubeTime=now/1000;shimmer(tubeTime)}
 }
 requestAnimationFrame(loop)
})()
