/* App shell caching; network-first HTML, immutable versioned assets so updates are picked up. */
const CACHE='mealprep-shell-v500',FILES=['./','./ui50.js?v=5.0','./index.html','./styles.css?v=5.0','./data.js?v=2.6','./diary.js?v=5.0','./model.js?v=5.0','./bring.js?v=2.6','./extras.js?v=5.0','./recipe-library.js?v=5.0','./recipe46.js?v=5.0','./recipe-transfer.js?v=5.0','./nutrition.js?v=5.0','./analytics.js?v=5.0','./analytics-ui.js?v=5.0','./diary-ui.js?v=5.0','./app.js?v=5.0','./versions.js?v=5.0','./catalog.js?v=5.0','./cloud.js?v=5.0','./households.js?v=5.0','./manifest.webmanifest','./assets/icon-192.png','./assets/icon-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('mealprep-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
const shell=new Set(FILES.map(f=>new URL(f,self.registration.scope).href));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url);
 // OAuth callbacks can open the same page with a one-time query string.
 const page=req.mode==='navigate'&&shell.has(url.origin+url.pathname)&&
   [new URL('./',self.registration.scope).pathname,new URL('./index.html',self.registration.scope).pathname].includes(url.pathname);
 if(!page&&!shell.has(req.url))return;
 event.respondWith((async()=>{
   const cache=await caches.open(CACHE);
   const cached=await cache.match(page?'./index.html':req);
   if(cached&&url.searchParams.has('v')&&!page)return cached;
   try{
     const res=await fetch(req);
     if(res.status>=500&&cached)return cached;
     return res;
   }catch(e){return cached||Response.error()}
 })());
});
