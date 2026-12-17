'use strict';
const FoodCatalog=(()=>{
 let base=M.initial().recipes,source='Mitgelieferter Katalog',mode='recipes';
 const cacheKey='mealprep-food-4';
 const N=MealNutrition;
 let adminId=null,rows=[],lastQuery='';
 const admin=()=>!!adminId&&adminId===window.houseApi?.user();
 let prices={},state={},priceReturn='',adminView=false;
 const unit=u=>({kg:'g',l:'ml','stück':'stk','stk.':'stk','esslöffel':'el','teelöffel':'tl'})[N.normal(u)]||N.normal(u);
 const size=u=>['kg','l'].includes(N.normal(u))?1000:1;
 const keyOf=x=>x.name+'|'+x.basis;
 const labelKey=k=>k.split('|').join(' · ');
 const privatePrices=()=>s.ownPrices||{};
 function lookup(it){
   const q=N.normal(it.name),b=unit(it.unit),qty=it.qty*size(it.unit);
   const options=N.records().filter(x=>x.name===q||x.aliases.includes(q));
   const candidates=[...new Set([...options.filter(x=>x.basis===b).map(keyOf),q+'|'+b,...options.map(keyOf)])];
   for(const table of [privatePrices(),prices])for(const k of candidates){
     const pack=table[k];if(!pack||!Number.isFinite(pack.eur)||!(pack.qty>0))continue;
     const basis=k.split('|')[1];
     if(basis===b)return {k,pack,qty};
     for(const x of options){
       const g=u=>u==='g'?1:Number(x.weights[u]);
       if(g(b)>0&&g(basis)>0)return {k,pack,qty:qty*g(b)/g(basis)};
     }
   }
   const preferred=options.find(x=>x.basis===b)||options.find(x=>(b==='g'||x.weights[b]>0)&&(x.basis==='g'||x.weights[x.basis]>0));
   return {k:preferred?keyOf(preferred):candidates[0],qty};
 }
 function quote(r,p=r.portions){
   const groups=new Map(),missing=[],costs=[];
   let used=0,buy=0;
   for(const it of r.ingredients){
     const {k,pack,qty}=lookup(it);
     if(!pack){missing.push(k);continue}
     const cost=qty*pack.eur/pack.qty;
     costs.push(cost);used+=cost*p/r.portions;
     groups.set(k,{pack,qty:(groups.get(k)?.qty||0)+qty*p/r.portions});
   }
   for(const x of groups.values()){
     x.count=Math.ceil(x.qty/x.pack.qty-1e-10);buy+=x.count*x.pack.eur;
   }
   return {missing,groups,used,buy,costs,ok:!missing.length&&groups.size>0&&used<=1000000};
 }
 function priced(r){
   if(r.fixedCost){
     if(!r.priceBackup)return r;
     const {priceBackup,...rest}=r;
     return {...rest,ingredients:r.ingredients.map((x,i)=>({...x,cost:priceBackup.items[i]??null}))};
   }
   const z=quote(r);
   if(!z.ok){
     if(!r.priceBackup)return r;
     const {priceBackup,...rest}=r;
     return {...rest,cost:priceBackup.cost,ingredients:r.ingredients.map((x,i)=>({...x,cost:priceBackup.items[i]??null}))};
   }
   const cost=+z.used.toFixed(2);
   if(r.priceBackup&&r.cost===cost&&r.ingredients.every((x,i)=>x.cost===z.costs[i]))return r;
   return {...r,priceBackup:r.priceBackup||{cost:r.cost,items:r.ingredients.map(x=>x.cost)},cost,ingredients:r.ingredients.map((x,i)=>({...x,cost:z.costs[i]}))};
 }
 function priceInfo(k){
   const z=privatePrices()[k]||prices[k];if(!z)return 'Preis fehlt';
   const u=k.split('|')[1],big=u==='g'||u==='ml';
   return (privatePrices()[k]?'Privat':'Global')+' · '+money(z.eur)+' / '+n(z.qty,3)+' '+esc(u)+' · '+money(z.eur*(big?1000:1)/z.qty)+' je '+esc(big?(u==='g'?'kg':'l'):u)+' · '+new Date(z.date).toLocaleDateString('de-DE');
 }
 function breakdown(r,p){
   const z=quote(r,p);
   return '<div class="card"><h3>Kosten für '+n(p,0)+' Portionen</h3>'+
    (z.ok?'<div class="stats">'+stat(money(z.used),'Verbrauch')+stat(money(z.used/p),'je Portion')+stat(money(z.buy),'Einkauf')+'</div>':'<p class="muted">Planwert bleibt erhalten. '+z.missing.length+' Preisangaben oder Umrechnungen fehlen.</p>')+
    '<p class="tiny muted">Einkauf in ganzen Packungen ohne Vorräte. Freitext und Gewürznotizen sind ausgenommen.</p><details><summary>Preise prüfen und ergänzen</summary>'+
    [...new Set([...z.missing,...z.groups.keys()])].map(k=>'<p>'+esc(labelKey(k))+' · '+(z.groups.has(k)?z.groups.get(k).count+' × ':'')+priceInfo(k)+'</p>'+btn('packRecipe','Preis bearbeiten',k,'small ghost','data-back="'+esc(r.id)+'"')).join('')+'</details></div>';
 }
 function priceForm(k,back='',global=false){
   priceReturn=back;
   const z=(global?prices[k]:privatePrices()[k]||prices[k])||{};
   show('Packungspreis','<form id="packForm" class="stack"><div class="card"><h3>'+esc(labelKey(k))+'</h3><p class="muted">'+(global?'Für alle Nutzer':'Privater Preis hat Vorrang')+'</p>'+
    '<label>Packungsinhalt in '+esc(k.split('|')[1])+'<input type="number" step="any" min="0.000001" max="10000000" required name="qty" inputmode="decimal" value="'+esc(String(z.qty??''))+'"></label>'+
    '<label>Packungspreis in €<input type="number" step="0.01" min="0" max="1000000" required name="eur" inputmode="decimal" value="'+esc(String(z.eur??''))+'"></label><p class="tiny">'+priceInfo(k)+'</p></div>'+
    '<button class="primary" type="submit">'+(global?'Für alle speichern':'Privat speichern')+'</button>'+
    (!global&&privatePrices()[k]?btn('packReset','Privatpreis entfernen',k,'ghost','type="button"'):'')+
    (admin()?btn(global?'packPrivate':'packGlobal',global?'Privaten Preis pflegen':'Globalen Preis pflegen',k,'ghost','type="button"'):'')+btn('packBack','Zurück','','ghost','type="button"')+'</form>','pack');
   const f=$('#packForm');
   f.onsubmit=async e=>{
     e.preventDefault();e.stopPropagation();
     const body={qty:+f.elements.qty.value,eur:+f.elements.eur.value,date:new Date().toISOString()};
     try{
       if(global){
         if(!confirm('Preis für alle übernehmen?'))return;
         await change('price',{key:k,body,expected:z.date??null});recalc(true);
       }else saveLocal(k,body);
       if(f.isConnected)backPrice();
     }catch(err){toast(err.message)}
   };
 }
 function saveLocal(k,body){
   const old=s,ownPrices={...privatePrices()};
   if(body)ownPrices[k]=body;else delete ownPrices[k];
   s={...s,ownPrices};
   try{recalc(true)}catch(e){s=old;throw e}
 }
 function backPrice(){if(priceReturn)viewRecipe(priceReturn);else if(adminView)dashboard();else open('foods')}
 const rpc=(op,arg={})=>window.catalogRpc(op,arg);
 async function change(op,arg){
   const owner=window.houseApi.user(),data=await rpc(op,arg);
   if(!owner||owner!==window.houseApi.user())throw Error('Konto geändert');
   receive(data,owner);
 }
 const clean=r=>MealRecipeTransfer.pack([{...r,photo:'',note:'',rating:0,cost:r.priceBackup?r.priceBackup.cost:r.cost,ingredients:r.ingredients.map(x=>({...x,cost:null}))}]).recipes[0];
 async function dashboard(){
   const owner=window.houseApi.user();
   const data=await rpc('list');
   const fresh=await rpc('catalog');
   if(!owner||owner!==window.houseApi.user()||!fresh.admin)return;
   receive(fresh,owner);state=data;adminView=true;
   const foods=N.records().filter(x=>!x.personal);
   const missing=new Set(foods.filter(x=>!prices[keyOf(x)]).map(keyOf));
   const unmatched=new Set();
   for(const r of base)for(const it of r.ingredients){
     const key=N.normal(it.name)+'|'+unit(it.unit);
     if(!foods.some(x=>x.name===N.normal(it.name)||x.aliases.includes(N.normal(it.name))))unmatched.add(key);
   }
   const opts=foods.map(keyOf).sort().map(k=>'<option value="'+esc(k)+'">'+esc(labelKey(k))+'</option>').join('');
   const pending=data.pending||[];
   const section=(title,body)=>'<details class="card"><summary><strong>'+esc(title)+'</strong></summary>'+body+'</details>';
   const actions={grant:'Admin erteilt',revoke:'Admin entfernt',price:'Preis',publish:'Veröffentlicht',archive:'Archiviert',merge:'Zusammengeführt',reject:'Abgelehnt'};
   show('Administration','<div class="stack" style="overflow-wrap:anywhere"><div class="card"><h3>Globaler Katalog</h3><p>'+base.length+' Rezepte · '+foods.length+' Zutaten</p><div class="actions">'+btn('foodMode','Zutaten & Preise','foods','ghost')+btn('adminNew','+ Rezept','','primary')+'</div></div>'+
     section('Vorschläge · '+pending.length,pending.map(x=>'<p>'+esc(String(x.body?.name||'Unbekannt'))+'</p>'+btn('review','Prüfen',x.id,'small primary')+btn('reject','Ablehnen',x.id,'small ghost')).join('')||'<p>Alles geprüft.</p>')+
     section('Globale Rezepte',base.map(r=>'<p>'+esc(r.name)+'</p>'+btn('adminRecipe','Bearbeiten',r.id,'small ghost')+btn('archiveFood','Archivieren',r.id,'small ghost')).join(''))+
     section('Fehlende Angaben','<p>'+unmatched.size+' unbekannte Zutaten in Rezepten</p>'+[...unmatched].map(k=>'<p>'+esc(labelKey(k))+'</p>'+btn('globalEdit','Zutat anlegen','','small ghost')).join('')+'<p>'+missing.size+' fehlende globale Preise</p>'+[...missing].sort().map(k=>btn('adminPrice',esc(labelKey(k)),k,'small ghost')).join(''))+
     section('Doppelte Zutaten zusammenführen','<p>Der erste Name wird zum Alias des Ziels. Werte und Gewichte des Ziels gelten für beide. Der Zielpreis hat Vorrang.</p><label>Duplikat<select id="dupe">'+opts+'</select></label><label>Behalten<select id="target">'+opts+'</select></label>'+btn('mergeFoods','Zusammenführen','','ghost'))+
     section('Rollen verwalten','<p>Die Konto-ID steht in den Einstellungen des jeweiligen Nutzers. Admins können alle Stammdaten und Rollen ändern.</p>'+data.roles.map(id=>'<p>'+esc(id)+'</p>'+(id===owner?'Du':btn('revokeAdmin','Admin entfernen',id,'ghost small'))).join('')+'<input id="newRole" placeholder="Konto-ID">'+btn('grantAdmin','Admin hinzufügen','','ghost'))+
     section('Letzte 100 Änderungen',(data.log||[]).map(x=>'<p>'+esc(actions[x.action]||x.action)+' · '+esc(x.label||'')+'<br><small>'+new Date(x.at).toLocaleString('de-DE')+' · '+esc(x.actor||'')+'</small></p>').join('')||'<p>Noch keine Änderungen.</p>')+'</div>','admin');
 }
 function editor(r,proposal){
   close(false);
   if(!r){recipeForm('');r=draft.recipe}
   else r=MealRecipeTransfer.parse(MealRecipeTransfer.pack([r]))[0];
   if(proposal)r.id=M.uid('recipe');
   draft={kind:'recipe',id:r.id,source:'',duplicate:true,dirty:false,recipe:r,global:true,proposal,expected:state.versions[r.id]??null};
   recipeForm('',true);
 }
 async function publish(r){
   if(!admin()||!confirm('Dieses Rezept im globalen Katalog veröffentlichen? Notiz, Bewertung und Bild bleiben privat.'))return;
   const current=draft;
   try{
     await change('publish',{key:r.id,body:clean(r),expected:current.expected,proposal:current.proposal});
     if(current===draft){close(false);await dashboard();toast('Veröffentlicht')}
   }catch(e){toast(e.message)}
 }
 async function action(a,id,el){
   try{
     switch(a){
       case 'packRecipe':return priceForm(id,el.dataset.back);
       case 'packFood':adminView=false;return priceForm(id);
       case 'packBack':return backPrice();
       case 'packGlobal':return priceForm(id,priceReturn,true);
       case 'packPrivate':return priceForm(id,priceReturn);
       case 'packReset':saveLocal(id,null);return backPrice();
       case 'adminPrice':return priceForm(id,'',true);
       case 'adminOpen':return await dashboard();
       case 'adminNew':return editor();
       case 'adminRecipe':return editor(base.find(r=>r.id===id));
       case 'review':return editor(state.pending.find(x=>x.id===id).body,id);
       case 'suggestRecipe':
         if(confirm('Rezept einschließlich Zutaten, Texten, Tags und Planpreis zur Prüfung und möglichen Veröffentlichung einreichen? Notiz, Foto und Bewertung bleiben privat.')){
           await rpc('suggest',{body:clean(recipe(id))});toast('Zur Prüfung eingereicht')
         }
         return;
       case 'mergeFoods':{
         const key=$('#dupe').value,target=$('#target').value;
         if(key===target||key.split('|')[1]!==target.split('|')[1])return toast('Zwei verschiedene Zutaten mit gleicher Einheit wählen');
         if(!confirm(labelKey(key)+' in '+labelKey(target)+' zusammenführen? Diese Änderung gilt für alle.'))return;
         await change('merge',{key,target});recalc(true);break;
       }
       default:{
         const op={grantAdmin:'grant',revokeAdmin:'revoke',archiveFood:'archive',reject:'reject'}[a];
         const key=op==='grant'?$('#newRole').value.trim():id;
         if(!confirm(el.textContent+' · '+key+'?'))return;
         await change(op,{key,expected:state.versions[key]??null});
       }
     }
     await dashboard()
   }catch(err){toast(err.message)}
 }
 function recalc(force=false){
   if(modal&&!force)return 0;
   let changed=0;
   const recipes=s.recipes.map(r=>{
     const updated=priced(r);if(updated!==r){changed++;r=updated}
     if(r.autoNutrition!==true)return r;
     const vals=N.calculate(r.ingredients,r.portions);
     if(!vals||N.fields.every((k,i)=>r[k]===vals[i]))return r;
     changed++;
     return {...r,...Object.fromEntries(N.fields.map((k,i)=>[k,vals[i]]))};
   });
   if(changed||force){
     const next={...s,recipes};
     M.save(next);s=next;render();
   }
   return changed;
 }
 function cards(query){
   rows=N.records().filter(x=>[x.name,...x.aliases].some(a=>a.includes(query))).sort((a,b)=>Number(!!b.personal)-Number(!!a.personal)||a.name.localeCompare(b.name,'de'));
   return rows.map((x,i)=>{
     const v=x.values;
     return '<div class="card" style="overflow-wrap:anywhere"><div class="tiny muted">'+(x.personal?'Privat':x.rev?'Global':'Global · Schätzung')+' · '+esc(N.units[x.basis])+'</div><h3>'+esc(x.name[0].toUpperCase()+x.name.slice(1))+'</h3>'+
       (x.aliases.length?'<p class="tiny">'+esc(x.aliases.join(' · '))+'</p>':'')+
       '<p class="tiny muted">'+n(v[0])+' kcal · '+n(v[1])+' g Protein · '+n(v[2])+' g KH · '+n(v[3])+' g Fett</p>'+
       '<p class="tiny muted">'+priceInfo(keyOf(x))+'</p>'+btn('packFood','Preis',keyOf(x),'ghost small')+'<div class="actions">'+btn('foodEdit',x.personal?'Bearbeiten':'Privat anpassen',i,'ghost small')+(!x.personal&&admin()?btn('globalEdit','Global bearbeiten',i,'ghost small'):'')+'</div></div>';
   });
 }
 function edit(id,global=false){
   if(global&&!admin())return;
   const x=id===''?null:rows[id],locked=x&&(global||x.personal);
   const number=(k,title,val,required=false)=>'<label>'+title+'<input type="number" step="any" inputmode="decimal" max="100000" '+(required?'required min="0"':'min="0.0001"')+' name="'+k+'" value="'+esc(String(val??''))+'"></label>';
   show(global?'Globale Zutat':'Private Zutat',
     '<form id="foodForm"><div class="card"><p class="muted">'+(global?'Änderungen gelten für alle Nutzer.':'Deine Angaben haben in deinen Rezepten Vorrang.')+'</p>'+
     '<label>Name<input name="title" required maxlength="100" '+(locked?'readonly':'')+' value="'+esc(x?.name??'')+'"></label>'+
     '<label>Weitere Namen, mit Semikolon trennen<input name="aliases" placeholder="z. B. Erdäpfel; Kartoffel" value="'+esc(x?.aliases.join('; ')??'')+'"></label>'+
     '<label>Werte je<select name="basis" '+(locked?'disabled':'')+'>'+Object.entries(N.units).map(([k,t])=>'<option value="'+k+'" '+(x?.basis===k?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'+
     '<div class="nutgrid">'+['kcal','Protein (g)','KH (g)','Fett (g)'].map((l,i)=>number('v'+i,l,x?.values[i],true)).join('')+'</div></div>'+
     '<div class="card"><h3>Umrechnung</h3><p class="tiny muted">Gramm pro Einheit. Unbekannte Gewichte leer lassen. Bei einer Basis außer Gramm auch das Gewicht der Basiseinheit angeben, um umzurechnen.</p><div class="nutgrid">'+
     ['stk','el','tl','ml','zehe'].map(k=>number(k,'g je '+(k==='ml'?'1 ml':N.units[k]),x?.weights[k])).join('')+'</div></div>'+
     '<p id="foodError" role="alert"></p><div class="actions"><button type="submit" class="primary">'+(global?'Für alle speichern':'Privat speichern')+'</button>'+btn('foodMode','Zurück','foods','ghost','type="button"')+'</div></form>','foodEdit');
   const f=$('#foodForm');
   f.onsubmit=async e=>{
     e.preventDefault();e.stopPropagation();
     const get=k=>f.elements[k].value, fail=t=>f.querySelector('#foodError').textContent=t;
     const name=N.normal(get('title')),basis=get('basis'),aliases=[...new Set(get('aliases').split(';').map(N.normal).filter(a=>a&&a!==name))];
     const weights=Object.fromEntries(['stk','el','tl','ml','zehe'].filter(k=>get(k)).map(k=>[k,+get(k)]));
     const food={name,basis,aliases,weights,values:[0,1,2,3].map(i=>+get('v'+i))};
     if(!name||aliases.length>20||[name,...aliases].some(a=>a.includes('|')||a.length>100))return fail('Namen prüfen. Maximal 20 weitere Namen ohne |.');
     const same=y=>y.name===name&&y.basis===basis;
     if(N.records().some(y=>!!y.personal!==global&&(same(y)?!locked:y.name!==name&&[y.name,...y.aliases].some(a=>[name,...aliases].includes(a)))))return fail('Name bereits vergeben. Öffne den vorhandenen Eintrag.');
     const submit=f.querySelector('[type=submit]');
     try{
       if(global){
         if(!admin()||!confirm('Globale Nährwerte für alle Nutzer speichern?'))return;
         submit.disabled=true;
         const owner=adminId,payload=await window.editGlobalFood(food,x?.rev??-1);
         if(window.houseApi.user()!==owner)return;
         receive(payload,owner);
         if(!f.isConnected)return;
       }else{
         const before=s;
         const complete=r=>r.autoNutrition===true&&N.calculate(r.ingredients,r.portions);
         const ready=s.recipes.filter(complete);
         s={...s,personalFoods:[...(s.personalFoods||[]).filter(y=>!same(y)),food]};
         try{
           if(ready.some(r=>!complete(r)))throw Error('Ein Rezept braucht den bisherigen Namen oder das Gewicht. Bitte beibehalten.');
           const count=recalc(true);open('foods');toast('Privat gespeichert · '+count+' Rezepte aktualisiert');return;
         }catch(err){s=before;throw err}
       }
       const count=recalc(true);open('foods');toast('Global gespeichert · '+count+' eigene Rezepte aktualisiert');
     }catch(err){fail(global?'Bitte Katalog neu laden und Berechtigung sowie Namen prüfen.':err.message)}
     finally{submit.disabled=false}
   };
 }
 function install(payload,label){
   if(!Array.isArray(payload?.recipes)||!payload.recipes.length||!Array.isArray(payload.foods)||!payload.foods.length)throw Error('Katalog unvollständig');
   const recipes=MealRecipeTransfer.parse(MealRecipeTransfer.pack(payload.recipes));
   MealNutrition.install(payload.foods,payload.meta);
   prices=payload.prices||prices;base=recipes;source=label;
 }
 try{const data=localStorage.getItem(cacheKey);if(data)install(JSON.parse(data),'Gespeicherter Katalog')}catch{}
 function receive(payload,owner){
   adminId=payload.admin?owner:null;
   install(payload,'Katalog aus Supabase');
   try{localStorage.setItem(cacheKey,JSON.stringify({...payload,admin:false}))}catch{}
 }
 function results(value=''){
   lastQuery=value;
   const query=value.trim().toLocaleLowerCase('de');
   const list=mode==='recipes'?base.filter(r=>[r.name,...r.ingredients.map(i=>i.name)].some(x=>x.toLocaleLowerCase('de').includes(query))).map(r=>
     '<div class="card"><h3>'+esc(r.name)+'</h3><p class="muted">'+r.ingredients.length+' Zutaten · '+n(r.kcal,0)+' kcal · '+n(r.protein)+' g Protein je Portion</p>'+btn('foodCopy','Als Kopie bearbeiten',r.id,'ghost small')+'</div>'):
     cards(query);
   $('#foodList').innerHTML='<p class="muted">'+list.length+' Treffer</p>'+list.join('');
 }
 function open(next='recipes'){
   mode=next;
   show('Katalog','<div class="seg">'+btn('foodMode','Standardrezepte','recipes',mode==='recipes'?'active':'')+btn('foodMode','Zutaten','foods',mode==='foods'?'active':'')+'</div><p class="tiny muted">'+esc(source)+' · '+(mode==='recipes'?'Neue Kopien verändern deine bisherigen Rezepte nicht.':'Angaben im Rezept haben Vorrang. Änderungen aktualisieren eigene Rezepte mit automatischer Berechnung.')+'</p><input id="foodSearch" type="search" aria-label="Katalog durchsuchen" placeholder="Katalog durchsuchen …"><div id="foodList"></div>','foodCatalog');
   $('#foodSearch').oninput=e=>results(e.target.value);
   if(mode==='foods'){
     $('#foodSearch').insertAdjacentHTML('beforebegin','<div class="actions">'+btn('foodEdit','+ Eigene Zutat','','primary')+(admin()?btn('globalEdit','+ Globale Zutat','','ghost'):'')+'</div>');
   }
   results();
 }
 function copy(id){
   const item=base.find(r=>r.id===id);if(!item)return;
   const r=M.clone(item);r.id=M.uid('recipe');r.original=false;r.name+=' (Kopie)';
   close(false);draft={kind:'recipe',id:r.id,source:'',duplicate:true,dirty:false,recipe:r};
   recipeForm('',true);
 }
 return {admin,action,priced,publish,breakdown,quote,receive,open,copy,edit,recalc};
})();
