/* Explicit, version-checked transfer. No credentials in persistent storage. */
(()=>{
 const base='https://bnhqksiwlghxkedpmbip.supabase.co';
 const apikey='sb_publishable_xQM_mSeoQ76ubhudB5S-DA_MvwHJYma';
 const d=document.createElement('dialog');
 d.style.cssText='width:min(92vw,440px);background:#19251f;color:white;border:1px solid #456353;border-radius:20px;padding:22px;max-height:85dvh;color-scheme:dark';
 document.body.append(d);
 d.innerHTML=`<h2>Cloud · Testversion</h2>
 <p>Der Abgleich umfasst alle App-Daten auf diesem Gerät, auch Fotos. Änderungen bleiben bis zum Hochladen lokal.</p>
 <form><label>E-Mail<input type="email" autocomplete="username" required></label>
 <label>Passwort<input type="password" autocomplete="current-password" required></label>
 <button class="primary">Anmelden</button> <button type="submit" value="register">Registrieren</button></form>
 <section hidden><strong></strong><p id="mpInfo"></p>
 <button id="mpRead">Stand prüfen</button>
 <button id="mpUpload" class="primary">Hochladen</button>
 <button id="mpLoad">Cloud-Stand laden</button>
 <p>Abmelden beendet die Sitzung. Geladene Daten bleiben auf diesem Gerät.</p>
 <button id="mpOut">Abmelden</button></section>
 <button id="mpBackup">Stand vor dem letzten Laden sichern</button><p role="status"></p><button id="mpClose">Schließen</button>`;
 const q=x=>d.querySelector(x), msg=q('[role=status]'), form=q('form');
 let session=null,row,waiting=false;
 function display(){
   form.hidden=!!session;q('section').hidden=!session;
   q('strong').textContent=session?.user.email||'';
   q('#mpInfo').textContent=row===undefined?'Bitte Stand prüfen.':row?
     'Cloud · Version '+row.revision+' · '+new Date(row.updated_at).toLocaleString('de-DE')+' · '+row.data.recipes.length+' Rezepte':'Cloud ist leer.';
   d.querySelectorAll('button').forEach(b=>b.disabled=waiting);
   q('#mpLoad').disabled=waiting||!row;
   q('#mpUpload').disabled=waiting||row===undefined||!storageOK;
 }
 function clear(){session=null;row=undefined;form.reset()}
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
 const filter=()=>'?category=eq.settings&item_id=eq.snapshot-v2&user_id=eq.'+session.user.id;
 async function read(){
   row=undefined;
   const [r]=await api(table+filter());
   if(r){if(r.deleted_at||r.user_id!==session.user.id)throw Error('Stand nicht verfügbar.');M.importBackup(r.data)}
   row=r||null;
 }
 form.onsubmit=e=>{
   e.preventDefault();
   const register=e.submitter?.value==='register';
   run(async()=>{
     const email=form.elements[0].value.trim(),password=form.elements[1].value;
     form.elements[1].value='';
     const a=await api(register?'/auth/v1/signup':'/auth/v1/token?grant_type=password','POST',{email,password});
     if(!a.access_token)return 'Bitte prüfe dein E-Mail-Postfach und melde dich nach der Bestätigung an.';
     session=a;form.reset();await read();
   });
 };
 q('#mpRead').onclick=()=>run(read);
 q('#mpUpload').onclick=()=>run(async()=>{
   if(!storageOK||row===undefined)return;
   const data=M.importBackup(s);
   if(!confirm('Alle lokalen Daten in das Konto '+session.user.email+' hochladen? '+(row?'Cloud-Version '+row.revision+' wird vollständig ersetzt.':'Der lokale Stand bleibt erhalten.')))return;
   const [saved]=row?await api(table+filter()+'&revision=eq.'+row.revision,'PATCH',{data}):
     await api(table,'POST',{category:'settings',item_id:'snapshot-v2',data});
   if(!saved){row=undefined;throw Error('Neuere Cloud-Version erkannt. Bitte Stand prüfen.')}
   row=saved;return 'Hochgeladen.';
 });
 q('#mpLoad').onclick=()=>run(async()=>{
   if(!storageOK)throw Error('Lokalen Speicher zuerst prüfen.');
   const rev=row.revision,local=localStorage.getItem(M.KEY);
   await read();
   if(row?.revision!==rev)return 'Cloud wurde geändert. Bitte erneut auswählen.';
   if(local!==localStorage.getItem(M.KEY))return 'Lokale Änderung erkannt. Vorgang abgebrochen.';
   if(!confirm('Alle lokalen Daten durch Version '+rev+' von '+session.user.email+' ersetzen? Der bisherige Stand wird separat auf diesem Gerät gesichert.'))return;
   const next=M.importBackup(row.data);
   localStorage.setItem(M.KEY+'-vor-cloud',JSON.stringify(s));
   M.save(next);location.reload();
 });
 q('#mpOut').onclick=()=>run(async()=>{try{await api('/auth/v1/logout?scope=local','POST')}finally{clear()}return 'Abgemeldet.'});
 d.oncancel=e=>{if(waiting)e.preventDefault()};
 d.onclose=()=>form.reset();
 q('#mpClose').onclick=()=>d.close();
 q("#mpBackup").onclick=()=>run(async()=>{const raw=localStorage.getItem(M.KEY+"-vor-cloud");if(!raw)return "Noch keine lokale Sicherung.";const link=document.createElement("a");link.href=URL.createObjectURL(new Blob([JSON.stringify({version:2,state:JSON.parse(raw)})],{type:"application/json"}));link.download="Mealprep-vor-Cloud.json";link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)});
 window.openMealCloud=()=>{display();msg.textContent='';d.showModal()};
})();
