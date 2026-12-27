'use strict';
const assert=require('node:assert/strict');
const src=require('node:fs').readFileSync('households.js','utf8');
const stockCode=src.slice(src.indexOf(' function privateStock('),src.indexOf(' function stock('));
const submitCode=src.slice(src.indexOf(' async function submit('),src.indexOf(' async function click('));
const test=new (async()=>{}).constructor('assert',`
 const uid='user',api={user:()=>uid},navigator={onLine:true},dlg={},msg={};
 const group={id:'g',name:'Test',rev:4,level:'edit'};
 const s={recipes:[{id:'r',name:'Suppe'}],stock:[2,4,0].map((qty,i)=>({
   id:'private'+i,qty,recipeId:'r',date:'2026-12-0'+(i+1),note:'secret'
 }))};
 const before=JSON.stringify(s);
 const items=[{body:{name:'suppe',date:'2026-12-02'}}],all=()=>items,get=id=>items[id];
 let html='',f={},last,base;
 const view={querySelector:()=>f},editor=(title,h)=>html=h,form=(action,h)=>h,B=()=>'',empty=t=>t,esc=t=>t;
 const write=(changes,rev)=>{last=changes;base=rev},reload=()=>{},change=(x,body)=>({body});
 const FormData=class{constructor(f){return f.values}};
 ${stockCode}
 ${submitCode}
 await previewStock();
 assert.match(html,/value="0" checked/);
 assert.match(html,/value="1">/);
 assert.equal(f.preview.rows.length,2);
 const data={getAll:()=>['0','0']};
 await assert.rejects(importStock(f,{getAll:()=>[]}));
 navigator.onLine=false;
 await assert.rejects(importStock(f,data));
 navigator.onLine=true;
 s.stock[0].qty++;
 await assert.rejects(importStock(f,data));
 s.stock[0].qty--;
 assert.equal(last,undefined);
 await importStock(f,data);
 assert.equal(base,4);
 assert.equal(last.length,1);
 assert.equal(last[0].kind,'stock');
 assert.deepEqual(Object.keys(last[0].body).sort(),['date','importRef','name','qty','unit']);
 assert.equal(last[0].body.qty,2);
 assert.equal(JSON.stringify(s),before);
 items.push(last[0]);
 await submit({dataset:{task:'stock',id:'1'},values:Object.entries({name:'Neu',qty:1,date:'2026-12-01'})});
 assert.equal(last[0].body.importRef,items[1].body.importRef);
 items[1]=last[0];
 await previewStock();
 assert.equal(f.preview.rows.length,1);
 assert.equal(f.preview.rows[0].body.qty,4);
 group.level='read';
 await assert.rejects(previewStock());
 await assert.rejects(importStock(f,data));
 console.log('PASS 5.3.2 stock preview, copy, duplicate prevention, edit, privacy and permissions');
`);
test(assert).catch(error=>{console.error(error);process.exitCode=1});
