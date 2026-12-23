// The pictures on the shop's menu, from firstFeed on.
const archive=(()=>{
 // Name, picture file, then a description and credit for the sources page.
 const tape='Local TV capture'
 const entries=[
  ['Bob Gregory · WTHR',captures[1201761]],
  ['Taxi promo · WXIN',captures[1866123]],
  ['Indy race · Trackside',captures[392183]],
  ['A.M. Indiana · WTHR',captures[468683]],
  ['Weather radar',captures[541656]],
  ['I-70 construction · Local news',captures[419200]],
  ['Weather report',captures[62023],'David Letterman presenting the weather'],
  ['Cowboy Bob’s Corral',captures[646185]],
  ['Sesame Street',captures[1183520],'Sesame Street episode 2410, 1988'],
  ['IU champions','pictures/iu-champions.jpg','Kent Benson after Indiana’s championship win. The original wire photo is black and white.','UPI · March 30, 1976 · Listed as public domain in the US by Wikimedia Commons','https://commons.wikimedia.org/wiki/File:Kent_Benson_1976.jpg'],
  ['His Master’s Voice','pictures/his-masters-voice.jpg','Nipper listens to the gramophone in His Master’s Voice. The image became associated with RCA in 1929.','Francis Barraud · 1898, revised 1899 · Public domain painting','https://commons.wikimedia.org/wiki/File:His_Master%27s_Voice.jpg']
 ]
 const select=$('feed'),group=document.createElement('optgroup'),firstFeed=select.options.length
 group.label='On the air'
 group.append(...entries.map(([name])=>new Option(name,name)))
 select.append(group)
 const file=f=>entries[f-firstFeed][1]
 const photos=[]
 function draw(f){
  const i=f-firstFeed
  if(i<0)return false
  const image=photos[i]??(photos[i]=new Image())
  if(!image.src){
   image.onload=()=>{if(select.selectedIndex===f)refresh()}
   image.onerror=()=>say('The picture could not load. Try another channel.')
   image.src=file(f)
  }
  if(!image.naturalWidth){
   c.fillStyle='#151c20';c.fillRect(0,0,640,480)
   return true
  }
  const w=image.naturalWidth,h=image.naturalHeight
  const scale=Math.max(640/w,480/h)
  c.drawImage(image,(640-w*scale)/2,(480-h*scale)/2,w*scale,h*scale)
  if(entries[i][0]==='IU champions'){
   c.save()
   c.textAlign='left';c.shadowColor='#080e19';c.shadowOffsetY=3;c.shadowOffsetX=3
   c.fillStyle='#ffcf55';c.font='bold italic 31px Arial'
   c.fillText('INDIANA',64,376)
   c.fillStyle='#fff';c.font='bold 24px Arial'
   c.fillText('1976 NCAA champions',64,405)
   c.restore()
  }
  return true
 }
 $('filmInfo').onclick=()=>{
  const selected=select.selectedIndex-firstFeed
  const rows=entries.map(([name,,desc,credit,url],i)=>{
   if(select.options[i+firstFeed].hidden)return ''
   return '<p><strong>'+(selected===i?'▶ ':'')+name+'</strong> · '+(desc?desc+(url?'<br>':' · '):'')+(credit??tape)+(url?' · <a target="_blank" rel="noopener" href="'+url+'">Original record ↗</a>':'')+'</p>'
  })
  page('<h2>Picture sources</h2><p>The Indianapolis broadcasts are real TV captures. Sources for the first batch include <a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=Y_HBtrfV5f4">video 1</a> and <a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=XNPq9pStJ-o">video 2</a>.</p><hr>'+rows.filter(Boolean).join('<hr>'))
 }
 return {draw,file,firstFeed}
})()
