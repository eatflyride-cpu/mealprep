'use strict';
// A link records the last agreed stock values, never the private notes or recipe.
const HouseSync=(()=>{
 const equal=(a,b)=>a===b||!!a&&!!b&&a.name===b.name&&a.qty===b.qty&&a.date===b.date;
 const values=b=>b?.qty>0?{name:b.name.trim(),qty:b.qty,date:b.date}:null;
 async function ref(user,group,id){
   const bytes=new TextEncoder().encode(JSON.stringify([user,group,id]));
   const hash=await crypto.subtle.digest('SHA-256',bytes);
   return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
 }
 async function stocks(state,group,choice){
   const sync=state.houseLink;
   if(group.id!==sync.group||group.level==='read')throw Error('Schreibrechte im gewählten Haushalt prüfen.');
   const stock=M.clone(state.stock),links=[],changes=[],conflicts=[],locked=[];
   const local=new Map(stock.map(x=>[x.id,x]));
   const remote=new Map(group.items.filter(x=>x.kind==='stock').map(x=>[x.id,x]));
   const recipes=new Map(state.recipes.map(r=>[r.id,r]));
   const privateValue=x=>x?.qty?values({...x,name:x.houseName||recipes.get(x.recipeId)?.name}):null;
   const byRef=new Map();
   for(const row of remote.values()){
     const b=row.body;
     if(!Number.isInteger(b.qty)||b.qty<1||b.qty>10000||!/^\d{4}-\d{2}-\d{2}$/.test(b.date)||!Number.isFinite(Date.parse(b.date)))throw Error('Portionen und Einfrierdatum im Haushalt prüfen.');
     if(b.importRef)byRef.set(b.importRef,row);
   }
   function receive(x,b){
     if(!x&&b){x={id:M.uid('stock'),note:''};stock.push(x)}
     if(!x)return;
     locked.push(x.id);
     x.qty=b?.qty||0;
     if(b){
       if(x.date!==b.date)x.until=M.addMonths(b.date,3);
       x.date=b.date;
       const same=state.recipes.filter(r=>r.name.trim()===b.name);
       if(recipes.get(x.recipeId)?.name.trim()!==b.name){
         x.recipeId=same.length===1?same[0].id:'';
         delete x.analytics;
       }
       if(x.recipeId)delete x.houseName;else x.houseName=b.name;
     }
     return x;
   }
   async function reconcile(id,row,base,initial=false){
     const x=local.get(id),a=privateValue(x),b=values(row?.body);
     local.delete(id);
     if(row)remote.delete(row.id);
     let take=a;
     if(!equal(a,b)){
       if(!initial&&equal(a,base))take=b;
       else if(initial||!equal(b,base)){
         const key=JSON.stringify([sync.group,id,row?.id,a,b,base]);
         if(choice?.key!==key){
           conflicts.push({key,a,b});
           if(base)links.push({id,remote:row?.id||null,base});
           return;
         }
         take=choice.side==='private'?a:b;
       }
     }
     let item=x;
     if(!equal(take,a))item=receive(x,take);
     if(!equal(take,b)){
       const change={kind:'stock'};
       if(row)Object.assign(change,{id:row.id,rev:row.rev});
       if(!take)change.drop=true;
       else change.body={...row?.body,...take,unit:'Port.',importRef:row?.body.importRef||await ref(sync.owner,sync.group,id)};
       changes.push(change);
     }
     if(take)links.push({id:item.id,remote:row?.id||null,base:take});
   }
   for(const link of sync.links){
     const row=link.remote?remote.get(link.remote):byRef.get(await ref(sync.owner,sync.group,link.id));
     await reconcile(link.id,row,link.base);
   }
   for(const x of [...local.values()]){
     if(!x.qty)continue;
     const row=byRef.get(await ref(sync.owner,sync.group,x.id));
     if(row&&remote.has(row.id))await reconcile(x.id,row,null,true);
   }
   for(const x of local.values()){
     const a=privateValue(x);
     if(!a)continue;
     const match=[...remote.values()].find(r=>r.body.name.trim().toLowerCase()===a.name.toLowerCase()&&r.body.date===a.date);
     await reconcile(x.id,match,null,!!match);
   }
   for(const row of remote.values())await reconcile(null,row,null);
   if(changes.length>500)throw Error('Mehr als 500 Änderungen. Bitte zuerst in kleineren Gruppen übernehmen.');
   return {stock,links,changes,conflicts,locked};
 }
// additional adapters
 const stable=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
 const same=(a,b)=>stable(a)===stable(b);
 const norm=x=>x.trim().toLowerCase();
 const dish=r=>({name:r.name,portions:r.portions,ingredients:r.ingredients.map(({name,qty,unit})=>({name,qty,unit})),steps:r.steps,extra:r.extra||''});
 const article=b=>({name:b.name,qty:b.asNeeded?null:b.qty,unit:b.asNeeded?'':b.unit,done:!!b.done});
 const day=b=>({week:b.week,day:b.day,recipe:b.recipe,qty:b.qty,frozen:!!b.frozen,batch:b.batch||null});
 const itemKey=(b,items)=>{
   const raw=M.combine(b.qty===null?[]:[b],b.qty===null?[b]:[])[0];
   const final=items.find(i=>i.key===raw.key||i.parts?.some(p=>p.key===raw.key));
   return M.itemKey(final||raw);
 };
 async function plan(state,group,choice){
   const out=await stocks(state,group,choice);
   const next=M.clone(state),sync=next.houseLink;
   next.stock=out.stock;sync.links=out.links;sync.name=group.name;
   for(const id of out.locked)X.lockStock(next,id);
   const matches=new Map(),recipes=new Map(),dirtyWeeks=new Set();
   // Only the projection produced by each adapter is shared. Keep opaque server
   // fields (e.g. allocation by member) when changing a single record.
   async function reconcile(kind,local,project,match,receive,encode=x=>x){
     const rows=new Map(group.items.filter(r=>r.kind===kind).map(r=>[r.id,r]));
     const links=[],pending=new Map(local);
     const connect=(id,row,base)=>{
       links.push({id,remote:row?.id||null,base});
       if(kind==='recipe'&&row){matches.set(id,row.id);recipes.set(row.id,id)}
     };
     async function one(id,row,prior){
       const a=local.get(id)||null,b=row?project(row.body):null;
       pending.delete(id);if(row)rows.delete(row.id);
       let value=a;
       if(!same(a,b)){
         if(!prior&&(!a||!b))value=a||b;
         else if(prior&&same(a,prior.base))value=b;
         else if(!prior||!same(b,prior.base)){
           const key=JSON.stringify([sync.group,kind,id,row?.id,a,b]);
           if(choice?.key!==key){
             out.conflicts.push({key,kind,a,b});
             if(prior)connect(id,row,prior.base);
             return;
           }
           value=choice.side==='private'?a:b;
         }
       }
       if(!same(a,value))id=receive(id,value,row);
       if(!same(b,value)){
         const edit={kind};
         if(row)Object.assign(edit,{id:row.id,rev:row.rev});
         if(!value)edit.drop=true;
         else{
           const token=row?.body.syncRef||await ref(sync.owner,sync.group,kind+':'+id);
           edit.body={...row?.body,...encode(value),syncRef:token};
           if(kind==='plan'&&b&&b.qty!==value.qty)delete edit.body.split;
         }
         out.changes.push(edit);
       }
       if(value)connect(id,row,value);
       else if(kind==='recipe'&&a)links.push({id,remote:prior?.remote||null,base:a,removed:true});
     }
     for(const link of sync[kind]||[]){
       if(link.removed&&same(local.get(link.id),link.base)){links.push(link);pending.delete(link.id);continue}
       const row=link.remote?rows.get(link.remote):await findRef(link.id);
       if(link.removed&&!row)continue;
       await one(link.id,row,link);
     }
     async function findRef(id){
       const token=await ref(sync.owner,sync.group,kind+':'+id);
       return [...rows.values()].find(r=>r.body.syncRef===token);
     }
     for(const [id,value] of pending){
       const row=await findRef(id)||[...rows.values()].find(r=>match(value,project(r.body)));
       await one(id,row,null);
     }
     for(const row of rows.values())await one(null,row,null);
     sync[kind]=links;
   }
   const used=new Set(next.weeks.flatMap(w=>w.days));
   const included=new Set((sync.recipe||[]).map(l=>l.id));
   const dishes=next.recipes.filter(r=>!r.original||r.history?.length||next.custom.recipes[r.id]||used.has(r.id)||included.has(r.id)||group.items.some(x=>x.kind==='recipe'&&norm(x.body.name)===norm(r.name)));
   await reconcile('recipe',new Map(dishes.map(r=>[r.id,dish(r)])),dish,(a,b)=>norm(a.name)===norm(b.name),(id,v)=>{
     // Keep personal copies when a shared dish is removed. Historical plans
     // and the private diary may still refer to that recipe.
     if(!v)return id;
     let r=next.recipes.find(r=>r.id===id);
     if(!r){
       r={id:M.uid('recipe'),cat:'Haushalt',rating:0,note:'',photo:'',original:false};
       next.recipes.push(r);
     }else{
       if(r.catalog531||r.original){delete r.catalog531;r.original=false}
       r.history=MealRecipe46.remember(r,{...r,...v}).history;
     }
     Object.assign(r,v,{cost:null,kcal:null,protein:null,kh:null,fat:null,autoNutrition:false});
     return r.id;
   });
   // Custom recipe selection and its shopping checks are independent of
   // the recipe content. A change here must not invalidate recipe nutrition.
   const selection=sync.selection||{};
   for(const [id,remote] of matches){
     const row=group.items.find(x=>x.id===remote);
     const a=next.custom.recipes[id]||0,b=row.body.customPortions||0,base=selection[id]||0;
     let value=a;
     if(a!==b){
       if(a===base)value=b;
       else if(b!==base){
         const key=JSON.stringify([sync.group,'custom',id,remote,a,b]);
         if(choice?.key!==key){
           const item=qty=>({name:row.body.name,qty,unit:'Port. (Einkauf)'});
           out.conflicts.push({key,a:item(a),b:item(b)});continue;
         }
         if(choice.side==='house')value=b;
       }
       if(value)next.custom.recipes[id]=value;else delete next.custom.recipes[id];
       if(b!==value){
         const edit=out.changes.find(c=>c.id===remote);
         if(edit)edit.body.customPortions=value;
         else out.changes.push({kind:'recipe',id:remote,rev:row.rev,body:{...row.body,customPortions:value}});
       }
     }
     selection[id]=value;
   }
   sync.selection=selection;
   const list=M.checklist(next,'custom');
   const market=()=>FoodCatalog.market(M.shoppingItems(next,'custom'),list);
   const current=market();
   const articles=next.custom.items.map(x=>[x.id,article({...x,done:list.checked[itemKey(x,current)]})]);
   await reconcile('shopping',new Map(articles),article,(a,b)=>norm(a.name)===norm(b.name)&&norm(a.unit)===norm(b.unit),(id,v)=>{
     const items=next.custom.items;
     let x=items.find(i=>i.id===id);
     if(x)delete list.checked[itemKey(x,current)];
     if(!v){next.custom.items=items.filter(i=>i.id!==id);return id}
     if(!x){x={id:M.uid('item')};items.push(x)}
     Object.assign(x,{name:v.name,unit:v.unit,qty:v.qty});
     list.checked[itemKey(x,market())]=v.done;
     return x.id;
   },v=>({...v,qty:v.qty||1,unit:v.unit||'Stk',asNeeded:v.qty===null}));
   // Server-generated recipe IDs are available on the next read.
   for(const l of sync.recipe)if(l.removed&&l.remote)matches.set(l.id,l.remote);
   if([...used].every(id=>!id||matches.has(id))&&group.items.filter(r=>r.kind==='plan').every(r=>recipes.has(r.body.recipe))){
     const slots=new Map(),weeks=new Map();
     const label=w=>w.houseWeek||w.label.replace(/^Woche /,'');
     for(const w of next.weeks){
       const name=label(w);
       weeks.set(w.id,w);
       w.days.forEach((id,i)=>{
         if(!id)return;
         const prior=sync.plan?.find(p=>p.id===w.id+':'+i)?.base;
         slots.set(w.id+':'+i,day({week:name,day:i,recipe:matches.get(id),qty:prior?.recipe===matches.get(id)?prior.qty:1,frozen:w.frozen?.[i],batch:w.batches[id]}));
       });
     }
     const touch=w=>{
       if(dirtyWeeks.has(w.id))return;
       if(M.hasProgress(next,w))M.restart(next,w,true);
       dirtyWeeks.add(w.id);
     };
     await reconcile('plan',slots,day,(a,b)=>a.week===b.week&&a.day===b.day,(id,v,row)=>{
       const [wid,index]=id?.split(':')||[];
       let w=weeks.get(wid);
       if(w&&v&&v.week===label(w)&&v.day===Number(index)&&w.days[index]===recipes.get(v.recipe)&&!!w.frozen?.[index]===v.frozen){
         if(v.batch)w.batches[w.days[index]]=M.clampPort(v.batch);
         return id;
       }
       if(w){
         touch(w);w.days[index]=null;if(w.frozen)w.frozen[index]=false;
       }
       if(!v)return id;
       if(!w||label(w)!==v.week||w.days[v.day])w=next.weeks.find(t=>label(t)===v.week&&!t.days[v.day]);
       if(!w){
         const count=next.weeks.filter(t=>label(t)===v.week).length;
         w={id:M.uid('week'),label:('Woche '+v.week+(count?' ('+(count+1)+')':'')).slice(0,60),days:Array(7).fill(null),batches:{},note:''};
         if(count)w.houseWeek=v.week;
         next.weeks.push(w);weeks.set(w.id,w);M.run(next,w);
       }
       touch(w);
       const rid=recipes.get(v.recipe);
       w.days[v.day]=rid;
       (w.frozen??=Array(7).fill(false))[v.day]=v.frozen;
       if(v.batch)w.batches[rid]=M.clampPort(v.batch);
       else if(!w.batches[rid])w.batches[rid]=M.clampPort(v.qty);
       return w.id+':'+v.day;
     },v=>({...v,name:next.recipes.find(r=>r.id===recipes.get(v.recipe)).name}));
   }
   // Store calculated shopping rows with one plan entry per week. They stay
   // separate from free articles, so several planned weeks never get summed.
   const priorChecks=new Map((sync.checks||[]).map(c=>[c.id,c]));
   const checks=[];
   function syncList(holder,list,items,scope,field){
     const incoming=holder.body[field]||[];
     const shared=items.map(it=>{
       const key=M.itemKey(it),id=scope+':'+key;
       const previous=priorChecks.get(id);
       const remote=incoming.find(t=>t.key===key);
       const local=!!list.checked[key];
       const done=previous&&previous.done!==local?local:remote?.done??local;
       if(local!==done)list.checked[key]=done;
       checks.push({id,done});
       return {key,name:it.name,unit:it.unit,qty:it.qty,done};
     });
     if(!same(shared,incoming)){
       const change=out.changes.find(c=>c.id===holder.id);
       if(change&&!change.drop)change.body[field]=shared;
       else if(!change)out.changes.push({kind:holder.kind,id:holder.id,rev:holder.rev,body:{...holder.body,[field]:shared}});
     }
   }
   const selected=Object.keys(next.custom.recipes).map(id=>matches.get(id)).filter(Boolean).sort();
   for(const row of group.items.filter(r=>r.kind==='recipe'&&recipes.has(r.id))){
     if(row.id===selected[0]||row.body.customList?.length){
       const items=row.id===selected[0]?market():[];
       syncList(row,list,items,'custom','customList');
     }
   }
   for(const w of M.weeks(next)){
     const links=(sync.plan||[]).filter(l=>l.id.startsWith(w.id+':')&&l.remote);
     if(!links.length)continue;
     const rows=links.map(l=>group.items.find(r=>r.id===l.remote)).filter(Boolean);
     if(!rows.length)continue;
     const holder=rows.find(r=>Array.isArray(r.body.weekList))||rows[0];
     const weekList=M.checklist(next,'week|'+M.run(next,w).id);
     const items=FoodCatalog.market(M.shoppingItems({...next,activeWeek:w.id},'week'),weekList);
     syncList(holder,weekList,items,w.id,'weekList');
   }
   sync.checks=checks;
   if(out.changes.length>500)throw Error('Zu viele Änderungen für einen Abgleich (maximal 500).');
   if(out.changes.some(c=>c.kind==='plan'&&c.body&&!recipes.has(c.body.recipe)))throw Error('Gelöschtes Haushaltsrezept im Plan ersetzen.');
   M.validate(next);
   return {...out,next};
 }
 return {plan,ref,same};
})();
