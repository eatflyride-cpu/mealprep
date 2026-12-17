/* App shell caching; network-first for HTML and app code so updates are picked up. */
const CACHE='mealprep-shell-v2-20261217-google1',FILES=['./','./index.html','./styles.css?v=3g','./data.js?v=2.6','./model.js?v=2.6','./bring.js?v=2.6','./extras.js?v=2.6','./recipe-library.js?v=2.6','./recipe-transfer.js?v=2.6','./app.js?v=3b','./cloud.js?v=3g','./manifest.webmanifest','./assets/icon-192.png','./assets/icon-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('mealprep-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{const req=event.request;if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin||!req.url.startsWith(self.registration.scope))return;
 if(req.mode==="navigate" && new URL(req.url).search)return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE);try{const res=await fetch(req);if(res.ok)await cache.put(req,res.clone());return res}catch(e){return await cache.match(req,{ignoreSearch:true})||(req.mode==='navigate'?await cache.match('./index.html'):Response.error())}})());
});
