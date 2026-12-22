import * as T from 'three'
import {TAU,rand,pick} from './track.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
export function paint(w,h,fn,repeat=true){
 const c=document.createElement('canvas');c.width=w;c.height=h
 fn(c.getContext('2d'),w,h)
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace
 tex.anisotropy=4
 if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping
 return tex
}
export function poly(c,color,...a){
 c.fillStyle=color;c.beginPath()
 for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1])
 c.closePath();c.fill()
}
export function grain(c,n,width=c.canvas.width,height=c.canvas.height){
 const im=c.getImageData(0,0,width,height)
 for(let i=0;i<im.data.length;i+=4){
  let q=(rand()+rand()-1)*n
  for(let j=0;j<3;j++)im.data[i+j]+=q
 }
 c.putImageData(im,0,0)
}
export function gradient(c,x,y,X,Y,...colors){
 let g=c.createLinearGradient(x,y,X,Y)
 colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));return g
}
export const light=paint(128,128,c=>{
 let g=c.createRadialGradient(64,64,0,64,64,64)
 ;[[0,1],[.08,.92],[.2,.55],[.42,.19],[.7,.05],[1,0]].forEach(([u,a])=>g.addColorStop(u,'rgba(255,255,255,'+a+')'))
 c.fillStyle=g;c.fillRect(0,0,128,128)
},false)
export const soft=paint(128,128,c=>{
 let g=c.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'white');g.addColorStop(.48,'#ffffffcc');g.addColorStop(1,'#ffffff00')
 c.fillStyle=g;c.fillRect(0,0,128,128)
},false)
export const mat=(color,opts={})=>new T.MeshPhongMaterial({color,shininess:24,specular:0x272936,...opts})
export const flat=(color,opts={})=>new T.MeshBasicMaterial({color,...opts})
export function add(root,obj,x=0,y=0,z=0){root.add(obj);obj.position.set(x,y,z);return obj}
export const group=(root,...args)=>add(root,new T.Group(),...args)
const palette=new Map(),geos=new Map()
function geo(k,make){if(!geos.has(k))geos.set(k,make());return geos.get(k)}
export function mesh(g,geometry,color,...args){
 if(!color?.isMaterial){
  if(!palette.has(color))palette.set(color,mat(color))
  color=palette.get(color)
 }
 return add(g,new T.Mesh(geometry,color),...args)
}
const cube=new T.BoxGeometry()
export function box(g,c,x,y,z,w,h,d,r=0){
 let m=mesh(g,r?geo([w,h,d,r].join(),()=>new RoundedBoxGeometry(w,h,d,2,r)):cube,c,x,y,z)
 if(!r)m.scale.set(w,h,d);return m
}
export function ball(g,c,x,y,z,w,h=w,d=w,n=12){
 let m=mesh(g,geo('s'+n,()=>new T.SphereGeometry(1,n,Math.ceil(n*.67))),c,x,y,z)
 m.scale.set(w,h,d);return m
}
export function cyl(g,c,x,y,z,a,b,h,n=14){
 let m=mesh(g,geo('c'+[a/b,n],()=>new T.CylinderGeometry(a/b,1,1,n)),c,x,y,z)
 m.scale.set(b,h,b);return m
}
export function bar(g,c,a,b,r,R=r,n=8){
 let v=new T.Vector3(...b).sub(new T.Vector3(...a))
 let m=cyl(g,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,R,r,v.length(),n)
 m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m
}
export function hoop(g,c,x,y,z,r,t,n=16){
 return mesh(g,geo('h'+[r,t,n],()=>new T.TorusGeometry(r,t,7,n)),c,x,y,z)
}
export function glow(g,c,x,y,z,w,h=w,o=.65,tex=light){
 let m=add(g,new T.Sprite(new T.SpriteMaterial({map:tex,color:c,opacity:o,blending:T.AdditiveBlending,transparent:true,depthWrite:false})),x,y,z)
 m.scale.set(w,h,1);return m
}
export function plane(g,c,x,y,z,w,h){
 let m=mesh(g,geo('p',()=>new T.PlaneGeometry()),c,x,y,z)
 m.scale.set(w,h,1);return m
}
export function shadow(g,x,y,z,w,h,opacity=.72){
 let m=plane(g,flat(0x080a20,{map:soft,transparent:true,opacity,depthWrite:false}),x,y,z,w,h)
 m.rotation.x=-Math.PI/2;return m
}
export function shape(pos,idx,uv,colors){
 const o=new T.BufferGeometry()
 for(const [key,data,n] of [['position',pos,3],['uv',uv,2],['color',colors,3]])if(data)o.setAttribute(key,new T.Float32BufferAttribute(data,n))
 o.setIndex(idx);o.computeVertexNormals();return o
}
// Collapse rigid, untextured parts of each local assembly into a single draw.
export function bake(root,material=painted){
 root.updateWorldMatrix(true,true)
 const inv=root.matrixWorld.clone().invert(), items=[]
 let vc=0,ic=0
 root.traverse(m=>{
  if(!m.isMesh||!m.material.isMeshPhongMaterial||m.material.map||m.material.transparent||m.material.vertexColors)return
  items.push(m)
  vc+=m.geometry.attributes.position.count
  ic+=m.geometry.index?.count||m.geometry.attributes.position.count
 })
 if(!vc)return root
 let p=new Float32Array(vc*3),n=new Float32Array(vc*3),co=new Float32Array(vc*3),ix=new (vc>65535?Uint32Array:Uint16Array)(ic)
 let vi=0,ii=0
 let v=new T.Vector3(),tr=new T.Matrix4(),nm=new T.Matrix3()
 for(const m of items){
  tr.multiplyMatrices(inv,m.matrixWorld);nm.getNormalMatrix(tr)
  const {position,normal}=m.geometry.attributes,idx=m.geometry.index
  for(let j=0;j<(idx?.count||position.count);j++)ix[ii++]=vi+(idx?idx.getX(j):j)
  for(let j=0;j<position.count;j++,vi++){
   v.fromBufferAttribute(position,j).applyMatrix4(tr).toArray(p,3*vi)
   v.fromBufferAttribute(normal,j).applyNormalMatrix(nm).toArray(n,3*vi)
   m.material.color.toArray(co,3*vi)
  }
  m.removeFromParent()
 }
 let o=new T.BufferGeometry()
 for(let [k,v] of [['position',p],['normal',n],['color',co]])o.setAttribute(k,new T.BufferAttribute(v,3))
 o.setIndex(new T.BufferAttribute(ix,1))
 mesh(root,o,material)
 return root
}
export const painted=mat(0xffffff,{vertexColors:true,side:T.DoubleSide,shininess:19,specular:0x171520})
export const enamel=mat(0xffffff,{vertexColors:true,side:T.DoubleSide,shininess:52,specular:0x596583})
export const brass=0xffb52f, lemon=0xffe990, blue=0x1671c9, navy=0x162854

