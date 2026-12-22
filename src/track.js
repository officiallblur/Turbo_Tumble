import {CatmullRomCurve3, Vector3} from 'three'

export const TAU=Math.PI*2, clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), mix=(a,b,x)=>a+(b-a)*x
export function smooth(a,b,x){x=clamp((x-a)/(b-a));return x*x*(3-2*x)}
export const damp=(a,b,rate,t)=>mix(a,b,1-Math.exp(-t*rate))
export const delta=(x)=>Math.atan2(Math.sin(x),Math.cos(x))
let seed=808
export function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
export function pick(a){return a[Math.floor(rand()*a.length)]}

// Waypoints in map coordinates. Elevation in world metres.
const points=[
 [170,124,0],[170,106,3],[170,80,1],[166,64,2],[146,61,3],[141,43,6],
 [120,37,3],[95,36,3],[84,29,2],[70,12,5],[53,5,9],[28,6,6],[10,22,3],
 [-4,26,2],[-9,39,1],[-1,53,0],[0,95,0],[0,144,5],[1,168,3],[14,176,1],
 [29,160,0],[47,163,2],[53,182,4],[53,205,1],[63,216,0],[78,210,0],
 [81,175,0],[78,153,1],[68,128,2],[76,115,3],[90,116,1],[102,127,0],
 [118,130,0],[130,143,4],[153,151,3],[167,144,0]
]
const curve=new CatmullRomCurve3(points.map(([x,z,y])=>new Vector3((x-170)*2.45,y,(z-124)*2.45)),true)
const N=points.length*256
curve.arcLengthDivisions=N
const distances=curve.getLengths(N)
export const L=distances[N], at=i=>distances[256*i], wrap=s=>((s%L)+L)%L
export const gap=(a,b)=>wrap(a-b+L*.5)-L*.5
export const temple=at(8)-19, city=at(15)+24, market=at(22)-12, exit=at(31)+12
export const pads=[
 [36,0,17,13,0],[at(3)+4,2,13,9,8],[at(5)+18,-3,14,10,0],
 [at(7)+1,0,17,11,0],[at(10)-17,0,21,9,10],[city+7,0,21,14,11],
 [at(18)-15,4,11,9,0],[at(21),-3,14,9,5],[at(25)+19,0,16,10,0],
 [at(28),3,11,10,0],[at(33)-12,0,20,10,11]
]
export const jumps=[[77,9],[at(11)+8,11],[at(17)-18,8],[at(26),7]]
export const rows=[
 [67,0],[at(5)-12,1],[temple-30,0],[at(9),1],[at(12),0],[city-24,0],
 [at(17),1],[at(19),0],[at(21)+28,1],[at(23),0],[at(26)+12,1],[at(29),0],[at(34)-13,0]
]
function elevation(s){
 let offset=0
 for(const [d,h] of jumps)offset+=h*.42*(smooth(d-21,d,s)-smooth(d,d+23,s))
 for(const [d,,,l,j] of pads)if(j)offset+=j*.22*(smooth(d-l,d+l*.42,s)-smooth(d+l*.42,d+23,s))
 return offset
}
export const width=11.8
// Round the tight bends so that the two edges never fold over each other.
const sections=Array.from({length:Math.ceil(L)},(_,i)=>curve.getPointAt(i/Math.ceil(L)))
const center=sections.map((v,i)=>{
 let sum=new Vector3(),w=0
 for(let j=-27;j<=27;j++){
  let weight=Math.exp(-j*j/290)
  sum.addScaledVector(sections[(i+j+sections.length)%sections.length],weight);w+=weight
 }
 sum.divideScalar(w);sum.y=v.y;return sum
})
function sample(s){
 const i=wrap(s)*center.length/L,ix=Math.floor(i)
 return center[ix].clone().lerp(center[(ix+1)%center.length],i-ix)
}
export function path(s){
 s=wrap(s)
 const p=sample(s),v=sample(s+1.5).sub(sample(s-1.5)).normalize()
 p.y+=elevation(s)
 const yaw=Math.atan2(-v.x,-v.z), slope=Math.asin(v.y)+elevation(s+.5)-elevation(s-.5)
 const x=Math.cos(yaw),z=-Math.sin(yaw)
 return {p,yaw,slope,x,z, loc:(u=0,y=0,d=0)=>new Vector3(p.x+x*u+z*d,p.y+y,p.z+z*u-x*d)}
}
export function curveAhead(s,dist=7){return -delta(path(s+dist).yaw-path(s-dist).yaw)/(2*dist)}
export function zone(s){s=wrap(s);return s<temple||s>=exit?0:s<city?1:s<market?2:3}
export const turns=[3,4,5,8,12,14,18,20,22,24,27,29,32,34].map(at)
