// Draw the picked part beside the Replace button. Bodies follow parts common in
// sets of the period; resistor bands match the values on the schematic.
{
 const metal=(id,...stops)=>'<linearGradient id="'+id+'" x2="0" y2="1">'+stops.map((c,i)=>'<stop offset="'+i/(stops.length-1)+'" stop-color="'+c+'"/>').join('')+'</linearGradient>'
 const across=(id,...stops)=>metal(id,...stops).replace('x2="0" y2="1"','x2="1" y2="0"')
 const defs='<defs>'
  +metal('aLead','#f4f1e6','#8d8a80')+across('aPin','#8d8a80','#f4f1e6','#8d8a80')
  +across('aCan','#1b3f70','#5f93cf','#2b5a97','#12294b')+metal('aAxial','#6fa0d8','#2b5a97','#12294b')
  +metal('aBlack','#55585a','#26282a','#121314')+metal('aCarbon','#a8734a','#7a4a2a','#432512')
  +metal('aSand','#fffdf3','#dcd6c4','#aaa38f')+metal('aSteel','#f7f8f6','#b4b8b7','#74797a')
  +metal('aDrop','#ffa04d','#dd6416','#96390a')+metal('aGreen','#5fae72','#2c7443','#174527')
  +metal('aGlass','#ffcf9a','#d9772f','#8a3d10')+across('aCopper','#6b2d10','#e08a4c','#b45a26','#5a240b')
  +'</defs>'
 const box=(x,y,w,h,fill,r=0,more='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" '+more+'/>'
 const round=(x,y,r,fill,more='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" '+more+'/>'
 const shape=(d,fill,more='')=>'<path d="'+d+'" fill="'+fill+'" '+more+'/>'
 const text=(x,y,s,size=9,fill='#e9e6d8')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+fill+'">'+s+'</text>'
 const lead=(x,y,w)=>box(x,y-1.5,w,3,'url(#aLead)')
 const legs=(xs,y,h,w=3)=>xs.map(x=>box(x-w/2,y,w,h,'url(#aPin)')).join('')
 const colors={black:'#17120f',brown:'#5b2c12',red:'#c3271d',yellow:'#f0c52c',violet:'#7a3f9d',gray:'#8b8d90',gold:'#cfa349'}
 // Carbon resistor: two digits, multiplier and tolerance.
 const resistor=(bands,h=26)=>lead(6,50,148)+box(42,50-h/2,76,h,'url(#aCarbon)',5)
  +bands.map((c,i)=>box([51,63,75,101][i],50-h/2,7,h,colors[c],0,'opacity=".94"')).join('')
 const chip=(name,pins)=>{
  const w=pins*13+8,x=80-w/2,xs=Array.from({length:pins},(_,i)=>x+10.5+i*13)
  return legs(xs,20,12,6)+legs(xs,68,14,6)+box(x,29,w,42,'url(#aBlack)',2)
   +shape('M'+x+' 43a7 7 0 0 1 0 14','#0a0b0b')+round(x+11,63,2.4,'#0a0b0b')+text(82,49,name,12)+text(82,62,'8012',9,'#b9b7ab')
 }
 // Small plastic transistor with a flat face.
 const small=name=>legs([68,80,92],58,34)+shape('M56 60V30q0-14 24-14t24 14v30z','url(#aBlack)')+box(60,27,40,32,'#303335',1)+text(80,47,name,11)
 // Tabbed power package.
 const tab=(name,pins=[66,80,94])=>legs(pins,64,32,4)+box(52,4,56,30,'url(#aSteel)',2)+round(80,16,6,'#26383a')+box(50,28,60,38,'url(#aBlack)',2)+text(80,51,name,12)
 // A row of copper turns between x and x+w.
 const turns=(x,y,w,h,n)=>Array.from({length:n},(_,i)=>box(x+i*w/n,y,w/n-.6,h,'url(#aCopper)',1.5)).join('')
 const art=[
  /* D101 */ legs([56,72,88,104],64,32,4)+box(44,10,72,56,'url(#aBlack)',4)+['+','~','~','−'].map((s,i)=>text(56+i*16,58,s,14)).join('')+text(80,34,'D101',12),
  /* C102 */ legs([68,92],82,14,5)+box(50,8,60,76,'url(#aCan)',5)+shape('M50 13q0-6 30-6t30 6q0 5-30 5t-30-5','url(#aSteel)')+box(94,20,9,60,'#dfe6ea',0,'opacity=".8"')+text(98.5,50,'−',13,'#1b3f70')+text(73,46,'C102',11)+text(73,60,'85°C',9),
  /* Q103 */ legs([70,90],64,30,4)+shape('M14 50Q18 40 30 37L64 18Q80 10 96 18L130 37Q142 40 146 50Q142 60 130 63L96 82Q80 90 64 82L30 63Q18 60 14 50z','url(#aSteel)','stroke="#666b6b"')+round(80,50,27,'#8f9595')+round(80,48,26,'url(#aSteel)')+round(28,50,5,'#26383a')+round(132,50,5,'#26383a')+text(80,52,'Q103',11,'#33393a'),
  /* R104 */ lead(4,52,152)+box(30,34,100,36,'url(#aSand)',2)+text(80,50,'5W 2Ω J',13,'#3a3630')+text(80,63,'R104',9,'#6a6355'),
  /* U201 */ chip('U201',7),
  /* C202 */ legs([62,98],62,34)+box(44,18,72,48,'url(#aDrop)',15)+text(80,41,'C202',12,'#4a1b05')+text(80,54,'100V',9,'#4a1b05'),
  /* C203 */ legs([64,96],62,34)+box(48,20,64,46,'url(#aGreen)',9)+text(80,42,'C203',12)+text(80,55,'100V',9),
  /* U204 */ tab('U204',[60,70,80,90,100]),
  /* U301 */ chip('U301',9),
  /* L302 */ legs([58,72,88,102],76,20)+box(50,14,60,64,'url(#aSteel)',3)+round(80,34,12,'#777c7c')+round(80,34,10,'#3d3a38')+box(72,32.5,16,3,'#15110f')+text(80,65,'L302',11,'#33393a'),
  /* Q303 */ small('Q303'),
  /* U304 */ chip('U304',7),
  /* Q401 */ small('Q401'),
  /* L402 */ legs([32,80,128],62,32)+box(16,28,128,36,'url(#aSand)',3)+box(22,33,116,11,'#d5b64d',1)+text(80,42,'DELAY LINE',8,'#3a3010')+text(80,58,'L402',11,'#3a3630'),
  /* D403 */ lead(6,50,148)+box(58,40,44,20,'url(#aGlass)',9)+box(74,48,14,4,'#5d4b42')+box(88,40,6,20,'#17120f'),
  /* U404 */ chip('U404',7),
  ...['Q501','Q502','Q503'].map(name=>tab(name)),
  /* R504 */ resistor(['yellow','violet','brown','gold']),
  /* L601 */ [15,12,9].map((w,i)=>'<ellipse cx="80" cy="44" rx="62" ry="32" fill="none" stroke="'+['#101112','#2d3032','#474b4d'][i]+'" stroke-width="'+w+'" '+(i===2?'stroke-dasharray="7 4"':'')+'/>').join('')+shape('M72 78Q70 90 58 95M88 78Q90 90 102 95','none','stroke="#d8d3c2" stroke-width="3"')+text(80,48,'L601',12,'#d9e9c0'),
  /* C602 */ lead(4,50,152)+box(32,32,96,36,'url(#aAxial)',5)+box(40,32,3,36,'#12294b')+text(84,49,'C602',12)+text(84,62,'+ 85°C',9),
  /* L603 */ legs([54,106],72,24)+box(26,40,108,16,'#3b3a39',3)+turns(46,26,68,44,11)+box(34,24,10,48,'#d9cfb4',2)+box(116,24,10,48,'#d9cfb4',2),
  /* R604 */ resistor(['gray','red','red','gold'],34),
  /* D605 */ lead(4,50,152)+box(50,36,60,28,'url(#aBlack)',3)+box(96,36,8,28,'#d8dad8')+text(73,54,'D605',10)
 ]
 const frame=document.createElement('div');frame.id='partArt'
 $('fit').prepend(frame)
 // Old parts carry some shop dust. The one just fitted is clean.
 const fresh=new Set()
 let shown=-1,timer=0
 function draw(){
  shown=selected
  frame.innerHTML='<svg viewBox="0 0 160 100" role="img" aria-label="'+parts[selected][0]+', '+parts[selected][1]+'" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold">'+defs+art[selected]+'</svg>'
  frame.classList.toggle('fresh',fresh.has(selected))
 }
 const settle=()=>{clearTimeout(timer);frame.classList.remove('out','in')}
 const drawPicked=board
 board=()=>{drawPicked();if(shown!==selected){settle();draw()}}
 window.addEventListener('part-fitted',()=>{
  const part=selected
  fresh.add(part);settle();frame.classList.add('out')
  timer=setTimeout(()=>{frame.classList.remove('out');draw();if(shown===part)frame.classList.add('in')},330)
 })
 window.addEventListener('ticket-opened',()=>{fresh.clear();settle();draw()})
 draw()
}
