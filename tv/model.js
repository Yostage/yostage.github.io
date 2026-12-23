const $=id=>document.getElementById(id)
// Designator, stage, quiescent V, peak-to-peak V, frequency Hz, waveform,
// isolated resistance in ohms, what had failed, complaint, upstream test point.
const H=15734,F=59.94,C=3579545
const parts=[
 ['D101','Bridge',18,2,120,'ramp',Infinity,'had an open diode','There’s a dark band moving up the screen. The picture gets a little bigger and smaller as it goes.',-1],
 ['C102','Reservoir',17,.6,120,'ramp',Infinity,'had lost its capacitance','I keep seeing dark bands move up the screen. The edges of the picture move in and out, too.',0],
 ['Q103','Regulator',12,.04,120,'sine',4800,'wasn’t putting out enough voltage','The picture doesn’t fill the screen anymore. It looks dimmer, too.',1],
 ['R104','Feed',11.8,.04,120,'sine',2,'had gone high in resistance','There’s a black border around the picture now, and everything looks a little dark.',2],
 ['U201','Sync sep.',1,4,H,'pulse',8000,'had stopped passing horizontal sync','All I see are diagonal stripes moving down the screen, and the color cuts in and out. I can’t tell what’s on anymore.',-1],
 ['C202','H timing',3,3,H,'ramp',Infinity,'had drifted off frequency','The top of the picture bends sideways and keeps shifting. The bottom looks fine.',4],
 ['C203','V timing',3,3,F,'ramp',Infinity,'had lost its capacitance','The picture keeps rolling down the screen. I can see the bottom coming back in at the top.',4],
 ['U204','V output',6,10,F,'ramp',650,'had an open output','All I can see is a thin white line across the middle of the screen.',6],
 ['U301','Comb filter',3,2,C,'sine',9000,'was leaking brightness into the color','I noticed it on the news. The fine weave on the anchor’s jacket keeps shimmering in different colors.',-1],
 ['L302','Bandpass',3,1.6,C,'sine',8,'had drifted off frequency','The colors look faded and bleed past the edges. I notice it most on the Taxi commercial.',8],
 ['Q303','Burst amp',4,2,C,'sine',3200,'had lost its gain','I’ve tried every channel and they’re all coming in black and white.',9],
 ['U304','Color gate',5,3,C,'sine',8200,'was stuck shut','The picture looks clear, but there’s no color on any channel.',10],
 ['Q401','Video amp',5,4,H,'stairs',2200,'had lost its gain','The picture is so dark I can barely make out faces, but the colors look too strong.',-1],
 ['L402','Y delay',5,4,H,'stairs',12,'had the wrong delay','The colors don’t line up with the outlines. I see it around the big gold 13.',12],
 ['D403','Inhibit',1,4,H,'pulse',Infinity,'was leaking backward','There’s a black stripe down the middle of the screen. It stays there when I change channels.',4],
 ['U404','Key gate',1,5,H,'pulse',9000,'was sending a false key','A black strip covers part of the picture from top to bottom, right in the middle.',14],
 ['Q501','Red drive',6,6,H,'stairs',2400,'had gone weak','People’s faces look blue-green. Even a plain white shirt looks that way.',13],
 ['Q502','Green drive',6,6,H,'stairs',2400,'had gone weak','Everything looks a little purple. It’s especially noticeable on white backgrounds.',13],
 ['Q503','Blue drive',6,6,H,'stairs',2400,'had gone weak','Anything that should be white looks yellow. I noticed it on the white jerseys during the basketball game.',13],
 ['R504','Convergence',4,2,H,'ramp',470,'had drifted out of tolerance','The lines on the weather radar have red and blue shadows around them.',5],
 ['L601','Degauss',0,0,60,'sine',16,'had an open winding','Ever since we moved the set, there’s a green patch in one corner and a purple one on the other side. They stay put when I change channels.',-1],
 ['C602','V boost',4,4,F,'ramp',Infinity,'had lost its capacitance','The top of the picture folds over. I can see part of it upside down.',7],
 ['L603','H linearity',3,4,H,'ramp',3,'had shorted turns','Cars look stretched on the left. They get squeezed as they cross the screen.',5],
 ['R604','Focus',5,0,60,'sine',8200,'had drifted out of tolerance','The lettering gets fuzzy, even on the station logo. The colors still look right.',-1],
 ['D605','V blanking',1,4,F,'pulse',Infinity,'had shorted','There are thin, slanted lines across the picture. They show up most during dark scenes.',6]
]
let faults=new Set(),thermal=-1,hot=false,power=true,freeze=false,clock=0
function circuit(){
 const bad=i=>faults.has(i)&&(i!==thermal||hot)
 const nodes=parts.map((p,i)=>{
  let [, ,dc,pp,hz,shape,ohms]=p
  return {dc,pp,hz,shape,ohms,delay:0}
 })
 const set=(i,obj)=>Object.assign(nodes[i],obj)
 if(bad(0))set(0,{pp:6,hz:60,dc:15})
 const ripple=(bad(0)?4:.6)+(bad(1)?6:0)
 set(1,{pp:ripple,hz:nodes[0].hz,dc:nodes[0].dc-1})
 const rail=bad(2)?9:12
 set(2,{dc:rail,pp:ripple/15,hz:nodes[1].hz})
 set(3,{dc:rail-(bad(3)?2.8:.2),pp:nodes[2].pp,hz:nodes[2].hz,ohms:bad(3)?28:2})
 const supply=nodes[3].dc/11.8
 if(bad(4))set(4,{pp:0,dc:0})
 if(bad(4))set(5,{hz:14900})
 // With sync present, the sweep still locks but recovers slowly after vertical retrace.
 else if(bad(5))set(5,{pull:true,delay:horizontalPull(0,clock)})
 // Less capacitance charges sooner. Sync can't hold back an early retrace.
 if(bad(6))set(6,{hz:61.1})
 set(7,{hz:nodes[6].hz,pp:bad(7)?0:10})
 // Boost and blanking follow the vertical sweep.
 set(21,{hz:nodes[7].hz,pp:bad(7)?0:nodes[21].pp})
 set(24,{hz:nodes[6].hz})
 if(bad(8))set(8,{shape:'mixed',pp:3})
 if(bad(9))set(9,{pp:.65})
 set(10,{pp:bad(10)?.1:nodes[9].pp*1.25})
 if(bad(11)||nodes[10].pp<.4)set(11,{pp:0})
 else set(11,{pp:nodes[10].pp*1.5})
 // The leak sits inside the chroma band, so it rides through every color stage.
 if(bad(8))for(const i of [9,10,11])if(nodes[i].pp)set(i,{shape:'mixed',pp:nodes[i].pp*1.5})
 if(bad(12))set(12,{pp:1})
 set(13,{pp:nodes[12].pp,delay:bad(13)?1.5e-6:0})
 if(bad(14))set(14,{shape:'double',ohms:200})
 if(bad(14)||bad(15))set(15,{shape:'double'})
 for(let i=16;i<=18;i++)set(i,{pp:nodes[13].pp*(bad(i)?(i===17?1.12:.25):1.5),delay:nodes[13].delay})
 if(bad(19))set(19,{dc:7,ohms:850})
 if(bad(20))set(20,{ohms:Infinity})
 if(bad(21))set(21,{shape:'fold',dc:3.1})
 if(bad(22))set(22,{shape:'bow',ohms:.8})
 if(bad(23))set(23,{dc:3.6,ohms:12400})
 if(bad(24))set(24,{pp:0,dc:0,ohms:0})
 for(let i=4;i<20;i++){nodes[i].pp*=supply;nodes[i].dc*=supply}
 return nodes
}
function horizontalPull(y,t){
 const error=(3.2+1.4*Math.sin(t*3.1)+.4*Math.sin(t*7.7))*1e-6
 const recovery=Math.max(0,1-y/300)
 return error*recovery*recovery*Math.exp(-y/110)*Math.cos(y/50)
}
// Normalized beam position over the active scan. The scope and CRT
// use the same deflection curves, including the reversal at the top.
function sweepPosition(shape,x){
 if(shape==='fold')return x+.30*Math.exp(-x/.05)
 // Without the coil, yoke resistance makes the current droop toward the right.
 if(shape==='bow')return x+.39*x*(1-x)
 return x
}
function wave(node,t){
 const {shape,hz,delay}=node
 const x=((t-delay)*hz%1+1)%1
 switch(shape){
 case 'fold':return sweepPosition(shape,x)-.515
 case 'bow':return sweepPosition(shape,x)-.565
 case 'ramp':return x-.5
 case 'stairs':return Math.floor(x*8)/7-.5
 case 'pulse':return x<.1?.9:-.1
 case 'double':return x<.1||x>.45&&x<.55?.8:-.2
 // Fine picture detail lands beside the carrier and beats against it.
 case 'mixed':return Math.sin(2*Math.PI*x)*.33+.17*Math.sin(2*Math.PI*.74*C*t)
 default:return Math.sin(2*Math.PI*x)*.5
 }
}
