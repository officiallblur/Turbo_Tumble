import {chromium} from 'playwright-core'
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {serveGame} from '../server.mjs'

// Simulate a second release on the same origin, without modifying the build.
const worker = readFileSync('public/sw.js','utf8')
let nextRelease = false
const server = createServer((req,res) => {
  if (nextRelease && req.url === '/sw.js') {
    res.writeHead(200, {'Content-Type':'text/javascript','Cache-Control':'no-cache'})
    return res.end(worker.replace(/[a-f0-9]{20}/, 'new-release'))
  }
  serveGame(req,res)
})
// Use a temporary regular profile. Private browsing disables PWA installation.
const context = await chromium.launchPersistentContext('', {
  channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader'],
  viewport:{width:844,height:390},hasTouch:true,isMobile:true,
  userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'
})
try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const url = 'http://127.0.0.1:' + server.address().port
  const errors = []
  context.on('page', page => page.on('pageerror', error => errors.push(error.message)))
  const page = await context.newPage()
  // Exercise the manual Safari guide even if Edge offers an installation event.
  await page.addInitScript(() => addEventListener('beforeinstallprompt', event => {
    if (event.isTrusted) {event.preventDefault();event.stopImmediatePropagation()}
  }))
  await page.goto(url)
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  const cdp = await context.newCDPSession(page)
  const {installabilityErrors} = await cdp.send('Page.getInstallabilityErrors')
  assert.deepEqual(installabilityErrors, [])
  const manifest = await page.evaluate(async () =>
    (await fetch(document.querySelector('link[rel=manifest]').href)).json())
  assert.equal(manifest.display, 'standalone')
  assert.equal(manifest.orientation, 'landscape')
  for (const icon of manifest.icons) {
    const png = Buffer.from(await (await fetch(url + icon.src)).arrayBuffer())
    assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),icon.sizes)
  }
  await page.screenshot({path:'checks/pwa-menu.png'})
  await page.tap('#install')
  await page.waitForSelector('#installPanel')
  assert.match(await page.innerText('#installGuide'), /Add to Home Screen/)
  assert.equal(await page.innerText('#saveStatus'), 'Ready offline')
  await page.screenshot({path:'checks/pwa-guide.png'})
  await page.tap('#closeInstall')
  // A synthetic browser prompt tests the one-click path without installing on the host.
  await page.evaluate(() => {
    const offer = new Event('beforeinstallprompt',{cancelable:true})
    offer.prompt = async () => { window.promptShown = navigator.userActivation.isActive }
    offer.userChoice = Promise.resolve({outcome:'accepted'})
    window.dispatchEvent(offer)
  })
  await page.tap('#install')
  await page.waitForSelector('#install',{state:'hidden'})
  assert.equal(await page.evaluate(() => window.promptShown),true)
  await page.close()
  console.log('Manifest, browser installability, icon sizes, iPhone guide and simulated install prompt passed.')

  await context.setOffline(true)
  const app = await context.newPage()
  await app.addInitScript(() => Object.defineProperty(navigator,'standalone',{value:true}))
  const launch = await app.goto(url + manifest.start_url)
  assert.ok(launch.fromServiceWorker())
  await app.waitForSelector('#start')
  assert.ok(await app.isHidden('#install'))
  assert.equal(await app.textContent('#saveStatus'),'Ready offline')
  assert.equal(await app.textContent('#offline'),'Playing offline')
  await app.tap('#preview')
  await app.waitForFunction(() => document.querySelector('#flyby').currentTime > 0)
  await app.tap('#skip')
  await app.tap('#start')
  await app.waitForSelector('#pause')
  console.log('Fresh offline launch, standalone menu, preview playback and race start passed.')

  await context.setOffline(false)
  nextRelease = true
  await app.evaluate(async () => {
    await caches.open('unrelated')
    await (await navigator.serviceWorker.ready).update()
  })
  await app.waitForFunction(async () => !!(await navigator.serviceWorker.ready).waiting)
  assert.ok(await app.isHidden('#update'))
  assert.ok(await app.isVisible('#pause'))
  await app.tap('#pause')
  await app.tap('#quit')
  await app.waitForSelector('#update')
  await Promise.all([app.waitForEvent('load'),app.tap('#update')])
  await app.waitForSelector('#start')
  await app.waitForFunction(() => document.querySelector('#offline').textContent === 'Ready offline')
  assert.deepEqual(await app.evaluate(async () => (await caches.keys()).sort()),
    ['turbo-tumble-new-release','unrelated'])
  await context.setOffline(true)
  const relaunch = await app.goto(url + '/index.html?from=shortcut')
  assert.ok(relaunch.fromServiceWorker())
  await app.waitForSelector('#start')
  assert.deepEqual(errors,[])
  console.log('Deferred update, scoped cache cleanup and offline relaunch passed.')
} finally {
  server.close()
  await context.close()
}
