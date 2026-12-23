const card=document.createElement('canvas')
card.width=640;card.height=480
const c=card.getContext('2d',{willReadFrequently:true})
function pattern(){
 function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 box(0,0,640,480,'#293842')
 for(let x=0;x<=640;x+=40)box(x,0,2,480,'#96a3a1')
 for(let y=0;y<=480;y+=40)box(0,y,640,2,'#96a3a1')
 c.save();c.beginPath();c.arc(320,240,216,0,7);c.clip()
 box(0,0,640,480,'#eee9db')
 for(let x=0;x<640;x+=20)box(x,0,10,480,'#181b22')
 box(0,70,640,66,'#142026')
 c.textAlign='center';c.fillStyle='white';c.font='bold 38px monospace'
 c.fillText('INDIANAPOLIS',320,116)
 ;['#eee','#ffdc24','#22dad6','#36cd59','#dd49bc','#f54231','#304ad6','#111'].forEach((col,i)=>box(96+i*56,136,56,136,col))
 for(let i=0;i<8;i++)box(96+i*56,272,56,52,'hsl(0,0%,'+i*14+'%)')
 box(0,324,640,78,'#142026');c.fillStyle='white';c.font='bold italic 56px Georgia'
 c.fillText('YOST  •  13',320,380)
 c.restore();c.strokeStyle='#fff';c.lineWidth=5;c.stroke()
}
pattern()

