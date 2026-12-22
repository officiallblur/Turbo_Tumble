import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
const source=readFileSync('src/main.js','utf8').replace('requestAnimationFrame(frame)\n', '\n')
const tester=source.substring(0,source.lastIndexOf('requestAnimationFrame(frame)'))+`
window.drive=(s,x=0,finish=false)=>{
 if(s<0)fresh(false)
 else{
  fresh(true)
  race.p.s=s;race.p.x=x;race.time=65;race.state='running'
  race.p.speed=27
  for(let r of race.cars.slice(1))r.s=s-35-r.id*6
  race.p.item='rocket'
  if(finish){race.state='finished';time=2;race.p.splits=[70,73,77];race.p.time=220;scores()}
 }
 for(let i=0;i<35;i++)pose(1/40,{})
 display.draw(race,1,false)
 render(clamp(race.p.speed/30),pull,quality)
}
window.drive(-1)
`
const js=await build({stdin:{contents:tester,resolveDir:process.cwd()+'/src'},bundle:true,write:false,loader:{'.png':'dataurl','.mp4':'dataurl','.mp3':'dataurl'}})
let s=readFileSync('index.html','utf8')
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1100,height:620}})
 p.on('pageerror',e=>console.log(e))
 p.on('console',m=>console.log(m.text().slice(0,360)))
 await p.setContent(s.slice(0,s.indexOf('<script>'))+'<script>'+js.outputFiles[0].text+'</script></body></html>')
 await p.evaluate(()=>document.fonts.ready)
 for(const arg of process.argv.slice(2)){
  await p.evaluate(s=>window.drive(+s,0,s==='1900'),arg)
  await p.screenshot({path:'checks/s'+arg+'.png'})
 }
}finally{await browser.close()}
