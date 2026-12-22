import * as T from 'three'
import {TAU,rand,pick,mix} from './track.js'
import {group,box,bar,cyl,ball,hoop,mesh,plane,glow,mat,flat,paint,gradient,shape,trim,brass,lemon,navy,blue,bake} from './art.js'

const trimMat=mat(0xffffff,{map:trim}),hot=flat(0xffef94)
export const effects=[],flags=[]
const gold=0xfcb62f,dawn=0xcc6934
export function sky(scene){
 const material=new T.ShaderMaterial({
  uniforms:{day:{value:0},clock:{value:0}},
  vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 v;uniform float day,clock;
  float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
  void main(){
   vec3 d=normalize(v);float h=max(0.,d.y);
   vec3 col=mix(vec3(.53,.29,.52),vec3(.042,.145,.51),smoothstep(-.14,.23,h));
   col=mix(col,vec3(.017,.039,.27),smoothstep(.12,.82,h));
   vec2 q=d.xz/(h+.15)*2.8+clock*.002;
   float n=.55*noise(q)+.27*noise(q*2.)+.13*noise(q*5.)+.05*noise(q*12.);
   col+=vec3(.1,.29,.7)*smoothstep(.45,.93,n)*.47;
   vec2 st=(d.xy/(abs(d.z)+.35)+d.zx)*115.;
   float star=hash(floor(st));float dots=1.-smoothstep(.0,.071+pow(star,80.)*.104,length(fract(st)-.5));
   col+=vec3(.79,.93,1.)*dots*step(.91,star)*(.62+.28*sin(2.*clock+star*600.));
   vec3 moon=normalize(vec3(-.63,.35,-1.));
   float dist=length(moon-d);
   col+=vec3(.23,.6,.85)*exp(-dist*7.)+vec3(.35,.43,.6)*exp(-abs(dist-.059)*53.);
   col=mix(col,vec3(.97-.12*noise(d.xy*54.),1.,1.),1.-smoothstep(.059,.061,dist));
   vec3 sun=mix(vec3(1.,.91,.78),vec3(.12,.61,.99),smoothstep(-.10,.50,h));
   sun+=vec3(1.,.97,.91)*smoothstep(.49,.9,n)*.75;
   gl_FragColor=sRGBTransferEOTF(vec4(mix(col,sun,day),1.));
   #include <colorspace_fragment>
  }`,side:T.BackSide,depthWrite:false,fog:false
 })
 const dome=mesh(scene,new T.SphereGeometry(415,40,24),material);dome.renderOrder=-10
 return (camera,d,t)=>{dome.position.copy(camera.position);material.uniforms.day.value=d;material.uniforms.clock.value=t}
}
export function fire(root,x,y,z,r=1){
 const g=group(root,x,y,z)
 cyl(g,navy,0,-.54*r,0,1.22*r,.57*r,1.05*r)
 cyl(g,brass,0,-.11*r,0,1.28*r,1.28*r,.22*r)
 cyl(g,hot,0,.01,0,1.16*r,1.16*r,.05)
 const flame=group(g)
 for(let j=0;j<9;j++){
  const m=cyl(flame,flat([0xff7212,0xffaa09,0xffdc23][j%3]),(rand()-.5)*1.1*r,.72*r,(rand()-.5)*r,.006*r,.24*r+rand()*.31*r,(1.2+rand()*1.04)*r,6)
  m.geometry=m.geometry.clone().translate(0,.5,0);m.position.y=0;m.rotation.z=(rand()-.5)*.41
 }
 const halo=glow(g,0xff7315,0,1*r,0,9*r,8*r,.86)
 glow(g,0xffcd42,0,.6*r,.52*r,3.4*r,3*r,1)
 effects.push({flame,halo,d:rand()*TAU})
}
export function column(g,x,z,height,r){
 const k=group(g,x,0,z)
 cyl(k,0x334575,0,height*.45,0,r*.77,r*1.08,height*.94,14)
 for(let [y,w,h,c] of [[.03,1.26,.06,navy],[.1,1.08,.074,trimMat],[.17,1.03,.024,brass],[.58,.95,.21,trimMat],[.74,.96,.038,brass],[.8,1,.05,blue],[.95,1.36,.09,brass]]){
  cyl(k,c,0,y*height,0,r*w,r*w,height*h,16)
 }
 cyl(k,0x29578f,0,.883*height,0,1.34*r,.84*r,.14*height)
}
export function pennants(g,x1,y1,z1,x2,y2,z2,count=13,sag=1.2,size=1){
 const a=t=>[mix(x1,x2,t),mix(y1,y2,t)-4*sag*t*(1-t),mix(z1,z2,t)]
 const p=[],idx=[],colors=[]
 for(let i=0;i<count;i++){
  let l=a(i/count),r=a((i+1)/count),b=a((i+.5)/count),k=i*5
  bar(g,0x392037,l,r,.037)
  const col=new T.Color(i%2?0xff4828:0x168dff)
  let shade=col.clone().multiplyScalar(.55)
  const m=[b[0]+.09,b[1]-.73*size,b[2]+.16]
  p.push(...l,...r,...m,b[0]+.22,b[1]-1.68*size,b[2]-.2,b[0],b[1],b[2])
  idx.push(k,k+4,k+2,k+4,k+1,k+2,k,k+2,k+3,k+2,k+1,k+3)
  colors.push(...shade.toArray(),...col.toArray(),...col.clone().multiplyScalar(1.36).toArray(),...col.toArray(),...shade.toArray())
 }
 const o=shape(p,idx,null,colors)
 mesh(g,o,mat(0xffffff,{vertexColors:true,side:T.DoubleSide}))
 flags.push({o,p})
}
const shaft=flat(0xffdf99,{transparent:true,blending:T.AdditiveBlending,depthWrite:false,map:paint(32,128,(c,w,h)=>{
 c.fillStyle=gradient(c,0,0,0,h,'#ffffff00','#ffffff1a','#ffffff7e');c.fillRect(0,0,w,h)
})})
function lightBeam(g,x,y,z,dir){
 const root=group(g,x,y,z);root.rotation.z=dir*.77
 cyl(root,navy,0,0,0,.61,.49,1)
 cyl(root,hot,0,.51,0,.5,.5,.1)
 const cone=mesh(root,new T.CylinderGeometry(2.1,.46,9,24,1,true),shaft,0,5,0)
 cone.renderOrder=2
 glow(root,0xffde91,0,.7,0,3)
}
export function stadium(g,x,z,h=17){
 cyl(g,0x3d4c69,x,h*.5,z,.12,.21,h)
 box(g,navy,x,h,z,4,1.9,.4)
 for(let i=-2;i<=2;i++)for(let j of [-1,1]){
  ball(g,flat(0xfffefa),x+i*.753,h+j*.43,z+.24,.275,.275,.15,6)
 }
 glow(g,0xcadfff,x,h,z+.5,10,6,.8)
}
export function gate(scene,main=false){
 const g=group(scene)
 const span=12
 for(let d of [-1,1]){
  column(g,span*d,0,8.7,1.95)
  if(main){
   box(g,0x956946,span*d,11.5,0,3.1,6.5,3)
   for(let i=0;i<3;i++)box(g,brass,span*d+(i-1)*.83,11.8,1.55,.24,5.7,.24)
   pennants(g,d*12,13.9,1,d*18,5,24,11,2.35,1.5)
   lightBeam(g,d*13.2,.42,6,d)
  }
  fire(g,d*11.5,main?17.15:11.2,0,1.72)
 }
 box(g,0x304774,0,8.45,0,29,1.9,4)
 box(g,trimMat,0,8.62,2.03,29,1.48,.04)
 for(let y of [7.76,9.5])box(g,brass,0,y,0,29.4,.24,4.48)
 if(main){
  box(g,0x183662,0,14.93,0,30.9,1.94,4.4)
  box(g,gold,0,15.9,0,31.6,.36,4.95)
  box(g,blue,0,14.1,0,31.4,.31,4.9)
  // Bevelled sign with individual gold letters.
  const outline=(s,x)=>{
   let obj=new T.Shape()
   s.forEach(([a,b],i)=>i?obj.lineTo(a,b):obj.moveTo(a,b));obj.closePath()
   return obj
  }
  let C=new T.Shape()
  C.absarc(0,0,2.18,.59,TAU-.59,false);C.absarc(0,0,1.11,TAU-.59,.59,true);C.closePath()
  let A=outline([[-2,2.02],[2,2.02],[2,1.04],[.62,1.04],[.62,-2.04],[-.62,-2.04],[-.62,1.04],[-2,1.04]])
  let R=outline([[-1.81,-2],[-1.81,2],[.73,2],[1.55,1.7],[1.96,1.19],[1.94,.31],[1.51,-.2],[.91,-.46],[2.12,-2],[.55,-2],[-.59,-.5],[-.59,-2]])
  R.holes.push(outline([[-.58,.39],[.37,.39],[.67,.55],[.67,.95],[.34,1.14],[-.58,1.14]]))
  const gilded=mat(0xffc227,{emissive:0xb96507,emissiveIntensity:.46,shininess:35,specular:0xffef91})
  for(let [s,x] of [[C,-4.6],[A,0],[R,4.59]]){
   let m=mesh(g,new T.ExtrudeGeometry(s,{bevelThickness:.19,bevelSize:.105,bevelSegments:3,depth:1,curveSegments:20}),gilded,x,11.88,.83)
   m.scale.y=.95
   m.geometry.applyMatrix4(new T.Matrix4().makeShear(0,0,.095,0,0,0))
   glow(g,0xffbb21,x,10.35,2.39,6.6,3.6,.45)
  }
  for(let d of [-1,1])for(let i=0;i<11;i++){
   const x=d*(2.2+i*.82),y=14.25+Math.pow(i*.1,1.7)*1.55
   box(g,brass,x,y,2.48,.88,1.47-i*.056,.31).rotation.z=-d*(.28+i*.031)
   box(g,i%2?0x177998:0x0e57a4,x,y+.06,2.65,.68,1.17-i*.056,.12).rotation.z=-d*(.28+i*.031)
  }
  ball(g,0x0099ac,0,14.98,2.7,1.28,1.23,.64)
  hoop(g,brass,0,15,2.82,1.33,.25,28)
  for(let d of [-1,1]){
   bar(g,brass,[d*1.25,14.33,2.8],[d*2.1,15.83,2.8],.15,.39)
   ball(g,brass,d*2.05,15.82,2.8,.45,.68,.4)
  }
 }
 return g
}
export function palm(g,x,y,z,s=1){
 let k=group(g,x,y,z)
 k.scale.setScalar(s);k.rotation.y=rand()*TAU
 for(let i=0;i<11;i++){
  let m=cyl(k,i%2?0x87512d:0x693825,i*i*.011,.43+i*.78,0,.54-i*.022,.46-i*.019,.87,8)
  m.rotation.z=-i*.026
 }
 for(let j=0;j<11;j++){
  let p=[],idx=[],a=j*2.4,h=1.35+rand()*2.9,len=4.1+rand()*2.7,drop=2+rand()*3.5
  for(let i=0;i<=7;i++){
   const t=i/7,b=1.38+Math.cos(a)*len*t,d=Math.sin(a)*len*t,u=8.6+h*4*t*(1-t)-drop*t*t,w=Math.sin(Math.PI*t)**.76*(.75+rand()*.49)
   p.push(b+Math.sin(a)*w,u-w*.57,d-Math.cos(a)*w,b,u,d,b-Math.sin(a)*w,u-w*.57,d+Math.cos(a)*w)
   let n=3*i
   if(i<7)idx.push(n,n+1,n+3,n+3,n+1,n+4,n+1,n+2,n+4,n+4,n+2,n+5)
  }
  mesh(k,shape(p,idx),pick([0x09896e,0x4aaa64,0x0c6154,0x218049,0x0c6e62]))
 }
 for(let i=0;i<4;i++)ball(k,0x994521,1.3+Math.cos(i*1.6)*.6,8.3,Math.sin(i*1.6)*.6,.47,.53,.46,6)
}
export function pyramid(g,x,y,z,h){
 const k=group(g,x,y,z)
 k.rotation.y=.44
 for(let j=0;j<17;j++){
  let m=cyl(k,j===16?brass:j%3===0?0x465071:0x535e81,0,h*(j+.5)/17,0,(16-j)*h*.096,(17-j)*h*.096,h/17,4)
  m.rotation.y=Math.PI/4
 }
}
export function sphinx(g,x,y,z,size=1){
 const k=group(g,x,y,z);k.scale.setScalar(size)
 const stone=0xc27b47
 for(let d of [-1,1]){
  box(k,stone,7*d,2,1,5.5,6,14)
  for(let i=0;i<4;i++)ball(k,0xf0a660,d*(4.85+i*1.35),1.9,7.6,.83,1.95,1.97)
 }
 box(k,stone,0,6,-1,17,2.9,8)
 for(let i=0;i<11;i++){
  let m=cyl(k,i%2?0x257bd6:stone,0,7.1+i*.94,-1,10-.16*Math.abs(i-5)**2,10-.16*Math.abs(i-4)**2,.98,12)
  m.scale.z*=.53
 }
 ball(k,stone,0,12,2.25,5.7,6.8,3.85)
 box(k,stone,0,9.76,5.9,4.1,.85,1.05)
 box(k,stone,0,11.3,6.13,1.5,2.5,1.12)
 for(let d of [-1,1]){
  ball(k,navy,d*2.27,12.12,5.77,1.32,.32,.23)
  box(k,0x754115,d*2.32,13,5.59,3.5,.57,.77).rotation.z=d*.19
  box(k,navy,d*1.28,16.33,5.42,.67,2.8,.89)
 }
 box(k,navy,0,16.35,5.49,.67,3.91,.87).rotation.z=.75
 glow(k,0xff9126,0,6.8,8,24,21,.64)
 return k
}
export function palace(g){
 const blueStone=0x1050a1,cream=0xffcd8b
 for(let d of [-1,1]){
  box(g,0xd66937,d*20,11,0,15.7,28,9)
  box(g,cream,d*19,24.2,0,17.6,1.4,10)
  column(g,d*13.6,4.77,12.5,1.9)
  tower(g,d*20,15,1,17)
  for(let i=0;i<5;i++){
   let y=i*1.4
   box(g,0x1970b3,d*(16.45+i*.27),15.3+y,4.7,1.4,3.6,.3)
   box(g,cream,d*(16.45+i*.27),17.15+y,4.84,1.9,.44,.28)
  }
 }
 for(let i=0;i<=24;i++){
  let angle=(i-12)*Math.PI/24
  let x=12*Math.sin(angle),y=10.4+12*Math.cos(angle)
  let b=group(g,x,y,0);b.rotation.z=-angle
  box(b,i%2?cream:0xf4ae73,0,.47,0,1.86,2.3,8.75)
  box(b,blueStone,0,.16,4.54,1.85,1.69,.49)
  box(b,i%2?0x60cfe4:0xfaad29,0,.24,4.88,.89,.89,.36).rotation.z=.7854
 }
 box(g,0xec9a55,0,24.8,0,54,3.2,8)
 box(g,0xffcc85,0,26.42,0,56,.65,8.5)
 box(g,blueStone,0,25.8,4.17,53,.59,.28)
 tower(g,0,20,-3,15)
}
export function tower(g,x,y,z,h=17){
 let r=2.2+h*.044
 cyl(g,0xffbb7b,x,y+h*.45,z,r*.89,r*1.13,h,10)
 for(let t of [.34,.67,.94])cyl(g,0xffd081,x,y+h*t,z,r*1.15,r*1.08,.7,12)
 cyl(g,blue,x,y+h-.44,z,r,r*1.12,1.5,16)
 const c=pick([0x098fa8,0x1779d6,0x1fbbad])
 ball(g,c,x,y+h+1.84,z,r*1.24,r*1.05,r*1.24,16)
 for(let i=0;i<6;i++){
  let m=hoop(g,gold,x,y+h+1.92,z,r*1.247,.11);m.scale.y=.87;m.rotation.y=i*Math.PI/6
 }
 cyl(g,gold,x,y+h+r+3,z,0,.66,4)
 ball(g,lemon,x,y+h+r+4,z,.35)
}
const windowLight=flat(0xffc755)
export function house(g,x,z,h,w,night=false){
 const hot=pick([0xb4432b,0x9e4131,0xcb5730,0xea8440,0xe89150])
 box(g,hot,x,h*.5-2,z,w,h+4,12)
 for(let y of [3,h-1.67,h-.2]){
  box(g,y===3?0xf2b37b:0xffcf89,x,y,z,w+.5,.48,12.6)
  box(g,0x156ba7,x,y-.42,z,w+.55,.42,12.56)
 }
 for(let i=-1;i<2;i++){
  for(let y=6.4;y<h-2;y+=5.4){
   let a=x+i*w*.305
   box(g,0x562d42,a,y,z+6.07,1.91,2.31,.18)
   ball(g,0x562d42,a,y+1.08,z+6.07,.963,1.27,.11,9)
   box(g,night?windowLight:0x229fc5,a,y+.27,z+6.18,1.28,2.01,.15)
   box(g,0xfda052,a,y+.2,z+6.29,.14,2.21,.13)
   box(g,0xb34428,a,y-1.31,z+6.53,2.95,.32,1.2)
  }
 }
 if(!night){
  for(let side of [-1,1]){
   for(let i=0;i<7;i++)ball(g,i%2?0x187752:0x449956,x+side*(w*.42-.23*Math.sin(i*2.12)),h-2.35-i*.58,z+6.8,.7,.66,.39,6)
  }
 }
 for(let i=0;i<5;i++)box(g,hot,x+w*(i/5-.4),h+.56,z+5.49,w*.123,1.2,1)
}
export function stall(g,x,z,side,height=6){
 const k=group(g,x,0,z);k.rotation.y=-Math.PI*.5*side
 const color=pick([0xbc3150,0x19998c,0x58327a,0xe45336])
 for(let d of [-1,1]){
  bar(k,0x62342c,[d*5,0,2],[d*5,height+.2,4.8],.14)
  box(k,0xffc457,d*4.8,height,4.6,.33,.38,.38)
 }
 for(let j=0;j<6;j++){
  let y=height+.09*j*j
  box(k,color,0,y,4.42-j*1.66,10.5,.19,1.84).rotation.x=j*.107
 }
 box(k,0xf3c279,0,height-.25,5.16,10.5,.33,.26)
 box(k,0x7a3430,0,1,1.4,9,2,3)
 for(let i=0;i<4;i++){
  box(k,0xb9692b,i*2.18-3.35,2,1.85,2,.5,2.25)
  let c=pick([0xff7318,0xffbc1d,0xd93124,0x8aca2f])
  for(let j=0;j<7;j++)ball(k,c,i*2.18-3.35+Math.cos(j)*.63,2.36+(j===6?.46:0),1.85+Math.sin(j)*.6,.41,.46,.4,6)
 }
}
export function updateDecor(t){
 for(let e of effects){
  if(!e.flame.parent.parent.visible)continue
  e.flame.scale.y=1.18+.18*Math.sin(t*16+e.d)+.12*Math.sin(t*26+e.d)
  e.flame.rotation.y=t*3.8+e.d
  e.halo.material.opacity=.82+Math.sin(t*16+e.d)*.12
 }
 for(let {o,p} of flags){
  let a=o.attributes.position
  for(let i=3;i<a.count;i+=5){
   a.setZ(i,p[i*3+2]+Math.sin(t*3.7+i*.4)*.4)
   a.setX(i,p[i*3]+Math.cos(t*3+i*.37)*.32)
  }
  a.needsUpdate=true
 }
}
