import {chromium} from 'playwright-core'
import {createServer} from 'node:http'
import {serveGame} from '../server.mjs'
import assert from 'node:assert/strict'

const browser = await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
const server = createServer(serveGame)
try {
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve))
  const page = await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(() => {
    const landscape = screen.width > screen.height
    Object.defineProperty(screen.orientation, 'angle', {value:landscape ? 90 : 0, configurable:true})
    window.lockRequests = []
    Object.defineProperty(screen.orientation, 'lock', {value:landscape ? async direction => {
      window.lockRequests.push({direction,fullscreen:!!document.fullscreenElement})
      if (!document.fullscreenElement) throw new Error('Fullscreen required')
    } : undefined})
    window.access = 'denied'
    window.requested = 0
    DeviceOrientationEvent.requestPermission = async () => {
      window.requested++
      return navigator.userActivation.isActive ? window.access : 'denied'
    }
  })
  const lean = (beta,gamma) => page.evaluate(([beta,gamma]) => {
    window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{beta,gamma}))
  },[beta,gamma])
  const home = page.locator('#tools [data-tilt]')
  const snap = name => page.screenshot({path:'checks/'+name+'.png'})
  await page.goto('http://127.0.0.1:' + server.address().port)
  await home.waitFor({state:'visible'})
  assert.deepEqual(await page.evaluate(()=>window.lockRequests),[{direction:'landscape',fullscreen:false}])
  assert.equal(await page.evaluate(() => window.requested),0)
  await snap('tilt-menu')
  await home.tap()
  await page.getByText(/Motion access denied/).waitFor({state:'visible'})
  assert.equal(await home.getAttribute('aria-pressed'),'false')
  await page.evaluate(() => {window.access='granted'})
  await home.tap()
  await lean(0,-55)
  assert.equal(await home.getAttribute('aria-pressed'),'true')
  await page.tap('#start')
  await page.waitForSelector('#centerTilt')
  if (await page.evaluate(()=>document.fullscreenEnabled)) {
    await page.waitForFunction(()=>window.lockRequests.some(r=>r.direction==='landscape'&&r.fullscreen),null,{timeout:6000})
  }
  await lean(27,-55)
  const indicator = () => document.querySelector('#centerTilt').style.getPropertyValue('--lean')
  await page.waitForFunction(() => document.querySelector('#centerTilt').style.getPropertyValue('--lean')==='36deg')
  await page.tap('#centerTilt')
  await page.waitForFunction(() => document.querySelector('#centerTilt').style.getPropertyValue('--lean')==='0deg')
  await lean(-8,-55)
  await page.waitForFunction(() => document.querySelector('#centerTilt').style.getPropertyValue('--lean')==='-36deg')
  await page.waitForTimeout(3600)
  await snap('tilt-race')
  assert.equal(await page.evaluate(indicator),'-36deg')
  await page.tap('#pause')
  await snap('tilt-pause')
  await page.tap('#pausePanel [data-tilt]')
  assert.equal(await home.getAttribute('aria-pressed'),'false')
  await page.tap('#resume')
  assert.ok(await page.locator('#centerTilt').isHidden())
  await page.tap('[data-key=ArrowLeft]')
  await page.tap('#pause')
  await page.tap('#quit')
  // Open in portrait with native orientation lock unavailable, as in browsers
  // that leave the address bar and document in the phone's upright position.
  await page.setViewportSize({width:390,height:844})
  await page.reload()
  await page.waitForSelector('#tools [data-flip]')
  async function checkView() {
    await page.waitForFunction(() => {
      const canvas = document.querySelector('#game')
      const hud = document.querySelector('#hud')
      const rect = canvas.getBoundingClientRect()
      return canvas.clientWidth > canvas.clientHeight &&
        Math.abs(canvas.width / canvas.height - 844 / 390) < 0.01 &&
        Math.abs(hud.width / hud.height - 844 / 390) < 0.01 &&
        rect.width === innerWidth && rect.height === innerHeight
    })
  }
  await checkView()
  await snap('tilt-portrait')
  await page.tap('#tools [data-flip]')
  await page.waitForSelector('#stage.reverse')
  await snap('tilt-flip')
  await page.evaluate(() => {window.access='granted'})
  await home.tap()
  await lean(0,50)
  await page.tap('#start')
  await page.waitForSelector('#centerTilt')
  await lean(27,50)
  await page.waitForFunction(() => document.querySelector('#centerTilt').style.getPropertyValue('--lean')==='-36deg')
  await page.tap('[data-key=ArrowUp]')
  await page.tap('#pause')
  await page.tap('#pausePanel [data-flip]')
  await page.tap('#resume')
  await lean(0,-50)
  await page.waitForTimeout(450)
  await lean(27,-50)
  await page.waitForFunction(() => document.querySelector('#centerTilt').style.getPropertyValue('--lean')==='36deg')
  await snap('tilt-sideways-race')
  await page.setViewportSize({width:844,height:390})
  await page.evaluate(() => {
    Object.defineProperty(screen.orientation,'angle',{value:90,configurable:true})
    screen.orientation.dispatchEvent(new Event('change'))
  })
  await page.waitForSelector('#stage:not(.sideways)')
  await checkView()
  await page.tap('#pause')
  assert.ok(await page.locator('#pausePanel [data-flip]').isHidden())
  await page.tap('#quit')
  assert.deepEqual(errors,[])
  console.log('Touch controls, permissions, tilt, recenter, sideways play, flip and native landscape passed.')
  await page.goto('about:blank')
} finally {
  server.close()
  await browser.close()
}
