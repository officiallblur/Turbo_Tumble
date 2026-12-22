import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
try{
 const page=await browser.newPage({viewport:{width:1366,height:768}})
 const errors=[]
 page.on('pageerror',e=>{console.error(e);errors.push(e)})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());console.log(m.text().slice(0,500))})
 await page.goto(pathToFileURL(resolve('index.html')).href)
 await page.waitForSelector('#loading',{state:'hidden',timeout:10000})
 const snap=async name=>page.screenshot({path:'checks/'+name+'.png',timeout:15000})
 await snap('menu')
 console.log('Home')
 await page.click('#help');await snap('help')
 await page.keyboard.press('Escape')
 await page.click('#preview')
 await page.waitForFunction(()=>document.querySelector('video').currentTime>0,null,{timeout:7000})
 await page.click('#skip')
 console.log('Preview')
 await page.keyboard.press('Enter');await page.keyboard.down('ArrowUp')
 await snap('lights')
 await page.waitForTimeout(6000)
 await snap('race')
 await page.keyboard.press('Escape')
 await snap('pause')
 await page.click('#resume');await page.keyboard.press('Escape')
 await page.click('#restart')
 await page.keyboard.press('Escape');await page.click('#quit')
 await page.setViewportSize({width:844,height:390})
 await snap('mobile')
 await page.setViewportSize({width:390,height:844})
 await snap('portrait')
 assert.deepEqual(errors,[])
 await page.goto('about:blank')
 console.log('OK')
}finally{await browser.close()}
