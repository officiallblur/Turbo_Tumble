import * as T from 'three'
import {lens} from './lens.js'
import {createWorld} from './world.js'
import {makeKart,drivers} from './kart.js'
import {Race} from './race.js'
import {hud,format} from './hud.js'
import {createEffects} from './effects.js'
import {Mixer} from './sound.js'
import {createTilt} from './tilt.js'
import {createLandscape} from './landscape.js'
import {setupPwa} from './pwa.js'
import {path,curveAhead,L,clamp,gap,damp,mix,delta} from './track.js'
import preview from '../assets/flyby.mp4'
const $=id=>document.getElementById(id)
let touch=matchMedia('(pointer:coarse)').matches
const landscape=createLandscape($('stage'),touch)
const view=$('game'),sound=new Mixer(),display=hud($('hud'))
let renderer
try{renderer=new T.WebGLRenderer({antialias:true,canvas:view,powerPreference:'high-performance'})}
catch(e){$('loading').querySelector('span').textContent='WebGL 2 is needed to race. Enable graphics acceleration in your browser.';throw e}
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
const scene=new T.Scene(),camera=new T.PerspectiveCamera(59,1,.12,520)
const world=createWorld(scene),fx=createEffects(scene),render=lens(renderer,scene,camera)
const models=drivers.map((_,id)=>{const k=makeKart(id);scene.add(k.g);return k})
scene.traverse(m=>{
 if(!m.isMesh||!m.material.isMeshPhongMaterial||m.material.transparent)return
 m.receiveShadow=true
 m.castShadow=m.geometry.type!=='PlaneGeometry'&&(!m.material.map||m.material.vertexColors===false)
})
let race,time=0,mode='menu',previous=''
function closeInstall(){
 if(mode==='install'){show('menu');$('install').focus()}
}
setupPwa(()=>{
 show('install')
 $('closeInstall').focus()
},closeInstall)
const tiltButtons=document.querySelectorAll('[data-tilt]')
let statusTimer
const tilt=createTilt((state,message)=>{
 for(const button of tiltButtons){
  button.setAttribute('aria-pressed',String(state==='on'))
  button.disabled=state==='waiting'
  button.querySelector('span').textContent=state==='waiting'?'Hold still':state==='on'?'Tilt on':'Tilt off'
 }
 $('centerTilt').hidden=state!=='on'
 $('tiltStatus').textContent=message
 $('tiltStatus').hidden=!message
 clearTimeout(statusTimer)
 statusTimer=setTimeout(()=>{$('tiltStatus').hidden=true},3200)
},window,()=>landscape.rotation)
function showTiltControls(){
 for(const button of tiltButtons)button.hidden=false
 $('tiltGuide').hidden=false
 $('padGuide').hidden=true
}
for(const button of tiltButtons)button.onclick=tilt.toggle
$('centerTilt').onclick=tilt.recenter
if(touch||navigator.maxTouchPoints>0)showTiltControls()
let held=new Set(),tapped=new Set(),padWas=[],accumulator=0
let yaw=0,pitch=0,roll=0,pull=0,shake=0,lastTime=performance.now(),ending=0,quality=1
const step=1/90
let elapsedDraw=0,slowFrames=0
function qualityLevel(next){
 quality=clamp(next,.54,1)
 renderer.shadowMap.enabled=quality>.62
 resize()
}
function event(name,r){
 if(['crate','fruit','wall','explode','turbo'].includes(name))fx.burst(name,r)
 if(r.id)return
 if(name==='finish')sound.cue(1)
 sound.event(name)
 if(name==='perfect'||name==='good')display.message(name+'!  x'+r.combo,time,name==='good'?'#62efff':'gold')
 if(name==='lap')display.message((r.lap===3?'Final lap':'Lap 2')+'    '+format(r.splits.at(-1)),time)
 if(name==='explode'||name==='wall'||name==='land')shake=name==='explode'?.39:.116
 if(name==='finish')ending=time
}
function resize(){
 const width=view.clientWidth,height=view.clientHeight
 if(!width||!height)return
 let pixels=Math.min(1.65,devicePixelRatio,Math.sqrt(2800000/(width*height)))
 renderer.setPixelRatio(pixels*quality);renderer.setSize(width,height,false)
 camera.aspect=width/height;camera.updateProjectionMatrix()
 display.resize()
 if(mode==='pause'||mode==='help'||mode==='install'){
  display.draw(race,time,touch)
  render(clamp(race.p.speed/30),pull,quality)
 }
}
function clearInput(){
 held.clear();tapped.clear()
 document.querySelectorAll('.down').forEach(b=>b.classList.remove('down'))
}
function show(next){
 mode=next
 $('home').hidden=next!=='menu'
 $('film').hidden=next!=='film'
 $('overlay').hidden=!['help','pause','install'].includes(next)
 $('installPanel').hidden=next!=='install'
 $('pausePanel').hidden=next!=='pause'
 $('helpPanel').hidden=next!=='help'
 $('results').hidden=next!=='results'
 $('pause').hidden=next!=='race'
 $('controls').hidden=next!=='race'||!touch
 clearInput()
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
}
function fresh(start=false){
 race=new Race(event);fx.reset(race);display.clear()
 yaw=path(-7).yaw;pitch=-.065;roll=pull=shake=0;accumulator=0
 sound.cue(-1)
 if(start){sound.start();sound.cue(0);race.start();landscape.startRace()}
 show(start?'race':'menu')
}
function pause(){
 if(mode!=='race'||race.state==='finished')return
 previous=race.state;race.state='paused';show('pause');sound.suspend(true);sound.update(race);sound.event('select')
}
function resume(){
 if(mode!=='pause')return
 race.state=previous;show('race');sound.suspend(false);sound.event('select')
}
function help(){show('help');sound.event('select')}
function closeHelp(){show(race.state==='paused'?'pause':'menu')}
function icon(button,name,label){
 $(button).querySelector('use').setAttribute('href','#'+name)
 $(button).title=label;$(button).setAttribute('aria-label',label)
}
function mute(){
 sound.toggle();icon('volume',sound.enabled?'soundIcon':'mutedIcon',sound.enabled?'Mute':'Unmute')
 $('soundToggle').textContent=sound.enabled?'Sound on':'Sound off'
 $('flyby').muted=!sound.enabled
}
$('start').onclick=$('restart').onclick=$('again').onclick=()=>fresh(true)
$('quit').onclick=$('back').onclick=()=>fresh()
$('pause').onclick=pause;$('resume').onclick=resume
$('help').onclick=$('instructions').onclick=help;$('closeHelp').onclick=closeHelp
$('volume').onclick=$('soundToggle').onclick=mute
$('overlay').onclick=e=>{
 if(e.target!==$('overlay'))return
 if(mode==='install')closeInstall()
 else if(mode==='help')closeHelp()
 else resume()
}
$('fullscreen').hidden=!document.fullscreenEnabled
$('fullscreen').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}
}
document.addEventListener('fullscreenchange',()=>icon('fullscreen',document.fullscreenElement?'reduce':'enlarge',document.fullscreenElement?'Exit full screen':'Full screen'))
const movie=$('flyby')
function skip(){movie.pause();show('menu')}
$('preview').onclick=()=>{
 if(!movie.src)movie.src=preview
 show('film');movie.currentTime=0;movie.muted=!sound.enabled
 movie.play().catch(skip)
}
$('skip').onclick=movie.onended=skip
function action(code){
 if(mode==='install'){if(code==='Escape')closeInstall();return}
 if(mode==='film'){if(['Escape','Enter','Space'].includes(code))skip();return}
 if(code==='KeyM'){mute();return}
 if(code==='Escape'||code==='KeyP'){
  if(mode==='help')closeHelp()
  else if(mode==='pause')resume()
  else if(mode==='race')pause()
  else if(mode==='results')fresh()
  return
 }
 if(code==='Enter'){
  if(mode==='help')closeHelp()
  else if(mode==='pause')resume()
  else if(mode==='menu'||mode==='results')fresh(true)
 }
 if(mode==='race'){held.add(code);tapped.add(code)}
}
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return
 if((e.code==='Enter'||e.code==='Space')&&document.activeElement?.tagName==='BUTTON')return
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Enter'].includes(e.code))e.preventDefault()
 if(!e.repeat)action(e.code)
})
window.addEventListener('keyup',e=>held.delete(e.code))
window.addEventListener('blur',()=>{clearInput();pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();pause();sound.suspend(true);movie.pause()}else if(mode==='film')movie.play().catch(skip);else if(mode==='results')sound.suspend(false)})
new ResizeObserver(resize).observe($('stage'))
window.addEventListener('pointerdown',e=>{
 if(e.pointerType==='touch'&&!touch){touch=true;showTiltControls();if(mode==='race')$('controls').hidden=false}
})
for(let b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{
  e.preventDefault();b.setPointerCapture(e.pointerId)
  b.classList.add('down');action(b.dataset.key)
 }
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>{held.delete(b.dataset.key);b.classList.remove('down')}
 b.oncontextmenu=e=>e.preventDefault()
}
function inputs(){
 let pad=navigator.getGamepads?.()?.[0]
 const down=i=>!!pad?.buttons[i]?.pressed
 if(down(9)&&!padWas[9])action(mode==='menu'||mode==='results'?'Enter':'Escape')
 if(down(0)&&!padWas[0]&&mode==='menu')action('Enter')
 let analog=pad?.axes[0]||0
 let keys={
  turn:(held.has('ArrowRight')||held.has('KeyD')||down(15)?1:0)-(held.has('ArrowLeft')||held.has('KeyA')||down(14)?1:0),
  gas:held.has('KeyW')||held.has('ArrowUp')||down(7),
  brake:held.has('KeyS')||held.has('ArrowDown')||down(6),
  drift:held.has('ShiftLeft')||held.has('ShiftRight')||down(0)||down(5),
  hop:tapped.has('ShiftLeft')||tapped.has('ShiftRight')||down(0)&&!padWas[0]||down(5)&&!padWas[5],
  chain:tapped.has('KeyX')||down(1)&&!padWas[1]||down(4)&&!padWas[4],
  use:tapped.has('Space')||down(2)&&!padWas[2],
  rear:held.has('KeyC')||down(3)
 }
 if(Math.abs(analog)>.14)keys.turn=analog
 if(!keys.turn)keys.turn=tilt.turn
 if(mode==='race'&&touch&&!$('centerTilt').hidden)$('centerTilt').style.setProperty('--lean',Math.round(tilt.turn*36)+'deg')
 padWas=pad?.buttons.map(b=>b.pressed)||[]
 return keys
}
function pose(dt,keys){
 const p=race.p,grid=race.state==='menu'||race.state==='count',rear=keys.rear&&mode==='race'
 const base=path(p.s),speed=clamp(p.speed/29),look=path(p.s+5.4)
 const finish=race.state==='finished',portrait=camera.aspect<1
 const desired=base.yaw+delta(look.yaw-base.yaw)*.53-p.steer*.124
 yaw+=delta(desired-yaw)*(1-Math.exp(-dt*9))
 let slope=clamp(Math.atan((path(p.s+20).p.y-path(p.s-11).p.y)/31),-.153,.153)
 pitch=damp(pitch,grid?-.063:slope*.64-.168-p.hop*.012,6.5,dt)
 roll=damp(roll,grid?0:-p.steer*.046-clamp(curveAhead(p.s+3),-.04,.04)*1.02*speed,5.2,dt)
 pull=damp(pull,p.boost>0?1:0,p.boost?7:3.2,dt)
 shake*=Math.exp(-dt*7)
 const fov=grid?59:56+speed*5+pull*6
 camera.fov=damp(camera.fov,portrait?fov+15:fov,6.4,dt);camera.updateProjectionMatrix()
 let distance=(grid?8.3:9.16+speed*.93+pull*.7)*(portrait?1.12:1)
 const height=(grid?3.31:4.11+speed*.63)+p.hop*.77
 let a=rear?base.yaw+Math.PI:yaw
 const focus=base.loc(p.x,height)
 let x=Math.sin(a)*distance,z=Math.cos(a)*distance
 if(finish){
  let orbit=Math.min(1,(time-ending)*.56)
  a=base.yaw+orbit*2.67+.21*Math.sin((time-ending)*1.7)
  x=Math.sin(a)*6.27;z=Math.cos(a)*6.27
  focus.y=base.p.y+2.7;pitch=-.174;roll=-.053
 }
 camera.position.copy(focus)
 camera.position.x+=x+(Math.random()-.5)*shake
 camera.position.z+=z
 camera.position.y+=(Math.random()-.5)*shake+(grid?Math.sin(time*.8)*.038:-slope*distance*.58)
 camera.rotation.set(rear?-.15:pitch,a-(finish?.398:0),rear?0:roll,'YXZ')
 for(const r of race.cars){
  const kart=models[r.id],k=path(r.s),g=kart.g
  const sep=gap(r.s,p.s)
  g.visible=!r.id||Math.abs(sep)<123&&(finish||rear?sep<3:sep>-2.36||Math.abs(r.x-p.x)>4.5)
  if(!g.visible)continue
  g.position.copy(k.loc(r.x,.016+r.hop))
  let slip=r.steer*.24+r.drift*.34+clamp(r.side*.014,-.17,.17)
  let tilt=r.hop?clamp(r.vy*.025,-.22,.27):k.slope
  g.rotation.set(tilt,k.yaw-slip+r.spin*Math.PI*3.42,-r.steer*.051,'YXZ')
  kart.animate(r,time,clamp(r.speed/34))
 }
 world(p.s,camera,time)
 fx.update(race,dt,time)
}
function scores(){
 if(mode!=='results'){
  show('results')
  $('rankings').innerHTML=Array.from({length:8},()=>'<li><em></em><span></span><b></b></li>').join('')
  $('times').textContent=race.p.splits.map((s,i)=>'Lap '+(i+1)+'  '+format(s)).join('    ·    ')
 }
 race.order.forEach((r,i)=>{
  const li=$('rankings').children[i]
  li.className=r.id?'':'you'
  li.children[0].textContent=i+1
  li.children[1].textContent=drivers[r.id]+(r.id?'':'  ★')
  li.children[2].textContent=r.time?format(r.time):'Racing'
 })
}
let since=0,frames=0
function frame(now){
 let dt=clamp((now-lastTime)*.001,.001,.12)
 lastTime=now
 requestAnimationFrame(frame)
 if(document.hidden||mode==='film')return
 if(dt>.066 && mode!=='help' && mode!=='pause')slowFrames++
 else slowFrames=Math.max(0,slowFrames-1)
 if(slowFrames===5&&quality>.57){qualityLevel(.55);slowFrames=0}
 elapsedDraw+=dt
 if(!['help','pause','install'].includes(mode))time+=dt
 accumulator+=dt
 if(accumulator<step)return
 let keys=inputs()
 while(accumulator>=step){
  race.step(step,keys)
  tapped.clear();keys.hop=keys.chain=keys.use=false
  accumulator-=step
 }
 sound.update(race)
 if(mode==='pause'||mode==='help'||mode==='install')return
 if(mode==='race'&&race.state==='finished'||mode==='results')scores()
 pose(Math.min(.12,elapsedDraw),keys)
 elapsedDraw=0
 display.draw(race,time,touch)
 render(clamp(race.p.speed/30),pull,quality)
 since+=dt;frames++
 if(since>2.5){
  if(frames/since<42&&quality>.57)qualityLevel(quality-.12)
  else if(frames/since>56&&quality<.98&&mode==='menu')qualityLevel(quality+.07)
  since=frames=0
 }
}
resize();fresh();pose(.017,{});render(clamp(race.p.speed/30),pull,quality)
$('loading').hidden=true
lastTime=performance.now()
requestAnimationFrame(frame)
