'use strict';
// Exercise the household UI with simulated server revisions and synthetic data.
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
ctx.navigator.onLine=true;
ctx.groupTest={id:'g',name:'Test',level:'edit',items:[],members:[],rev:1};
ctx.houseApi={user:()=>'u',ready:()=>true,checkCloud(){},rpc:async(op,args)=>{
 const g=ctx.groupTest;
 if(op==='read')return structuredClone(g);
 assert.equal(op,'write');assert.equal(args.base,g.rev);
 for(const c of args.changes){
   if(c.id)g.items=g.items.filter(x=>x.id!==c.id);
   if(!c.drop)g.items.push({...c,id:c.id||crypto.randomUUID(),rev:1});
 }
 g.rev++;
}};
run(read('households.js').replace(" $('#houseOpen').onclick=launch;", " window.test={syncHousehold,toggleSync,go:()=>{group=groupTest;uid='u';section='stock';draw()}};"));
run(`(async()=>{
 test.go();await test.toggleSync(true);
 assert(s.houseLink);
 for(let i=0;i<5;i++){await test.syncHousehold()}
 assert(groupTest.items.some(x=>x.kind==='plan'));
 assert(groupTest.items.some(x=>x.body.weekList?.length));
 const rev=groupTest.rev;
 await test.syncHousehold();assert.equal(groupTest.rev,rev);
 await test.toggleSync(false);assert(!s.houseLink);
 console.log('PASS mock activation, household writes, weekly shopping with FoodCatalog and disconnect')
})()`).catch(e=>{console.error(e);process.exitCode=1});
