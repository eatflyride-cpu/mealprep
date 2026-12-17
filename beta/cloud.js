/* Explicit, version-checked transfer. No credentials in persistent storage. */
(()=>{
 const base='https://bnhqksiwlghxkedpmbip.supabase.co';
 const apikey='sb_publishable_xQM_mSeoQ76ubhudB5S-DA_MvwHJYma';
 const d=document.createElement('dialog');
 d.id='mealCloud';
 d.setAttribute('aria-labelledby','mpTitle');
 document.body.append(d);
 d.innerHTML=`<div class="row between"><h2 id="mpTitle">Cloud · Beta</h2>
   <button id="mpClose" class="iconbtn ghost" aria-label="Schließen">✕</button></div>
 <div id="mpLogin">
   <p>Teste den Login mit deinem Google-Konto. Die Beta nutzt einen eigenen Speicher für Testdaten.</p>
   <button id="mpGoogle" class="primary">Mit Google anmelden</button>
   <p class="tiny muted">Bei der ersten Anmeldung wird dein Konto angelegt. Bis du „Hochladen“ wählst, bleiben deine lokalen Daten auf diesem Gerät.</p>
 </div>
 <section hidden>
   <strong></strong>
   <p id="mpInfo" class="card"></p>
   <button id="mpRead">Stand prüfen</button>
   <p>Der manuelle Abgleich ersetzt jeweils den gesamten Stand, einschließlich Fotos.</p>
   <button id="mpUpload" class="primary">Hochladen</button>
   <button id="mpLoad">Cloud-Stand laden</button>
   <p class="tiny muted">Die Anmeldung gilt bis zum Neuladen. Lokale Daten bleiben nach der Abmeldung auf diesem Gerät.</p>
   <button id="mpOut" class="ghost">Abmelden</button>
 </section>
 <p role="status" aria-live="polite"></p>
 <button id="mpBackup" class="ghost small">Letzte lokale Sicherung herunterladen</button>`;
 const q=x=>d.querySelector(x), msg=q('[role=status]');
 let session=null,row,waiting=false;
 function display(){
   q('#mpLogin').hidden=!!session;q('section').hidden=!session;
   q('strong').textContent=session?.user.email||'';
   q('#mpInfo').textContent=row===undefined?'Bitte Stand prüfen.':row?
     'Cloud · Version '+row.revision+' · '+new Date(row.updated_at).toLocaleString('de-DE')+' · '+row.data.recipes.length+' Rezepte':'Noch keine Testdaten in der Cloud.';
   d.querySelectorAll('button').forEach(b=>b.disabled=waiting);
   q('#mpLoad').disabled=waiting||!row||!storageOK;
   try{q('#mpBackup').hidden=!localStorage.getItem(M.KEY+'-vor-cloud')}catch{q('#mpBackup').hidden=true}
   q('#mpUpload').disabled=waiting||row===undefined||!storageOK;
 }
 function clear(){session=null;row=undefined;}
 async function api(path,method='GET',body){
   const headers={apikey,'Content-Type':'application/json'};
   if(session)headers.Authorization='Bearer '+session.access_token;
   if(path.startsWith('/rest'))headers.Prefer='return=representation';
   const res=await fetch(base+path,{method,headers,body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(25000)});
   if(!res.ok){
     if(res.status===401&&session){clear();throw Error('Sitzung abgelaufen. Bitte erneut anmelden.')}
     if(res.status===409){row=undefined;throw Error('Cloud wurde geändert. Bitte Stand prüfen.')}
     const err=await res.json().catch(()=>({})); throw Error('Supabase ('+res.status+'). '+(err.msg||err.error_description||err.message||'Bitte erneut versuchen.').slice(0,160));
   }
   return res.status===204?null:res.json();
 }
 async function run(fn){
   if(waiting)return;
   waiting=true;display();msg.textContent='Verbindung läuft …';
   try{msg.textContent=await fn()||''}catch(e){msg.textContent=e.name==='TypeError'?'Verbindung fehlgeschlagen. Bitte erneut prüfen.':e.message}
   finally{waiting=false;display()}
 }
 const table='/rest/v1/mealprep_data';
 const snapshotQuery=()=>'?category=eq.settings&item_id=eq.beta-test-20261217&user_id=eq.'+session.user.id;
 async function read(){
   row=undefined;
   const [r]=await api(table+snapshotQuery());
   if(r){if(r.deleted_at||r.user_id!==session.user.id)throw Error('Stand nicht verfügbar.');M.importBackup(r.data)}
   row=r||null;
 }
 // The PKCE verifier lives only in the tab that started OAuth.
 const pendingKey='mp.beta.google.pkce.v1:'+base;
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
     session={access_token:auth.access_token,user:{id:auth.user.id,email:auth.user.email}};
     await read();
     return 'Anmeldung und Datenbankzugriff erfolgreich.';
   });
 }
 q('#mpRead').onclick=()=>run(read);
 q('#mpUpload').onclick=()=>run(async()=>{
   if(!storageOK||row===undefined)return;
   const data=M.importBackup(s);
   if(!confirm('Beta-Daten in das Konto '+session.user.email+' hochladen? '+(row?'Cloud-Version '+row.revision+' wird vollständig ersetzt.':'Der lokale Stand bleibt erhalten.')))return;
   const [saved]=row?await api(table+snapshotQuery()+'&revision=eq.'+row.revision,'PATCH',{data}):
     await api(table,'POST',{category:'settings',item_id:'beta-test-20261217',data});
   if(!saved){row=undefined;throw Error('Neuere Cloud-Version erkannt. Bitte Stand prüfen.')}
   row=saved;return 'Testdaten hochgeladen.';
 });
 q('#mpLoad').onclick=()=>run(async()=>{
   if(!storageOK)throw Error('Lokalen Speicher zuerst prüfen.');
   const rev=row.revision,local=localStorage.getItem(M.KEY);
   await read();
   if(row?.revision!==rev)return 'Cloud wurde geändert. Bitte erneut auswählen.';
   if(local!==localStorage.getItem(M.KEY))return 'Lokale Änderung erkannt. Vorgang abgebrochen.';
   if(!confirm('Lokale Beta-Daten durch Version '+rev+' von '+session.user.email+' ersetzen? Der bisherige Stand wird separat auf diesem Gerät gesichert.'))return;
   const next=M.importBackup(row.data);
   localStorage.setItem(M.KEY+'-vor-cloud',JSON.stringify(s));
   M.save(next);s=next;tab='home';filter='all';shopMode='week';shopId='';close(false);render();return 'Cloud-Stand in die Beta geladen.';
 });
 q('#mpOut').onclick=()=>run(async()=>{try{await api('/auth/v1/logout?scope=local','POST')}finally{clear()}return 'Abgemeldet.'});
 d.oncancel=e=>{if(waiting)e.preventDefault()};

 q('#mpClose').onclick=()=>d.close();
 q("#mpBackup").onclick=()=>run(async()=>{const raw=localStorage.getItem(M.KEY+"-vor-cloud");if(!raw)return "Noch keine lokale Sicherung.";const link=document.createElement("a");link.href=URL.createObjectURL(new Blob([JSON.stringify({version:2,state:JSON.parse(raw)})],{type:"application/json"}));link.download="Mealprep-Beta-vor-Cloud.json";link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)});
 window.openMealCloud=()=>{display();msg.textContent='';d.showModal()};
 finishLogin();
})();