const raster=document.createElement('canvas')
raster.width=640;raster.height=480
const r=raster.getContext('2d')
function glass(){
 const gl=$('tv').getContext('webgl',{alpha:false,preserveDrawingBuffer:true})
 if(!gl){
  const flat=$('tv').getContext('2d')
  return ()=>flat.drawImage(raster,0,0)
 }
 const program=gl.createProgram()
 function shader(type,src){
  const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh)
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
  gl.attachShader(program,sh)
 }
 shader(gl.VERTEX_SHADER,'attribute vec2 p;varying vec2 uv;void main(){uv=p*vec2(1.,-1.);gl_Position=vec4(p,0.,1.);}')
 shader(gl.FRAGMENT_SHADER,`precision highp float;
 varying vec2 uv; uniform sampler2D video; uniform float time,live;
 float noise(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*p.y*97.);}
 void main(){
 vec2 q=uv*(.96+.04*dot(uv,uv))*.5+.5;
 // No two lines land in quite the same place.
 float line=floor(q.y*480.);
 q.x+=live*(noise(vec2(line,time*61.))-.5)*.9/640.;
 // Average the beam footprint before scaling to the cabinet. Keep white headroom.
 vec2 dx=vec2(1.0/640.0,0.);
 vec2 dy=vec2(0.,1.0/480.0);
 vec3 center=texture2D(video,q).rgb;
 vec3 sides=texture2D(video,q+dx).rgb+texture2D(video,q-dx).rgb;
 vec3 rows=texture2D(video,q+dy).rgb+texture2D(video,q-dy).rgb;
 vec3 beam=.46*center+.19*sides+.08*rows;
 vec3 halo=.5*(texture2D(video,q+3.*dx).rgb+texture2D(video,q-3.*dx).rgb);
 // Bright areas light the glass around them.
 vec3 bloom=vec3(0.);
 for(int i=0;i<8;i++){
  float a=.7854*float(i);vec2 d=vec2(cos(a),sin(a));
  bloom+=texture2D(video,q+d*9.*dx.x).rgb+.7*texture2D(video,q+d*20.*dx.x).rgb;
 }
 bloom/=13.6;
 vec3 light=.93*beam+.025*halo*halo+.13*bloom*bloom;
 // Tape and tuner noise, weaker in black, and a slight flicker.
 float grain=noise(floor(q*vec2(420.,480.))+time*vec2(37.,71.))-.5;
 light*=1.+live*.012*sin(time*47.);
 light+=live*grain*(.03+.07*dot(light,vec3(.33)));
 gl_FragColor=vec4(light,1.);
 }`)
 gl.linkProgram(program);gl.useProgram(program)
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 const loc=gl.getAttribLocation(program,'p')
 gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 const time=gl.getUniformLocation(program,'time'),live=gl.getUniformLocation(program,'live')
 // Redraw the same picture with fresh noise. Without a time, it holds still.
 shimmer=t=>{
  gl.uniform1f(time,t%60);gl.uniform1f(live,t&&power?1:0)
  gl.drawArrays(gl.TRIANGLES,0,3)
 }
 return ()=>{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,raster);shimmer(tubeTime)}
}
let shimmer=()=>{},tubeTime=0
const paint=glass()
// The I-70 anchor's jacket, traced on a 640 by 480 frame.
const jacket=[
 [[149,173],[120,186],[60,200],[28,215],[18,260],[5,330],[8,400],[5,480],[148,480],[165,458],[166,380],[163,260]],
 [[241,186],[262,195],[310,210],[345,228],[355,262],[368,300],[378,345],[400,395],[414,430],[412,480],[372,480],[330,458],[300,455],[275,478],[262,478],[238,440],[228,400],[232,300],[238,240]]
]
const jacketMasks={}
// Restore the fine cloth that tape softened. The thread gives the brightness
// to add at each point of the jacket, given how bright the cloth is there.
function weave(g,w,h,thread){
 const mask=jacketMasks[w]??=(()=>{
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
  const m=canvas.getContext('2d');m.filter='blur(2px)';m.scale(w/640,h/480)
  for(const outline of jacket){m.beginPath();for(const point of outline)m.lineTo(...point);m.fill()}
  return m.getImageData(0,0,w,h).data
 })()
 const image=g.getImageData(0,0,w,h),px=image.data
 for(let y=0,p=0;y<h;y++)for(let x=0;x<w;x++,p+=4){
  if(!mask[p+3])continue
  const light=thread(x,y,(px[p]+px[p+1]+px[p+2])/3)*mask[p+3]/255
  for(let k=0;k<3;k++)px[p+k]+=light
 }
 g.putImageData(image,0,0)
}
// The pitch sits near the color subcarrier, and the slant follows the carrier's
// reversal between lines.
const herringbone=(x,y)=>20*Math.cos(2*Math.PI*(x+(Math.abs((x+1000)%56-28)<14?.92:-.92)*y)/3.7)
// Each pinstripe is a few threads at exactly the carrier's pitch, which a notch
// filter wipes out. Stripes hang from the shoulders, turn along the lapels and
// fade in the folds. Coordinates fit the lab's 752 by 480 frame.
const pinstripe=(()=>{
 let lapel
 return (x,y,light)=>{
  if(!lapel){
   const canvas=document.createElement('canvas');canvas.width=752;canvas.height=480
   const g=canvas.getContext('2d');g.scale(752/640,1)
   g.fill(new Path2D('M149 173L120 186L104 236L128 246L163 345L163 260ZM241 186L262 195L286 236L268 248L238 345L238 240Z'))
   lapel=g.getImageData(0,0,752,480).data
  }
  const side=x<235?-1:1
  const u=lapel[(y*752+x)*4+3]>128?x-235-side*.3*(y-190)
   :(x-235)/(1+.0007*(y-190))+1.6*Math.sin(y/37+x/60)
  const across=((u%26)+26)%26-13
  if(Math.abs(across)>=6)return 0
  return .36*Math.min(light,150)*Math.cos(Math.PI*across/12)**2*Math.cos(Math.PI*u/2)
 }
})()
// SMPTE color bars at 75% level.
function smpteBars(g,w,h){
 const bar=w/7,fill=(col,x,y,width,height)=>{
  const left=Math.round(x),top=Math.round(y)
  g.fillStyle=col;g.fillRect(left,top,Math.round(x+width)-left,Math.round(y+height)-top)
 }
 const gray='#bfbfbf',cyan='#00bfbf',magenta='#bf00bf',blue='#0000bf',black='#111'
 ;[gray,'#bfbf00',cyan,'#00bf00',magenta,'#bf0000',blue].forEach((col,i)=>fill(col,i*bar,0,bar,h*.67))
 ;[blue,black,magenta,black,cyan,black,gray].forEach((col,i)=>fill(col,i*bar,h*.67,bar,h*.08))
 fill(black,0,h*.75,w,h*.25)
 // The -I and +Q color references sit on either side of full white.
 ;['#00214c','#fff','#32006a'].forEach((col,i)=>fill(col,i*bar*1.25,h*.75,bar*1.25,h*.25))
 // Three narrow strips for setting brightness: just under black, black, just over.
 ;['#080808',black,'#1d1d1d'].forEach((col,i)=>fill(col,(5+i/3)*bar,h*.75,bar/3,h*.25))
}
function generator(){
 const f=$('feed').selectedIndex
 if(archive.draw(f)){
  if(f===17)weave(c,640,480,herringbone)
  return
 }
 if(!f){pattern();return}
 c.fillStyle='#111111';c.fillRect(0,0,640,480)
 if(f===1)smpteBars(c,640,480)
 else if(f===3)for(let i=0;i<8;i++){c.fillStyle='hsl(0,0%,'+i*100/7+'%)';c.fillRect(i*80,0,80,480)}
 else{
 c.fillStyle='white'
 for(let x=0;x<640;x+=40)for(let y=0;y<480;y+=40){
 if(f===2){c.fillRect(x,y,40,2);c.fillRect(x,y,2,40)}
 else c.fillRect(x,y,4,4)
 }
 }
}
const pixelsPerSecond=640/(1/H-10.7e-6)
const video=c.createImageData(640,480)
// Demodulate leaked luma against the color subcarrier, as the decoder would.
// The zero-mean kernel ignores flat areas and passes about 1 MHz either side.
const crossI=new Float32Array(640*480),crossQ=new Float32Array(640*480)
const carrier=2*Math.PI*C/pixelsPerSecond
const chromaKernel=(()=>{
 const taps=[]
 let total=0,re=0,im=0
 for(let k=-6;k<=6;k++){
  const w=.5+.5*Math.cos(Math.PI*k/7)
  taps.push([k,w]);total+=w;re+=w*Math.cos(carrier*k);im+=w*Math.sin(carrier*k)
 }
 return taps.map(([k,w])=>[k,2*w/total*(Math.cos(carrier*k)-re/total),2*w/total*(Math.sin(carrier*k)-im/total)])
})()
let crossGains=null
function leakLuma(luma,y){
 // 227.5 cycles per line flips the carrier on each successive line of a field.
 const flip=((y>>1)+(y&1))&1?-1:1
 for(let x=0;x<640;x++){
  let a=0,b=0
  for(const [k,re,im] of chromaKernel){
   const v=luma[Math.min(639,Math.max(0,x+k))]
   a+=v*re;b+=v*im
  }
  const co=flip*Math.cos(carrier*x),si=flip*Math.sin(carrier*x)
  crossI[y*640+x]=a*co-b*si
  crossQ[y*640+x]=a*si+b*co
 }
}
function encode(m){
 generator()
 const src=c.getImageData(0,0,640,480).data,dst=video.data
 const rail=m[3].dc/11.8
 // Leaked luma adds half again to the swing without strengthening the color.
 const sat=m[11].pp/(m[11].shape==='mixed'?4.5:3)/rail
 const delay=Math.round(m[13].delay*pixelsPerSecond)
 const separation=m[19].dc/rail-4
 // Luma gain acts before the matrix. Each gun's drive gain acts after it.
 const lumaGain=m[13].pp/(4*rail)
 const gains=m.slice(16,19).map(node=>node.pp/(1.5*m[13].pp))
 crossGains=m[8].shape==='mixed'&&sat?gains.map(gain=>gain*sat):null
 const blur=sat>0&&sat<.8
 const luma=new Float32Array(640)
 const difference=new Float32Array(640)
 for(let row=0;row<480;row++){
  const start=row*640*4
  for(let x=0,p=start;x<640;x++,p+=4){
   luma[x]=src[p]*.299+src[p+1]*.587+src[p+2]*.114
   dst[p+3]=255
  }
  if(crossGains)leakLuma(luma,row)
  for(let k=0;k<3;k++){
   // Filter the color difference alone. White titles must stay neutral.
   for(let x=0;x<640;x++)difference[x]=src[start+4*x+k]-luma[x]
   if(blur){
    const a=.18
    for(let x=1;x<640;x++)difference[x]=a*difference[x]+(1-a)*difference[x-1]
    for(let x=638;x>=0;x--)difference[x]=a*difference[x]+(1-a)*difference[x+1]
   }
   for(let x=0,p=start+k;x<640;x++,p+=4){
    // A convergence error moves each gun's entire image. A delay error
    // moves only luminance. Neither can borrow pixels from another row.
    const shift=separation*(k-1)*(1.2+1.4*((x-320)/320)**2)
    const u=Math.min(639,Math.max(0,x+shift))
    const i=Math.floor(u),j=Math.min(i+1,639),f=u-i
    const a=lumaGain*luma[Math.max(0,i-delay)]+sat*difference[i]
    const b=lumaGain*luma[Math.max(0,j-delay)]+sat*difference[j]
    dst[p]=(a+f*(b-a))*gains[k]
   }
  }
 }
 c.putImageData(video,0,0)
}
// Add and spread light in linear units, then convert back to a drive level.
const toLight=Float32Array.from({length:256},(_,v)=>(v/255)**2.2)
const toDrive=Uint8ClampedArray.from({length:4097},(_,v)=>255*(v/4096)**(1/2.2))
// An unlocked sweep scans through the entire transmitted line, including
// blanking, and can cross into the next line of video.
const lineWidth=640+Math.round(640*10.7/(1e6/H-10.7))
function unlockedSweep(horizontal,fieldRate,t){
 const ratio=H/horizontal
 const delta=H-horizontal
 // Vertical lock samples the phase once per field. Keep the signed beat
 // rather than aliasing the oscillator against the game's animation timer.
 const beat=delta-Math.round(delta/fieldRate)*fieldRate
 const drift=beat*t
 const pitch=delta/(2*H) // Two displayed rows per interlaced scanline
 const src=video.data,out=tubeFrame.data
 for(let y=0,p=0;y<480;y++){
  const phase=ratio*(drift+y*pitch)
  const slip=phase-Math.floor(phase),left=slip*lineWidth
  // The sweep times the burst gate. It finds a real burst once per slip.
  // Until the next one the color fades and its hue wanders.
  const lines=slip/(2*ratio*pitch)
  const level=Math.exp(-((lines/7)**2)),angle=.13*lines
  const co=level*Math.cos(angle),si=level*Math.sin(angle)
  for(let x=0;x<640;x++,p+=4){
   const at=left+x*ratio,line=Math.floor(at/lineWidth)
   const u=at-line*lineWidth,row=y+2*line
   let red=9,green=11,blue=12
   if(u<640&&row<480){
    const i=Math.floor(u),f=u-i,q=4*(row*640+i),next=i<639?4:0
    red=src[q]+f*(src[q+next]-src[q])
    green=src[q+1]+f*(src[q+next+1]-src[q+1])
    blue=src[q+2]+f*(src[q+next+2]-src[q+2])
    const luma=.299*red+.587*green+.114*blue
    const a=.596*red-.274*green-.322*blue,b=.211*red-.523*green+.312*blue
    const i2=a*co-b*si,q2=a*si+b*co
    red=luma+.956*i2+.621*q2
    green=luma-.272*i2-.647*q2
    blue=luma-1.106*i2+1.703*q2
   }
   out[p]=red;out[p+1]=green;out[p+2]=blue;out[p+3]=255
  }
 }
 r.putImageData(tubeFrame,0,0)
}
const tinted=c.createImageData(640,480)
const hueCos=new Float32Array(640),hueSin=new Float32Array(640)
function crossColor(){
 // The carrier is locked to the picture, so the hue changes only as the
 // cloth moves. One pixel turns it about 106 degrees. Shifting in the chair
 // carries the whole jacket, and each breath spreads it from the tie.
 // Leave out the 15 Hz flicker of the frame-by-frame reversal.
 const shift=1.1*Math.sin(clock*.9)+.5*Math.sin(clock*.37+1)
 const breath=1.6*Math.sin(clock*1.7)
 for(let x=0;x<640;x++){
  const phase=carrier*(shift+breath*(x-290)/200)
  hueCos[x]=Math.cos(phase);hueSin[x]=Math.sin(phase)
 }
 const base=video.data,out=tinted.data,[red,green,blue]=crossGains
 for(let n=0,p=0;p<base.length;n++,p+=4){
  const co=hueCos[n%640],si=hueSin[n%640]
  const i=crossI[n]*co-crossQ[n]*si,q=crossI[n]*si+crossQ[n]*co
  out[p]=base[p]+red*(.956*i+.621*q)
  out[p+1]=base[p+1]-green*(.272*i+.647*q)
  out[p+2]=base[p+2]+blue*(1.703*q-1.106*i)
  out[p+3]=255
 }
 c.putImageData(tinted,0,0)
}
// Sample the rail once per scanline. The beat against field sync makes
// the hum bars drift upward. Soften the recharge edge with a second harmonic.
const humFrame=r.createImageData(640,480)
function supplyRipple(rail,t){
 const input=video.data,out=humFrame.data
 const cycles=rail.hz/F,beat=rail.hz-Math.round(cycles)*F
 // With one bridge diode open the reservoir must coast through a missed
 // recharge. Model loss of regulation near the trough as one soft pinch.
 const halfWave=rail.hz===60
 const strength=Math.min(1,(rail.pp-.04)/(halfWave ? 0.23:.4))
 for(let y=0;y<480;y++){
  const phase=2*Math.PI*(cycles*y/480+beat*t)
  const sag=strength*(halfWave
   ?Math.exp(3.6*(Math.cos(phase-2.4)-1))
   :.5+.41*Math.sin(phase)-.115*Math.sin(2*phase))
  const gain=1-(halfWave ? 0.53:.34)*sag
  // Keep a small overscan margin even at minimum width. Interpolate
  // horizontally so fine type moves smoothly by fractions of a pixel.
  const step=1/(1.008+(halfWave ? 0.062:.037)*(strength-sag))
  const row=y*640*4
  for(let x=0,p=row;x<640;x++,p+=4){
   const u=319.5+(x-319.5)*step
   const left=Math.floor(u),a=u-left,i=row+4*left
   for(let k=0;k<3;k++)out[p+k]=gain*(input[i+k]+a*(input[i+k+4]-input[i+k]))
   out[p+3]=255
  }
 }
 r.putImageData(humFrame,0,0)
}
// Sweep through active video and the vertical blanking interval. The roll
// period is set by the beat between the incoming field and the V oscillator.
function verticalRoll(hz,t){
 const period=525,scale=F/hz
 const first=((F-hz)*t%1+1)%1*period
 for(let y=0;y<480;y++){
  const row=(first+y*scale)%period
  if(row<479)r.drawImage(card,0,row,640,1,0,y,640,1)
 }
}
function partialLock(node,t){
 node.delay=horizontalPull(0,t)
 for(let y=0;y<480;y++){
  // A late sweep puts the picture to the left, exposing blanking on the right.
  const shift=horizontalPull(y,t)*pixelsPerSecond
  r.drawImage(card,0,y,640,1,-shift,y,640,1)
 }
}
function collapsedSweep(){
 // All scanlines land in the same place. Retain some dependence on
 // picture content, with a narrow bright core and faint spill on the glass.
 r.save()
 r.filter='blur(4px)'
 r.globalAlpha=.38
 r.fillStyle='#d0dded';r.fillRect(5,237,630,6)
 r.filter='none';r.globalAlpha=1
 r.drawImage(card,0,0,640,480,4,239,632,2)
 r.fillStyle='rgba(255,255,255,.84)';r.fillRect(5,239,630,2)
 r.restore()
}
// Magnetic contamination changes which phosphor each gun reaches. Keep the
// patch fixed to the glass, and never add light to a black picture.
const tubeFrame=r.createImageData(640,480)
function purityError(){
 const src=video.data,out=tubeFrame.data
 for(let y=0,p=0;y<480;y++)for(let x=0;x<640;x++,p+=4){
  const u=x/640,v=y/480
  const a=.86*Math.exp(-(((u-.12+.16*v)/.24)**2+((v-.18)/.32)**2))
  const b=.85*Math.exp(-(((u-.96)/.28)**2+((v-.84-.25*(1-u))/.36)**2))
  const red=src[p],green=src[p+1],blue=src[p+2]
  out[p]=red*(1-.78*a)+.28*b*green
  out[p+1]=green*(1-.91*b)+a*(.24*blue+.18*red)
  out[p+2]=blue*(1-.67*a)+.27*b*green
  out[p+3]=255
 }
 r.putImageData(tubeFrame,0,0)
}
function foldedVertical(shape){
 // Deposit light at the beam position. Two different lines can land on
 // the same spot during flyback recovery. Average sub-line samples first.
 const src=video.data,out=tubeFrame.data
 const exposure=new Float32Array(out.length)
 for(let i=0;i<480*4;i++){
  const pos=480*sweepPosition(shape,(i+.5)/(480*4))-.5
  const y=Math.floor(pos),fraction=pos-y
  const from=(i>>2)*2560,to=y*2560
  for(let k=0;k<2560;k++){
   const beam=toLight[src[from+k]]*.25
   exposure[to+k]+=beam*(1-fraction)
   if(y<479)exposure[to+2560+k]+=beam*fraction
  }
 }
 for(let p=0;p<out.length;p++){
  // Bright overlaps approach the tube's peak output.
  const v=exposure[p],peak=v>.7?1-.3*Math.exp((.7-v)/.3):v
  out[p]=p%4===3?255:Math.max(5,toDrive[Math.round(4096*peak)])
 }
 r.putImageData(tubeFrame,0,0)
}
function horizontalLinearity(shape){
 // Invert the sweep to sample the video at each displayed column.
 const src=video.data,out=tubeFrame.data
 for(let x=0;x<640;x++){
  let lo=0,hi=1
  for(let n=0;n<16;n++){
   const mid=(lo+hi)/2
   if(sweepPosition(shape,mid)<x/639)lo=mid
   else hi=mid
  }
  const u=lo*639,left=Math.floor(u),f=u-left
  // A slower beam leaves more light behind. Convert it to a drive level.
  const speed=(sweepPosition(shape,lo+.001)-sweepPosition(shape,lo-.001))/.002
  const gain=speed**(-1/2.2)
  for(let p=x*4,i=left*4;p<out.length;p+=2560,i+=2560){
   for(let k=0;k<3;k++)out[p+k]=gain*(src[i+k]+f*(src[i+k+4]-src[i+k]))
   out[p+3]=255
  }
 }
 r.putImageData(tubeFrame,0,0)
}
function unfocused(bias){
 // Spread the beam's light, not its drive level, so highlights bloom.
 const sigma=(5-bias)*2.6,radius=Math.ceil(3*sigma)
 const weights=Array.from({length:radius+1},(_,k)=>Math.exp(-k*k/(2*sigma*sigma)))
 const total=weights.reduce((sum,w,k)=>sum+(k?2*w:w),0)
 const src=video.data,out=tubeFrame.data
 const row=new Float32Array(640*480*3)
 for(let y=0;y<480;y++)for(let x=0;x<640;x++)for(let k=0;k<3;k++){
  let sum=0
  for(let n=-radius;n<=radius;n++){
   const u=Math.min(639,Math.max(0,x+n))
   sum+=weights[Math.abs(n)]*toLight[src[4*(y*640+u)+k]]
  }
  row[3*(y*640+x)+k]=sum/total
 }
 for(let y=0;y<480;y++)for(let x=0;x<640;x++){
  const p=4*(y*640+x)
  for(let k=0;k<3;k++){
   let sum=0
   for(let n=-radius;n<=radius;n++){
    const v=Math.min(479,Math.max(0,y+n))
    sum+=weights[Math.abs(n)]*row[3*(v*640+x)+k]
   }
   out[p+k]=toDrive[Math.round(4096*sum/total)]
  }
  out[p+3]=255
 }
 r.putImageData(tubeFrame,0,0)
}
function retraceLines(){
 // The line oscillator keeps running while the vertical sweep returns.
 r.save()
 r.globalCompositeOperation='screen'
 r.strokeStyle='#c9e4dc'
 for(let i=0;i<17;i++){
  const y=492-32*i+5*Math.sin(i*.23)
  r.beginPath();r.moveTo(0,y);r.lineTo(640,y-27)
  r.lineWidth=4;r.globalAlpha=.065;r.stroke()
  r.lineWidth=1.35;r.globalAlpha=.36;r.stroke()
 }
 r.restore()
}
function picture(m){
 r.fillStyle='#050607';r.fillRect(0,0,640,480)
 if(!power){paint();return}
 if(!m[7].pp){collapsedSweep();paint();return}
 if(!isFinite(m[20].ohms)){purityError();paint();return}
 if(m[21].shape==='fold'){foldedVertical(m[21].shape);paint();return}
 if(m[22].shape==='bow'){horizontalLinearity(m[22].shape);paint();return}
 if(m[23].dc<5){unfocused(m[23].dc);paint();return}
 if(crossGains)crossColor()
 if(!m[4].pp){unlockedSweep(m[5].hz,m[7].hz,clock);paint();return}
 if(m[3].pp>.1){supplyRipple(m[3],clock);paint();return}
 if(m[7].hz!==F)verticalRoll(m[7].hz,clock)
 else if(m[5].pull)partialLock(m[5],clock)
 else{
  // Draw the whole raster once. Scaling individual strips produces seams.
  const rail=m[3].dc/11.8
  // Deflection current falls with the supply, but a weaker high voltage
  // makes the beam easier to bend. Size follows the square root.
  const size=Math.sqrt(rail),w=640*size,h=480*size
  r.save()
  r.globalAlpha=Math.min(1,rail)
  r.drawImage(card,(640-w)/2,(480-h)/2,w,h)
  r.restore()
 }
 if(!m[24].pp)retraceLines()
 if(m[15].shape==='double'){
  const half=.05/H*pixelsPerSecond
  const gate=r.createLinearGradient(320-half,0,320+half,0)
  for(const [p,a] of [[0,0],[.025,1],[.95,1],[1,0]])gate.addColorStop(p,'rgba(4,5,6,'+a+')')
  r.fillStyle=gate;r.fillRect(320-half,0,2*half,480)
 }
 paint()
}
