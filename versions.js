/* Private to this browser profile. These entries are never served by the offline worker. */
const MealVersions=(()=>{
 const bucket='mp-history-v3',prefix=new URL('./_local_versions/',location.href).href;
 const day=()=>new Date().toLocaleDateString('sv-SE');
 let queue=Promise.resolve();
 function store(raw,reason='Änderung',kind='edit'){
   if(!raw)return Promise.resolve();
   const job=queue.then(async()=>{
     const cache=await caches.open(bucket),now=Date.now();
     const keys=await cache.keys();
     const put=(name)=>cache.put(prefix+name,new Response(raw,{headers:{
       'Content-Type':'application/json','X-Saved':String(now),'X-Reason':encodeURIComponent(reason)
     }}));
     if(kind==='initial'){
       if(!keys.some(k=>k.url===prefix+'initial'))await put('initial');
       return;
     }
     const daily='day-'+day();
     if(!keys.some(k=>k.url===prefix+daily))await put(daily);
     const group=kind+'-';
     await put(group+now+'-'+crypto.randomUUID());
     for(const [tag,n] of [['day-',14],[group,kind==='edit'?12:6]]){
       const list=(await cache.keys()).filter(k=>k.url.startsWith(prefix+tag)).sort((a,b)=>b.url.localeCompare(a.url));
       for(const old of list.slice(n))await cache.delete(old);
     }
   });
   queue=job.catch(()=>{const el=$('#versionWarning');if(el)el.hidden=false});
   return job;
 }
 async function list(){
   await queue;
   const cache=await caches.open(bucket);
   const result=[];
   for(const key of await cache.keys()){
     if(!key.url.startsWith(prefix))continue;
     const r=await cache.match(key);
     if(!r)continue;
     const time=Number(r.headers.get('X-Saved'));
     const reason=key.url.endsWith('/initial')?'Erster Stand in Version 3':key.url.startsWith(prefix+'day-')?'Tagesstand':decodeURIComponent(r.headers.get('X-Reason'));
     result.push({key,time,reason});
   }
   return result.sort((a,b)=>b.time-a.time);
 }
 async function open(){
   show('Versionsverlauf','<p>Lokale Sicherungen werden geladen …</p>','versions');
   try{
     const items=await list();
     if(modal?.kind!=='versions')return;
     show('Versionsverlauf','<p class="muted">Nur auf diesem Gerät. Bis zu 14 Tagesstände, 12 Änderungen und 6 zusätzliche Sicherungen. Beim Löschen der Websitedaten geht auch dieser Verlauf verloren.</p>'+
       (items.map(({reason,time},i)=>'<div class="card"><strong>'+esc(reason)+'</strong><p>'+new Date(time).toLocaleString('de-DE')+'</p><div class="actions"><button data-recover="'+i+'">Wiederherstellen</button><button class="ghost" data-download="'+i+'">JSON sichern</button></div></div>').join('')||'<p>Noch keine Sicherungen vorhanden.</p>'),'versions');
     for(const button of document.querySelectorAll('#sheet [data-recover],#sheet [data-download]')){
       button.onclick=async()=>{
         try{
           const item=items[button.dataset.recover??button.dataset.download];
           const response=await (await caches.open(bucket)).match(item.key);
           if(!response)throw Error('Sicherung nicht mehr verfügbar.');
           const obj=JSON.parse(await response.text());
           if(button.dataset.download!==undefined){
             const link=document.createElement('a');
             link.href=URL.createObjectURL(new Blob([JSON.stringify({version:2,state:obj})],{type:'application/json'}));
             link.download='Mealprep-'+item.time+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);return;
           }
           await replace(obj,'Stand vom '+new Date(item.time).toLocaleString('de-DE'));
         }catch(e){toast(e.message)}
       };
     }
   }catch{if(modal?.kind==='versions')show('Versionsverlauf','<p>Speicher nicht verfügbar. Verwende den JSON-Export.</p>','versions')}
 }
 async function replace(obj,label){
   const next=M.importBackup(obj);
   if(!confirm(label+' übernehmen? Das ersetzt den gesamten aktuellen Stand. Bei aktivem Sync wird die Änderung auch übertragen.'))return;
   const before=localStorage.getItem(M.KEY);
   await store(before,'Vor Wiederherstellung','safety');
   if(localStorage.getItem(M.KEY)!==before)throw Error('Stand hat sich geändert. Bitte erneut versuchen.');
   M.save(next,{restore:true});storageOK=true;s=next;tab='home';filter='all';shopMode='week';shopId='';close(false);render();toast('Stand übernommen.');
 }
 return {store,open,replace};
})();
