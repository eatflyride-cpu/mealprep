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
