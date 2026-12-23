// The lit channel window on the set. The bench and the scenes share it.
const segments=[
 [0,1,2,3,4,5],[1,2],[0,1,6,4,3],[0,1,6,2,3],[5,6,1,2],[0,5,6,2,3],[0,5,4,3,2,6],[0,1,2],[0,1,2,3,4,5,6],[0,1,2,3,5,6]
]
function channelWindow(g,x,y,w,h,number,on){
 g.save()
 g.fillStyle='#050a07';g.beginPath();g.roundRect(x,y,w,h,h*.1);g.fill()
 g.strokeStyle='#57524a';g.lineWidth=h*.04;g.stroke()
 const tall=h*.62,wide=tall*.52,bar=tall*.13,top=y+(h-tall)/2,gap=wide*.42
 const left=x+(w-2*wide-gap)/2
 // Each segment is [x, y, width, height] within one digit.
 const shapes=[[bar,0,wide-2*bar,bar],[wide-bar,bar*.8,bar,tall/2-bar*1.2],[wide-bar,tall/2+bar*.4,bar,tall/2-bar*1.2],[bar,tall-bar,wide-2*bar,bar],[0,tall/2+bar*.4,bar,tall/2-bar*1.2],[0,bar*.8,bar,tall/2-bar*1.2],[bar,tall/2-bar/2,wide-2*bar,bar]]
 // Digits lean slightly, as they did on real displays.
 g.transform(1,0,-.09,1,.09*(y+h/2),0)
 String(number).padStart(2,' ').split('').forEach((digit,place)=>shapes.forEach((shape,i)=>{
  const lit=on&&digit!==' '&&segments[digit].includes(i)
  g.fillStyle=lit?'#4dff7c':'#0c2113'
  g.shadowBlur=lit?h*.13:0;g.shadowColor='#1fe05a'
  g.fillRect(left+place*(wide+gap)+shape[0],top+shape[1],shape[2],shape[3])
 }))
 g.restore()
}
// Test patterns all live on 3. The rest use real Indianapolis channel numbers.
const channels={1:3,2:3,3:3,4:3,5:20,6:4,8:20,9:20,10:20,13:59,14:6,17:8,19:4,20:20}
const channelOf=feed=>channels[feed]??13
// The picture chosen in a lab, by its fixed number. See studio.js.
const labFeed=()=>+$('labfeed').value
const dialStops=[3,4,6,8,13,20,59]
// The picture each channel was left on. Start with real television, not stills.
const lastSeen={3:1,4:19,6:14,8:17,13:15,20:20,59:13}
let turned=0
function showChannel(){
 const feed=$('feed').selectedIndex,channel=channelOf(feed),box=$('channel')
 lastSeen[channel]=feed
 const g=box.getContext('2d')
 g.clearRect(0,0,box.width,box.height)
 channelWindow(g,5,5,box.width-10,box.height-10,channel,power)
 // Take the short way round past the ends.
 const stops=dialStops.length,half=(stops-1)/2
 turned+=((dialStops.indexOf(channel)-turned+half)%stops+stops)%stops-half
 $('tuner').style.transform='rotate('+turned*360/stops+'deg)'
 $('tuner').setAttribute('aria-valuenow',channel)
}
function tune(step){
 const select=$('feed'),stops=dialStops.length
 const channel=dialStops[(dialStops.indexOf(channelOf(select.selectedIndex))+step+stops)%stops]
 select.selectedIndex=lastSeen[channel]
 select.dispatchEvent(new Event('change'))
}
$('tuner').onclick=e=>{
 // The dial itself is rotated, so measure from its center on screen.
 const box=$('tuner').getBoundingClientRect()
 tune(e.clientX<box.left+box.width/2?-1:1)
}
$('tuner').onkeydown=e=>{
 const step={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1}[e.key]
 if(step){e.preventDefault();tune(step)}
}
