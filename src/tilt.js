const radians = Math.PI / 180
const deadZone = 2.5
const fullTurn = 23

// Project gravity onto the screen's right edge. The sensors use the phone's
// natural axes even when the display is rotated into landscape.
export function screenTilt(beta, gamma, angle) {
  if (!Number.isFinite(beta) || !Number.isFinite(gamma)) return null
  const b = beta * radians, g = gamma * radians, a = angle * radians
  const sideways = Math.cos(b) * Math.sin(g) * Math.cos(a) + Math.sin(b) * Math.sin(a)
  return Math.asin(Math.max(-1, Math.min(1, sideways))) / radians
}

export function steeringAmount(offset) {
  if (Math.abs(offset) <= deadZone) return 0
  return Math.sign(offset) * Math.min(1, (Math.abs(offset) - deadZone) / (fullTurn - deadZone))
}

export function createTilt(onChange, device = window, viewRotation = () => 0) {
  const orientation = device.screen?.orientation
  const screenAngle = () => (orientation?.angle ?? device.orientation ?? 0) + viewRotation()
  let state = 'off', center = null, reading = null, turn = 0
  let angle = screenAngle(), timeout, settle

  function update(next, message = '') {
    state = next
    onChange(next, message)
  }

  function stop(message) {
    clearTimeout(timeout)
    clearTimeout(settle)
    settle = null
    device.removeEventListener('deviceorientation', sample)
    orientation?.removeEventListener?.('change', rotate)
    device.removeEventListener('orientationchange', rotate)
    device.document.removeEventListener('visibilitychange', visibility)
    center = reading = null
    turn = 0
    update('off', message)
  }

  function waitForSensor() {
    clearTimeout(timeout)
    timeout = setTimeout(() => stop('No motion data. Use the steering arrows.'), 4000)
  }

  function rotate() {
    // Let the screen transition settle before taking a new center.
    clearTimeout(timeout)
    clearTimeout(settle)
    angle = screenAngle()
    center = reading = null
    turn = 0
    settle = setTimeout(() => {
      settle = null
      if (angle !== screenAngle()) return rotate()
      if (reading !== null) calibrate()
      else waitForSensor()
    }, 350)
  }

  function visibility() {
    if (device.document.hidden) {
      clearTimeout(timeout)
      clearTimeout(settle)
      settle = null
      turn = 0
      center = reading = null
    } else {
      angle = screenAngle()
      waitForSensor()
    }
  }

  function calibrate() {
    clearTimeout(timeout)
    center = reading
    turn = 0
    update('on', state === 'waiting' ? 'Tilt on. Lower the side you want to steer toward.' : 'Steering centered')
  }

  function sample(event) {
    if (device.document.hidden) return
    if (angle !== screenAngle()) rotate()
    const value = screenTilt(event.beta, event.gamma, angle)
    if (value === null) return
    reading = value
    if (settle) return
    if (center === null) calibrate()
    turn = steeringAmount(reading - center)
  }

  async function toggle() {
    if (state === 'on') return stop('Tilt off')
    if (state !== 'off') return
    const sensor = device.DeviceOrientationEvent
    if (!device.isSecureContext) return stop('Open the HTTPS game link for tilt steering.')
    if (!sensor) return stop('Tilt unavailable. Use the steering arrows.')
    update('waiting', 'Hold your phone steady to set the center.')
    try {
      // iOS requires this request to be made directly from a user gesture.
      if (typeof sensor.requestPermission === 'function' &&
          await sensor.requestPermission() !== 'granted') {
        return stop('Motion access denied. Use the arrows or allow motion in browser settings.')
      }
    } catch {
      return stop('Motion access blocked. Use the steering arrows.')
    }
    angle = screenAngle()
    orientation?.addEventListener?.('change', rotate)
    device.addEventListener('orientationchange', rotate)
    device.document.addEventListener('visibilitychange', visibility)
    device.addEventListener('deviceorientation', sample)
    waitForSensor()
  }

  function recenter() {
    if (state === 'on' && !settle && reading !== null) calibrate()
  }

  return {toggle, recenter, get turn() { return turn }}
}