export function tiles(kind){
 return paint(1024,1024,(c,w,h)=>{
  let colors=[['#8da5c5','#96aecf','#9eb5d2','#a8bdd7','#96abc8','#b1b9ca'],['#c47c4f','#d59665','#d38b54','#be7753'],['#edaa6a','#f8c485','#ffc585','#efb67b'],['#916553','#ae7454','#8f614b','#a8755d']][kind]
  c.fillStyle=['#556886','#76422b','#b6754f','#4b3030'][kind];c.fillRect(0,0,w,h)
  for(let y=0;y<h;y+=128){
   for(let x=(y%256?-128:0);x<w;x+=256){
    let k=pick(colors)
    poly(c,k,x+2,y+2,x+252,y+1,x+255,y+121,x+248,y+127,x+6,y+127,x+1,y+123)
    poly(c,'#ffffff42',x+1,y+2,x+255,y+1,x+246,y+4,x+2,y+5,x+2,y+49)
    poly(c,'#23112426',x+4,y+126,x+250,y+123,x+255,y+88,x+255,y+127)
    if(rand()<.34)poly(c,'#33283935',x+115,y,x+130,y+18,x+127,y+30,x+143,y+55,x+124,y+30,x+127,y+17,x+112,y)
    for(let j=0;j<42;j++){
     c.fillStyle=pick(['#50394609','#fffbd412','#63243408'])
     c.beginPath();c.ellipse(x+rand()*246,y+rand()*128,2+rand()*27,rand()*7,rand()-.5,0,TAU);c.fill()
    }
   }
  }
  if(kind===2){
   for(let j=0;j<4;j++){
    c.save();c.translate(512,j*256+128);c.scale(1,.76)
    for(let s of [-1,1]){
     c.save();c.scale(s,1)
     poly(c,'#1a83ca97',0,-149,339,54,339,96,0,-102)
     poly(c,'#1a83ca76',0,-71,230,61,230,91,0,-32)
     poly(c,'#fabe6c',0,-118,310,58,310,64,0,-110)
     c.restore()
    }
    poly(c,'#1a83caa8',0,1,84,54,0,107,-84,54)
    c.restore()
   }
   for(let x of [0,1024]){
    c.save();c.translate(x,0);c.fillStyle='#1a85be';c.fillRect(-42,0,84,1024)
    for(let i=0;i<1024;i+=64)poly(c,'#ffdb9f',0,i,32,i+32,0,i+64,-32,i+32)
    c.restore()
   }
  }
  for(let i=0;i<2800;i++){c.fillStyle='#4b302211';c.fillRect(rand()*1024,rand()*1024,rand()*3,rand()*2)}
  grain(c,12)
 })
}
export const trim=paint(512,128,(c,w,h)=>{
 c.fillStyle=gradient(c,0,0,0,h,'#ffde8e','#b86418','#fcca59','#824428');c.fillRect(0,0,w,h)
 c.fillStyle='#185887';c.fillRect(0,12,w,103)
 for(let i=0;i<w;i+=64){
  poly(c,'#ecaa4c',i,13,i+32,64,i+64,13)
  poly(c,'#ffd188',i,114,i+32,64,i+64,114)
  poly(c,'#53c5d6',i,30,i+21,64,i,98,i-21,64)
 }
 grain(c,16)
})
export const check=paint(512,128,(c,w,h)=>{
 for(let i=0;i<16;i++)for(let j=0;j<4;j++){
  c.fillStyle=(i+j)%2?'#1e263e':'#fef7ee';c.fillRect(i*32,j*32,32,32)
 }
 grain(c,12)
})
export const padTex=paint(512,512,(c,w,h)=>{
 c.fillStyle='#102521';c.fillRect(0,0,w,h)
 for(let i=-170;i<680;i+=170){
  poly(c,gradient(c,0,i,0,i+170,'#dcff9b','#71ff14','#11ee15','#02830f'),0,i+110,256,i,512,i+110,512,i+192,256,i+76,0,i+192)
 }
 c.fillStyle='#00230440'
 for(let i=0;i<w;i+=8){c.fillRect(i,0,1,h);c.fillRect(0,i,w,1)}
 for(let i of [0,502]){c.fillStyle='#ffe684';c.fillRect(i,0,10,h)}
})
export const sign=paint(256,192,(c,w,h)=>{
 c.fillStyle='#512014';c.fillRect(0,0,w,h)
 c.lineWidth=9;c.strokeStyle='#e77928';c.strokeRect(6,6,w-12,h-12)
 c.shadowColor='orange';c.shadowBlur=16
 for(let x of [18,120])poly(c,'#ffea66',x,23,x+56,23,x+115,96,x+56,169,x,169,x+55,96)
})
export const crateTex=paint(256,256,(c,w,h)=>{
 c.fillStyle=gradient(c,0,0,0,h,'#ffad27','#c7540c','#992f07');c.fillRect(0,0,w,h)
 for(let j=0;j<h;j+=64){c.fillStyle='#6425066b';c.fillRect(0,j,w,4)}
 c.strokeStyle='#6a2508';c.lineWidth=15;c.strokeRect(12,12,232,232)
 c.strokeStyle='#ffbb42';c.lineWidth=9;c.strokeRect(10,10,236,236)
 for(let x of [14,242])for(let y of [14,242]){c.fillStyle='#fff5c9';c.fillRect(x-6,y-6,12,12)}
 c.font='900 225px Arial';c.textAlign='center';c.fillStyle='#732310';c.fillText('?',132,215)
 c.fillStyle='#fff462';c.fillText('?',128,208);grain(c,13)
})
