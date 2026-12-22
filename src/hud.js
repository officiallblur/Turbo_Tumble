import {TAU,clamp,L,path,wrap,gap} from './track.js'
import {items} from './race.js'
import grid from '../assets/grid.png'
import pair from '../assets/pair.png'
import duo from '../assets/duo.png'
import rocket from '../assets/rocket.png'
import potion from '../assets/potion.png'
import bomb from '../assets/bomb.png'
import shield from '../assets/shield.png'
import orb from '../assets/orb.png'
import mask from '../assets/mask.png'
import clock from '../assets/clock.png'
import tnt from '../assets/tnt.png'
import boost from '../assets/boost.png'
import watch from '../assets/watch.png'
import fruit from '../assets/fruit.png'
const photos={}
for(let [name,src] of Object.entries({grid,pair,duo,rocket,potion,bomb,shield,orb,mask,clock,tnt,boost,watch,fruit})){
 let im=new Image();im.src=src;photos[name]=im
}
export const format=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+':'+String(Math.floor(t*100)%100).padStart(2,'0')
const portraits=[[grid,0],[grid,80],[grid,160],[grid,240],[pair,0],[pair,80],[duo,0],[duo,80]]
const imgs=portraits.map(([url,y])=>{
 let im=new Image();im.src=url;return {im,y}
})
const route=Array.from({length:280},(_,i)=>path(i*L/280).p)
export function hud(canvas){
 const c=canvas.getContext('2d')
 let w,h,scale
 let notice='',expiry=0,hue='#fff'
 function resize(){
  const ratio=Math.min(devicePixelRatio,1.7)
  canvas.width=canvas.clientWidth*ratio;canvas.height=canvas.clientHeight*ratio
  scale=Math.min(canvas.width/995,canvas.height/720)
  w=canvas.width/scale;h=canvas.height/scale
 }
 resize()
 const line=(...xy)=>{c.beginPath();for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);c.closePath()}
 const circle=(x,y,r,color)=>{c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill()}
 const gradient=(y1,y2,...stops)=>{
  const g=c.createLinearGradient(0,y1,0,y2);stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g
 }
 function label(str,x,y,size,color='#fff',align='left',border=4,font='bangers'){
  c.font=size+'px '+font+', Impact, sans-serif'
  c.textAlign=align;c.textBaseline='middle';c.lineJoin='round';c.lineWidth=border
  c.strokeStyle='#0b0b19';c.fillStyle=color==='gold'?gradient(y-size*.47,y+size*.4,'#ffea12','#ff9b00','#ff4900'):color
  c.strokeText(str,x+1,y+1.6);c.fillText(str,x,y)
 }
 function portrait(id,x,y,size,mini=false){
  const {im,y:oy}=imgs[id]
  if(!im.complete)return
  c.save();c.translate(x,y);c.scale(size/76,size/76)
  if(mini)circle(0,0,35,'#0d162b')
  else{
   line(-38,-33,39,-27,32,36,-29,33);c.fillStyle='#0b0a14';c.fill()
  }
  if(mini){c.beginPath();c.arc(0,0,29,0,TAU)}
  else line(-37,-32,-12,-30,-6,-39,12,-39,21,-29,38,-26,29,35,-18,32,-20,12,-31,8)
  c.clip()
  c.drawImage(im,0,oy,80,80,-40,-40,80,80)
  c.restore()
 }
 function lights(count){
  const cx=w/2,y=146
  c.save();c.translate(cx,y)
  c.fillStyle='#161827';c.fillRect(-155,-18,310,36)
  for(let i=0;i<4;i++){
   const on=count<=0?i===3:i<3&&count<=3-i
   let x=(i-1.5)*91,k=i===3
   circle(x,0,47,'#13101b');circle(x,0,44,gradient(-46,46,'#ede7d6','#373747','#161728','#878489'))
   circle(x,0,39,'#1b1210')
   if(on){c.shadowColor=k?'#3fff12':'#ff4216';c.shadowBlur=27*scale}
   circle(x,0,35,on?(k?'#91ff29':'#ff3a1a'):(k?'#10311e':'#431b18'))
   c.shadowBlur=0
   if(on)circle(x,-3,28,k?'#bdff6a':'#ff5b31')
   for(let j=-4;j<=4;j++)for(let l=-4;l<=4;l++)if(j*j+l*l<20)circle(x+j*7,l*7,1.51,'#fffeec28')
  }
  c.restore()
 }
 function map(race){
  c.save()
  c.translate(w-122,h-271);c.scale(.391,.391)
  c.beginPath()
  for(let p of route)c.lineTo(p.x,p.z)
  c.closePath();c.lineCap='round';c.lineJoin='round';c.strokeStyle='#0f153654';c.lineWidth=29;c.stroke()
  c.strokeStyle='#f6f7ff98';c.lineWidth=20;c.stroke()
  for(let r of [...race.cars.slice(1),race.p]){
   let p=path(r.s).p
   circle(p.x,p.z,r.id?24:39,r.id?'#090f25':'#ffe124')
   portrait(r.id,p.x,p.z,r.id?51:83,true)
  }
  c.restore()
 }
 function meters(race){
  const r=race.p,left=w-261,bottom=h-33
  const pct=race.state==='count'?race.rev:r.drift?r.charge:r.boost?r.boost/2:0
  c.save();c.translate(left,bottom)
  c.beginPath();c.moveTo(0,0);c.lineTo(0,-18);c.quadraticCurveTo(145,-17,208,-52);c.lineTo(208,0);c.closePath()
  c.lineWidth=6;c.strokeStyle='#08091f';c.stroke();c.lineWidth=2.5;c.strokeStyle='#f4f5ff';c.stroke();c.clip()
  c.fillStyle='#11214688';c.fillRect(0,-63,209,70)
  c.fillStyle=gradient(-36,0,'#fff793',pct>=.55?'#fa7900':'#44ec57');c.fillRect(0,-65,209*clamp(pct),66)
  for(let i=0;i<8;i++){c.fillStyle='#13113877';c.fillRect(i*26,-51,2,51)}
  c.restore()
  c.save();c.translate(w-54,bottom-73)
  c.fillStyle='#0e112ac9';c.fillRect(-8,-87,16,87)
  c.strokeStyle='white';c.lineWidth=1.7;c.strokeRect(-6,-85,12,83)
  c.fillStyle=gradient(-83,0,'#ff420d','#ffc526','#00d4ff');c.fillRect(-4,-3,8,-79*clamp(Math.abs(r.speed)/39));c.restore()
  if(r.drift)label('x'+r.combo,left+171,bottom-58,33,'gold')
  if(r.stuck)label('TNT    HOP!   '+Math.ceil(r.stuck),w/2,h*.46,47,'gold','center',6)
  if(r.slow)label('SLOWED',w/2,h*.39,34,'#87eaff','center')
 }
 function message(text,t,color='gold'){notice=text;expiry=t+1.22;hue=color}
 function draw(race,t,touch){
  c.setTransform(scale,0,0,scale,0,0)
  c.clearRect(0,0,w,h)
  if(race.state==='menu'||race.state==='finished')return
  const r=race.p
  if(r.boost>0){
   c.save();c.translate(w*.5,h*.49)
   c.fillStyle='#c5eeff54'
   for(let j=0;j<34;j++){
    c.rotate(TAU/34)
    const len=450+Math.sin(j*471+t*28)*123
    line(-1,len,1,len,4,len+134);c.fill()
   }
   c.restore()
  }
  c.save()
  c.beginPath();c.ellipse(61,63,24,26,0,0,TAU);c.rect(53,30,16,12);c.clip();c.drawImage(photos.watch,34,28,54,61);c.restore()
  label(format(race.time),94,65,44,'gold','left',4.5)
  c.save();c.translate(w-438,33)
  line(2,22,10,11,23,8,23,1,37,7,50,6,61,14,52,12,59,30,51,55,36,64,21,62,9,51,5,29)
  c.clip();c.drawImage(photos.fruit,0,0);c.restore()
  label('x '+r.fruit,w-374,64,49,'gold')
  label('LAP',w-256,61,28)
  label(r.lap,w-202,63,64,'#fff','left',6)
  label('/ 3',w-163,63,38)
  const active=r.rolling?items[Math.floor(t*19)%items.length]:r.item
  if(active){
   const im=photos[active]
   c.save();c.translate(w*.5,69)
   c.scale(1+.04*Math.sin(t*7),1+.04*Math.sin(t*7))
   line(-47,-37,-27,-37,-19,-48,32,-48,45,-40,39,36,-39,41)
   c.clip();c.drawImage(im,-50,-55,100,110);c.restore()
   if(!touch)label('SPACE',w*.5,128,19,'#fff','center',3)
  }
  c.save()
  if(touch){c.translate(9,15);c.scale(.76,.76)}
  const top=Math.min(235,h*.302)
  for(let i=0;i<4;i++){
   const cy=top+i*75+31
   portrait(race.order[i].id,79,cy,74);label(i+1,42,cy+23,38,'white','left',4.5)
  }
  label(r.rank,45,top+358,115,'gold','left',8)
  label(['ST','ND','RD'][r.rank-1]||'TH',104,top+329,39,'gold')
  c.restore()
  if(touch){
   c.save();c.translate(w*.265,-74);c.scale(.73,.73);map(race);c.restore()
   c.save();c.translate(0,-147);meters(race);c.restore()
  }else{map(race);meters(race)}
  if(race.state==='count'||race.time<.39)lights(race.count)
  if(race.state==='running'&&race.time<.89)label('GO!',w*.5,h*.345,98,'gold','center',8)
  else if(t<expiry){
   c.globalAlpha=clamp((expiry-t)*4)
   label(notice,w*.5,h*.32,53,hue,'center',6)
   c.globalAlpha=1
  }
  const rocket=race.shots.find(s=>s.kind==='rocket'&&s.target===r&&gap(r.s,s.s)>0&&gap(r.s,s.s)<57)
  if(rocket)label('!   MISSILE',w*.5,h*.9,35,'#ff4224','center',5)
 }
 return {resize,draw,message,clear:()=>{expiry=0}}
}
