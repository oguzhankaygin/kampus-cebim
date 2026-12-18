const cacheName='kampus-cebim-v5'
const assets=['./','./index.html','./app.js','./stil.css','./manifest.webmanifest','./ikon.svg','./192.png','./512.png',
  './lib/veri.js','./lib/hesap.js','./lib/paylas.js','./lib/claude.js','./lib/rapor.js','./lib/aktar.js','./lib/zam.js']
self.addEventListener('install',event=>event.waitUntil(
  caches.open(cacheName).then(cache=>cache.addAll(assets))
))
self.addEventListener('activate',event=>event.waitUntil(
  caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('kampus-cebim-')&&k!==cacheName).map(k=>caches.delete(k))))
))
self.addEventListener('fetch',event=>{
  if(event.request.method==='GET' && event.request.url.startsWith(self.registration.scope))
    event.respondWith(caches.open(cacheName).then(async cache=>await cache.match(event.request) || fetch(event.request)))
})
