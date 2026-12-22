// Rotate the entire game surface, including touch targets, when the browser
// keeps the viewport upright even with the phone on its side.
export function createLandscape(stage, mobile) {
  const orientation = window.screen.orientation
  const flipButtons = stage.querySelectorAll('[data-flip]')
  let side = 90, rotation = 0, attemptedFullscreen = false

  function layout() {
    const next = mobile && innerHeight > innerWidth ? side : 0
    if (rotation === next) return
    rotation = next
    stage.classList.toggle('sideways', rotation !== 0)
    stage.classList.toggle('reverse', rotation === -90)
    for (const button of flipButtons) button.hidden = rotation === 0
  }

  for (const button of flipButtons) {
    button.onclick = () => {
      side = -side
      layout()
    }
  }

  async function lock() {
    if (!mobile || !orientation?.lock || document.hidden) return
    try {
      await orientation.lock('landscape')
    } catch {
      // Keep the rotated layout if this browser disallows orientation lock.
    }
  }

  function release() {
    try { orientation?.unlock?.() } catch {}
  }

  async function startRace() {
    // Use the Start Race gesture once and respect a subsequent fullscreen exit.
    if (!mobile || attemptedFullscreen || document.fullscreenElement) return
    attemptedFullscreen = true
    if (document.fullscreenEnabled && orientation?.lock) {
      try { await document.documentElement.requestFullscreen() } catch {}
    }
  }

  layout()
  if (mobile) {
    window.addEventListener('resize', layout)
    window.addEventListener('pagehide', release)
    window.addEventListener('pageshow', event => { if (event.persisted) lock() })
    document.addEventListener('fullscreenchange', () => {
      if (document.fullscreenElement) lock()
      else {
        attemptedFullscreen = true
        release()
      }
    })
    lock()
  }

  return {startRace, get rotation() { return rotation }}
}
