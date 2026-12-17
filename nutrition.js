'use strict';
const MealNutrition=(()=>{
 // Approximate starting values, never applied to manual recipes.
 // kcal, protein, carbohydrate, fat per 100 g/ml or per named unit.
 const catalog=new Map(),normal=x=>String(x).trim().toLowerCase().replace(/\s+/g,' ');
 const dimensions={g:['g',.01],kg:['g',10],ml:['ml',.01],l:['ml',10],esslöffel:['el',1],teelöffel:['tl',1],stück:['stk',1],stk:['stk',1],'stk.':['stk',1]};
 function dimension(unit){const u=normal(unit);return Object.hasOwn(dimensions,u)?dimensions[u]:[u,1]}
 const key=(name,unit)=>normal(name)+'|'+dimension(unit)[0];
 const fields=['kcal','protein','kh','fat'];
 const labels=['kcal','Protein (g)','KH (g)','Fett (g)'];
 const valid=v=>Array.isArray(v)&&v.length===4&&v.every(x=>Number.isFinite(x)&&x>=0&&x<=100000);
 let globals=[];
 const units={g:'100 g',ml:'100 ml',stk:'1 Stück',el:'1 EL',tl:'1 TL',zehe:'1 Zehe'};
 function records(){
   const own=Array.isArray(s.personalFoods)?s.personalFoods.filter(x=>typeof x?.name==='string'&&Object.hasOwn(units,x.basis)&&valid(x.values)&&Array.isArray(x.aliases)&&x.aliases.every(a=>typeof a==='string')&&x.weights&&typeof x.weights==='object'):[];
   return [...own.map(x=>({...x,personal:true})),...globals];
 }
 function preset(name,unit){
   const q=normal(name),u=dimension(unit)[0];
   if(!globals.length)build({});
   const options=records().filter(x=>x.name===q||x.aliases.includes(q));
   for(const own of [true,false]){
     const rows=options.filter(x=>!!x.personal===own);
     const exact=rows.find(x=>x.basis===u);
     if(exact)return exact.values;
     for(const x of rows){
       const grams=k=>k==='g'?100:k==='ml'?100*x.weights.ml:x.weights[k];
       if(grams(u)>0&&grams(x.basis)>0)return x.values.map(a=>Number((a*grams(u)/grams(x.basis)).toFixed(7)));
     }
   }
 }
 function build(meta){
   globals=entries().map(([k,values])=>{
     const [name,basis]=k.split('|');
     return {name,basis,values,aliases:[],weights:{},rev:0,...meta?.[k]};
   });
 }
 const add=(names,values,unit='g')=>names.split(';').forEach(name=>catalog.set(key(name,unit),values));
 add('Hähnchenhack;Putenhackfleisch',[150,21,0,7]);
 add('Hähnchenbrust;Hähnchenbrustfilet;Putenbrust',[110,23,0,1.8]);
 add('Rinderhack (mager, 5 % Fett);Rinderhack (mager);Rinderhack (mager, ca. 5 % Fett)',[137,21,0,5]);
 add('Schweinefilet',[110,22,0,2]);
 add('Geflügelsalami',[260,22,2,18]);
 add('Kabeljau (TK)',[82,18,0,.7]);
 add('Lachs (TK)',[208,20,0,14]);
 add('Nudeln (trocken);Nudeln (ungekocht);Spaghetti (trocken)',[355,13,71,1.5]);
 add('Vollkornnudeln (trocken)',[350,13,65,2.5]);
 add('Reis (trocken)',[350,7,78,1]);
 add('Quinoa (trocken)',[368,14,60,6]);
 add('Bulgur (trocken);Couscous (trocken)',[350,12,70,1.5]);
 add('Spätzle (frisch)',[165,6,30,2]);
 add('Gnocchi;Gnocchi (Kühlregal);Schupfnudeln (Kühlregal)',[155,4,32,1]);
 add('Tortillas;Tortillas (klein)',[310,8,52,7]);
 add('Vollkorn-Wraps',[185,5,30,4.5],'Stk');
 add('Kartoffeln;Kartoffel',[75,2,15,.1]);
 add('Süßkartoffeln',[86,1.6,20,.1]);
 add('Dinkelmehl',[345,12,69,1.5]);
 add('Haferflocken',[372,13,59,7]);
 add('Speisestärke',[350,.3,87,0]);
 add('Sojagranulat (trocken)',[335,50,17,7]);
 add('Seitan',[145,25,5,2.8]);
 add('Naturtofu;Tofu',[145,15,2,8]);
 add('Räuchertofu',[180,19,2,10]);
 add('Linsen (rot, trocken);Linsen (braun, trocken)',[345,25,53,2]);
 add('Weiße Bohnen (abgetropft);Kidneybohnen (abgetropft);Schwarze Bohnen (abgetropft)',[105,7,15,.7]);
 add('Kichererbsen (abgetropft)',[135,7,19,2.5]);
 add('Edamame (TK, geschält)',[125,12,5,5]);
 add('Eier;Ei',[78,6.8,.4,5.4],'Stk');
 add('Eier (ohne Schale);Eier',[143,13,.7,10]);
 add('Eiklar (flüssig)',[48,11,.7,.2]);
 add('Magerquark',[67,12,4,.2]);
 add('Skyr;Skyr natur',[63,11,4,.2]);
 add('Hüttenkäse light',[75,13,3,1]);
 add('Frischkäse light',[105,8,4,6]);
 add('Feta light',[170,19,1,10]);
 add('Reibekäse light;Reibekäse light (mikrobielles Lab);leichter Streukäse',[270,30,1,16]);
 add('Mozzarella light',[165,20,1,9]);
 add('Mozzarella',[250,18,1,19]);
 for(const unit of ['g','ml']){
   add('Milch 1,5 %',[47,3.4,4.9,1.5],unit);
   add('Kokosmilch light',[75,.7,2,7],unit);
   add('Wasser',[0,0,0,0],unit);
 }
 add('leichte Sahne',[160,3,4,15],'ml');
 add('Gemüsebrühe',[5,.2,.6,.2],'ml');
 add('Gemüsebrühe (Pulver)',[180,5,25,7]);
 add('Passierte Tomaten',[30,1.5,4.8,.2]);
 add('Tomatenmark',[85,4,15,.5]);
 add('Paprika;Rote Paprika',[31,1,5,.3]);
 add('Paprika;Rote Paprika',[47,1.5,7.5,.5],'Stk');
 add('Zwiebel;Zwiebeln',[40,1.1,8,.1]);
 add('Zwiebel',[32,.9,6.4,.1],'Stk');
 add('Knoblauch',[145,6,29,.5]);
 add('Knoblauch',[5,.2,1,0],'Zehe');
 add('Zucchini;Gurke',[16,.9,2.4,.2]);
 add('Champignons',[22,3,1,.3]);
 add('Blattspinat (TK);Spinat',[23,2.9,1.4,.4]);
 add('Brokkoli (TK);Brokkoli',[34,3,4,.4]);
 add('Erbsen (TK)',[80,5,12,.5]);
 add('Grüne Bohnen (TK);Lauch',[32,2,4,.3]);
 add('Karotten;Kürbis (Hokkaido)',[42,1,8,.2]);
 add('Gemüse (Karotten/Zucchini);Gemüsemischung',[35,1.5,5,.4]);
 add('Blumenkohl (TK);Wirsing;Weißkohl;Aubergine;Sellerie (Knolle)',[26,1.6,4,.2]);
 add('Sauerkraut;saure Gurken / Gewürzgurken',[20,1,3,.2]);
 add('Mais;Mais (abgetropft)',[85,3,15,1.5]);
 add('Erdnussmus',[620,26,12,50]);
 add('Rapsöl;Olivenöl;Kokosöl;Öl zum Einfetten',[900,0,0,100]);
 add('Olivenöl;Rapsöl',[828,0,0,92],'ml');
 add('Zitronensaft',[25,.4,4,.2]);
 add('Senf',[100,6,6,6]);
 add('Sojasauce',[55,8,5,.3]);
 add('Salz',[0,0,0,0]);add('Salz',[0,0,0,0],'TL');
 add('Pfeffer;Paprika edelsüß;Paprika geräuchert;Currypulver;Kreuzkümmel;Kurkuma;Kümmel;Chili;Chiliflocken;Ingwer gemahlen;Koriander gemahlen;Garam Masala;Gewürze nach Wahl',[305,12,36,10]);
 add('Muskat',[525,6,28,36]);
 add('Oregano;Dill getrocknet;Petersilie getrocknet;Schnittlauch getrocknet;Thymian;Basilikum;Zimt;Majoran',[260,10,35,5]);
 add('Italienische Kräuter;Oregano;Backpulver',[4,.1,.7,.1],'TL');
 add('Paprikapulver',[20,.9,2.4,.9],'EL');
 add('Frische Kräuter',[40,3,5,.5]);
 add('Beeren (TK)',[45,1,8,.5]);
 function calculate(items,portions){
   if(!Number.isInteger(portions)||portions<1||!items.length)return null;
   const sums=[0,0,0,0];
   for(const x of items){
     const values=x.nutrients??preset(x.name,x.unit);
     if(!valid(values)||!(x.qty>0)||!x.unit.trim())return null;
     const factor=x.qty*dimension(x.unit)[1]/portions;
     values.forEach((v,i)=>sums[i]+=factor*v);
   }
   if(sums.some(v=>!Number.isFinite(v)||v>1000000))return null;
   return sums.map((v,i)=>Number(v.toFixed(i?1:0)));
 }
 function panel(x,i){
   const values=Array.isArray(x.nutrients)?x.nutrients.map(v=>Number.isFinite(v)?v:null):null;
   return '<details class="nutrow" data-nutrow="'+i+'"><summary></summary><div class="nutgrid">'+labels.map((label,j)=>'<label>'+label+'<input type="number" step="any" min="0" max="100000" inputmode="decimal" data-macro="'+j+'" value="'+(values?.[j]??'')+'"></label>').join('')+'</div><button type="button" class="ghost small" data-reset-nut>Eigene Werte löschen</button></details>';
 }
 function read(row){
   const panel=row.nextElementSibling;
   const values=[...panel.querySelectorAll('[data-macro]')].map(e=>e.value===''?null:Number(e.value));
   return values.every(v=>v===null)?null:values;
 }
 function refresh(f){
   const auto=f.elements.autoNutrition.checked;
   const items=[],missing=[];
   for(const row of f.querySelectorAll('[data-ingrow]')){
     const get=k=>row.querySelector('[data-ing="'+k+'"]').value.trim();
     const name=get('name'),unit=get('unit'),qty=Number(get('qty'));
     const detail=row.nextElementSibling;
     detail.hidden=!auto||!name;
     for(const input of detail.querySelectorAll('[data-macro]'))input.disabled=!auto;
     if(!auto||!name)continue;
     const custom=read(row),values=custom??preset(name,unit);
     const basis=dimension(unit)[0],per=basis==='g'?'100 g':basis==='ml'?'100 ml':'1 '+unit;
     const complete=valid(values);
     detail.querySelector('summary').textContent=(complete?(custom?'Eigene Werte':'Katalog')+' · '+values[0]+' kcal':'Werte ergänzen')+' je '+per;
     detail.classList.toggle('missing',!complete);
     detail.querySelectorAll('[data-macro]').forEach((el,i)=>el.placeholder=String(preset(name,unit)?.[i]??'–'));
     if(!complete||!unit||!(qty>0))missing.push(name);
     items.push({name,unit,qty,nutrients:custom});
   }
   const result=calculate(items,Number(f.elements.portions.value));
   const hint=f.querySelector('#calcHint');
   hint.textContent=!auto?'Manuelle Angaben pro Portion.':result?'Je Portion · '+result[0]+' kcal · '+result[1]+' g Protein · '+result[2]+' g KH · '+result[3]+' g Fett':missing.length?'Menge, Einheit oder vier Nährwerte ergänzen für '+missing.join(', '):'Zutaten und Portionen prüfen.';
   fields.forEach((k,i)=>{
     const input=f.elements[k];input.readOnly=auto;
     if(auto)input.value=result?.[i]??'';
   });
   return !auto||!!result;
 }
 function bind(f){
   const saved=draft.manualValues??=fields.map(k=>f.elements[k].value);
   f.addEventListener('input',e=>{
     if(e.target.name==='autoNutrition'){
       if(!e.target.checked)fields.forEach((k,i)=>f.elements[k].value=saved[i]);
       else fields.forEach((k,i)=>saved[i]=f.elements[k].value);
     }
     if(!f.elements.autoNutrition.checked&&fields.includes(e.target.name))saved[fields.indexOf(e.target.name)]=e.target.value;
     if(['name','unit'].includes(e.target.dataset.ing)){
       const row=e.target.closest('[data-ingrow]');
       row.nextElementSibling.querySelectorAll('[data-macro]').forEach(input=>input.value='');
     }
     refresh(f);
   });
   f.addEventListener('click',e=>{
     if(e.target.closest('[data-reset-nut]')){
       e.target.closest('details').querySelectorAll('[data-macro]').forEach(input=>input.value='');
       draft.dirty=true;refresh(f);
     }
   });
   const options=new Set(M.DEFAULTS.flatMap(w=>w.recipes.flatMap(r=>r.ingredients.map(x=>x.name))));
   for(const x of records())for(const t of [x.name,...x.aliases])options.add(t);for(const name of options){
     const option=document.createElement('option');option.value=name;f.querySelector('#knownIngredients').append(option);
   }
   refresh(f);
 }
 function install(foods,meta){
   if(!foods.every(x=>Array.isArray(x)&&typeof x[0]==='string'&&/^[^|]+\|[^|]+$/.test(x[0])&&valid(x[1])))throw Error('Ungültiger Nährwert');
   catalog.clear();for(const [k,v] of foods)catalog.set(k,v);build(meta);
 }
 function entries(){return [...catalog]}
 build({});
 return {records,normal,units,install,entries,valid,calculate,read,refresh,panel,bind,preset,fields};
})();
