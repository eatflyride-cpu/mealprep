'use strict';
const FoodCatalog=(()=>{
 let base=M.initial().recipes,source='Mitgelieferter Katalog',mode='recipes';
 const cacheKey='mealprep-food-4';
 const N=MealNutrition;
 let adminId=null,rows=[],lastQuery='';
 const admin=()=>!!adminId&&adminId===window.houseApi?.user();
 function recalc(force=false){
   if(modal&&!force)return 0;
   let changed=0;
   const recipes=s.recipes.map(r=>{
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
       '<div class="actions">'+btn('foodEdit',x.personal?'Bearbeiten':'Privat anpassen',i,'ghost small')+(!x.personal&&admin()?btn('globalEdit','Global bearbeiten',i,'ghost small'):'')+'</div></div>';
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
   base=recipes;source=label;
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
 return {receive,open,copy,edit,recalc};
})();
