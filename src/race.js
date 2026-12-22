import {path,clamp,curveAhead,mix,damp,width,L,gap,wrap,rows,pads,jumps} from './track.js'
export const items=['rocket','potion','tnt','boost','bomb','shield','orb','clock','mask']
export const laps=3
const bends=Array.from({length:Math.ceil(L)+1},(_,i)=>curveAhead(i))
const randomPick=a=>a[Math.floor(Math.random()*a.length)]
const racers=()=>Array.from({length:8},(_,i)=>({
 id:i,s:-7+[0,2,2,5,5,-7,-7,-10][i],x:[0,4.7,-4.7,8.45,-8.45,5,-5,0][i],
 speed:0,side:0,steer:0,drift:0,charge:0,combo:0,boost:0,hop:0,vy:0,air:0,
 spin:0,immune:0,slow:0,shield:0,mask:0,stuck:0,hops:0,wall:0,cooldown:0,slide:0,
 item:null,rolling:0,fruit:0,rank:i+1,lap:1,lastLap:0,splits:[],time:0,aiUse:0
}))
export class Race{
 constructor(event=()=>{}){
  this.event=event
  this.cars=racers()
  this.p=this.cars[0]
  this.time=0;this.rev=0;this.count=3.4;this.state='menu'
  this.boxes=rows.flatMap(([s,fruit],i)=>(i%3===1?[-8.1,-4.05,0,4.05,8.1]:i%3===2?[-9.2,-4.16,1.28,6.73]:[-8,-2.67,2.67,8]).map(x=>({s,x,fruit,cooldown:0})))
  this.shots=[];this.order=this.cars.slice()
 }
 start(){this.state='count'}
 launch(r,strength){
  if(strength>r.boost)r.boost=strength
  if(!r.id)this.event('turbo',r)
 }
 hit(r){
  if(r.immune||r.mask||r.time)return
  if(r.shield){r.shield=0;r.immune=.72;return}
  r.spin=1.17;r.immune=3.7;r.speed*=.36;r.boost=0;r.drift=r.charge=r.combo=0
  r.vy=6;r.fruit=Math.max(0,r.fruit-3);r.stuck=0
  this.event('explode',r)
 }
 use(r){
  if(!r.item||r.rolling||r.spin||r.time)return
  const power=r.fruit===10,kind=r.item
  r.item=null
  if(!r.id)this.event('use',r)
  switch(kind){
   case 'boost':this.launch(r,power?3.9:2.28);break
   case 'mask':r.mask=power?8:5.2;r.shield=r.mask;this.launch(r,r.mask);break
   case 'shield':r.shield=power?14:9;break
   case 'clock':
    for(let other of this.cars)if(other!==r&&!other.shield&&!other.time)other.slow=power?4:2.75
    break
   default:{
    const hazard=['tnt','potion'].includes(kind)
    let target=this.order.filter(o=>o!==r&&o.s>r.s&&!o.time).at(-1)
    this.shots.push({kind,owner:r,s:r.s+(hazard?-2.6:2.8),x:r.x,speed:hazard?0:kind==='bomb'?49:57,target,life:hazard?24:6,power})
   }
  }
 }
 weapons(dt){
  for(let w of this.shots){
   w.life-=dt;w.s+=dt*w.speed
   if(w.kind==='rocket'&&w.target)w.x=damp(w.x,w.target.x,4.5,dt)
   if(w.kind==='orb'){
    let lead=this.order.find(r=>r!==w.owner&&!r.time)
    if(lead)w.x=damp(w.x,lead.x,6,dt)
   }
   for(let r of this.cars){
    if(w.owner===r||r.time||r.immune||r.hop>2.2||Math.abs(gap(w.s,r.s))>2.12||Math.abs(r.x-w.x)>(w.power?3.3:2.07))continue
    if(w.kind==='tnt'&&!r.shield){r.stuck=3.5;r.hops=0;if(!r.id)this.event('tnt',r)}
    else this.hit(r)
    if(w.kind!=='orb'||r===this.order[0]){w.life=0;break}
   }
  }
  this.shots=this.shots.filter(w=>w.life>0)
 }
 drive(r,keys,k,dt){
  const turn=keys.turn
  const driftHeld=keys.drift
  const canJump=!r.hop&&r.cooldown===0&&!r.spin
  if(keys.hop&&canJump){
   r.vy=5.2;r.cooldown=.39
   if(r.stuck&&++r.hops>=3){r.stuck=0;this.event('clear',r)}
   if(!r.id)this.event('hop',r)
  }
  if(!r.drift&&driftHeld&&Math.abs(turn)>.25&&r.speed>9&&!r.spin){
   r.drift=Math.sign(turn);r.charge=0;r.combo=0
  }
  if(r.drift){
   r.charge+=dt*.79
   if((keys.chain||!driftHeld)&&r.charge>=.55&&r.charge<=1.08&&r.combo<3){
    r.combo++
    this.launch(r,.86+r.combo*.28+(r.charge>.82?.64:0))
    this.event(r.charge>.82?'perfect':'good',r)
    r.charge=0
   }else if(r.charge>1.08){r.charge=0;r.combo=0}
   if(!driftHeld||r.speed<6||r.spin){r.drift=0;r.charge=0;r.combo=0}
  }
  if(keys.use)this.use(r)
  let v=clamp(r.speed/23)
  let target=keys.brake?-8:keys.gas?26.6+r.fruit*.12:0
  if(r.boost>0&&!keys.brake)target=36.5+r.fruit*.22+(r.boost>1.4?3:0)
  if(r.slow)target*=.56
  if(r.spin)target=3
  let accel=r.boost?26:keys.brake?31:keys.gas?14:9
  r.speed+=clamp(target-r.speed,-dt*accel,dt*accel)
  let steer=r.spin?0:r.drift?clamp(.58*r.drift+.55*turn,-1.1,1.1):turn
  r.steer=damp(r.steer,steer,9,dt)
  let force=clamp(k*12.75,-.61,.61)*v
  let slide=r.steer*(r.drift?.78:.63)-force
  r.side=damp(r.side,r.speed*slide,r.hop>0?3.4:r.drift?5:8.2,dt)
 }
 bot(r,k,dt){
  const lag=clamp((this.p.s-r.s)/100,-1,1)
  let lane=Math.sin(r.id*2.42+r.s*.029)*5.7+Math.cos(r.id*3.85)*1.48+clamp(k*52,-3,3)
  if(this.state==='finished'&&r.id===0)lane=0
  for(let box of this.boxes){
   let near=gap(box.s,r.s)
   if(near>0&&near<29&&Math.abs(lane-box.x)<2.61&&!box.cooldown)lane=mix(lane,box.x,.66)
  }
  for(let o of this.cars){
   if(o===r)continue
   let f=o.s-r.s
   if(f>0&&f<8&&Math.abs(o.x-r.x)<2.7)lane+=o.x<r.x?2.5:-2.5
  }
  let steer=clamp((lane-r.x)*.33,-1,1)
  r.steer=damp(r.steer,steer,8,dt)
  r.side=damp(r.side,steer*Math.min(9,r.speed*.51),6,dt)
  let pace=(26.13-.29*r.id)+lag*2.45+1.11*Math.sin(r.id*5+this.time*.51)
  if(r.boost)pace+=8.4
  if(r.slow)pace*=.54
  if(r.spin)pace=4
  if(r.time)pace=13
  r.speed+=clamp(pace-r.speed,-23*dt,dt*(r.boost?25:12))
  if(r.item&&!r.rolling&&!r.time&&(r.aiUse-=dt)<0)this.use(r)
  if(r.stuck&&r.id%2&&r.cooldown===0){r.vy=5;r.cooldown=.61;if(++r.hops>=3)r.stuck=0}
 }
 step(dt,keys){
  if(this.state==='menu'||this.state==='paused')return
  if(this.state==='count'){
   let last=Math.ceil(this.count)
   this.count-=dt
   if(last!==Math.ceil(this.count)&&this.count>0)this.event('tick',this.p)
   this.rev=clamp(this.rev+dt*(keys.gas?1.1:-1.86))
   if(this.count<=0){
    this.state='running'
    this.event('go',this.p)
    if(keys.gas&&this.rev>.39&&this.rev<.99)this.launch(this.p,1.96)
   }
   return
  }
  this.time+=dt
  for(let b of this.boxes)b.cooldown=Math.max(0,b.cooldown-dt)
  for(let r of this.cars){
   for(let key of ['boost','wall','cooldown','shield','slow','spin','mask','immune'])r[key]=Math.max(0,r[key]-dt)
   if(r.rolling){r.rolling=Math.max(0,r.rolling-dt);if(!r.rolling&&!r.id)this.event('ready',r)}
   if(r.stuck){r.stuck=Math.max(0,r.stuck-dt);if(!r.stuck)this.hit(r)}
   const k=bends[Math.round(wrap(r.s+2))]
   if(!r.id&&!r.time)this.drive(r,keys,k,dt)
   else this.bot(r,k,dt)
   const old=r.s
   r.x+=r.side*dt
   if(Math.abs(r.x)>width-1.22){
    r.x=Math.sign(r.x)*(width-1.23)
    if(!r.wall&&Math.abs(r.side)>1.9){
     r.speed*=.61;r.boost=0;r.wall=.54
     r.side*=-.49
     this.event('wall',r)
    }else r.side=0
    if(Math.sign(k)!==Math.sign(r.x)&&Math.abs(k)>.008&&r.speed>10)r.speed-=dt*38
   }
   r.s=Math.max(-35,r.s+dt*r.speed*(1-.059*Math.abs(r.steer))*clamp(1+k*r.x*.5,.82,1.13))
   const crosses=d=>r.s>old&&gap(d,old)>0&&gap(d,old)<=r.s-old
   for(const [d,x,w,l,j] of pads){
    if(Math.abs(r.x-x)<w*.5+1){
     if(crosses(d-l*.44)&&r.hop<1.9)this.launch(r,j?2.22:1.42)
     if(j&&crosses(d+l*.39)&&r.speed>14)r.vy=Math.max(r.vy,j)
    }
   }
   for(const [d,h] of jumps)if(crosses(d)&&r.speed>13)r.vy=Math.max(h,r.vy)
   if(r.hop||r.vy>0){
    if(!r.air)r.alt=path(old).p.y
    r.air+=dt;r.alt+=r.vy*dt;r.vy-=dt*24
    r.hop=r.alt-path(r.s).p.y
    if(r.hop<=0){
     r.vy=0;r.hop=0
     if(r.air>.55&&!r.spin){this.launch(r,.63);if(!r.id)this.event('land',r)}
     r.air=0
    }
   }
   for(let b of this.boxes){
    if(b.cooldown||r.hop>2.6||Math.abs(gap(r.s,b.s))>1.48||Math.abs(b.x-r.x)>2.13)continue
    b.cooldown=3.8
    if(b.fruit)r.fruit=Math.min(10,r.fruit+3+Math.floor(Math.random()*3))
    else if(!r.item){
     const chances=r.rank<=2?['bomb','tnt','potion','rocket','shield','boost']:r.rank>5?['orb','mask','clock','rocket','boost','bomb']:items
     r.item=randomPick(chances);r.rolling=.89;r.aiUse=1.3+Math.random()*2.8
    }
    this.event(b.fruit?'fruit':'crate',r)
   }
   if(!r.time&&r.s>=r.lap*L){
    r.splits.push(this.time-r.lastLap);r.lastLap=this.time
    if(r.lap===laps){
     r.time=this.time
     if(!r.id){this.state='finished';this.event('finish',r)}
    }else{r.lap++;if(!r.id)this.event('lap',r)}
   }
  }
  for(let i=0;i<7;i++)for(let j=i+1;j<8;j++){
   const a=this.cars[i],b=this.cars[j],d=a.x-b.x
   if(Math.abs(d)>2.29||Math.abs(gap(a.s,b.s))>2.31||Math.abs(a.hop-b.hop)>1.31||a.spin||b.spin||a.time||b.time)continue
   if(a.mask&&!b.mask)this.hit(b)
   if(b.mask&&!a.mask)this.hit(a)
   const shift=(2.29-Math.abs(d))*.5*Math.sign(d||1)
   a.x+=shift;b.x-=shift;a.side+=shift*4;b.side-=shift*4
  }
  this.weapons(dt)
  this.order.sort((a,b)=>a.time||b.time?(a.time||Infinity)-(b.time||Infinity):b.s-a.s)
  this.order.forEach((r,i)=>r.rank=i+1)
 }
}
