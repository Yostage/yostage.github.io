/* Reduced NTSC signal model. Active video sampled at 4 fsc, with the
   half-cycle line-to-line reversal of a 227.5-cycle horizontal period. */
const VideoLab=(()=>{
 const W=752,H=480,N=W*H,fc=3.579545
 const plane=()=>new Float32Array(N)
 const Y=plane(),I=plane(),Q=plane(),V=plane(),L=plane(),D=plane(),U=plane(),Z=plane()
 const cos=[1,0,-1,0],sin=[0,1,0,-1]
 function encode(source){
  for(let p=0;p<N;p++){
   const r=source[p*4],g=source[p*4+1],b=source[p*4+2]
   Y[p]=.299*r+.587*g+.114*b
   I[p]=.596*r-.274*g-.322*b
   Q[p]=.211*r-.523*g+.312*b
   const a=(p+2*Math.floor(p/W))&3
   V[p]=Y[p]+I[p]*cos[a]+Q[p]*sin[a]
  }
 }
 function rgb(frame,p,y,i,q){
  frame[4*p]=y+.956*i+.621*q
  frame[4*p+1]=y-.272*i-.647*q
  frame[4*p+2]=y-1.106*i+1.703*q
  frame[4*p+3]=255
 }
 // Digital line memory followed by a fractional-sample timing trim.
 const delayed=plane(),sum=plane(),low=plane(),notch=plane(),diff=plane(),zero=plane()
 const taps=[sum,diff,low,notch,zero]
 function comb(out,patch,trim,level){
  const offsets=-(trim+37)*4*fc/1000
  const n=Math.floor(offsets),frac=offsets-n
  const clamp=x=>Math.min(W-1,Math.max(0,x))
  // Three extra rows run through the very same decoder as the picture.
  // Vertical bars, alternating black/white lines, then a flat chroma field.
  let pin=0,detail=0,leak=0,chroma=0
  for(let y=-3;y<H;y++){
   const row=y<0?0:y*W,previous=(y>0?y-1:1)*W

   for(let x=0;x<W;x++){
    const p=row+x,j=clamp(x+n)
    const raw=y>=0?V[p]:y===-3?128+80*cos[x&3]:y===-2?208:128+80*cos[x&3]
    const back=y>=0?V[previous+j]:y===-3?128+80*cos[j&3]:y===-2?48:128-80*cos[j&3]
    const next=y>=0?V[previous+clamp(x+n+1)]:y===-3?128+80*cos[(j+1)&3]:y===-2?48:128-80*cos[(j+1)&3]
    delayed[p]=back+frac*(next-back)
    sum[p]=(raw+delayed[p])/2
    diff[p]=(raw-delayed[p])/2
    notch[p]=y>=0?(2*raw+V[row+clamp(x-2)]+V[row+clamp(x+2)])/4:y===-2?208:128
   }
   const yIn=taps[patch[0]],cIn=taps[patch[1]],ret=taps[patch[2]]
   for(let x=0;x<W;x++){
    const p=row+x,a=(x+2*y)&3
    low[p]=(diff[row+clamp(x-2)]+2*diff[row+clamp(x-1)]+2*diff[p]+2*diff[row+clamp(x+1)]+diff[row+clamp(x+2)])/8
    L[p]=yIn[p]+ret[p]*level/100
    D[p]=cIn[p]-low[p]
    if(y<0){
     if(x>=16&&x<720){
      if(y===-3)pin+=Math.abs(L[p]-(128+80*cos[x&3]))
      if(y===-2)detail+=Math.abs(L[p]-208)
      if(y===-1){leak+=Math.abs(L[p]-128);chroma+=Math.abs(D[p]-80*cos[x&3])}
     }
    }else{
     U[p]=2*D[p]*cos[a];Z[p]=2*D[p]*sin[a]
    }
   }
   if(y<0)continue
   for(let x=0;x<W;x++){
    let i=0,q=0
    for(let k=-4;k<=4;k++){
     const p=row+clamp(x+k),w=(5-Math.abs(k))/25
     i+=U[p]*w;q+=Z[p]*w
    }
    rgb(out,row+x,L[row+x],i,q)
   }
  }
  return [pin,detail,leak,chroma].map((err,i)=>100*err/(704*(i===1?80:40)))
 }
 // Model the two sidebands with a smooth amplitude envelope and a
 // linear delay slope. Integrating delay gives quadratic phase.
 // The equalizer tips the gain as it levels the delay, and trimming the gain
 // disturbs the delay a little, so the two are tuned against each other.
 // This link is made for the game. It is not taken from the patent's circuit.
 const faultyFilter=[0,0,9.9]
 function response(f,trim,level,trap){
  const d=f-fc
  const db=-3*(d/.93)**2+(trim+3.4*level)*d
  const slope=1.02-level-.08*trim
  const ns=550+1000*slope*d
  const phase=-Math.PI*slope*d*d
  // The trap is a notch. It works best tuned to the clock at three times fc.
  const off=(trap-3*fc)**2
  const clock=-10+10*Math.log10((off+1e-4)/(off+1))
  return {db,ns,phase,clock}
 }
 function filter(out,trim,level,trap){
  const taps=[],bins=128
  for(let k=-32;k<=32;k++){
   let re=0,im=0
   for(let n=-bins/2;n<bins/2;n++){
    const h=response(fc+n*4*fc/bins,trim,level,trap)
    const a=h.phase+2*Math.PI*k*n/bins,g=10**(h.db/20)/bins
    re+=Math.cos(a)*g;im+=Math.sin(a)*g
   }
   // Leave out taps too small to change the picture.
   if(Math.hypot(re,im)>4e-4)taps.push([k,re,im])
  }
  const clock=127*10**(response(fc,trim,level,trap).clock/20)
  const lean=new Float32Array(N),turn=new Float32Array(N)
  for(const [k,re,im] of taps)for(let y=0;y<N;y+=W){
   const end=y+Math.min(W,W-k)
   for(let p=y+Math.max(0,-k);p<end;p++){
    const a=I[p+k],b=Q[p+k]
    lean[p]+=re*a-im*b;turn[p]+=im*a+re*b
   }
  }
  for(let p=0;p<N;p++){
   const x=p%W,i=lean[p],q=turn[p]
   // Residual 3 fsc beats against the local carrier at 2 fsc.
   rgb(out,p,Y[p],i+clock*(x%2?1:-1),q)
  }
 }
 return {W,H,fc,Y,V,L,D,taps,delayed,encode,comb,response,filter,faultyFilter}
})()
