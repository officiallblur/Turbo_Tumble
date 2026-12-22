import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const browser = await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
try {
  const page = await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(() => {
    Object.defineProperty(screen.orientation, 'angle', {value:90,configurable:true})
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
  await page.goto(pathToFileURL(resolve('public/index.html')).href)
  await home.waitFor({state:'visible'})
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
  await page.setViewportSize({width:390,height:844})
  await page.waitForSelector('#tiltStatus',{state:'hidden'})
  await snap('tilt-portrait')
  assert.deepEqual(errors,[])
  console.log('Touch controls, permission flow, sensor readings, recenter and pause toggle passed.')
  await page.goto('about:blank')
} finally {
  await browser.close()
}
