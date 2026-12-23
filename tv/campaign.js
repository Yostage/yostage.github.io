// The game in playing order: the shop, the projection lab, then back to
// the RCA lab where some of the ideas began. Anything else is a bonus.
// Each lab's page in playing order. Its place in the list is its number.
const labOrder={2:[0,3,1,2],3:[4,6,7,5]}
const stopOf=page=>(page<4?'lab-':'dlp-')+ticketId(labOrder[page<4?2:3].indexOf(page)+1)
const campaign=(()=>{
 const chapters=[
  {level:1,year:1980,stops:storyTickets.map(id=>'ticket-'+ticketId(id))},
  {level:3,year:2004,stops:['dlp-001','dlp-002','dlp-003']},
  {level:2,year:1985,stops:['lab-001','lab-002','lab-003','lab-004']}
 ]
 const stops=chapters.flatMap(chapter=>chapter.stops)
 const key='yost-progress'
 let done=new Set()
 try{done=new Set(JSON.parse(localStorage.getItem(key))||[])}catch{}
 // A chapter stays secret until the player arrives there.
 const seenKey='yost-chapters'
 let seen=new Set()
 try{seen=new Set(JSON.parse(localStorage.getItem(seenKey))||[])}catch{}
 const here=()=>location.hash.slice(1)
 const chapterOf=stop=>chapters.find(chapter=>chapter.stops.includes(stop))
 const resume=()=>stops.find(stop=>!done.has(stop))||stops[0]
 // The RCA dog appears when the last set in the shop comes back to life.
 const lastSet='ticket-'+ticketId(storyTickets.at(-1))
 const nipper=[...$('feed').options].find(option=>option.text.startsWith('His Master'))
 const nipperName=nipper.text
 function refresh(){
  const stop=here(),story=stops.includes(stop)
  nipper.hidden=stop!==lastSet&&!done.has(lastSet)
  nipper.text=done.has(lastSet)?nipperName:'Sign-off'
  const level=stop.startsWith('lab-')?2:stop.startsWith('dlp-')?3:1
  if(!seen.has(level)){
   seen.add(level)
   try{localStorage.setItem(seenKey,JSON.stringify([...seen]))}catch{}
  }
  const known=chapters.filter(chapter=>seen.has(chapter.level)||chapter.stops.some(id=>done.has(id)))
  $('eras').hidden=known.length<2
  // Skip an unsolved puzzle, or go on to the next one once it's solved.
  const onward=!done.has(stop)?'Skip →':stop===stops.at(-1)?'Finish →':chapterOf(stop)?.stops.at(-1)===stop?'Next chapter →':'Next →'
  $('next').textContent=story?onward:'Next bonus'
  if(closed&&story)$('verify').textContent=onward
  $('studio').classList.toggle('solved',done.has(stop))
  $('advance').textContent=story?onward:'Back to the story →'
  for(const button of document.querySelectorAll('#eras button')){
   const chapter=chapters.find(chapter=>chapter.level===+button.dataset.level),{stops}=chapter
   button.hidden=!known.includes(chapter)
   const count=stops.filter(id=>done.has(id)).length
   const pips=button.querySelector('.pips')
   pips.replaceChildren(...stops.map(id=>{
    const pip=document.createElement('span')
    pip.className=(done.has(id)?'done ':'')+(id===stop?'here':'')
    return pip
   }))
   button.title=count+' of '+stops.length+' finished'
  }
 }
 function finish(stop){
  done.add(stop)
  try{localStorage.setItem(key,JSON.stringify([...done]))}catch{}
  refresh()
  window.dispatchEvent(new CustomEvent('stop-finished',{detail:stop}))
 }
 const api={
  chapters,stops,here,chapterOf,resume,refresh,
  done:stop=>done.has(stop),
  // Later scenes can replace these to put something between two stops.
  travel:(from,to)=>{location.hash=to},
  finale:()=>{location.hash=stops[0]},
  next(){
   const from=here(),i=stops.indexOf(from)
   if(i===stops.length-1)api.finale()
   else api.travel(from,i<0?resume():stops[i+1])
  },
  restart(){
   done.clear();seen.clear()
   try{localStorage.removeItem(seenKey);localStorage.removeItem(key)}catch{}
   refresh()
  }
 }
 $('next').onclick=()=>stops.includes(here())?api.next():nextJob()
 $('ticket').addEventListener('change',refresh)
 window.addEventListener('ticket-closed',e=>finish('ticket-'+ticketId(e.detail)))
 window.addEventListener('lab-passed',e=>finish(stopOf(e.detail)))
 return api
})()
if(!arrivedAt){
 const stop=campaign.resume(),[kind,id]=stop.split('-')
 // Opening a ticket writes its own link. The labs read theirs when they load.
 if(kind==='ticket')newJob(+id)
 else history.replaceState(null,'','#'+stop)
}
