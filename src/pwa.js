const $ = id => document.getElementById(id)

export function setupPwa(openGuide, closeGuide) {
  if (!window.isSecureContext || !document.querySelector('link[rel="manifest"]') ||
      !/^https?:$/.test(location.protocol)) return

  const install = $('install'), update = $('update'), offline = $('offline')
  const standalone = matchMedia('(display-mode: standalone)')
  const appleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  let installed = !!navigator.standalone
  let prompt, applying = false, statusTimeout

  function buttons() {
    install.hidden = installed || standalone.matches || !update.hidden
    $('installNow').hidden = !prompt
    $('installGuide').textContent = prompt
      ? 'Launch the game from your home screen and race offline.'
      : appleMobile
        ? 'In Safari, tap Share, then Add to Home Screen. Turn on Open as Web App if it appears, then tap Add.'
        : /Android/.test(navigator.userAgent)
          ? 'Open the Chrome menu and choose Add to Home screen, then Install.'
          : 'Use the install icon in the address bar or the Install app option in your browser menu. If neither appears, try Chrome or Edge.'
  }

  function status(text, duration = 4000) {
    clearTimeout(statusTimeout)
    offline.textContent = text
    offline.hidden = false
    if (duration) statusTimeout = setTimeout(() => { offline.hidden = true }, duration)
  }

  async function askToInstall() {
    if (!prompt) {
      openGuide()
      return
    }
    const offer = prompt
    prompt = null
    buttons()
    try {
      await offer.prompt()
      const result = await offer.userChoice
      if (result.outcome === 'accepted') {
        installed = true
        buttons()
      }
      closeGuide()
    } catch {
      openGuide()
    }
  }
  install.onclick = $('installNow').onclick = askToInstall
  $('closeInstall').onclick = closeGuide
  $('appIcon').src = '/icons/icon-192.png'
  standalone.addEventListener?.('change', buttons)
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault()
    prompt = event
    buttons()
  })
  window.addEventListener('appinstalled', () => {
    installed = true
    prompt = null
    buttons()
    closeGuide()
    status('Game installed')
  })
  buttons()

  const failed = () => {
    $('saveStatus').textContent = 'Offline play unavailable. Reopen the game online to retry.'
    status('Offline play unavailable')
  }
  if (!('serviceWorker' in navigator)) return failed()
  const workers = navigator.serviceWorker
  const firstVisit = !workers.controller
  if (firstVisit) status('Saving for offline play…', 0)

  workers.addEventListener('controllerchange', () => {
    // Only reload the tab that asked for this update, never another player's race.
    if (!applying) return
    if (!$('home').hidden) location.reload()
    else update.disabled = false
  })
  workers.register('/sw.js', {updateViaCache:'none'}).then(registration => {
    function checkUpdate() {
      if (!registration.waiting || !registration.active) return
      update.hidden = false
      buttons()
    }
    function observeInstall() {
      const worker = registration.installing
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed') checkUpdate()
        if (worker.state === 'redundant' && !registration.active) failed()
      })
    }
    registration.addEventListener('updatefound', observeInstall)
    observeInstall()
    checkUpdate()
    update.onclick = () => {
      if (!registration.waiting) return location.reload()
      applying = true
      update.disabled = true
      registration.waiting.postMessage('apply-update')
    }
    return workers.ready
  }).then(() => {
    $('saveStatus').textContent = 'Ready offline'
    if (!navigator.onLine) status('Playing offline')
    else if (firstVisit || standalone.matches || installed) status('Ready offline')
    window.addEventListener('offline', () => status('Playing offline'))
    window.addEventListener('online', () => status('Back online'))
  }).catch(failed)
}
