import assert from 'node:assert/strict'
import {createTilt, screenTilt, steeringAmount} from '../src/tilt.js'
import {Race} from '../src/race.js'

function mockPhone(angle) {
  const phone = new EventTarget()
  const orientation = new EventTarget()
  orientation.angle = angle
  phone.screen = {orientation}
  phone.document = new EventTarget()
  phone.DeviceOrientationEvent = {}
  phone.isSecureContext = true
  phone.read = (beta, gamma) => {
    const event = Object.assign(new Event('deviceorientation'), {beta, gamma})
    phone.dispatchEvent(event)
  }
  return phone
}

assert.equal(screenTilt(null, 0, 0), null)
assert.equal(screenTilt(0, NaN, 0), null)
assert.equal(steeringAmount(-2), 0)
assert.equal(steeringAmount(23), 1)
assert.equal(steeringAmount(-50), -1)
assert.ok(steeringAmount(12) > 0 && steeringAmount(12) < 1)

// Test steering all the way through the driving physics on a straight section.
for (const [angle, beta, gamma] of [[0, 34, 32], [90, 28, -56], [270, -28, 56], [-90, -28, 56], [180, -34, -32]]) {
  const phone = mockPhone(angle)
  let status
  const tilt = createTilt(state => { status = state }, phone)
  await tilt.toggle()
  phone.read(null, null)
  assert.equal(status, 'waiting')
  const landscape = angle % 180 !== 0
  const lean = sign => phone.read(landscape ? beta * sign : beta, landscape ? gamma : gamma * sign)
  lean(0)
  assert.equal(status, 'on')
  assert.equal(tilt.turn, 0)
  for (const sign of [-1, 1]) {
    lean(sign)
    assert.equal(tilt.turn, sign)
    const race = new Race()
    const player = race.p
    player.speed = 24
    for (let i = 0; i < 25; i++) race.drive(player, {gas:true, turn:tilt.turn}, 0, 1/90)
    assert.equal(Math.sign(player.side), sign)
  }
  tilt.recenter()
  assert.equal(tilt.turn, 0)
  lean(0)
  assert.equal(tilt.turn, -1)
  await tilt.toggle()
  lean(1)
  assert.equal(tilt.turn, 0)
  assert.equal(status, 'off')
}

const phone = mockPhone(0)
let status
const tilt = createTilt(state => { status = state }, phone)
phone.DeviceOrientationEvent.requestPermission = async () => 'denied'
await tilt.toggle()
assert.equal(status, 'off')
phone.DeviceOrientationEvent.requestPermission = async () => { throw new Error('blocked') }
await tilt.toggle()
assert.equal(status, 'off')
phone.DeviceOrientationEvent.requestPermission = async () => 'granted'
await tilt.toggle()
phone.read(0, 6)
phone.read(0, 8)
assert.equal(tilt.turn, 0)
phone.read(0, 31)
assert.equal(tilt.turn, 1)
phone.screen.orientation.angle = 90
phone.screen.orientation.dispatchEvent(new Event('change'))
assert.equal(tilt.turn, 0)
phone.read(-4, -35)
await new Promise(resolve => setTimeout(resolve, 380))
phone.read(-28, -35)
assert.equal(tilt.turn, -1)
phone.document.hidden = true
phone.document.dispatchEvent(new Event('visibilitychange'))
assert.equal(tilt.turn, 0)
phone.document.hidden = false
phone.document.dispatchEvent(new Event('visibilitychange'))
phone.read(8, -30)
assert.equal(tilt.turn, 0)
await tilt.toggle()
phone.isSecureContext = false
await tilt.toggle()
assert.equal(status, 'off')
console.log('Tilt steering passed for portrait, landscape, rotation, centering, permissions and tab visibility.')
