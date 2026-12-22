import * as T from 'three'
import {path,curveAhead,width,zone,L,at,wrap,market,temple,exit,city,clamp,smooth,mix,rand,pick,TAU,pads,turns} from './track.js'
import {mesh,mat,flat,light,soft,shadow,group,box,ball,bar,cyl,plane,glow,paint,gradient,grain,bake,shape,lemon,brass,navy,blue,padTex,tiles,trim,sign,check} from './art.js'
import {sky,stall,gate,palace,column,fire,pyramid,palm,house,tower,sphinx,pennants,stadium,updateDecor} from './scenery.js'

const V=T.Vector3
const marking=flat(0xffffff,{map:check}), chevron=flat(0xffffff,{map:sign,side:T.DoubleSide})
const surface=flat(0xffffff,{map:padTex})
const mural=paint(1024,512,(c,w,h)=>{
 c.fillStyle=gradient(c,0,0,0,h,'#804027','#dd9b57','#ac6235');c.fillRect(0,0,w,h)
 c.lineWidth=5
 for(let i=0;i<12;i++){
  c.fillStyle='#99522c';c.fillRect(i*w/12,0,3,h)
  for(let y=20;y<480;y+=80){
   c.strokeStyle=pick(['#684032','#165868','#eef3a6','#853124'])
   let x=i*w/12+43
   c.beginPath()
   switch(pick([1,2,3,4])){
    case 1:c.arc(x,y+14,12,0,TAU);c.moveTo(x,y+25);c.lineTo(x,y+64);c.moveTo(x-18,y+33);c.lineTo(x+18,y+33);break
    case 2:c.ellipse(x,y+28,29,12,0,0,TAU);c.moveTo(x+7,y+28);c.arc(x,y+28,8,0,TAU);break
    case 3:for(let j=0;j<3;j++){c.moveTo(x-29,y+j*15);for(let l=1;l<6;l++)c.lineTo(x-29+l*11,y+j*15+l%2*10)}break
    case 4:c.moveTo(x-25,y+54);c.lineTo(x,y+4);c.lineTo(x+25,y+54);c.closePath();break
   }
   c.stroke()
  }
 }
 grain(c,21)
})
const waterTex=paint(512,512,(c,w,h)=>{
 c.fillStyle='#1872a4';c.fillRect(0,0,w,h)
 for(let i=0;i<900;i++){
  c.fillStyle=pick(['#389ace90','#73c6d684','#103a8538','#cffaff8a'])
  c.beginPath();c.ellipse(rand()*w,rand()*h,rand()*29,rand()*1.65,rand()*.28,0,TAU);c.fill()
 }
})
waterTex.repeat.set(28,28)
const moonHill=0x554878
const sandy=new T.Color(0xab7456)
export function createWorld(scene){
 const dome=sky(scene)
 const fog=scene.fog=new T.FogExp2(0x505199,.005)
 const hemi=new T.HemisphereLight(0xc2d7ff,0xc59389,1.45);scene.add(hemi)
 const key=new T.DirectionalLight(0xffedd3,1.86);scene.add(key);key.position.set(-42,72,50)
 const rim=new T.DirectionalLight(0x77bbff,1.53);scene.add(rim);rim.position.set(9,25,-50)
 key.castShadow=true
 scene.add(key.target)
 key.shadow.mapSize.set(1536,1536)
 Object.assign(key.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:5,far:153})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.normalBias=.028;key.shadow.bias=-.00025;key.shadow.radius=2.3
 const chunks=[]
 function local(s,d=154,offset=0){
  const g=group(scene),k=path(s)
  g.position.copy(k.loc(offset));g.rotation.y=k.yaw
  chunks.push({g,d})
  return g
 }
 const road=[0,1,2,3].map(i=>mat(0xffffff,{map:tiles(i),vertexColors:true,specular:0x07070b,side:T.DoubleSide}))
 const sides=[0x859cc3,0xd0814b,0xffb271,0xaa573e].map(c=>mat(c,{vertexColors:true,side:T.DoubleSide}))
 const borders=mat(0xffffff,{map:trim,side:T.DoubleSide,vertexColors:true})
 const tomb=mat(0xffffff,{map:mural,side:T.DoubleSide,vertexColors:true})
 // The surface is a strip of cross sections, with baked shading at the curbs.
 function strip(g,from,to,lines,material,rep=20){
  let pos=[],uv=[],colors=[],idx=[]
  const len=lines.length,count=Math.ceil((to-from)/1.65)
  for(let j=0;j<=count;j++){
   let s=mix(from,to,j/count),k=path(s)
   for(let i=0;i<len;i++){
    const [x,y,u,b]=lines[i],v=k.loc(x,y),ix=j*len+i
    pos.push(...v.toArray());uv.push(u,s/rep)
    let shade=b*(1+.023*Math.cos(s*.54))
    colors.push(shade,shade,shade)
    if(j<count&&i<len-1)idx.push(ix,ix+1,ix+len,ix+1,ix+len+1,ix+len)
   }
  }
  mesh(g,shape(pos,idx,uv,colors),material)
 }
 for(let [a,b,z] of [[0,temple,0],[temple,city,1],[city,market,2],[market,exit,3],[exit,L,0]]){
  for(let s=a;s<b;s+=55){
   const e=Math.min(b,s+55),g=group(scene)
   strip(g,s,e,[[-width,0,0,.36],[-10.35,0,.063,.79],[-7,0,.197,.97],[0,0,.5,1],[7,0,.803,.97],[10.35,0,.937,.79],[width,0,1,.36]],road[z])
   for(let d of [-1,1]){
    const w=width*d
    strip(g,s,e,[[w,-4,0,.28],[w,.75,.45,.65],[w+.19*d,.94,.55,1.1],[w+1.2*d,.94,.88,1],[w+1.2*d,-4,1,.3]],sides[z])
    if(z)strip(g,s,e,[[w-.022*d,.1,0,.55],[w-.022*d,.73,1,1]],borders,3.6)
    if(z===1||z===3){
     const r=d*(z===1?16:19)
     strip(g,s,e,[[w,-.2,0,.7],[r,-.2,.4,.6],[r,19,1,.68]],sides[z])
     if(z===3)strip(g,s,e,[[r-d*.06,6.8,0,.7],[r-d*.06,8.1,1,1]],borders,7)
     if(z===1)strip(g,s,e,[[r-d*.06,1,0,.6],[r-d*.06,7,.5,1.25],[r-d*.06,14,1,.5]],tomb,13)
     strip(g,s,e,[[r-d*.1,12,0,.88],[r-d*.1,13.6,1,.82]],borders,8)
    }else if(s>82||z===2){
     strip(g,s,e,[[w,-.7,0,.75],[w+9*d,-.65,.45,.84],[w+25*d,-1,1,1]],sides[z])
    }
   }
   if(z===1||z===3)strip(g,s,e,[[-22,16,0,.35],[22,16,1,.38]],sides[z])
  }
 }
 const ground=plane(scene,mat(0xbb8767),-200,-7,-30,1140,1120);ground.rotation.x=-Math.PI/2
 const water=plane(scene,mat(0xbce5ff,{map:waterTex,shininess:85}),-50,-3,-110,670,760);water.rotation.x=-Math.PI/2
 for(let i=0;i<58;i++){
  const a=i*TAU/58
  ball(scene,moonHill,-215+Math.sin(a)*516,-39,Math.cos(a)*480,130,62+rand()*70,159,8)
 }
 function ribbon(s,x,w,len,m,height=.045){
  let pos=[],idx=[],uv=[],count=Math.ceil(len)
  for(let j=0;j<=count;j++){
   let k=path(s-len/2+len*j/count)
   for(let d of [-1,1]){
    pos.push(...k.loc(x+w*d*.5,height).toArray());uv.push((d+1)*.5,j/count)
   }
   let ix=j*2
   if(j<count)idx.push(ix,ix+1,ix+2,ix+1,ix+3,ix+2)
  }
  mesh(scene,shape(pos,idx,uv),m)
 }
 ribbon(0,0,width*1.96,5.82,marking)
 for(let [s,x,w,len] of pads){
  ribbon(s,x,w,len,surface,.085)
  let g=local(s)
  glow(g,0x4dff00,x,.34,0,w*1.3,2.3,.41)
 }
 const main=gate(scene,true);main.scale.set(1,.82,1);main.position.copy(path(24).p)
 main.rotation.y=path(15).yaw;bake(main)
 for(let s of [at(5)+7,at(33)-13]){
  const k=gate(scene);k.position.copy(path(s).p);k.rotation.y=path(s).yaw;bake(k)
 }
 // Stadium, floodlights and pyramids are visible from the grid.
 let bg=local(0,280)
 for(let d of [-1,1]){
  for(let i=0;i<3;i++)stadium(bg,d*(27+i*4),-31-i*28,17+i*2)
  for(let i=0;i<8;i++)palm(bg,d*(22+rand()*14),-3,-30-i*11,.8+rand()*.7)
  box(bg,0x8b7e94,d*31,-3.92,-36,37,7,94);for(let i=0;i<4;i++)stall(bg,26*d,-16-i*13,d,4+rand()*2)
  for(let i=0;i<4;i++)tower(bg,d*(67+rand()*45),-7,-48-i*18,15+rand()*25)
 }
 pyramid(bg,-78,-6,-88,39);pyramid(bg,-173,-4,-287,40);pyramid(bg,111,-2,-197,68)
 pyramid(bg,6,-7,-283,51)
 sphinx(bg,56,-6,-69,2.18).rotation.y=-.68
 for(let i=0;i<16;i++){
  let x=-98+i*13
  if(Math.abs(x)>22&&x>0)house(bg,x,-124,7+rand()*8,14,true)
 }
 bake(bg)
 for(let i=0;i<20;i++){
  let s=95+i*14,g=local(s,205)
  for(let d of [-1,1]){
   if(rand()<.84&&Math.abs(curveAhead(s,17))<.028)palm(g,d*(17+rand()*9),-.76,0,.8+rand()*.8)
   if(i%4===1){cyl(g,navy,d*14,1.2,0,.58,.96,3.5);fire(g,d*14,3.8,0,1)}
   if(i===15&&d===1)pyramid(g,d*145,-8,0,47)
   if(Math.abs(curveAhead(s,17))<.018)for(let j=0;j<4;j++)box(g,pick([0x8a83a0,0xb0a59e,0xa89385]),d*(15+rand()*16),-.4,j*3,2+rand()*5,rand()*4,rand()*4).rotation.y=rand()
  }
  bake(g)
 }
 for(let s of [temple,city,market,exit]){
  const g=local(s,205)
  for(let d of [-1,1]){
   box(g,0xaf562e,17.9*d,7,0,12,23,5)
   column(g,d*12.8,2,11,1.8)
   fire(g,d*10.96,4,4,1.18)
  }
  box(g,0xcf7541,0,14.9,0,48,8.8,6)
  box(g,mat(0xffffff,{map:trim}),0,11,3.2,32,1.44,.45)
  if(s===temple){
   pyramid(g,142,-14,-128,73)
   sphinx(g,0,9,-4,1.65)
   for(let d of [-1,1])palm(g,26*d,-2,8,2)
  }
  bake(g)
 }
 for(let s=temple+9;s<city;s+=18){
  let g=local(s,106)
  for(let d of [-1,1]){
   column(g,d*14,0,16,1.73)
   fire(g,d*12.7,4,4,1.18)
   glow(g,0xff9e40,d*11,5,4,17,17,.39)
   if(rand()<.38){
    for(let j=0;j<15;j++){
     const y=j%4
     cyl(g,j%2?brass:lemon,d*(13.85+Math.cos(j*2.1)*1.22),.49+y*.24,-4+Math.sin(j*2.1)*1.34,.79,.8,.7+y*.49,8)
    }
   }
  }
  box(g,0x733c30,0,15,0,34,1.18,1.7)
  for(let d of [-1,1])bar(g,brass,[d*2,15,0],[0,11.9,0],.06)
  fire(g,0,11.7,0,.86)
  bake(g)
 }
 for(let s of [at(17)+16,at(20)+4]){
  const gatehouse=local(s,229)
  palace(gatehouse);bake(gatehouse)
 }
 for(let s=city+7;s<market;s+=13.3){
  let g=local(s,135),i=Math.round((s-city)/13)
  for(let d of [-1,1]){
   const side=group(g,d*24,0,0);side.rotation.y=-Math.PI*d/2
   house(side,0,0,11+rand()*10,15)
   if(i%4===0)tower(g,d*(30+rand()*10),0,0,20+rand()*17)
   if(rand()<.49)palm(g,d*16,-2,0,1.18)
   else stall(g,d*17.8,0,d,5.3)
  }
  if(i%2===0)pennants(g,-19,13,2,19,13,-1,21,4,1.36)
  bake(g)
 }
 for(let s=market+5;s<exit;s+=11){
  let g=local(s,99)
  for(let d of [-1,1]){
   stall(g,d*17.2,0,d,5+rand()*2)
   if(rand()<.6){
    cyl(g,brass,d*10,10,0,.09,.09,8.4)
    ball(g,flat(0xffe582),d*10,7.1,0,.51,.7,.51,8)
    glow(g,0xffbd55,d*10,7.1,0,9,9,.68)
   }
  }
  const color=pick([0x078379,0xa83e4e,0x753b82,0x1f599d])
  for(let j=-4;j<=4;j++){
   let m=box(g,color,j*4.3,9.6+j*j*.22,0,4.5,.19,7.2)
   m.rotation.z=j*.102
  }
  bake(g)
 }
 for(let s=exit+8;s<L-47;s+=15){
  let g=local(s)
  for(let d of [-1,1]){
   palm(g,d*(15+rand()*10),-1,0,1.1)
   if(s>exit+50)house(g,d*34,0,10+rand()*9,15,true)
  }
  bake(g)
 }
 for(let t of turns){
  let dir=curveAhead(t,17)>0?1:-1
  for(let j=-1;j<2;j++){
   let g=local(t+j*7,104),x=dir*-11.6
   box(g,brass,x,1.1,0,.25,2.27,.27)
   const m=plane(g,chevron,x,3.26,0,4.6,3.25)
   m.rotation.y=dir*.67;m.scale.x*=dir
   glow(g,0xff7000,x,3.3,.4,6,4,.43);bake(g)
  }
 }
 const colors=['#4d559b','#cd7542','#ffdda4','#b96850'].map(c=>new T.Color(c))
 const tint=new T.Color()
 return (s,camera,t)=>{
  s=wrap(s)
  let d=smooth(city-24,city+6,s)*(1-smooth(market-3,market+24,s))
  let a=smooth(temple-14,temple+12,s)*(1-smooth(city-18,city+4,s))
  let b=smooth(market-8,market+20,s)*(1-smooth(exit-17,exit+4,s))
  const focus=path(s+13).p
  key.target.position.copy(focus)
  key.position.set(-46,60,34).add(focus)
  key.shadow.intensity=.85-.47*(a+b)
  dome(camera,d,t)
  fog.color.copy(colors[0]).lerp(colors[2],d).lerp(colors[1],a).lerp(colors[3],b)
  fog.density=.006+.007*(a+b)+.0003*d
  hemi.color.setHex(0x9abaff).lerp(tint.setHex(0xfff4e1),d).lerp(tint.setHex(0xff985d),a+b)
  hemi.intensity=1.19+.63*d+.24*a
  rim.intensity=1.62-.87*d-1.15*(a+b)
  key.color.setHex(0xe4ebff).lerp(tint.setHex(0xffde9e),d).lerp(tint.setHex(0xffc389),a+b)
  key.intensity=1.81+.34*d-.34*(a+b)
  for(const {g,d} of chunks)g.visible=g.position.distanceToSquared(camera.position)<d*d
  waterTex.offset.x=t*.016
  updateDecor(t)
 }
}
