import {Race,laps,items} from '../src/race.js'
import {L,path,curveAhead,gap,wrap,rows,pads,width} from '../src/track.js'
import assert from 'node:assert/strict'
let seed=12
Math.random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
const tick=1/90,empty={turn:0}
function run(r,keys,secs){
 for(let i=0;i<Math.round(secs/tick);i++)r.step(tick,keys)
}
assert.ok(path(L).p.distanceTo(path(0).p)<.001)
for(let s=0;s<L;s+=1){
 assert.ok(Math.abs(curveAhead(s))*width<.75)
 assert.ok(path(s).p.distanceTo(path(s+1).p)<1.4)
}
assert.equal(gap(5,L-5),10)
assert.ok(rows.length>6&&pads.length>6)
{
 let r=new Race(),p=r.p
 r.start();run(r,empty,2.77);run(r,{gas:true,turn:0},.71)
 assert.equal(r.state,'running')
 assert.ok(p.boost>1)
 run(r,{gas:true,turn:0},2.2)
 assert.ok(p.speed>20)
 const prevS=p.s;r.state='paused';run(r,{gas:true,turn:0},1)
 assert.equal(p.s,prevS)
 r.state='running'
 p.x=-4;p.boost=0
 run(r,{turn:.4,gas:true,drift:true},.81)
 assert.ok(p.charge>.55)
 run(r,{turn:.3,gas:true,drift:true,chain:true},tick)
 assert.ok(p.boost>.2&&p.combo===1)
 r.hit(p);assert.ok(p.spin>0)
}
for(let item of items){
 let r=new Race();r.p.item=item;r.use(r.p);assert.equal(r.p.item,null)
 assert.ok(r.p.boost||r.p.shield||r.shots.length||r.cars[1].slow)
}
for(let mode=0;mode<3;mode++){
 const events={}
 let r=new Race((name,o)=>{if(!o.id)events[name]=(events[name]||0)+1})
 r.start()
 const p=r.p
 for(let i=0;i<310/tick&&!p.time;i++){
  const steer=mode===0?0:Math.max(-1,Math.min(1,curveAhead(p.s+6)*20-p.x*.145))
  r.step(tick,{turn:steer,gas:true,use:mode===2})
 }
 assert.equal(r.state,'finished')
 assert.equal(p.splits.length,laps)
 assert.ok(p.time>140&&p.time<310)
 assert.ok(p.s>=3*L&&p.rank===r.order.indexOf(p)+1)
 assert.equal(events.lap,2);assert.equal(events.finish,1)
 assert.ok(events.turbo>1)
 console.log(['Throttle only','Steering','Steering + items'][mode],p.rank,p.time.toFixed(2),p.splits.map(n=>n.toFixed(2)),events)
}
