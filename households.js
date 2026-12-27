'use strict';
(()=>{
 const api=window.houseApi, dlg=document.createElement('dialog');
 dlg.id='house';dlg.setAttribute('aria-label','Haushalte');
 document.body.append(dlg);
 dlg.innerHTML='<header><div class="row between"><button data-h="exit" class="ghost">‹ Privat</button><strong>Haushalte</strong><small id="hLive"></small></div><div id="hNav"></div></header><div id="hMsg" role="status"></div><div id="hContent"></div>';
 const el=id=>dlg.querySelector('#'+id),view=el('hContent'),nav=el('hNav'),msg=el('hMsg');
 let group=null,groups=[],uid,section='shopping',week='A',busy=false,reading=false,again=false,stop=null,live=false,editing=false,invite='',generation=0;
 const categories={shopping:'Einkauf',plan:'Wochenplan',recipe:'Rezepte',stock:'Vorrat',people:'Mitglieder',foods:'Zutaten',log:'Aktivität',analytics:'Statistik'};
 const codeKey='mp-house-pending';
 let pending='';
 const hash=new URLSearchParams(location.hash.slice(1)).get('haushalt');
 if(hash&&/^[a-f0-9]{32}$/i.test(hash)){
   pending=hash;history.replaceState(null,'',location.pathname+location.search);
   try{sessionStorage.setItem(codeKey,hash)}catch{}
 }else try{pending=sessionStorage.getItem(codeKey)||''}catch{}
 const B=(action,title,id='',cls='ghost')=>'<button type="button" class="'+cls+'" data-h="'+action+'" data-id="'+esc(id)+'">'+esc(title)+'</button>';
 const input=(key,title,val='',attr='required maxlength="100"')=>'<label class="field">'+esc(title)+'<input name="'+key+'" value="'+esc(val)+'" '+attr+'></label>';
 const area=(key,title,val)=>'<label class="field">'+esc(title)+'<textarea required name="'+key+'" rows="5" maxlength="16000">'+esc(val)+'</textarea></label>';
 const select=(key,label,values,current)=>'<label class="field">'+label+'<select name="'+key+'" required>'+opts(values,current)+'</select></label>';
 const form=(action,body,label,id='')=>'<form class="card stack" data-task="'+action+'" data-id="'+esc(id)+'">'+body+'<button class="primary">'+esc(label)+'</button></form>';
 const card=(title,body)=>'<div class="card"><h3>'+esc(title)+'</h3>'+body+'</div>';
 const qty=(val=1,integer=false)=>input('qty',integer?'Portionen':'Menge',val,'required type="number" inputmode="decimal" min="'+(integer?'1':'0.000001')+'" step="'+(integer?'1':'any')+'" max="'+(integer?'100':'10000000')+'"');
 const all=k=>group.items.filter(x=>x.kind===k);
 const get=id=>group.items.find(x=>x.id===id);
 const caption=x=>x.kind==='plan'?get(x.body.recipe)?.body.name||x.body.name:x.body.name;
 const rpc=(op,args={})=>api.rpc(op,{group:group?.id,...args},uid);
 const change=(x,body)=>({kind:x.kind,id:x.id,rev:x.rev,body});
 const write=async(changes,base)=>{
   const reply=await rpc('write',{changes,base});
   queueSync();return reply;
 };
 const count=x=>n(x,3);
 const empty=t=>'<p class="muted">'+esc(t)+'</p>';
 function halt(){
   generation++;stop?.();stop=null;live=false;group=null;editing=false;invite='';nav.innerHTML='';view.innerHTML='';el('hLive').textContent='';
 }
 function leaveUI(){halt();pending='';try{sessionStorage.removeItem(codeKey)}catch{}dlg.close()}
 dlg.oncancel=e=>{e.preventDefault();if(!busy&&(!editing||confirm('Eingaben verwerfen?')))leaveUI()};
 function error(e){
   if(!group)view.innerHTML=B("list","Erneut versuchen");
   dlg.scrollTop=0;
   const t=e.message||'Verbindung fehlgeschlagen';
   if(/Kein Zugriff|Anmeldung erforderlich|abgelaufen.*anmelden/i.test(t)){halt();view.innerHTML=B('list','Zur Übersicht')}
   msg.textContent=/PGRST202|Could not find the function|404/.test(t)?'Die Haushaltsfunktion ist noch nicht freigeschaltet. Unter „Privat“ kannst du weiterarbeiten.':/fetch|timeout|network/i.test(t)?'Keine Verbindung. Bitte den Stand online prüfen.':t;
 }
 async function run(fn){
   if(busy)return;
   busy=true;msg.textContent='';dlg.setAttribute('aria-busy','true');
   try{await fn()}catch(e){error(e)}
   finally{busy=false;dlg.removeAttribute('aria-busy');if(again&&!editing)poll()}
 }
 async function home(){
   halt();groups=[];uid=api.user();
   if(!uid){
     view.innerHTML=card('Gemeinsam planen',empty('Melde dich bei Google an, um Haushalte zu erstellen und Einladungen anzunehmen. Deine privaten Daten bleiben getrennt.')+B('login','Mit Google anmelden','','primary'));return;
   }
   view.innerHTML=empty('Haushalte werden geladen …');
   groups=await rpc('list');
   const nick=input('nick','Dein Anzeigename','','required maxlength="50"');
   view.innerHTML='<h2>Meine Haushalte</h2>'+groups.map(x=>B('group',x.name+(x.admin?' · Admin':''),x.id,'hGroup')).join('')+
   empty('Du kannst mehreren Haushalten angehören. Alle Mitglieder sehen die gemeinsamen Inhalte und Anzeigenamen. Für einen Haushalt kannst du den automatischen Abgleich aktivieren.')+
   (active()?B('stopSync','Abgleich mit „'+active().name+'“ beenden'):'')+
   form('join','<h3>Einladung annehmen</h3>'+input('code','Einmalcode oder Link',pending,'required maxlength="500" autocomplete="off"')+nick,'Beitreten')+
   form('create','<h3>Neuer Haushalt</h3>'+input('title','Haushaltsname','','required maxlength="60"')+nick,'Haushalt erstellen');
   dlg.scrollTop=0;
 }
 async function open(id,first='shopping'){
   halt();section=first;week='A';
   view.innerHTML=empty('Lade Haushalt …');
   group=await rpc('read',{group:id});
   week=all('plan')[0]?.body.week||'A';
   draw();watch();dlg.scrollTop=0;
 }
 function watch(){
   if(!group||stop)return;
   const epoch=generation;
   el('hLive').textContent='Online';
   try{stop=api.watch(group.id,()=>poll(),ok=>{
     if(generation!==epoch)return;
     live=ok;el('hLive').textContent=ok?'● Live':'Abgleich';
     if(!ok){const old=stop;stop=null;old?.()}
   })}catch{el('hLive').textContent='Abgleich'}
 }
 async function poll(){
   if(!dlg.open||!group||document.hidden)return;
   if(!navigator.onLine){el('hLive').textContent='Offline';return}
   if(el('hLive').textContent==='Offline')el('hLive').textContent=live?'● Live':'Abgleich';
   if(reading||busy||editing){again=true;return}
   again=false;reading=true;
   const epoch=generation,rev=group.rev;
   try{
     const next=await rpc('read',{rev});
     if(epoch!==generation||!group)return;
     if(!next.same){
       if(!next.inviteUntil)invite='';
       if(!busy&&!editing&&rev===group.rev){group=next;draw();queueSync()}else again=true;
     }
     watch();
   }catch(e){if(epoch===generation)error(e)}
   finally{reading=false}
 }
 setInterval(()=>{if(group&&api.user()!==uid){leaveUI();return}poll()},12000);
 window.addEventListener('focus',poll);window.addEventListener('online',poll);
 document.addEventListener('visibilitychange',poll);
 window.addEventListener('storage',e=>{if(dlg.open&&e.key===M.KEY+'-session'&&(!e.newValue||JSON.parse(e.newValue).user.id!==uid))leaveUI()});
 async function reload(){
   group=await rpc('read');if(!group.inviteUntil)invite='';editing=false;draw();if(group.id===active()?.group)queueSync();
 }
 const shared=()=>group.settings?.foods||{};
 const manager=()=>group.admin||group.level==='admin';
 const roles={read:'Lesen',edit:'Bearbeiten',admin:'Admin'};
 const numberField=(key,title,val,required=false)=>input(key,title,val,'type="number" step="any" min="0" max="1000000" inputmode="decimal" '+(required?'required':''));
 function summaryFood(r){
   const z=FoodCatalog.quote(r,r.portions,shared()),m=FoodCatalog.houseMacros(r,shared());
   return empty((z.ok?money(z.used/r.portions)+' je Portion':z.missing.length+' fehlende Preise')+' · '+(m?m[0]+' kcal · '+m[1]+' g Protein · '+m[2]+' g KH · '+m[3]+' g Fett':'Nährwerte unvollständig'));
 }
 function pantry(){
   const list=Object.entries(shared());
   return '<h2>Haushaltszutaten</h2>'+empty('Hier gepflegte Packungen gelten für alle im Haushalt. Ohne eigene Werte gilt der globale Katalog.')+
   (group.level==='read'?'':B('food','+ Zutat','','primary'))+list.map(([k,z])=>card(k.split('|')[0],empty(money(z.eur)+' / '+count(z.qty)+' '+k.split('|')[1])+(group.level==='read'?'':B('food','Ändern',k)+B('unfood','Entfernen',k)))).join('');
 }
 function historyView(){
   const titles={write:'Eintrag geändert',permission:'Rolle',budget:'Budget',food:'Zutat',unfood:'Zutat entfernt',transfer:'Leitung übertragen',remove:'Mitglied entfernt',join:'Beitritt',create:'Haushalt erstellt',invite:'Einladung',nick:'Anzeigename',leave:'Austritt',revoke:'Einladung widerrufen',rename:'Umbenannt'};
   return '<h2>Letzte Änderungen</h2>'+(group.settings?.history||[]).map(x=>card(x.who+' · '+(titles[x.op]||x.op),empty(new Date(x.at).toLocaleString('de-DE')+' '+String(x.info||'').replace(/^shopping /,'Einkauf ').replace(/^recipe /,'Rezept ').replace(/^stock /,'Vorrat ').replace(/^plan /,'Plan ')))).join('')||empty('Keine Änderungen');
 }
 function spending(){
   const rows=FoodCatalog.market(all('shopping').map(x=>x.body),{},shared()),limit=group.settings?.budget;
   const sum=rows.reduce((t,x)=>t+(x.cost||0),0);
   return card('Budget der aktuellen Liste',empty(FoodCatalog.sums(rows)+(limit!=null?' · '+money(limit)+' Budget · '+(limit>=sum?money(limit-sum)+' übrig':money(sum-limit)+' darüber'):''))+empty('Inklusive abgehakter Artikel bis zum Entfernen. Preise sind Richtwerte.')+
     (manager()?'<details><summary>Budget ändern</summary>'+form('budget',numberField('amount','Euro · leer zum Entfernen',limit??''),'Budget speichern')+'</details>':'')+
     (rows.length?'<details><summary>Packungen prüfen</summary>'+rows.map(r=>empty(FoodCatalog.shoppingLine(r)+(r.pack?' · '+money(r.cost):' · Preis fehlt'))).join('')+'</details>':''));
 }
 let housePeriod='month';
 function houseAnalytics(){
   const A=MealAnalytics,r=A.range(housePeriod,M.today()),events=all('analytics').filter(x=>A.inside(x.body.date,r)),sum=k=>events.filter(x=>x.body.type===k).reduce((n,x)=>n+x.body.amount,0),plans=all('plan'),budget=group.settings?.budget,rows=FoodCatalog.market(all('shopping').map(x=>x.body),{},shared()),persons=group.members.map(m=>({name:m.name,planned:plans.reduce((n,x)=>n+(Number(x.body.split?.[m.id])||0),0),eaten:events.filter(x=>x.body.type==='meal'&&x.body.member===m.id).reduce((n,x)=>n+x.body.amount,0),cost:events.filter(x=>x.body.type==='meal'&&x.body.member===m.id&&A.num(x.body.cost)!=null).reduce((n,x)=>n+x.body.amount*x.body.cost,0),costKnown:events.some(x=>x.body.type==='meal'&&x.body.member===m.id&&A.num(x.body.cost)!=null)}));
   return '<h2>Haushaltsstatistik</h2><div class="hTabs">'+[['7','7 Tage'],['30','30 Tage'],['month','Monat'],['year','Jahr'],['all','Gesamt']].map(([k,l])=>B('analyticsPeriod',l,k,k===housePeriod?'primary':'ghost')).join('')+'</div>'+card('Dokumentierte Ereignisse',empty('Einkäufe: '+(events.some(x=>x.body.type==='purchase')?money(sum('purchase')):'–')+' · Gekocht '+count(sum('cook'))+' · Gegessen '+count(sum('meal'))))+card('Budget der aktuellen Einkaufsliste',empty(FoodCatalog.sums(rows)+(budget!=null?' · Budget '+money(budget):''))+empty('Kein Monatsbudget; tatsächliche Kassenbeträge separat erfassen.'))+card('Portionen je Mitglied',persons.map(v=>empty(v.name+' · '+count(v.planned)+' aktuell geplant · '+count(v.eaten)+' dokumentiert gegessen · '+(v.costKnown?money(v.cost)+' bekannter Verbrauch':'Verbrauch unbekannt'))).join('')+empty('Nicht aufgeteilte Portionen sind keiner Person zugeordnet. Verbrauchskosten sind keine Schuldenabrechnung. Private Daten bleiben privat.'))+(group.level==='read'?'':form('analyticsEvent','<h3>Ereignis erfassen</h3>'+select('type','Art',[['purchase','Kassenbetrag in €'],['cook','Gekochte Portionen'],['meal','Gegessene Portionen']],'purchase')+input('date','Datum',M.today(),'type="date" required')+numberField('amount','Betrag / Portionen','',true)+select('recipe','Rezept (bei Portionen)',[['','–'],...all('recipe').map(x=>[x.id,x.body.name])],'').replace(' required','')+select('member','Mitglied (bei gegessen)',group.members.map(x=>[x.id,x.name]),uid),'Erfassen'))+card('Historie',events.sort((a,b)=>b.body.date.localeCompare(a.body.date)).map(x=>empty(x.body.date+' · '+x.body.name+' · '+(x.body.type==='purchase'?money(x.body.amount):count(x.body.amount)+' Port. '+(x.body.type==='cook'?'gekocht':'gegessen · '+x.body.memberName)))+(x.body.type==='meal'&&x.body.member===uid?B('diaryImport','Ins private Tagebuch',x.id):'')+(group.level==='read'?'':B('analyticsDelete','Entfernen',x.id))).join('')||empty('Noch keine Ereignisse.'));
 }
 function personFields(b){
   return '<details '+(b.split?'open':'')+'><summary>Portionen aufteilen</summary>'+empty('Wenn ausgefüllt, ersetzt die Summe die Gesamtmenge.')+group.members.map(m=>numberField('member_'+m.id,m.name,b.split?.[m.id]??'')).join('')+'</details>';
 }
 let syncing=false,syncMessage='',issues=[],syncTimer;
 const active=()=>s.houseLink?.owner===api.user()&&s.houseLink;
 function allowed(){
   try{return active()&&localStorage.getItem(M.KEY+'-house-consent')===active().token}catch{return false}
 }
 function conflictLabel(b){
   if(!b)return 'Eintrag entfernen';
   if(b.ingredients)return b.name+' · '+b.portions+' Port. · '+b.ingredients.map(i=>i.qty+' '+i.unit+' '+i.name).join(', ')+' · '+b.steps.join(' · ')+' '+b.extra;
   if(b.week)return 'Woche '+b.week+' · '+M.DAYS[b.day]+' · '+(get(b.recipe)?.body.name||'Gericht')+' · '+b.qty+' Port.';
   return b.name+' · '+(b.qty??'nach Bedarf')+' '+(b.unit??'Port.')+' '+(b.date||(b.done?'erledigt':'offen'));
 }
 function syncPanel(){
   const link=active();
   if(link&&link.group!==group.id)return empty('Abgleich mit „'+link.name+'“. Zum Wechsel zuerst dort trennen.');
   const on=allowed();
   if(!on)return (group.level==='read'?'':B('startSync',link?'Abgleich auf diesem Gerät aktivieren':'Automatisch synchronisieren'))+
     (link?B('stopSync','Verbindung trennen'):'');
   return card('Automatischer Abgleich','<p class="muted" id="syncStatus">'+esc(syncMessage||'Privat ↔ '+group.name)+'</p>'+
     issues.map(({a,b},i)=>card('Beide Stände prüfen',B('pickPrivate','Privat verwenden · '+conflictLabel(a),i)+
       B('pickHouse','Haushalt verwenden · '+conflictLabel(b),i))).join('')+
     B('checkSync','Jetzt abgleichen')+B('stopSync','Verbindung trennen'));
 }
 async function toggleSync(start){
   if(syncing)throw Error('Abgleich läuft noch.');
   const before=s.houseLink;
   if(start){
     if(group.level==='read'||before&&(before.owner!==uid||before.group!==group.id))throw Error('Bitte zuerst die bestehende Verbindung im zugehörigen Konto trennen.');
     if(!confirm('Vorräte, Einkaufsartikel und Wochenlisten, Wochenpläne, eigene und verwendete Rezepte ab jetzt einschließlich vorhandener Einträge mit „'+group.name+'“ in beide Richtungen abgleichen? Alle Mitglieder sehen diese Inhalte und können sie je nach Rolle ändern. Entnahmen und Löschungen gelten für beide Seiten. Gleicher Name, Datum und Menge gelten beim ersten Abgleich als derselbe Bestand. Notizen bleiben privat.'))return;
     s.houseLink=before||{owner:uid,group:group.id,name:group.name,links:[],token:M.uid('sync')};
     try{localStorage.setItem(M.KEY+'-house-consent',s.houseLink.token)}catch(e){s.houseLink=before;throw e}
   }else{
     if(!active())return;
     if(!confirm('Abgleich beenden? Beide Bestände bleiben erhalten und werden künftig getrennt geführt.'))return;
     delete s.houseLink;
   }
   if(!persist()){s.houseLink=before;if(start)localStorage.removeItem(M.KEY+'-house-consent');return}
   issues=[];syncMessage='Warte auf Kontoabgleich …';
   if(start)api.checkCloud();else localStorage.removeItem(M.KEY+'-house-consent');
   if(group)draw();else await home();render();
 }
 function queueSync(){
   clearTimeout(syncTimer);
   if(allowed())syncTimer=setTimeout(()=>syncHousehold(),150);
 }
 async function syncHousehold(choice){
   if(syncing||!allowed()||document.hidden||editing||modal||document.activeElement?.matches('input,textarea,select')||!storageOK)return;
   if(!api.ready()){syncMessage='Warte auf Kontoabgleich. Bitte Konto & Cloud prüfen.';api.checkCloud();if(group&&!editing)draw();return}
   const state=s,link=active(),snapshot=JSON.stringify(s);
   const current=()=>state===s&&allowed()&&link===active()&&api.ready()&&snapshot===JSON.stringify(s)&&!editing&&!modal;
   syncing=true;
   try{
     const call=(op,args={})=>api.rpc(op,{group:link.group,...args},link.owner);
     const target=await call('read');
     if(!current())return;
     const result=await HouseSync.plan(state,target,choice);
     if(!current())return;
     const next=result.next;
     if(result.changes.length){
       await call('write',{changes:result.changes,base:target.rev});
       if(!current()){api.checkCloud();return}
     }
     issues=result.conflicts;
     syncMessage=issues.length?'Abweichungen bitte einzeln entscheiden.':result.changes.some(c=>!c.id)?'Einträge übertragen · Abgleich läuft …':'Abgeglichen · '+new Date().toLocaleTimeString('de-DE');
     if(!HouseSync.same(next,state)){
       M.save(next);s=next;
       if(!document.activeElement?.matches('input,textarea,select'))render();
     }
     const status=document.querySelector('#privateHouseStatus');
     if(status)status.textContent='Mit „'+link.name+'“ verbunden · '+syncMessage;
     if(group?.id===link.group&&!editing&&!busy){
       if(result.changes.length)await reload();
       else if(group.rev!==target.rev||issues.length||view.querySelector('[data-h=pickHouse]')){group=target;draw()}else{const t=el('syncStatus');if(t)t.textContent=syncMessage}
     }
   }catch(e){
     syncMessage='Abgleich ausstehend · '+(navigator.onLine?e.message:'Offline');
     if(group?.id===link.group&&!editing)draw();
   }finally{syncing=false}
 }
 window.addEventListener('meal-cloud-ready',queueSync);
 window.houseLinkInfo=()=>allowed()?'<p class="muted" id="privateHouseStatus">'+esc('Mit „'+active().name+'“ verbunden · '+(!navigator.onLine?'Offline':syncMessage||'Abgleich ausstehend'))+'</p>':'';
 function draw(){
   editing=false;
   nav.innerHTML='<div class="row between">'+B('list',group.name+' ▾','','hName')+B('reload','Aktualisieren','','ghost small')+'</div><div class="hTabs">'+Object.entries(categories).map(([k,v])=>B('tab',v,k,section===k?'primary':'ghost')).join('')+'</div>';
   const renderers={shopping,plan,recipe:recipes,stock,people,foods:pantry,log:historyView,analytics:houseAnalytics};
   view.innerHTML=(['people','stock','shopping','plan','recipe'].includes(section)?syncPanel():'')+renderers[section]();
   if(group.level==='read'){
     view.insertAdjacentHTML('afterbegin',empty('Nur Leserechte'));
     view.querySelectorAll('[data-h]').forEach(t=>{if(['edit','take','tick'].includes(t.dataset.h))t.disabled=true;else if(['new','drop','clean','share','cart'].includes(t.dataset.h))t.hidden=true});
   }
 }
 function people(){
   const me=group.members.find(x=>x.self);
   return '<h2>Mitglieder · '+group.members.length+'</h2>'+group.members.map(x=>card(x.name+(x.self?' (du)':'')+(x.admin?' · Leitung':' · '+(roles[x.level]||'Bearbeiten')),group.admin&&!x.self?form('permission',select('level','Rolle',Object.entries(roles),x.level||'edit'),'Rolle speichern',x.id)+B('transfer','Leitung übertragen',x.id)+B('remove','Entfernen',x.id,'danger'):'')).join('')+
     form('nick',input('nick','Dein Anzeigename',me.name,'required maxlength="50"'),'Namen speichern')+
     (manager()?card('Einladung',empty('Einmalig für 24 Stunden. Ein neuer Code ersetzt den vorherigen.')+
       (invite?'<p class="hCode">'+esc(invite)+'</p>'+B('link','Link kopieren')+B('code','Code kopieren'):'')+
       (group.inviteUntil?empty('Gültig bis '+new Date(group.inviteUntil).toLocaleString('de-DE'))+B('revoke','Widerrufen'):'')+B('invite','Neuer Code','','primary'))+
       form('rename',input('title','Name des Haushalts',group.name,'required maxlength="60"'),'Umbenennen')+
       (group.admin?empty('Zum Austreten zuerst die Leitung übertragen.')+B('delete','Haushalt löschen','','danger'):B('leave','Haushalt verlassen','','danger')):B('leave','Haushalt verlassen','','danger'));
 }
 function line(x){
   const b=x.body;
   return '<div class="hLine">'+(x.kind==='shopping'?B('tick',b.done?'✓':'○',x.id,b.done?'primary':'ghost'):'')+
    B('edit',(b.done?'Erledigt · ':'')+caption(x)+' · '+count(b.qty)+' '+b.unit+(b.date?' · '+b.date:''),x.id,'hText')+
    (x.kind==='stock'?B('take','−1',x.id):'')+B('drop','×',x.id,'ghost')+'</div>';
 }
 function weekLists(){
   return [...all('plan'),...all('recipe')].filter(r=>r.body.weekList?.length||r.body.customList?.length).map(row=>{
     const items=row.kind==='recipe'?row.body.customList:row.body.weekList;
     return '<details class="card"><summary>'+esc((row.kind==='recipe'?'Eigene Liste':'Woche '+row.body.week)+' · '+items.filter(i=>!i.done).length+' offen')+'</summary>'+
       items.map((i,j)=>'<div class="hLine">'+(group.level==='read'?(i.done?'✓':'○'):B('weekTick',i.done?'✓':'○',row.id+':'+j,i.done?'primary':'ghost'))+
       '<span>'+esc(i.name+' · '+(i.qty==null?'nach Bedarf':count(i.qty)+' '+i.unit))+'</span></div>').join('')+'</details>';
   }).join('');
 }
 function shopping(){
   const list=all('shopping'),done=list.filter(x=>x.body.done);
   return spending()+'<h2>Einkauf · '+(list.length-done.length)+' offen</h2>'+B('new','+ Artikel','shopping','primary')+B('copy','Offene kopieren')+
     (list.length?list.sort((a,b)=>Number(a.body.done)-Number(b.body.done)).map(line).join(''):empty('Füge einen Artikel hinzu oder übernimm Zutaten aus dem Wochenplan.'))+
     (done.length?B('clean','Erledigte entfernen'):'')+weekLists();
 }
 function privateStock(){
   const names=new Map(s.recipes.map(r=>[r.id,r.name]));
   return s.stock.filter(x=>x.qty>0).map(x=>({
     id:x.id,name:x.houseName||names.get(x.recipeId)?.trim(),qty:x.qty,date:x.date
   }));
 }
 async function previewStock(){
   if(!group||group.level==='read')throw Error('Keine Schreibrechte.');
   const target=group,source=privateStock(),rows=[],seen=new Set();
   const existing=all('stock').map(x=>x.body);
   const refs=new Set(existing.map(b=>b.importRef));
   const key=b=>JSON.stringify([b.name.trim().toLowerCase(),b.date]);
   const matches=new Set(existing.map(key));
   for(const item of source){
     if(!item.name||seen.has(item.id))continue;
     seen.add(item.id);
     const bytes=new TextEncoder().encode(JSON.stringify([uid,target.id,item.id]));
     const hash=await crypto.subtle.digest('SHA-256',bytes);
     const importRef=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
     if(refs.has(importRef))continue;
     const {name,qty,date}=item;
     rows.push({item,similar:matches.has(key(item)),body:{name,qty,date,unit:'Port.',importRef}});
   }
   if(group!==target)return;
   const title='Vorräte für „'+target.name+'“';
   if(!rows.length)return editor(title,empty(source.length?'Keine weiteren Vorräte zum Übernehmen.':'Dein privater Gefrierschrank ist leer.'));
   let selected=0;
   const list=rows.map(({body:b,similar},i)=>
     '<label class="row"><input type="checkbox" name="batch" value="'+i+'"'+(!similar&&selected++<500?' checked':'')+'><span>'+
     esc(b.name+' · '+b.qty+' Port. · '+b.date)+(similar?'<br><strong>Gleiches Gericht und Datum bereits vorhanden</strong>':'')+'</span></label>').join('');
   editor(title,form('stockImport',empty('Du teilst Gericht, Portionen und Einfrierdatum. Private Einträge bleiben unverändert. Die Bestände werden getrennt geführt.')+
     (rows.length>500?empty('Bis zu 500 Einträge pro Übernahme.'):'')+
     '<div class="row">'+B('stockNew','Neue auswählen')+B('stockNone','Auswahl leeren')+'</div>'+list,'Auswahl übernehmen'));
   view.querySelector('form').preview={target,rows};
 }
 async function importStock(f,data){
   const {target,rows}=f.preview;
   if(!group||group!==target||group.level==='read'||api.user()!==uid)throw Error('Bitte Haushalt erneut öffnen.');
   if(!navigator.onLine)throw Error('Zum Übernehmen bitte online gehen.');
   const current=new Map(privateStock().map(x=>[x.id,x]));
   const changes=[...new Set(data.getAll('batch'))].map(i=>{
     const {item,body}=rows[i];
     if(JSON.stringify(current.get(item.id))!==JSON.stringify(item))throw Error('Privater Vorrat geändert. Bitte Vorschau neu öffnen.');
     return {kind:'stock',body};
   });
   if(!changes.length||changes.length>500)throw Error('Bitte 1 bis 500 Einträge wählen.');
   await write(changes,target.rev);
   if(group!==target)return;
   await reload();
   msg.textContent=changes.length===1?'1 Eintrag übernommen.':changes.length+' Einträge übernommen.';
   dlg.scrollTop=0;
 }
 function stock(){
   const list=all('stock').sort((a,b)=>String(a.body.date).localeCompare(String(b.body.date)));
   return '<h2>Gefrierschrank</h2>'+B('new','+ Vorrat','stock','primary')+(group.level==='read'||allowed()?'':B('importStock','Aus Privat übernehmen'))+(list.length?list.map(line).join(''):empty('Noch keine Portionen eingefroren.'));
 }
 const plans=()=>all('plan').filter(x=>x.body.week===week);
 function plan(){
   const weeks=[...new Set([...all('plan').map(x=>x.body.week),week])].sort();
   return '<div class="hTabs">'+weeks.map(w=>B('week','Woche '+w,w,week===w?'primary':'ghost')).join('')+B('addWeek','+ Woche')+'</div>'+
    (all('recipe').length?B('new','+ Gericht','plan','primary'):B('tab','Zuerst ein Rezept teilen','recipe','primary'))+
    (plans().length?B('cart','Zutaten zum Einkauf'):'')+
    M.DAYS.map((day,i)=>card(day,plans().filter(x=>x.body.day===i).map(x=>'<div class="hLine">'+B('edit',caption(x)+' · '+count(x.body.qty)+' Port.'+(x.body.frozen?' · aus Vorrat':x.body.batch?' · Kochmenge '+count(x.body.batch):'')+(x.body.split?' · '+group.members.filter(m=>x.body.split[m.id]).map(m=>m.name+' '+count(x.body.split[m.id])).join(', '):''),x.id,'hText')+B('detail','Rezept',x.body.recipe)+B('drop','×',x.id)+'</div>').join('')||empty('Frei'))).join('');
 }
 function recipes(){
   return '<h2>Gemeinsame Rezepte</h2>'+B('share','Aus Privat teilen','','primary')+B('new','+ Rezept','recipe')+
     all('recipe').map(x=>card(x.body.name,summaryFood(x.body)+empty(x.body.portions+' Portionen · '+x.body.ingredients.length+' Zutaten')+B('detail','Ansehen',x.id)+B('edit','Bearbeiten',x.id)+B('drop','Löschen',x.id))).join('');
 }
 function editor(title,body){
   editing=true;nav.innerHTML=B('back','‹ Zurück');
   view.innerHTML='<h2>'+esc(title)+'</h2>'+body;dlg.scrollTop=0;
 }
 function recipeEditor(b={},id=''){
   editor(id?'Rezept bearbeiten':'Gemeinsames Rezept',form('recipe',
    input('name','Name',b.name,'required maxlength="200"')+input('portions','Basisportionen',b.portions||4,'type="number" min="1" max="100" required')+
    area('ingredients','Je Zeile Menge | Einheit | Zutat',(b.ingredients||[]).map(x=>[x.qty,x.unit,x.name].join(' | ')).join('\n'))+
    empty('Beispiel 250 | g | Skyr')+area('steps','Ein Schritt pro Zeile',(b.steps||[]).join('\n'))+
    '<label>Weitere Zutaten und Gewürze<textarea name="extra" maxlength="4000">'+esc(b.extra||'')+'</textarea></label>'+
    empty('Mitglieder mit Schreibrechten können das Rezept bearbeiten. Bei aktivem Abgleich werden Änderungen übernommen.'),'Gemeinsam speichern',id));
 }
 function edit(kind,x){
   const b=x?.body||{};
   if(kind==='recipe')return recipeEditor(b,x?.id);
   if(kind==='plan'){
     editor('Woche '+(b.week||week),form(kind,select('day','Tag',M.DAYS.map((d,i)=>[String(i),d]),String(b.day??0))+
       select('recipe','Gericht',all('recipe').map(t=>[t.id,t.body.name]),b.recipe)+numberField('qty','Portionen',b.qty??1,true)+personFields(b),'Einplanen',x?.id));return;
   }
   const stock=kind==='stock';
   editor(stock?'Gefrierschrank':'Einkaufsartikel',form(kind,input('name',stock?'Gericht':'Artikel',b.name,'required maxlength="200"')+
     qty(b.qty,stock)+(stock?input('date','Eingefroren am',b.date||M.today(),'type="date" required'):input('unit','Einheit',b.unit||'Stk','required maxlength="40"')),'Speichern',x?.id));
 }
 const numeric=v=>Number(String(v).trim().replace(',','.'));
 function parseIngredients(text){
   const lines=text.split('\n').filter(l=>l.trim());
   if(!lines.length||lines.length>200)throw Error('Bitte 1 bis 200 Zutaten angeben.');
   return lines.map((line,i)=>{
     const [q,u,...names]=line.split('|').map(v=>v.trim()),name=names.join('|'),qty=numeric(q);
     if(!name||name.length>200||!u||u.length>40||!Number.isFinite(qty)||qty<=0||qty>10000000)throw Error('Zutatenzeile '+(i+1)+' prüfen. Beispiel 250 | g | Skyr');
     return {name,unit:u,qty};
   });
 }
 function cart(){
   const items=M.combine(plans().flatMap(x=>M.scaled(get(x.body.recipe).body,x.body.qty)));
   if(!items.length)throw Error('Keine Zutaten im Plan.');
   const list=all('shopping').filter(x=>!x.body.done);
   const preview=items.map((i,j)=>{
     const old=list.find(x=>String(x.body.name).trim().toLowerCase()===i.name.trim().toLowerCase()&&String(x.body.unit).trim().toLowerCase()===i.unit.trim().toLowerCase());
     const label=count(i.qty)+' '+i.unit+' '+i.name;
     return '<label class="hPick"><input type="checkbox" name="p" value="'+j+'" '+(old?'':'checked')+'>'+esc(label+(old?' · bereits offen, erneut hinzufügen?':''))+'</label>';
   }).join('');
   editor('Einkauf für Woche '+week,form('cart',empty('Bereits offene Artikel sind abgewählt. Gewürze im Freitext bitte separat prüfen.')+preview,'Auswahl hinzufügen'));
   return items;
 }
 let cartItems=[];
 async function submit(f){
   const data=new FormData(f),v=Object.fromEntries(data),action=f.dataset.task,id=f.dataset.id,x=id?get(id):null;
   if(action==='stockImport')return importStock(f,data);
   if(action==='analyticsEvent'){
     const type=v.type,date=v.date,amount=Number(v.amount),r=all('recipe').find(x=>x.id===v.recipe),member=group.members.find(x=>x.id===v.member);
     if(!MealAnalytics.date(date)||!Number.isFinite(amount)||amount<0||amount>1000000||!['purchase','cook','meal'].includes(type)||type!=='purchase'&&(!r||amount<0.01||amount>100000)||type==='meal'&&!member)throw Error('Ereignis prüfen');
     const body={name:type==='purchase'?'Einkauf':r.body.name,type,date,amount};if(r&&type!=='purchase'){const q=FoodCatalog.quote(r.body,r.body.portions,shared()),m=FoodCatalog.houseMacros(r.body,shared());body.recipe=r.id;body.cost=q.ok?q.used/r.body.portions:null;body.macros=m||null;}if(type==='meal'){body.member=member.id;body.memberName=member.name;}
     await write([{kind:'analytics',body}],group.rev);return reload();
   }
   if(action==='permission'||action==='budget'||action==='food'){
     const args={rev:group.rev};
     if(action==='permission')Object.assign(args,{id,level:v.level});
     if(action==='budget')args.amount=v.amount===''?null:Number(v.amount);
     if(action==='food'){
       args.key=MealNutrition.normal(v.title)+'|'+v.unit;
       const values=['kcal','protein','kh','fat'].map(k=>v[k]).filter(t=>t!=='').map(Number);
       if(values.length&&values.length!==4)throw Error('Alle vier Nährwerte angeben');
       args.food={qty:+v.qty,eur:+v.eur,values};
     }
     await rpc(action,args);return reload();
   }
   if(action==='join'||action==='create'){
     const args={title:v.title,nick:v.nick};
     if(action==='join'){
       args.code=v.code.trim().split('#haushalt=').pop().toLowerCase();
       if(!/^[a-f0-9]{32}$/.test(args.code))throw Error('Einladungscode prüfen.');
     }
     const result=await rpc(action,args);
     if(action==='join'){pending='';try{sessionStorage.removeItem(codeKey)}catch{}}
     return open(result.id,'people');
   }
   if(action==='share'){
     const r=recipe(v.recipe);
     if(!r)throw Error('Rezept fehlt.');
     // Pass only the fields displayed in the preview.
     return recipeEditor({name:r.name,ingredients:r.ingredients,steps:r.steps,extra:r.extra,portions:r.portions});
   }
   if(action==='nick'||action==='rename'){await rpc(action,v);return reload()}
   if(action==='cart'){
     const changes=data.getAll('p').map(i=>{const {name,unit,qty}=cartItems[i];return {kind:'shopping',body:{name,unit,qty,done:false}}});
     if(!changes.length)throw Error('Bitte mindestens eine Zutat auswählen.');
     await write(changes,group.rev);section='shopping';return reload();
   }
   let body;
   if(action==='recipe'){
     body={name:v.name.trim(),portions:Number(v.portions),ingredients:parseIngredients(v.ingredients),steps:v.steps.split('\n').map(l=>l.trim()).filter(Boolean),extra:v.extra.trim()};
     if(!body.steps.length)throw Error('Bitte Kochschritte ergänzen.');
   }else if(action==='plan'){
     body={name:get(v.recipe).body.name,week:x?.body.week||week,day:Number(v.day),recipe:v.recipe,qty:Number(v.qty)};
     const split=Object.fromEntries(group.members.map(m=>[m.id,Number(v['member_'+m.id])]).filter(([,q])=>q>0));
     if(Object.keys(split).length){body.split=split;body.qty=Number(Object.values(split).reduce((a,b)=>a+b,0).toFixed(6))}
     if(!(body.qty>=0.01&&body.qty<=100000)||Object.values(split).some(q=>q<0.01))throw Error('Portionen zwischen 0,01 und 100.000 eingeben.');
   }else if(action==='shopping'||action==='stock'){
     body={name:v.name.trim(),qty:Number(v.qty),unit:v.unit?.trim()||'Port.',done:x?.body.done||false,date:v.date||''};
     if(action==='stock'&&x?.body.importRef)body.importRef=x.body.importRef;
   }else return;
   if(x?.body.syncRef)body.syncRef=x.body.syncRef;
   if(action==='recipe'&&x){
     if(x.body.customList)body.customList=x.body.customList;
     if(x.body.customPortions)body.customPortions=x.body.customPortions;
   }
   if(action==='plan'&&x){if(x.body.weekList)body.weekList=x.body.weekList;body.batch=x.body.batch||null;body.frozen=!!x.body.frozen}
   if(!body.name)throw Error('Name fehlt.');
   await write([x?change(x,body):{kind:action,body}]);await reload();
 }
 async function click(action,id){
   if(action==='weekTick'){
     const [key,index]=id.split(':'),row=get(key),body=M.clone(row.body);
     const list=row.kind==='recipe'?body.customList:body.weekList;
     list[index].done=!list[index].done;
     await write([change(row,body)],group.rev);return reload();
   }
   if(action==='startSync'||action==='stopSync')return toggleSync(action==='startSync');
   if(action==='checkSync'){await syncHousehold();return reload()}
   if(action==='pickPrivate'||action==='pickHouse'){
     const issue=issues[id];
     if(issue){await syncHousehold({key:issue.key,side:action==='pickPrivate'?'private':'house'});return reload()}
     return;
   }
   if(action==='importStock')return previewStock();
   if(action==='stockNew'||action==='stockNone'){
     view.querySelectorAll('[name=batch]').forEach(box=>{box.checked=action==='stockNew'&&box.defaultChecked});
     return;
   }
   if(action==='diaryImport'){if(diaryFromHousehold(group,get(id),uid))leaveUI();return}
   if(action==='analyticsPeriod'){housePeriod=id;draw();return}
   if(action==='analyticsDelete'){const x=get(id);if(x?.kind==='analytics'&&confirm('Diesen Statistik-Eintrag entfernen?')){await write([{kind:x.kind,id:x.id,rev:x.rev,drop:true}]);return reload()}return;}
   if(action==='food'){
     const [title,u]=id.split('|'),z=shared()[id]||{};
     return editor('Haushaltszutat',form('food',input('title','Zutatenname',title||'','required maxlength="100" '+(id?'readonly':''))+select('unit','Einheit',Object.keys(MealNutrition.units).filter(k=>!id||k===u).map(k=>[k,k]),u||'g')+numberField('qty','Packungsinhalt',z.qty||'',true)+numberField('eur','Preis in €',z.eur??'',true)+empty('Optional je 100 g, 100 ml oder je Einheit')+['kcal','protein','kh','fat'].map((k,i)=>numberField(k,['kcal','Protein','KH','Fett'][i],z.values?.[i]??'')).join(''),'Für Haushalt speichern'));
   }
   if(action==='unfood'){if(confirm('Haushaltswert entfernen?')){await rpc(action,{key:id,rev:group.rev});return reload()}return}
   if(action==='exit'){if(!editing||confirm('Eingaben verwerfen?'))leaveUI();return}
   if(action==='login'){halt();dlg.close();window.openMealCloud();return}
   if(action==='list')return home();
   if(action==='group')return open(id);
   if(action==='tab'){section=id;draw();dlg.scrollTop=0;return}
   if(action==='reload'||action==='back'){editing=false;return reload()}
   if(action==='week'){week=id;draw();return}
   if(action==='addWeek'){
     const next=prompt('Wochenkürzel, z. B. B oder Urlaub','')?.trim();
     if(!next)return;
     if(next.length>24)throw Error('Maximal 24 Zeichen.');
     week=next;draw();return;
   }
   if(action==='new')return edit(id);
   if(action==='share')return editor('Privates Rezept auswählen',form('share',
     empty('Du prüfst zuerst eine Kopie. Fotos, Bewertungen und private Notizen bleiben privat.')+
     select('recipe','Rezept',s.recipes.map(r=>[r.id,r.name]),''),'Vorschau'));
   if(action==='cart'){cartItems=cart();return}
   if(action==='invite'||action==='revoke'){
     if(group.inviteUntil&&!confirm('Bisherige Einladung ungültig machen?'))return;
     const result=await rpc(action);invite=result.code||'';return reload();
   }
   if(action==='link'||action==='code'||action==='copy'){
     const value=action==='copy'?FoodCatalog.market(all('shopping').filter(x=>!x.body.done).map(x=>x.body),{},shared()).map(FoodCatalog.shoppingLine).join('\n'):action==='link'?new URL('./',location.href).href+'#haushalt='+invite:invite;
     if(!value)throw Error('Keine offenen Artikel.');
     try{await navigator.clipboard.writeText(value);msg.textContent='Kopiert.'}catch{prompt('Zum Kopieren',value)}
     return;
   }
   if(['transfer','remove','leave','delete'].includes(action)){
     const name=group.members.find(x=>x.id===id)?.name;
     if(action==='delete'){
       if(prompt('Alle gemeinsamen Daten unwiderruflich löschen? Zur Bestätigung den Haushaltsnamen eingeben.')!==group.name)return;
     }else if(!confirm(action==='transfer'?'Leitung an '+name+' übertragen? Du bleibst Mitglied.':action==='leave'?'Haushalt verlassen?':name+' aus dem Haushalt entfernen?'))return;
     await rpc(action,{id:id||null,rev:group.rev});invite='';
     return ['leave','delete'].includes(action)?home():reload();
   }
   if(action==='clean'){
     const done=all('shopping').filter(x=>x.body.done);
     if(!confirm(done.length+' erledigte Artikel entfernen?'))return;
     await write(done.map(x=>({kind:x.kind,id:x.id,rev:x.rev,drop:true})));return reload();
   }
   const x=get(id),b=x?.body;
   if(!x)return;
   if(action==='edit')return edit(x.kind,x);
   if(action==='detail')return editor(b.name,summaryFood(b)+card('Zutaten für '+b.portions+' Portionen',b.ingredients.map(i=>'<p>'+esc(count(i.qty)+' '+i.unit+' '+i.name)+'</p>').join('')+empty(b.extra||''))+card('Zubereitung','<ol>'+b.steps.map(l=>'<li>'+esc(l)+'</li>').join('')+'</ol>'));
   if(action==='drop'||action==='take'&&b.qty<=1){
     if(!confirm(caption(x)+' aus diesem Bereich entfernen?'))return;
     await write([{id,rev:x.rev,kind:x.kind,drop:true}]);
   }else if(action==='tick')await write([change(x,{...b,done:!b.done})]);
   else if(action==='take')await write([change(x,{...b,qty:b.qty-1})]);
   else return;
   await reload();
 }
 dlg.addEventListener('click',e=>{
   const t=e.target.closest('[data-h]');if(!t)return;
   e.preventDefault();run(()=>click(t.dataset.h,t.dataset.id));
 });
 dlg.addEventListener('input',()=>{if(group)editing=true});
 dlg.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();run(()=>submit(e.target))});
 function launch(){if(!dlg.open)dlg.showModal();run(home)}
 $('#houseOpen').onclick=launch;
 document.querySelector('#mealCloud')?.addEventListener('close',()=>{if(pending&&api.user())launch()});
 queueSync();
 if(pending&&!document.querySelector('#mealCloud')?.open)launch();
})();
