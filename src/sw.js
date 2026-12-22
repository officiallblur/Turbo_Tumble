// The build injects the exact files and a revision for this deployment.
const prefix = 'turbo-tumble-'
const cacheName = prefix + '__REVISION__'
const assets = __ASSETS__

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    // The immutable game bundle was normally just downloaded by the page.
    // Always refresh the unversioned entry point, manifest and icons.
    await cache.addAll(assets.map(path => new Request(path, {
      cache: path.startsWith('/game-') ? 'force-cache' : 'reload'
    })))
  })())
})

// Leave the old game in place until all tabs close or a player chooses Update.
self.addEventListener('message', event => {
  if (event.data === 'apply-update') event.waitUntil(self.skipWaiting())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName)
      .map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const {request} = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  const path = url.pathname === '/index.html' ? '/' : url.pathname
  if (!assets.includes(path)) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    const cached = await cache.match(path)
    if (cached) return cached
    return fetch(request)
  })())
})
