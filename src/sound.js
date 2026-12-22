import startClip from '../assets/start.mp3'
import finishClip from '../assets/finish.mp3'
export class Mixer{
 constructor(){
  this.enabled=true
  this.clips=[new Audio(startClip),new Audio(finishClip)]
  for(const clip of this.clips)clip.volume=.74
 }
 cue(index){
  this.clip?.pause()
  this.clip=this.clips[index]
  if(this.clip){
   this.clip.currentTime=0
   this.clip.play().catch(()=>{this.clip=null})
  }
 }
 suspend(on){
  if(!this.clip||this.clip.ended)return
  if(on)this.clip.pause()
  else this.clip.play().catch(()=>{})
 }
 start(){
  if(this.ctx){this.ctx.resume().catch(()=>{});return}
  if(!window.AudioContext)return
  let a=this.ctx=new AudioContext()
  let master=this.master=a.createGain()
  master.gain.value=this.enabled?.49:0
  master.connect(a.destination)
  let engine=this.engine=a.createOscillator()
  engine.type='sawtooth'
  let f=this.filter=a.createBiquadFilter()
  f.type='lowpass';f.frequency.value=415
  let amp=this.motor=a.createGain()
  amp.gain.value=0
  engine.connect(f).connect(amp).connect(master)
  engine.start()
  let sub=this.sub=a.createOscillator()
  sub.type='triangle';sub.connect(amp);sub.start()
  this.buffer=a.createBuffer(1,a.sampleRate,a.sampleRate)
  const data=this.buffer.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1
  this.beat=0;this.next=a.currentTime
 }
 toggle(){
  this.enabled=!this.enabled;this.start()
  for(let clip of this.clips)clip.muted=!this.enabled
  if(this.ctx)this.master.gain.setTargetAtTime(this.enabled?.49:0,this.ctx.currentTime,.028)
 }
 tone(from,to,len,vol,type='sine',delay=0){
  if(!this.ctx||!this.enabled)return
  const a=this.ctx,t=a.currentTime+delay
  let o=a.createOscillator(),v=a.createGain()
  o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+len)
  v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(vol,t+.009);v.gain.exponentialRampToValueAtTime(.0001,t+len)
  o.connect(v).connect(this.master);o.start(t);o.stop(t+len+.01)
 }
 noise(len,vol,freq){
  if(!this.ctx||!this.enabled)return
  let a=this.ctx,t=a.currentTime,o=a.createBufferSource(),v=a.createGain(),f=a.createBiquadFilter()
  f.type='bandpass';f.frequency.setValueAtTime(freq,t);f.frequency.exponentialRampToValueAtTime(freq*.32,t+len)
  o.buffer=this.buffer;v.gain.setValueAtTime(vol,t);v.gain.exponentialRampToValueAtTime(.0001,t+len)
  o.connect(f).connect(v).connect(this.master);o.start();o.stop(t+len)
 }
 event(name){
  if(this.clip&&!this.clip.ended&&['tick','go','finish'].includes(name))return
  switch(name){
   case 'tick':this.tone(482,482,.32,.43,'square');break
   case 'go':this.tone(965,965,.75,.52,'square');break
   case 'select':this.tone(540,1050,.14,.26,'triangle');break
   case 'clear':case 'fruit':case 'crate':case 'ready':
    this.tone(490,1090,.16,.4);this.tone(741,1661,.2,.28,'triangle',.083);break
   case 'use':this.tone(230,58,.25,.52,'sawtooth');break
   case 'explode':this.noise(.92,1.5,540);this.tone(122,24,.63,.78);break
   case 'wall':case 'land':this.noise(.24,.9,520);this.tone(141,32,.26,.47);break
   case 'hop':this.tone(116,352,.14,.32,'triangle');break
   case 'turbo':this.noise(.89,.76,2300);this.tone(80,419,.49,.38,'triangle');break
   case 'lap':case 'finish':
    ;(name==='lap'?[587,740,880]:[587,740,880,1175,880,1175,1480,1760]).forEach((f,i)=>this.tone(f,f,.55,.42,'triangle',i*.127))
  }
 }
 update(race){
  if(!this.ctx)return
  const a=this.ctx,t=a.currentTime,r=race.p,run=['running','count','finished'].includes(race.state)
  if(this.clip===this.clips[0]&&!this.clip.ended&&run){
   const expected=race.state==='count'?3.4-race.count:3.4+race.time
   if(Math.abs(this.clip.currentTime-expected)>.3&&expected<5.6)this.clip.currentTime=expected
  }
  const speed=Math.abs(r.speed),rpm=43+speed*2.5+(speed%11)*2.66+(race.state==='count'?race.rev*74:0)+Math.sin(t*36)*1.9
  this.motor.gain.setTargetAtTime(run?(race.state==='finished'?.038:race.state==='count'?.057:.14):0,t,.045)
  this.engine.frequency.setTargetAtTime(rpm,t,.043)
  this.sub.frequency.setTargetAtTime(rpm*.5,t,.073)
  this.filter.frequency.setTargetAtTime(180+speed*11+(r.boost?280:0),t,.09)
  if(!this.enabled||race.state!=='running'||race.time<2.06)return
  if(r.drift&&Math.random()<.18)this.noise(.19,.23,1900)
  if(t>=this.next){
   // A plucked minor-scale melody over syncopated hand drums.
   const i=this.beat++%64,n=i%16
   let root=[146.83,130.81,146.83,110][i>>4]
   if(n%4===0||n===11)this.tone(173,44,.24,.48)
   if(n%4===2||n===9)this.noise(.085,.19,5100)
   if(n%8===4)this.noise(.18,.31,1300)
   if(n%4===0||n===7)this.tone(root*.5,root*.5,.36,.25,'triangle')
   let note=[0,0,1,4,5,null,4,1,0,null,7,null,8,7,5,null][(n+(i>=32?6:0))%16]
   if(note!==null){
    let f=root*2*Math.pow(2,note/12)
    this.tone(f*1.015,f,.27,.147,'triangle')
    this.tone(f*2,f*2,.15,.039,'sine',.06)
   }
   this.next=Math.max(this.next+.123,t+.038)
  }
 }
}
