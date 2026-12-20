'use strict';
// Render actual templates with a minimal DOM adapter; no browser layout assertions.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8');
const nodes=new Map(),storage=new Map(),listeners={};
function element(){
 return {value:'',dataset:{},style:{},classList:{add(){},remove(){},contains(){return false}},
 addEventListener(){},setAttribute(){},append(){},prepend(){},after(){},replaceChildren(){},
 closest(){return this},querySelector(){return this},querySelectorAll(){return []},
 focus(){},scrollIntoView(){},innerHTML:'',textContent:''};
}
function select(q){if(!nodes.has(q))nodes.set(q,element());return nodes.get(q)}
const ctx={console,assert,crypto,URL,URLSearchParams,TextEncoder,location:new URL('https://localhost/mealprep/'),navigator:{},
 document:{documentElement:element(),body:element(),querySelector:select,querySelectorAll:()=>[],createElement:element,
 addEventListener(k,f){(listeners[k]??=[]).push(f)}},
 localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
 setTimeout(){},clearTimeout(){},setInterval(){},addEventListener(){},scrollTo(){},confirm:()=>true};
ctx.window=ctx;
vm.createContext(ctx);
const run=(code,filename='check')=>vm.runInContext(code,ctx,{filename});
for(const [,file] of read('index.html').matchAll(/src="([^"?]+)\?/g)){
 if(file==='households.js')break;
 run(read(file),file);
}
run(`
assert.equal(($('#nav').innerHTML.match(/data-act="tab"/g)||[]).length,6);
assert($('#view').innerHTML.includes('hero50'));
for(const t of ['plan','recipes','stock','shop','track','diary','home']){
 setTab(t);assert($('#view').innerHTML.length>100,t);
}
const w50=activeWeek(),id50=w50.days.find(Boolean),r50=recipe(id50);
assert.equal((UI50.days(w50).match(/jumpDay/g)||[]).length,7);
UI50.jump(w50,w50.days.indexOf(id50));assert.equal(tab,'plan');
assert.equal((plan(w50).match(/data-drag-day/g)||[]).length,7);
UI50.appearance('light');assert.equal(document.documentElement.dataset.theme,'light');
UI50.appearance('dark');assert.equal(localStorage.getItem('mealprep-appearance'),'dark');
settings();assert($('#sheet').innerHTML.includes('Darstellung'));close(false);
cookMode(id50,1);assert($('#sheet').innerHTML.includes('ingredients50'));
assert.equal(($('#sheet').innerHTML.match(/data-act="cookJump"/g)||[]).length,r50.steps.length);
assert.equal(($('#sheet').innerHTML.match(/timerPreset/g)||[]).length,4);
close(false);
s.diary48=MealDiary.empty();s.diary48.owner='other';
assert(!UI50.dashboard(w50).includes('macro50'));
s.diary48.owner=null;
assert(UI50.dashboard(w50).includes('macro50'));
assert(UI50.dashboard(null).includes('newweek'));
MealNutrition.bind=()=>{};
recipeForm(id50);assert($('#sheet').innerHTML.includes('recipeForm'));
close(false);recipeForm();assert($('#sheet').innerHTML.includes('Rezept speichern'));
console.log('PASS 5.0 templates, navigation, themes, week, cooking, diary visibility, editor');
`);
const form=select('#recipeForm'),steps=element(),made=[];
steps.value='Schneiden\nKochen';
let changed;
steps.addEventListener=(type,fn)=>{if(type==='input')changed=fn};
steps.dispatchEvent=()=>changed();
form.querySelector=q=>q==='[name=steps]'?steps:element();
ctx.Event=Event;
ctx.document.createElement=tag=>{
 const node=element();made.push(node);node.children=[];
 node.append=(...items)=>node.children.push(...items);
 node.replaceChildren=(...items)=>node.children=items;
 return node;
};
run('UI50.editor()');
made.find(x=>x.textContent==='↑'&&!x.disabled).onclick();
assert.equal(steps.value,'Kochen\nSchneiden');
console.log('PASS editor step reordering');
run(`
setTab('shop');
const list51=currentShop();
shopToggle51('test');
assert.equal(list51.checked.test,true);
restore51();
assert.equal(list51.checked.test,false);
shopToggle51('test');
list51.checked.test=false;
restore51();
assert.equal(list51.checked.test,false);
settings();assert($('#sheet').innerHTML.includes('Was ist neu?'));
close(false);
`);
console.log('PASS 5.1 undo and release notes');
const household=read('households.js');
ctx.FormData=class {constructor(f){return Object.entries(f.values)}};
run(`(async()=>{
 const group={members:[{id:'a',name:'A'},{id:'b',name:'B'}]},week='A';
 const r={id:'r',body:s.recipes[0]},all=()=>[r],get=()=>r,shared=()=>({});
 let result;const write=([x])=>result=x.body,reload=()=>{};
 ${household.slice(household.indexOf('async function submit('),household.indexOf('async function click('))}
 const send=(task,values)=>submit({dataset:{task},values});
 await send('plan',{day:0,recipe:'r',qty:1,member_a:1.3,member_b:0.7});
 assert.equal(result.qty,2);
 for(const amount of [1.3,0.7]){
   await send('analyticsEvent',{type:'meal',recipe:'r',date:'2026-12-19',member:'a',amount});
   assert.equal(result.amount,amount);
   assert.equal(MealDiary.unitValues({kcal:500},result.amount).kcal,amount*500);
 }
 await assert.rejects(send('analyticsEvent',{type:'meal',recipe:'r',date:'2026-12-19',member:'a',amount:0}));
 console.log('PASS fractional plans and events');
})()`).catch(e=>{console.error(e);process.exitCode=1});
run(`
const state52=M.initial(),opts52={days:7,count:3,exclude:'Thunfisch',stock:true,recent:true,kcal:null,protein:null};
const preview=Planner52.generate(state52,opts52);
assert.equal(preview.days.length,7);
assert.equal(new Set(preview.days).size,3);
const locked52=preview.days[2];
assert.equal(Planner52.generate(state52,opts52,[null,null,locked52]).days[2],locked52);
assert.throws(()=>Planner52.generate(state52,{...opts52,protein:999999}));
const one52=state52.recipes[0];
state52.stock=[{recipeId:one52.id,qty:1}];
const cold=Planner52.generate(state52,{...opts52,days:1,count:1,exclude:'',minutes:0,budget:0},[one52.id]);
assert(cold.frozen[0]);assert.equal(cold.q.buy,0);
const w52={id:'w52',label:'Test',days:cold.days,frozen:cold.frozen,batches:{},note:''};
state52.stock=[];state52.weeks.push(w52);state52.activeWeek=w52.id;M.run(state52,w52);
assert.equal(M.shoppingItems(state52,'week').length,0);
assert.equal(M.slots(w52).length,1);
assert(M.week(M.importBackup(state52)).frozen[0]);
X.swapDays(w52,null,0,1);assert(w52.frozen[1]);
w52.days[0]=one52.id;assert.equal(M.batchCount(w52,one52.id),1);
assert(M.shoppingItems(state52,'week').length>0);
console.log('PASS 5.2',preview.q.buy,preview.q.time);
`);
run(`
open52();assert($('#sheet').innerHTML.includes('options52'));close(false);
const exact52={...opts52,days:1,count:1,exclude:'',stock:false};
const id52=one52.id;
const calc52=Planner52.generate(state52,exact52,[id52]).q;
if(calc52.time>0)assert.throws(()=>Planner52.generate(state52,{...exact52,minutes:0},[id52]));
if(calc52.buy>0)assert.throws(()=>Planner52.generate(state52,{...exact52,budget:0},[id52]));
assert.throws(()=>Planner52.generate(state52,{...exact52,exclude:one52.name.split(',')[0]},[id52]));
console.log('PASS 5.2 dialog and limits');
`);
ctx.prompt=()=> 'Frühstück';
run(`
{
 const T=Diary53,D=MealDiary;
 assert(T.valid('4006381333931'));assert(!T.valid('4006381333932'));
 // 4006381333931: LGLLGG, then six right-hand digits
 const runs=[12,1,1,1,...'321111231114141131211222'.split('').map(Number),1,1,1,1,1,...'141114111411311214112221'.split('').map(Number),1,1,1,10];
 assert.equal(T.decode(runs),'4006381333931');
 const prod=T.product({product_name:'Test',nutriments:{'energy-kcal_100g':80,proteins_100g:10}},'g');
 assert.equal(D.unitValues(prod,250).protein,25);assert.equal(prod.fat,null);
 s.diary48=D.empty();diaryDate='2026-12-14';diaryMode='day';setTab('diary');
 s.diary48.entries.push({id:'food',name:'Skyr',source:'manual',group:'breakfast',unit:'g',qty:200,kcal:120,kh:null,fat:0,protein:20,date:diaryDate});
 T.action('diary53fav','food');T.action('diary53fav','food');
 assert.equal(s.diary48.favorites.length,1);
 T.action('diary53template','breakfast');
 const restored=M.importBackup(JSON.parse(JSON.stringify(s)));
 assert.equal(restored.diary48.templates.length,1);
 diaryDate='2026-12-15';T.action('diary53apply',s.diary48.templates[0].id);
 assert.equal(s.diary48.entries.length,2);
 s.diary48.entries[1].protein=99;assert.equal(s.diary48.entries[0].protein,20);
 assert.equal(s.diary48.templates[0].items[0].protein,20);
 $('#dest53').value='2026-12-16';T.action('diary53confirm',s.diary48.entries[1].id);
 assert.equal(s.diary48.entries[2].date,'2026-12-16');
 assert.notEqual(s.diary48.entries[1].id,s.diary48.entries[2].id);
 const period=()=>T.budget(D.period(s,diaryDate,'week').days);
 assert.equal(period().left,null);
 s.diary48.goals=['2026-12-14','2026-12-17'].map((date,i)=>({date,kcal:2000+i*100,protein:null,kh:null,fat:null}));
 assert.equal(period().left,14040);
 diaryMode='week';assert(diaryView().includes('Wochenbudget'));
 assert.throws(()=>D.validate({...s.diary48,templates:[{}]}));
 console.log('PASS 5.3 barcode, nutrition, favorites, templates, copy, backup, weekly goals');
}
`);
ctx.payload531=JSON.parse(read('tests/catalog.json'));
ctx.sample531=process.env.MEALPREP_SAMPLE?JSON.parse(read(process.env.MEALPREP_SAMPLE)):{...ctx.payload531.recipes[0],id:'sample531',name:'Testgericht 531'};
run(`
{
 s=M.initial();close(false);setTab('recipes');
 const size=s.recipes.length,id=sample531.id;
 payload531.recipes.push(sample531);
 FoodCatalog.receive(payload531,'test');
 assert.equal(s.recipes.length,size+1);
 assert($('#view').innerHTML.includes(esc(sample531.name)));
 assert(FoodCatalog.linked(recipe(id)));
 recipe(id).note='Privat';recipe(id).rating=4;s.favorites[id]=true;
 const w=activeWeek();w.days=[id,null,null,null,null,null,null];w.batches={[id]:1};
 const basket=M.shoppingItems(s,'week');
 assert(basket.length>0);
 console.log('Shopping',recipe(id).name,basket.length,basket[0].name,basket[0].qty);
 sample531.name+=' neu';
 FoodCatalog.receive(payload531,'test');FoodCatalog.receive(payload531,'test');
 assert.equal(s.recipes.length,size+1);
 assert.equal(recipe(id).name,sample531.name);assert.equal(recipe(id).note,'Privat');
 assert.equal(recipe(id).rating,4);assert(s.favorites[id]);
 for(const scope of ['all','global','own','fav']){
   recipeOrigin=scope;render();
   assert.equal($('#view').innerHTML.includes(esc(sample531.name)),scope!=='own');
 }
 recipeForm(id,true);
 assert(!draft.recipe.catalog531);assert.notEqual(draft.recipe.id,id);close(false);
 s=M.importBackup(JSON.parse(JSON.stringify(s)));render();
 assert.equal(s.recipes.length,size+1);assert.equal(recipe(id).note,'Privat');
 const custom={...M.clone(recipe(id)),name:'Privat angepasst',original:false};delete custom.catalog531;
 s.recipes=s.recipes.map(x=>x.id===id?custom:x);
 render();assert.equal(recipe(id).name,'Privat angepasst');
 assert.equal(s.recipes.filter(x=>x.catalog531===id).length,1);
 console.log('PASS 5.3.1 catalog, annotations, filters, variant, restore and ID collision');
}
`);
