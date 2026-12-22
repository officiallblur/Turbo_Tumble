import * as T from 'three'
import {path,gap,TAU,clamp} from './track.js'
import {group,box,ball,mesh,glow,flat,mat,light,soft,cyl,hoop,bar,shadow,crateTex,paint,gradient,bake,brass,lemon} from './art.js'
const fruitTex=paint(16,128,c=>{c.fillStyle=gradient(c,0,0,0,128,'#ff2d0c','#ff7124','#ffdd0c','#f5ee18','#80a80e');c.fillRect(0,0,16,128)})
const woodTex=paint(256,256,c=>{
 c.fillStyle='#6e260d';c.fillRect(0,0,256,256)
 for(let i=0;i<5;i++){c.fillStyle=i%2?'#dd6d1a':'#c55f1a';c.fillRect(3,4+i*50,250,47)}
 c.strokeStyle='#ffad34';c.lineWidth=22;c.strokeRect(10,10,236,236)
 c.beginPath();c.moveTo(0,0);c.lineTo(256,256);c.moveTo(0,256);c.lineTo(256,0);c.stroke()
})
const wood=mat(0xffe4b9,{map:woodTex})
const mystery=mat(0xffffff,{map:crateTex,emissiveMap:crateTex,emissive:0x9e670e})
function projectile(scene,w){
 const g=group(scene)
 if(w.kind==='tnt'){
  box(g,0xff1b0b,0,0,0,1.42,1.42,1.42,.11)
  for(let d of [-1,1])box(g,brass,0,d*.571,0,1.55,.18,1.55)
  box(g,0x842313,0,0,0,1.5,.89,1.5)
  for(let i=0;i<3;i++){
   box(g,brass,(i-1)*.43,.22,.77,.39,.13,.07)
   box(g,brass,(i-1)*.43,0,.77,.106,.6,.07)
  }
 }else if(w.kind==='potion'){
  ball(g,0x6dff04,0,0,0,.67,.7,.65)
  cyl(g,0x88eb1d,0,.7,0,.252,.282,.56);cyl(g,0x99643a,0,1.06,0,.28,.29,.28)
  glow(g,0x78ff04,0,0,0,3,3,.8)
 }else if(w.kind==='rocket'){
  cyl(g,0xffffff,0,0,0,.41,.41,1.52).rotation.x=Math.PI/2
  cyl(g,0xff1508,0,0,-.73,.45,0.01,.93).rotation.x=Math.PI/2
  cyl(g,0xc22713,0,0,.31,.44,.44,.32).rotation.x=Math.PI/2
  glow(g,0xffad19,0,0,.91,3)
 }else{
  ball(g,w.kind==='orb'?0x0488ef:0x171831,0,0,0,.71)
  if(w.kind==='orb'){
   hoop(g,0x8aefff,0,0,0,1,.044)
   glow(g,0x3aaaff,0,0,0,4)
  }else{
   bar(g,0x7d431e,[0,.6,0],[.35,1,.14],.097);glow(g,0xff7913,.35,1,.14,1.5)
  }
 }
 return bake(g)
}
export function createEffects(scene){
 const drops=[],particles=[],trapModels=new Map(),skids=[]
 const sparkMat=flat(0xffdf68),ash=flat(0x654328)
 const fireMat=flat(0xff821c)
 const count=140
 for(let i=0;i<count;i++){
  let m=box(scene,sparkMat,0,0,0,1,1,1)
  m.visible=false;particles.push({m,v:new T.Vector3(),life:0})
 }
 let cur=0,smoke=0,mark=0
 const puffs=Array.from({length:72},()=>{
  let m=glow(scene,0xc1d2df,0,0,0,1,1,.3,soft)
  m.visible=false;return {m,v:new T.Vector3(),life:0}
 })
 const skidMat=flat(0x121125,{transparent:true,opacity:.57,depthWrite:false,side:T.DoubleSide})
 for(let i=0;i<140;i++){
  let m=box(scene,skidMat,0,0,0,.29,.011,1)
  m.visible=false;skids.push({m,life:0})
 }
 function pop(p,amount,power,intensity=0){
  for(let i=0;i<amount;i++){
   let b=particles[cur++%count],m=b.m
   m.visible=true;m.position.copy(p)
   m.material=intensity===1?ash:intensity===2?fireMat:sparkMat
   b.life=.22+Math.random()*.44
   b.v.set((Math.random()-.5)*power,Math.random()*power*.86,(Math.random()-.5)*power)
   b.size=.035+Math.random()*.07+intensity*.12
   m.scale.setScalar(b.size)
   m.scale.y*=2
  }
 }
 function puff(p,color,size,alpha,lifetime){
  let b=puffs[smoke++%puffs.length]
  b.m.position.copy(p);b.m.visible=true;b.m.material.color.setHex(color)
  b.v.set(Math.random()-.5,Math.random()*1.9+.5,Math.random()-.5)
  b.size=size;b.life=b.max=lifetime;b.alpha=alpha
 }
 function burst(type,r){
  const p=path(r.s).loc(r.x,1)
  if(type==='explode'){
   pop(p,29,13,2);pop(p,27,17)
   puff(p,0xff5a09,7,1,.39);puff(p,0xffda5c,5.3,1,.48)
  }else if(type==='wall'||type==='turbo')pop(p,15,7)
  else if(type==='crate'||type==='fruit'){pop(p,14,9,1);pop(p,12,10)}
 }
 const fruitMat=mat(0xffffff,{map:fruitTex})
 function reset(race){
  for(let m of trapModels.values())scene.remove(m)
  trapModels.clear()
  for(let b of [...particles,...puffs,...skids]){b.life=0;b.m.visible=false}
  if(!drops.length)for(let b of race.boxes){
   const k=path(b.s),g=group(scene)
   g.position.copy(k.loc(b.x,.02))
   let boxObj=box(g,b.fruit?wood:mystery,0,1.15,0,2.09,2.09,2.09)
   shadow(g,0,.084,0,3.7,3.7,.93).rotation.order='YXZ'
   if(b.fruit){
    ball(g,fruitMat,0,2.59,0,.45,.45,.45)
    ball(g,0x34aa2c,.18,3.02,0,.29,.09,.126).rotation.z=.43
   }
   drops.push({g,boxObj,yaw:k.yaw})
  }
 }
 function update(race,dt,t){
  const p=race.p
  for(let i=0;i<drops.length;i++){
   const {g,boxObj,yaw}=drops[i],b=race.boxes[i]
   let near=gap(b.s,p.s)
   g.visible=!b.cooldown&&near>-60&&near<147
   if(g.visible){boxObj.rotation.y=yaw+Math.sin(t*1.7+i)*.23;boxObj.position.y=1.22+.12*Math.sin(t*3+b.x*.41)}
  }
  for(let w of race.shots){
   if(!trapModels.has(w))trapModels.set(w,projectile(scene,w))
   const m=trapModels.get(w),k=path(w.s)
   m.position.copy(k.loc(w.x,1.04+.16*Math.sin(t*6)))
   m.rotation.y=k.yaw+(w.speed?0:t*2.1)
   if(w.speed)puff(m.position,0xff9132,.84,.6,.29)
  }
  for(let [w,m] of trapModels)if(!race.shots.includes(w)){
   scene.remove(m);trapModels.delete(w)
   m.traverse(o=>{if(o.material)o.material.dispose()})
  }
  for(let r of race.cars){
   if(Math.abs(gap(p.s,r.s))>35)continue
   const grid=race.state==='menu'||race.state==='count'
   let k=path(r.s)
   if((r.drift||r.spin||r.wall)&&r.hop<.12){
    for(let d of [-1,1]){
     let b=skids[mark++%skids.length]
     b.m.position.copy(k.loc(r.x+d,.061,-.92))
     b.m.rotation.set(k.slope,k.yaw-r.steer*.38,0,'YXZ')
     b.m.scale.z=Math.max(1.15,r.speed*dt*1.41)
     b.m.visible=true;b.life=1.24
     puff(k.loc(r.x+d,.18,-1.2),0xdadced,1.08,.25,.47)
     if(r.charge>.54)pop(k.loc(r.x+d,.45,-1.22),2,4)
    }
   }else if(grid||r.boost>0){
    if(Math.random()<dt*(grid?10:36))for(let d of [-1,1]){
     let q=k.loc(r.x+d*.59,1.04+r.hop,-1.84)
     if(!r.boost)puff(q,0xb0b8bf,.72,.186,.7)
     if(!r.id&&(!grid||race.rev>.25))pop(q,1,3)
    }
   }
  }
  for(let b of particles)if(b.life>0){
   b.life-=dt;b.m.position.addScaledVector(b.v,dt);b.v.y-=dt*18
   b.m.rotation.x+=dt*7;b.m.rotation.z+=dt*14
   b.m.visible=b.life>0
  }
  for(let b of skids)if(b.life>0){b.life-=dt;b.m.visible=b.life>0}
  for(let b of puffs)if(b.life>0){
   b.life-=dt;b.m.position.addScaledVector(b.v,dt)
   b.m.scale.setScalar((1.48-b.life/b.max)*b.size)
   b.m.material.opacity=b.alpha*clamp(b.life/b.max)
   b.m.visible=b.life>0
  }
 }
 return {reset,burst,update}
}
