const cacheName='mp-beta-offline-1';
const files=['./','styles.css?v=3test1','model.js?v=3test1','app.js?v=auto1','cloud.js?v=auto1',
 ...['data','bring','extras','recipe-library','recipe-transfer'].map(n=>'../'+n+'.js?v=2.6')];
const urls=new Set(files.map(p=>new URL(p,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 await cache.addAll([...urls].map(url=>new Request(url,{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const req=e.request;
 if(req.method!=='GET'||!urls.has(req.url))return;
 e.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  try{
   const response=await fetch(req);
   if(response.ok){await cache.put(req,response.clone()).catch(()=>{});return response}
   return await cache.match(req)||response;
  }catch{return await cache.match(req)||Response.error()}
 })());
});
