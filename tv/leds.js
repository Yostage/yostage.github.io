// LED meters for the 1985 lab. Each check gets a seven-segment number, a bar
// with its limit marked, and a lamp that lights when the check passes.
function ledDigits(text,cells){
 const tall=22,wide=11.5,bar=2.8
 const shapes=[[bar,0,wide-2*bar,bar],[wide-bar,bar*.8,bar,tall/2-bar*1.2],[wide-bar,tall/2+bar*.4,bar,tall/2-bar*1.2],[bar,tall-bar,wide-2*bar,bar],[0,tall/2+bar*.4,bar,tall/2-bar*1.2],[0,bar*.8,bar,tall/2-bar*1.2],[bar,tall/2-bar/2,wide-2*bar,bar]]
 let x=3,marks=''
 const mark=(shape,lit)=>{marks+='<rect'+(lit?' class="lit"':'')+' x="'+(x+shape[0]).toFixed(1)+'" y="'+shape[1].toFixed(1)+'" width="'+shape[2].toFixed(1)+'" height="'+shape[3].toFixed(1)+'"/>'}
 for(const char of text.padStart(cells)){
  if(char==='.'){x-=2;mark([0,tall-bar,bar,bar],true);x+=5;continue}
  const on=char===' '?[]:char==='-'?[6]:segments[char]
  shapes.forEach((shape,i)=>mark(shape,on.includes(i)))
  x+=wide+4
 }
 return '<svg aria-hidden="true" viewBox="0 0 '+x.toFixed(1)+' 23" style="width:'+x.toFixed(1)+'px"><g transform="translate(2) skewX(-5)">'+marks+'</g></svg>'
}
// op is ≤, < or ≥ against limit, or "in" for a window from low to limit.
// green is how many of the 20 bar segments sit inside the limit.
function ledMeter({name,value,unit,digits=0,op='≤',low,limit,min=0,max,green=5,target}){
 const count=20,missing=value==null
 const good=n=>op==='<'?n<limit:op==='≥'?n>=limit-1e-6:op==='in'?n>=low&&n<=limit:n<=limit+1e-6
 const pass=!missing&&good(value)
 const share=(a,b)=>Math.min(1,Math.max(0,(value-a)/(b-a)||0))
 const steps=(a,b,n)=>Math.max(1,Math.ceil(share(a,b)*n))
 let inside,lit
 if(op==='in'){
  const first=(count-green)/2,last=first+green
  inside=i=>i>=first&&i<last
  const at=missing?-1:pass?first+Math.min(green-1,Math.floor(share(low,limit)*green)):
   value<low?Math.min(first-1,Math.floor(share(min,low)*first)):last-1+steps(limit,max,first)
  lit=i=>i===at
 }else if(op==='≥'){
  const first=count-green
  inside=i=>i>=first
  const top=missing?0:pass?count:value<=min?0:steps(min,limit,first)
  lit=i=>i<top
 }else{
  inside=i=>i<green
  const top=missing?0:pass?steps(min,limit,green):green+steps(limit,max,count-green)
  lit=i=>i<top
 }
 let text='--'
 if(!missing){
  // Never round a reading across its limit.
  let shown=+value.toFixed(digits)
  if(op!=='in'&&good(shown)!==pass)shown+=(pass===(op==='≥')?1:-1)*10**-digits
  text=(shown||0).toFixed(digits)
 }
 const cells=Math.max(max.toFixed(digits).length,min.toFixed(digits).length)
 const goal='Target '+(target||op+' '+String(limit).replace('-','−')+(unit==='%'?'':' ')+unit)
 let bar=''
 for(let i=0;i<count;i++)bar+='<span class="'+(inside(i)?'in':'out')+(lit(i)?' lit':'')+(i&&inside(i)!==inside(i-1)?' edge':'')+'"></span>'
 return '<div class="led'+(pass?' ok':'')+'" role="img" aria-label="'+name+' '+(missing?'missing':text+' '+unit)+', '+goal.replace('<','&lt;')+', '+(pass?'pass':'out of range')+'">'+
  '<div class="ledName"><b>'+name+'</b><em>OK</em></div>'+
  '<div class="ledValue">'+ledDigits(text,cells)+'<span>'+unit+'</span></div>'+
  '<div class="ledBar">'+bar+'</div><small>'+goal.replace('<','&lt;')+'</small></div>'
}
function ledPanel(caption,meters){
 $('labread').innerHTML='<div class="leds">'+meters.map(ledMeter).join('')+'</div>'+(caption?'<div class="ledNote">'+caption+'</div>':'')
}
