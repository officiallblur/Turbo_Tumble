import * as T from 'three'
import {group,ball,bar,cyl,mesh,hoop,box,bake,flat,mat,shadow,glow,brass,navy,blue,enamel,soft,paint} from './art.js'
import {TAU,clamp} from './track.js'
const ivory=0xfff8da,black=0x18131e,metal=0x9bb3da,steel=0x4e637e,chrome=0xdbebff,skin=0xe7c288
export const drivers=['N. Brio','Baby T','Geary','Tiny Tiger','Spyro','Coco Bandicoot','Small Norm','Ripper Roo']
const bodies=[0x164be3,0x15a6e0,0xff8128,0xdf2033,0x963af3,0xf32975,0xe7f0ff,0xff4824]
const suits=[0x00bc36,0x139fe5,0x334562,0xc04517,0x7731c8,0x345ae4,0x1b4eb4,0x086de5]
const skins=[skin,0x36bbfc,metal,0xe06821,0x8544ca,0xffa832,0xffddd6,0x1388ee]
const paintGloss=mat(0xffffff,{vertexColors:true,shininess:72,specular:0x485276,side:T.DoubleSide})
const tire=mat(0xffffff,{vertexColors:true,shininess:18,specular:0x25293b})
const wheelSets=new Map()
function wheel(color){
 if(wheelSets.has(color))return wheelSets.get(color).clone()
 const g=new T.Group()
 const turn=m=>{m.rotation.z=Math.PI/2;return m}
 turn(cyl(g,0x0f111b,0,0,0,.458,.458,.48,32))
 for(let i=0;i<3;i++){
  turn(cyl(g,0x252533,-.155+i*.155,0,0,.469,.469,.124,32))
 }
 for(let j=0;j<28;j++)for(let d of [-1,1]){
  let h=group(g);h.rotation.x=j*TAU/28
  box(h,0x202231,d*.128,.456,0,.233,.044,.074).rotation.y=d*.35
 }
 for(let d of [-1,1]){
  turn(cyl(g,0x2b3042,d*.239,0,0,.322,.322,.036,24))
  turn(cyl(g,0x12162b,d*.26,0,0,.241,.241,.023,24))
  hoop(g,metal,d*.271,0,0,.289,.029,28).rotation.y=Math.PI/2
  for(let i=0;i<5;i++){
   const a=i*TAU/5
   box(g,color,d*.27,.175*Math.cos(a),.175*Math.sin(a),.048,.21,.078).rotation.x=a+.13
  }
  turn(cyl(g,chrome,d*.287,0,0,.096,.096,.037,8))
 }
 bake(g,tire)
 wheelSets.set(color,g);return g.clone()
}
function face(g,id){
 const c=skins[id]
 if(id===0){
  // Sculpt the tall forehead as a continuous surface of revolution.
  let profile=[[0,-.47],[.21,-.44],[.31,-.33],[.373,-.125],[.37,.14],[.355,.53],[.333,.72],[.31,.8],[.26,.87],[.18,.902],[.084,.921],[0,.926]]
  const head=mesh(g,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),32),skin)
  head.scale.z=1.06;head.rotation.x=.095
  ball(g,skin,0,-.285,-.235,.3,.239,.248,22)
  ball(g,0x70251b,0,-.26,-.424,.212,.094,.074)
  ball(g,ivory,0,-.232,-.465,.193,.047,.041)
  for(let d of [-1,1]){
   ball(g,skin,d*.366,-.135,.045,.112,.14,.093)
   ball(g,0xb36e54,d*.388,-.131,-.011,.06,.094,.064)
   bar(g,steel,[d*.307,.29,0],[d*.496,.29,0],.078)
   bar(g,0x405882,[d*.425,.29,0],[d*.527,.29,0],.137,.132,6)
   box(g,0x17213e,d*.531,.29,0,.014,.164,.035).rotation.x=-.41
   ball(g,ivory,d*.155,.005,-.335,.14,.164,.138,18)
   ball(g,black,d*.14,-.01,-.46,.06,.077,.056)
   ball(g,ivory,d*.117,.027,-.509,.022)
   ball(g,0x321a15,d*.174,.177,-.315,.258,.086,.109).rotation.z=d*.31
  }
  ball(g,0xcb8157,0,-.102,-.466,.093,.21,.121).rotation.x=.58
  return
 }
 ball(g,c,0,.02,0,.56,.559,.489,20)
 ball(g,id===2?0x424954:ivory,0,-.165,-.355,.485,.288,.358,18)
 for(let d of [-1,1]){
  ball(g,ivory,d*.235,.139,-.357,.179,.22,.188,16)
  ball(g,black,d*.215,.14,-.508,.09,.117,.074)
  ball(g,ivory,d*.232,.193,-.567,.033)
  if(id===1){
   ball(g,0x9bdaff,d*.289,-.027,-.501,.26,.155,.269)
   ball(g,navy,d*.22,.028,-.737,.045,.038,.04)
   for(let i=0;i<6;i++)ball(g,blue,d*.43,.195-i*.08,.235,.11,.062,.105,8)
  }else if(id===4){
   bar(g,brass,[.32*d,.32,.05],[d*.52,.98,.37],.208,.02)
   bar(g,c,[d*.4,.11,.01],[d*.83,.48,.1],.214,.008)
  }else if(id===3||id===7){
   ball(g,c,d*.36,.42,0,.173,id===3?.21:.53,.15).rotation.z=-d*.37
   ball(g,black,0,-.033,-.681,.147,.104,.123)
   box(g,black,d*.259,.358,-.458,.498,.094,.124,.035).rotation.z=d*.31
   cyl(g,ivory,d*.259,-.29,-.651,.071,0.01,.22,8)
  }else if(id===2){
   ball(g,brass,d*.483,.06,0,.159,.23,.17)
   box(g,brass,0,.507,0,.54,.178,.65,.08)
  }else if(id===5){
   ball(g,0xffc928,d*.406,.414,.06,.27,.3,.231)
   ball(g,brass,.18,.3,.54,.273,.393,.51)
   ball(g,0xff326a,.094,.633,.329,.255,.193,.199)
  }else if(id===6){
   ball(g,blue,0,.37,0,.609,.272,.525)
   ball(g,skins[id],d*.541,.059,0,.14,.193,.102)
  }
 }
 for(let i=0;i<4;i++)if(id===1||id===4||id===7){
  let a=i*.53
  bar(g,id===4?brass:0x124498,[0,.42*Math.cos(a),.416*Math.sin(a)],[0,.718*Math.cos(a),.785*Math.sin(a)],.147,.007,6)
 }
}
export function makeKart(id){
 const g=new T.Group(),frame=group(g),body=group(frame),wheels=[]
 const color=bodies[id],trim=id===0?brass:id===1?0xff3bf7:ivory
 for(let d of [-1,1]){
  for(let j of [-1,1]){
   let joint=group(g,d*(j>0?1.04:.917),j>0?.483:.413,j*.912),m=wheel(trim)
   joint.add(m);m.scale.setScalar(j===1?1:.855)
   wheels.push({joint,m,front:j<0})
   bar(body,steel,[0,.4,j*.912],[d*1.06,.4,j*.912],.083)
  }
  bar(body,trim,[d*.469,.31,1.378],[d*.731,.771,1.068],.055)
  bar(body,trim,[d*.722,.343,1.239],[d*.722,.362,-1.163],.056)
  bar(body,chrome,[d*.817,.42,.51],[d*.817,.42,-.53],.049)
  box(body,color,d*.663,.52,-.08,.321,.432,1.217,.109)
  box(body,trim,d*.668,.655,-.116,.346,.058,1.237,.027)
  box(body,color,d*.513,.511,-1.108,.372,.408,.837,.146)
  box(body,trim,d*.607,.534,-1.389,.102,.439,.234,.049)
  // Stacked chrome exhaust collars, with a recessed bore.
  const pipe=group(body,.526*d,.76,1.213)
  pipe.rotation.x=-.39;pipe.rotation.y=.172*d
  const ring=(c,z,r,h)=>{cyl(pipe,c,0,0,z,r,r,h,24).rotation.x=Math.PI*.5}
  ring(steel,-.19,.147,.58);ring(0x283953,.069,.189,.464)
  ring(metal,.127,.199,.319);ring(chrome,.294,.218,.089)
  ring(steel,.345,.192,.017);ring(0x10101d,.357,.161,.019)
  hoop(pipe,0x465068,0,0,.373,.143,.014)
  for(let j=0;j<3;j++)ring(0x465378,.017+j*.047,.202,.018)
  bar(body,black,[d*.43,.457,.74],[d*.575,.923,.885],.077)
 }
 box(body,0x262d43,0,.353,0,1.43,.209,2.58,.098)
 box(body,color,0,.574,.934,1.31,.588,.953,.199)
 box(body,color,0,.575,-.822,1.155,.537,1.45,.206)
 box(body,color,0,.851,-.849,.722,.449,1.15,.192).rotation.x=-.25
 box(body,black,0,.854,.221,.932,.542,.614,.143).rotation.x=.23
 box(body,navy,0,.807,1.011,.674,.223,.712,.095)
 box(body,trim,0,.812,1.379,.661,.096,.103,.047)
 box(body,0x142039,0,.443,1.394,.58,.278,.119,.048)
 for(let d of [-1,1]){
  hoop(body,metal,.136*d,.433,1.472,.097,.029)
  ball(body,0x0c1124,.136*d,.433,1.46,.087,.087,.026)
  hoop(body,brass,d*.488,.556,-1.515,.122,.036)
  ball(body,ivory,d*.488,.55,-1.54,.103,.102,.05)
 }
 hoop(body,0x232335,0,1.131,-.663,.301,.052).rotation.x=.41
 bar(body,steel,[0,.62,-.83],[0,1.124,-.675],.065)
 bake(body,paintGloss)
 const pilot=group(frame,0,.804,.115)
 const jacket=group(pilot)
 const suit=suits[id]
 ball(jacket,suit,0,.314,0,.394,.487,.33,18)
 ball(jacket,black,0,.162,.245,.365,.203,.127)
 cyl(jacket,suit,0,.631,.082,.416,.225,.328,12)
 cyl(jacket,id===0?0x083726:navy,0,.803,.076,.416,.373,.055,12)
 cyl(jacket,skins[id],0,.886,.045,.131,.146,.32,12)
 for(let d of [-1,1]){
  bar(jacket,suit,[d*.314,.546,0],[d*.493,.286,-.235],.147,.129)
  bar(jacket,suit,[d*.493,.286,-.235],[d*.33,.377,-.667],.13,.108)
  ball(jacket,skins[id],d*.325,.369,-.71,.14,.145,.164)
  bar(jacket,suit,[d*.211,.625,.187],[d*.456,.812,.326],.19,.034)
 }
 bake(jacket,enamel)
 let head=group(pilot,0,id===0?1.295:1.141,.009)
 face(head,id);bake(head,enamel)
 const flames=[]
 for(let d of [-1,1]){
  const f=group(frame,d*.593,.898,1.59)
  const fire=ball(f,flat(0xffa529),0,.04,.24,.176,.176,.422)
  let core=glow(f,0xff7613,0,.05,.33,1.7,1.7,1)
  let center=glow(f,0xffe855,0,.075,.575,.52,.52,1,soft)
  flames.push({f,fire,core,center})
 }
 const bubble=ball(g,mat(0x40eaff,{transparent:true,opacity:.24,depthWrite:false,specular:0xffffff}),0,1.13,0,1.96,1.98,2.21,26)
 const blob=shadow(g,0,.064,.15,4.18,4.85,.95)
 const shadows=[]
 for(let d of [-1,1])for(let k of [-1,1])shadows.push(shadow(g,d,.051,.932*k,1.19,1.36,.95))
 function animate(r,t,v){
  let {steer,boost,hop,spin,drift,shield}=r
  let engine=Math.sin(t*46+id)*.012
  frame.position.y=engine+Math.cos(t*9+id)*.012
  frame.rotation.z=-steer*.071
  frame.rotation.x=(boost>0?.057:0)+Math.min(.2,hop*.14)
  head.rotation.x=.033+engine*2.5+.024*Math.sin(t*4+id)
  head.rotation.y=-steer*.48+(id===0?.087:.166)*Math.sin(t*2.1+id)
  pilot.rotation.z=.115*steer+.038*Math.sin(t*3+id)
  pilot.rotation.x=.074*Math.sin(t*2)-.041*v
  for(const w of wheels){
   w.m.rotation.x=-r.s*2.28
   if(w.front)w.joint.rotation.y=-steer*.41+drift*.36
  }
  blob.position.y=.067-hop;blob.material.opacity=.96/(1+hop*.72)
  for(let m of shadows)m.visible=hop<.123
  bubble.visible=shield>0
  for(let j=0;j<2;j++){
   const {f,fire,core,center}=flames[j]
   f.visible=boost>0&&!spin
   if(f.visible){
    let hot=boost>1.45
    f.scale.setScalar(1.17+.165*Math.sin(t*45+id+j)+.156*Math.cos(t*34))
    fire.material.color.setHex(hot?0xabe7ff:0xff9920)
    core.material.color.setHex(hot?0x368cff:0xff5012)
    center.material.color.setHex(hot?0x99eaff:0xffbf22)
   }
  }
 }
 return {g,animate}
}
