const prefix='etoolbox:'+self.registration.scope+':'
const version=prefix+'3'
const files=['./','index.html','script.js','math.mjs','cables.mjs','cable-ui.mjs','cable-calc.mjs','report-docx.mjs','report-ui.mjs','style.css','manifest.webmanifest','180.png','192.png','512.png']
self.oninstall=e=>e.waitUntil(caches.open(version).then(cache=>
  cache.addAll(files.map(path=>new Request(path,{cache:'reload'})))))
self.onmessage=e=>{if(e.data==='activate')e.waitUntil(self.skipWaiting())}
self.onactivate=e=>e.waitUntil((async()=>{
  for(const key of await caches.keys())
    if(key.startsWith(prefix)&&key!==version)await caches.delete(key)
  await self.clients.claim()
})())
self.onfetch=e=>{
  if(e.request.method==='GET')e.respondWith(
    caches.match(e.request,{cacheName:version,ignoreSearch:true}).then(hit=>hit||fetch(e.request)))
}
