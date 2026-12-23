// Sources from firstFeed on. Original catalog records and credits follow the feed.
const archive=(()=>{
 const names=["Press_Conference,_1982_(Indianapolis,_Ind.)_-_DPLA_-_4f12f7badc30c1bae9507a9dcd2fca35.jpg","Kent_Benson_1976.jpg","Great_Blizzard_1978-01-26_weather_map.png","Commercial_Buildings,_1016-1030_Virginia_Avenue,_1981_(Indianapolis,_Ind.)_-_DPLA_-_e507ab2e464043383ba850c903caf2f3.jpg"]
 const cc='Indiana Landmarks · IU Indianapolis University Library, via Indiana Memory and DPLA · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>'
 const entries=[
 ['Eastside','EASTSIDE','Housing rehabilitation','Indianapolis press conference, 1982. Tim Turner is at the microphone. Mayor William Hudnut stands at right.',cc],
 ['IU champions','INDIANA','1976 NCAA champions','Kent Benson after Indiana’s championship win. The original wire photo is black and white.','UPI · March 30, 1976 · Listed as public domain in the US by Wikimedia Commons'],
 ['Blizzard','THE BLIZZARD','January 26, 1978','Surface weather analysis of the Great Blizzard of 1978. The map itself is a historical scan.','NOAA Central Library · Public domain'],
 ['Fountain Square','FOUNTAIN SQUARE','Virginia Avenue','1016–1030 Virginia Avenue, Indianapolis, looking southeast in 1981.',cc],
 ['Columbia lands','COLUMBIA','Edwards Air Force Base','Space shuttle Columbia just before touchdown, April 14, 1981.','NASA · S81-30744','https://images.nasa.gov/details/S81-30744'],
 ['Launch TV','STS-1','Kennedy Space Center','Television view of Columbia’s main engines igniting, April 12, 1981. The original capture already has scanlines and bright highlights.','NASA · S84-36146','https://images.nasa.gov/details/s84-36146'],
 ['His Master’s Voice','','','Nipper listens to the gramophone in His Master’s Voice. The image became associated with RCA in 1929.','Francis Barraud · 1898, revised 1899 · Public domain painting','https://commons.wikimedia.org/wiki/File:His_Master%27s_Voice.jpg']
 ]
 const firstFeed=$('feed').options.length
 const firstTape=entries.length
 const tapes=[
  [1201761,'Bob Gregory · WTHR'],
  [1866123,'Taxi promo · WXIN'],
  [392183,'Indy race · Trackside'],
  [468683,'A.M. Indiana · WTHR'],
  [541656,'Weather radar'],
  [419200,'I-70 construction · Local news'],
  [62023,'Weather report','David Letterman presenting the weather'],
  [646185,'Cowboy Bob’s Corral'],
  [1183520,'Sesame Street','Sesame Street episode 2410, 1988']
 ]
 for(const [,name,note=name] of tapes)entries.push([name,'','',note,'Local TV capture'])
 const select=$('feed'),group=document.createElement('optgroup')
 group.label='Archive · Pictures & TV'
 const tapeGroup=document.createElement('optgroup')
 tapeGroup.label='Indianapolis broadcasts'
 entries.forEach(([name],i)=>(i<firstTape?group:tapeGroup).append(new Option(name,name)))
 select.append(group,tapeGroup)
 const file=f=>f<firstFeed+firstTape?archiveImages[f-firstFeed]:captures[tapes[f-firstFeed-firstTape][0]]
 const photos=[]
 let titles=true
 function draw(f){
  const i=f-firstFeed
  if(i<0)return false
  const image=photos[i]??(photos[i]=new Image())
  if(!image.src){
   image.onload=()=>{if(select.selectedIndex===f)refresh()}
   image.onerror=()=>say('The archive image could not load. Select another source.')
   image.src=file(f)
  }
  if(!image.naturalWidth){
   c.fillStyle='#151c20';c.fillRect(0,0,640,480)
   return true
  }
  const w=image.naturalWidth,h=image.naturalHeight
  const scale=Math.max(640/w,480/h)
  c.drawImage(image,(640-w*scale)/2,(480-h*scale)/2,w*scale,h*scale)
  if(titles&&i<6){
   c.save()
   c.textAlign='left';c.shadowColor='#080e19';c.shadowOffsetY=3;c.shadowOffsetX=3
   c.fillStyle='#ffcf55';c.font='bold italic 31px Arial'
   c.fillText(entries[i][1],64,376)
   c.fillStyle='#fff';c.font='bold 24px Arial'
   c.fillText(entries[i][2],64,405)
   c.restore()
  }
  return true
 }
 $('filmInfo').onclick=()=>{
  const selected=select.selectedIndex-firstFeed
  const rows=entries.map(([name,,,desc,credit,url],i)=>{
   if(select.options[i+firstFeed].hidden)return ''
   if(i>=firstTape)return '<p><strong>'+(selected===i?'▶ ':'')+name+'</strong> · '+(desc===name?'':desc+' · ')+'Local TV capture</p>'
   const link=url||'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(names[i])
   return '<p><strong>'+(selected===i?'▶ ':'')+name+'</strong> · '+desc+'<br>'+credit+' · <a target="_blank" rel="noopener" href="'+link+'">Original record ↗</a></p>'
  })
  page('<h2>Broadcast sources</h2><p>The Indianapolis broadcasts are real TV captures. Sources for the first batch include <a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=Y_HBtrfV5f4">video 1</a> and <a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=XNPq9pStJ-o">video 2</a>. The archive combines period photographs, a weather chart and a NASA television capture.</p><hr>'+rows.filter(Boolean).join('<hr>')+'<hr><button id=titling></button>')
  const toggle=$('titling'),label=()=>toggle.textContent=titles?'Hide picture titles':'Show picture titles'
  toggle.onclick=()=>{titles=!titles;label();refresh()};label()
 }
 return {draw,file,firstFeed}
})()
