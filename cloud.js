/* Persistent sign-in with rotating refresh tokens. */
(()=>{
 const base='https://bnhqksiwlghxkedpmbip.supabase.co';
 const apikey='sb_publishable_xQM_mSeoQ76ubhudB5S-DA_MvwHJYma';
 const d=document.createElement('dialog');
 d.id='mealCloud';
 d.setAttribute('aria-labelledby','mpTitle');
 document.body.append(d);
 d.innerHTML=`<div class="row between"><h2 id="mpTitle">Konto & Cloud</h2>
   <button id="mpClose" class="iconbtn ghost" aria-label="Schließen">✕</button></div>
 <div id="mpLogin">
   <p>Auf diesem Gerät bleibst du angemeldet. Deine lokalen Daten bleiben auch nach der Abmeldung auf diesem Gerät.</p>
   <button id="mpGoogle" class="primary">Mit Google anmelden</button>
   <p class="tiny muted">Bei der ersten Anmeldung wird dein Konto angelegt. Wähle einmal den Startstand für den automatischen Abgleich.</p>
 </div>
 <section hidden>
   <strong></strong><p id="mpEmail" class="muted"></p>
   <p id="mpInfo" class="card"></p>
   <button id="mpRead">Jetzt abgleichen</button>
   <p>Einmal pro Gerät den Startstand wählen. Danach erfolgt der Abgleich automatisch. Bei Konflikten ersetzt die gewählte Seite den gesamten anderen Stand inklusive Fotos.</p>
   <button id="mpUpload" class="primary">Hochladen</button>
   <button id="mpLoad">Cloud-Stand laden</button>
   <p class="tiny muted">Lokale Daten bleiben nach der Abmeldung auf diesem Gerät.</p>
   <button id="mpOut" class="ghost">Abmelden</button>
 </section>
 <p role="status" aria-live="polite"></p>
 <button id="mpBackup" class="ghost small">Lokaler Versionsverlauf</button>`;
 const q=x=>d.querySelector(x), msg=q('[role=status]');
 let session=null,row,waiting=false;
 function display(){
   q('#mpLogin').hidden=!!session;q('section').hidden=!session;
   q('strong').textContent=session?.user.name||'Mein Profil';q('#mpEmail').textContent=session?.user.email||'';
   q('#mpInfo').textContent=row===undefined?'Bitte auf „Jetzt abgleichen“ tippen.':row?
     'Cloud · Version '+row.revision+' · '+new Date(row.updated_at).toLocaleString('de-DE')+' · '+row.data.recipes.length+' Rezepte':'Noch keine Daten in der Cloud.';
   d.querySelectorAll('button').forEach(b=>b.disabled=waiting);
   q('#mpLoad').disabled=waiting||!row||!storageOK;
   q('#mpUpload').disabled=waiting||row===undefined||!storageOK;
 }
 function clear(){localStorage.removeItem(authKey);paused=false;session=null;row=undefined;if(tab==='home'&&MealDiary.state(s).owner)render();}
 async function api(path,method='GET',body){
   const headers={apikey,'Content-Type':'application/json'};
   if(session&&!path.includes('/token?'))headers.Authorization='Bearer '+session.access_token;
   if(path.startsWith('/rest'))headers.Prefer='return=representation';
   const token=session?.access_token;
   const res=await fetch(base+path,{method,headers,redirect:'error',body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(25000)});
   if(token&&(session?.access_token!==token||savedSession()?.access_token!==token))throw Error('Sitzung geändert. Bitte neu laden.');
   if(!res.ok){
     if(session&&(res.status===401||(res.status===400&&path.includes('refresh_token')))){clear();throw Error('Sitzung abgelaufen. Bitte erneut anmelden.')}
     if(res.status===409){row=undefined;throw Error('Cloud wurde geändert. Bitte auf „Jetzt abgleichen“ tippen.')}
     const err=await res.json().catch(()=>({})); throw Error('Supabase ('+res.status+'). '+(err.msg||err.error_description||err.message||'Bitte erneut versuchen.').slice(0,160));
   }
   return res.status===204?null:res.json();
 }
 async function run(fn){
   if(waiting)return;
   waiting=true;d.setAttribute("aria-busy","true");display();msg.textContent='Verbindung läuft …';
   try{
     const result=navigator.locks?await navigator.locks.request(M.KEY+'-lock',fn):await fn();
     status(result||'');
   }catch(e){status(e.name==='TypeError'||e.name==='TimeoutError'?'Keine Verbindung · Änderungen bleiben lokal. Neuer Versuch automatisch.':e.message)}
   finally{waiting=false;d.removeAttribute("aria-busy");display()}
 }
 const table='/rest/v1/mealprep_data';
 const snapshotQuery=()=>'?category=eq.settings&item_id=eq.snapshot-v3&user_id=eq.'+session.user.id;
 async function read(){
   row=undefined;
   const r=await api('/rest/v1/rpc/mp4_read','POST',{});
   if(Array.isArray(r))throw Error('Unerwartetes Datenformat. Bitte neu laden.');
   if(r){if(r.deleted_at||r.user_id!==session.user.id)throw Error('Stand nicht verfügbar.');M.importBackup(r.data)}
   row=r||null;
 }
 // The PKCE verifier lives only in the tab that started OAuth.
 const pendingKey='mp.prod.google.pkce.v1:'+base;
 const encode=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
 const redirect=new URL('./',location.href);
 q('#mpGoogle').onclick=()=>run(async()=>{
   if(!window.isSecureContext||!crypto.subtle||!/^https?:$/.test(redirect.protocol))
     throw Error('Öffne Mealprep über HTTPS in Safari oder Chrome.');
   if(!storageOK)throw Error('Bitte sichere zuerst deine lokalen Daten und prüfe den Browserspeicher.');
   const authSettings=await api('/auth/v1/settings');
   if(authSettings.external?.google!==true)throw Error('Google ist bei Supabase noch nicht aktiviert.');
   const verifier=encode(crypto.getRandomValues(new Uint8Array(32)));
   const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier));
   const url=new URL('/auth/v1/authorize',base);
   url.search=new URLSearchParams({provider:'google',redirect_to:redirect.href,
     code_challenge:encode(new Uint8Array(digest)),code_challenge_method:'s256',prompt:'select_account'});
   sessionStorage.setItem(pendingKey,JSON.stringify({verifier,created:Date.now(),redirect:redirect.href}));
   location.assign(url.href);
   return 'Weiter zu Google …';
 });
 async function finishLogin(){
   const params=new URLSearchParams(location.search);
   const hash=new URLSearchParams(location.hash.slice(1));
   const code=params.get('code');
   const failed=params.has('error')||params.has('error_code')||hash.has('error');
   if(!code&&!failed&&!hash.has('access_token'))return;
   history.replaceState(history.state,'',location.pathname);
   window.openMealCloud();
   await run(async()=>{
     const pending=JSON.parse(sessionStorage.getItem(pendingKey)||'null');
     sessionStorage.removeItem(pendingKey);
     if(failed)throw Error('Google-Anmeldung abgebrochen oder abgelehnt. Bitte erneut versuchen.');
     if(!code||!pending?.verifier||pending.redirect!==redirect.href||Date.now()-pending.created>900000)
       throw Error('Anmeldung bitte im selben Browser und Tab neu starten.');
     const auth=await api('/auth/v1/token?grant_type=pkce','POST',{auth_code:code,code_verifier:pending.verifier});
     if(!auth.access_token||!auth.user?.id||!auth.user.email)throw Error('Anmeldung fehlgeschlagen. Bitte erneut versuchen.');
     remember(auth);
     return sync();
   });
 }
 const authKey=M.KEY+'-session',metaKey=M.KEY+'-sync';
 const banner=$('#syncStatus');
 const savedSession=()=>{
   try{
     const v=JSON.parse(localStorage.getItem(authKey));
     return v?.user?.id&&v.access_token?v:null;
   }catch{return null}
 };
 const meta=()=>{try{return JSON.parse(localStorage.getItem(metaKey)||'null')}catch{return null}};
 const raw=()=>localStorage.getItem(M.KEY);
 let seen=storageOK?raw():null,timer,paused=false,verified;
 let hashedValue,hashedDigest;
 const hashOf=async value=>{
   if(value===hashedValue&&hashedDigest)return hashedDigest;
   const digest=encode(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))));
   hashedValue=value;hashedDigest=digest;
   return digest;
 };
 const version=r=>r?JSON.stringify([r.revision,r.updated_at]):'';
 function remember(auth){
   const value={access_token:auth.access_token,refresh_token:auth.refresh_token,
     expires:Date.now()+1000*(auth.expires_in||3600),user:{id:auth.user.id,email:auth.user.email,name:auth.user.user_metadata?.full_name||auth.user.user_metadata?.name}};
   localStorage.setItem(authKey,JSON.stringify(value));session=value;if(tab==='home'&&MealDiary.state(s).owner)render();
 }
 function current(){
   if(!storageOK||!seen)throw Error('Lokalen Speicher prüfen.');
   if(savedSession()?.user.id!==session?.user.id||seen!==raw())throw Error('Anderer Tab aktiv. Bitte neu laden.');
 }
 async function refresh(){
   current();
   session=savedSession();
   if(session.expires>Date.now()+90000)return;
   const auth=await api('/auth/v1/token?grant_type=refresh_token','POST',{refresh_token:session.refresh_token});
   current();
   if(auth.user.id!==session.user.id)throw Error('Konto geändert.');
   remember(auth);
 }
 function mark(value,digest){
   current();
   localStorage.setItem(metaKey,JSON.stringify({id:session.user.id,version:version(row),digest,time:Date.now()}));
   paused=false;
   if(catalogLoaded)setTimeout(FoodCatalog.recalc,0);
   if(value!==raw()){schedule();return 'Weitere Änderungen ausstehend.'}
   verified=value;
   window.dispatchEvent?.(new Event('meal-cloud-ready'));
   return 'Automatisch synchronisiert';
 }
 function status(message){
   const m=meta();
   const last=session&&m?.id===session.user.id?' · Letzter Abgleich '+new Date(m.time).toLocaleString('de-DE'):'';
   msg.textContent=message+last;
   banner.textContent=!session?'Nur auf diesem Gerät':message==='Automatisch synchronisiert'?'✓ Synchronisiert · '+new Date(m.time).toLocaleTimeString('de-DE'):message;
 }
 function editing(){return modal||document.activeElement?.matches('input,textarea,select,[contenteditable=true]')}
 async function pull(manual){
   const next=M.importBackup(row.data),value=JSON.stringify(next),digest=await hashOf(value);
   if(!MealDiary.accessible(next,session.user.id))throw Error('Ernährungstagebuch gehört einem anderen Konto.');
   current();
   if(editing())return 'Änderungen ausstehend. Bitte Bearbeitung abschließen.';
   if(raw()!==startValue)return 'Lokale Änderung erkannt. Bitte erneut versuchen.';
   if(manual&&!confirm('Lokale Daten durch den Cloud-Stand von '+session.user.email+' ersetzen und automatisch synchronisieren? Der lokale Stand wird gesichert.'))return 'Abgebrochen';
   await MealVersions.store(raw(),'Vor Cloud-Übernahme','safety');
   current();
   if(raw()!==startValue||editing())return 'Änderungen ausstehend.';

   originalSave(next);seen=value;s=next;
   // An authenticated cloud pull carries the account's existing consent.
   if(next.houseLink?.owner===session.user.id)localStorage.setItem(M.KEY+'-house-consent',next.houseLink.token);
   if(manual||shopId&&!recipe(shopId)){tab='home';filter='all';shopMode='week';shopId='';close(false)}
   render();
   return mark(value,digest);
 }
 async function push(manual){
   const value=raw(),data=M.importBackup(JSON.parse(value)),digest=await hashOf(value);
   if(!MealDiary.accessible(data,session.user.id))throw Error('Lokales Ernährungstagebuch gehört einem anderen Konto. Bitte eigenen Cloud-Stand laden.');
   current();
   if(manual&&!confirm('Dieses Gerät mit '+session.user.email+' synchronisieren? '+(row?'Die gesamte Cloud-Version '+row.revision+' wird ersetzt.':'Die lokalen Daten werden hochgeladen.')))return 'Abgebrochen';
   const previous=row;
   if(manual&&row){
     await MealVersions.store(JSON.stringify(row.data),'Vor Ersetzen der Cloud','safety');
     current();
     if(raw()!==value)return 'Lokaler Stand geändert. Bitte erneut wählen.';
   }
   let saved;
   if(row){
     const result=await api('/rest/v1/rpc/mp4_save','POST',recipeDelta(data,row));
     if(result?.revision&&result.user_id===session.user.id)saved={...result,data};
   }else{
     [saved]=await api(table,'POST',{category:'settings',item_id:'snapshot-v3',data});
   }
   if(!saved||version(saved)===version(previous)){row=undefined;throw Error('Cloud-Version prüfen. Abgleich wird wiederholt.')}
   row=saved;
   return mark(value,digest);
 }
 let startValue,catalogLoaded=false,retryCatalog=0;
 function recipeDelta(data,prior){
   const {recipes,...other_data}=data;
   const previous=new Map(prior.data.recipes.map(r=>[r.id,r]));
   const stable=obj=>JSON.stringify(obj,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
   const changed=Object.fromEntries(recipes.filter(r=>stable(previous.get(r.id))!==stable(r)).map(r=>[r.id,r]));
   return {expected:prior.revision,stamp:prior.updated_at,ids:recipes.map(r=>r.id),changed,other_data};
 }
 async function sync(action){
   if(!session)return 'Bitte anmelden.';
   if(!navigator.onLine)return 'Offline · Änderungen bleiben lokal';
   await refresh();
   if(Date.now()>retryCatalog){
     retryCatalog=Date.now()+60000;
     const owner=session.user.id;api('/rest/v1/rpc/mp43_catalog','POST',{}).then(payload=>{if(session?.user.id===owner){FoodCatalog.receive(payload,owner);catalogLoaded=true;if(!paused&&meta()?.id===owner)FoodCatalog.recalc()}}).catch(()=>{});
   }
   const expected=version(row);
   startValue=raw();
   const m=meta();
   if(!action&&m?.id===session.user.id&&row&&version(row)===m.version){
     const [info]=await api(table+snapshotQuery()+'&select=revision,updated_at,deleted_at');
     if(!info||info.deleted_at||version(info)!==m.version)await read();
   }else await read();
   current();
   if(action){
     if(expected!==version(row))return 'Cloud wurde geändert. Bitte nochmals auswählen.';
     return action==='load'?pull(true):push(true);
   }
   if(m?.id!==session.user.id)return row?'Startstand wählen. Cloud laden oder lokale Daten hochladen.':'Zum Start einmal Hochladen wählen.';
   if(startValue!==raw()){schedule();return 'Änderungen ausstehend.'}
   const digest=await hashOf(startValue);
   current();
   if(digest===m.digest&&version(row)===m.version)return mark(startValue,digest);
   if(version(row)===m.version)return push(false);
   if(row&&digest===m.digest)return pull(false);
   if(row&&await hashOf(JSON.stringify(M.importBackup(row.data)))===digest)return mark(startValue,digest);
   paused=true;
   return 'Konflikt. Automatik pausiert. Unter „Konto & Cloud“ einen Stand wählen.';
 }
 function schedule(delay=1000){
   clearTimeout(timer);
   if(!session||paused)return;
   timer=setTimeout(()=>{if(waiting)schedule();else run(()=>sync())},delay);
 }
 const originalSave=M.save;
 M.save=(value,{restore=false}={})=>{
   if(!loaded.ok&&!restore)throw Error("Lokale Daten unlesbar. Bitte Backup wiederherstellen.");
   if(loaded.ok&&seen!==raw())throw Error('Anderer Tab aktiv');
   const before=seen;
   originalSave(value);loaded.ok=true;seen=raw();
   if(restore)localStorage.removeItem(M.KEY+'-house-consent');
   if(before===seen)return true;
   if(before)MealVersions.store(before);
   if(session&&!paused){status('Lokal gespeichert · Abgleich ausstehend');schedule()}
   return true;
 };
 q('#mpRead').onclick=()=>run(()=>sync());
 q('#mpUpload').onclick=()=>run(()=>sync('upload'));
 q('#mpLoad').onclick=()=>run(()=>sync('load'));
 window.addEventListener('online',()=>schedule(0));
 window.addEventListener('offline',()=>{if(session)status('Offline · Änderungen bleiben lokal')});
 window.addEventListener('focus',()=>schedule(100));
 document.addEventListener('visibilitychange',()=>schedule(0));
 setInterval(()=>{if(!document.hidden&&!waiting&&!paused&&session&&!editing())run(()=>sync())},30000);
 q('#mpOut').onclick=()=>run(async()=>{try{localStorage.removeItem(metaKey);await api('/auth/v1/logout?scope=local','POST')}finally{clear()}return 'Abgemeldet.'});
 d.oncancel=e=>{if(waiting)e.preventDefault()};

 q('#mpClose').onclick=()=>d.close();
 q('#mpBackup').onclick=()=>{d.close();MealVersions.open()};
 window.openMealCloud=()=>{display();msg.textContent=session?banner.textContent:'';d.showModal()};
 if(storageOK&&!new URLSearchParams(location.search).has('code')&&!location.hash.includes('access_token')&&!location.search.includes('error')&&!location.hash.includes('error')){
   try{session=savedSession();if(session)run(()=>sync())}catch{clear()}
 }
 // Only reconcile after a successful private cloud comparison.
 window.houseApi={
   user:()=>session?.user?.id,
   checkCloud:()=>schedule(0),
   ready:()=>!!session&&!paused&&navigator.onLine&&seen===raw()&&seen===verified&&seen===hashedValue&&meta()?.id===session.user.id&&meta()?.digest===hashedDigest&&savedSession()?.user.id===session.user.id,
   rpc:async(op,args,uid)=>{
     const send=async()=>{
       if(!session||!uid||session.user.id!==uid||savedSession()?.user.id!==uid)throw Error('Anmeldung erforderlich');
       if(session.expires<Date.now()+90000)await refresh();
       return api('/rest/v1/rpc/mp_household','POST',{op,args});
     };
     return navigator.locks?navigator.locks.request(M.KEY+'-lock',send):send();
   },
   watch:(id,notify,live)=>{
     const socket=new WebSocket(base.replace('https:','wss:')+'/realtime/v1/websocket?apikey='+encodeURIComponent(apikey)+'&vsn=1.0.0');
     const topic='realtime:house-'+id;
     let ref=0,token=session.access_token;
     const send=(topic,event,payload)=>socket.send(JSON.stringify({topic,event,payload,ref:String(++ref)}));
     socket.onopen=()=>send(topic,'phx_join',{access_token:token,config:{broadcast:{self:false},presence:{key:''},postgres_changes:[{event:'UPDATE',schema:'public',table:'mp_house_signal',filter:'gid=eq.'+id}]}});
     socket.onmessage=e=>{
       const m=JSON.parse(e.data);
       if(m.event==='postgres_changes')notify();
       if(m.event==='system'&&m.payload?.extension==='postgres_changes')live(m.payload.status==='ok');
       if(['phx_error','phx_close'].includes(m.event))socket.close();
     };
     const beat=setInterval(()=>{
       if(socket.readyState!==1)return;
       if(!session){socket.close();return}
       if(token!==session.access_token){token=session.access_token;send(topic,'access_token',{access_token:token})}
       send('phoenix','heartbeat',{});
     },22000);
     socket.onclose=()=>{clearInterval(beat);live(false)};
     return ()=>{clearInterval(beat);socket.onclose=null;socket.onmessage=null;socket.close()};
   }
 };
 window.catalogRpc=async(op,arg)=>{
   await refresh();
   return op==='catalog'?api('/rest/v1/rpc/mp43_catalog','POST',{}):api('/rest/v1/rpc/mp43_manage','POST',{op,arg});
 };
 window.editGlobalFood=async(food,expected)=>{
   await refresh();
   if(!session)throw Error('Anmeldung erforderlich');
   return api('/rest/v1/rpc/mp41_edit','POST',{food,expected});
 };
 if(tab==='home'&&MealDiary.state(s).owner)render();
 finishLogin();
})();
