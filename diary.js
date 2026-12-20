'use strict';
const MealDiary=(()=>{
 const keys=['kcal','protein','kh','fat'],groups=[['breakfast','Frühstück'],['lunch','Mittagessen'],['dinner','Abendessen'],['snack','Snack / Getränk'],['other','Nicht zugeordnet']];
 const num=(v,max=1000000)=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=max;
 const text=(v,max=200)=>typeof v==='string'&&v.length<=max;
 const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(Date.parse(v)).toISOString().slice(0,10)===v;
 const move=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
 const values=x=>x&&keys.every(k=>x[k]===null||num(x[k]));
 const empty=()=>({owner:null,goals:[],entries:[],overrides:[]});
 const state=s=>s.diary48||empty();
 const validGroup=v=>groups.some(g=>g[0]===v);
 const id=v=>text(v,300)&&v.length>0;
 const validate=d=>{
   if(!d||typeof d!=='object'||Array.isArray(d)||!(d.owner==null||id(d.owner))||!Array.isArray(d.goals)||!Array.isArray(d.entries)||!Array.isArray(d.overrides)||d.goals.length>10000||d.entries.length>50000||d.overrides.length>50000)throw Error('Ungültiges Ernährungstagebuch');
   const unique=(rows,k)=>new Set(rows.map(v=>v[k])).size===rows.length;
   if(!d.goals.every(v=>v&&date(v.date)&&values(v))||!unique(d.goals,'date'))throw Error('Ungültige Ernährungsziele');
   if(!d.entries.every(v=>v&&id(v.id)&&date(v.date)&&validGroup(v.group)&&text(v.name)&&v.name.trim()&&num(v.qty,100000)&&v.qty>0&&text(v.unit,40)&&v.unit.trim()&&values(v)&&['manual','recipe','catalog','household'].includes(v.source)&&(v.source==='household'?id(v.ref):v.ref==null||id(v.ref)))||!unique(d.entries,'id')||!unique(d.entries.filter(v=>v.source==='household'),'ref'))throw Error('Ungültige Tagebucheinträge');
   if(!d.overrides.every(v=>v&&id(v.id)&&typeof v.hidden==='boolean'&&(v.date==null||date(v.date))&&(v.group==null||validGroup(v.group))&&(v.qty==null||num(v.qty,100000)&&v.qty>0))||!unique(d.overrides,'id'))throw Error('Ungültige Verknüpfungen');
   const food=v=>v&&text(v.name)&&v.name.trim()&&validGroup(v.group)&&num(v.qty,100000)&&v.qty>0&&text(v.unit,40)&&v.unit.trim()&&values(v);
   for(const k of ['favorites','templates']){
     if(d[k]===undefined)continue;
     if(!Array.isArray(d[k])||d[k].length>1000||!d[k].every(v=>v&&id(v.id)&&(k==='favorites'?food(v):text(v.name)&&v.name.trim()&&Array.isArray(v.items)&&v.items.length>0&&v.items.length<=100&&v.items.every(food)))||!unique(d[k],'id'))throw Error('Favoriten oder Vorlagen prüfen (max. 100 Zutaten je Vorlage, 200 Zeichen je Name).');
   }
   return d;
 };
 const unitValues=(r,factor=1)=>Object.fromEntries(keys.map(k=>[k,num(r?.[k])&&num(r[k]*factor)?r[k]*factor:null]));
 function linked(s){
   const out=[],seen=new Set(),M=MealModel;
   const add=(run,key,recipeId,name,d,snapshot,legacy=false)=>{
     const id='plan:'+run+':'+key;if(seen.has(id))return;seen.add(id);
     out.push({id,date:date(d)?d:null,name:snapshot?.name||name||'Mealprep',recipeId,group:'other',qty:1,unit:'Port.',source:'plan',estimated:legacy||!snapshot,...unitValues(snapshot)});
   };
   const runs=new Set();
   for(const a of s.archives||[]){
     if(runs.has(a.id))continue;runs.add(a.id);const r=a.run||{};
     for(const v of a.meals||[])if(v.eaten)add(a.id,v.key,v.id,v.name,r.mealDates?.[v.key]||v.date,r.mealSnapshots?.[v.key]||v.analytics||{kcal:v.kcal,protein:v.protein,kh:v.kh,fat:v.fat},!r.mealSnapshots?.[v.key]);
   }
   for(const w of M.weeks(s)){
     const r=M.run(s,w);if(runs.has(r.id))continue;runs.add(r.id);
     for(const v of M.slots(w))if(r.eaten[v.key])add(r.id,v.key,v.id,M.getRecipe(s,v.id)?.name,r.mealDates?.[v.key],r.mealSnapshots?.[v.key]);
   }
   const overrides=new Map(state(s).overrides.map(v=>[v.id,v]));
   return out.map(v=>{const o=overrides.get(v.id);return o?{...v,...unitValues(v,o.qty??1),date:o.date??v.date,qty:o.qty??1,group:o.group??v.group,hidden:o.hidden}:v});
 }
 function all(s){return [...state(s).entries,...linked(s).filter(v=>!v.hidden&&v.date)]}
 function goal(s,d){return state(s).goals.filter(v=>v.date<=d).sort((a,b)=>b.date.localeCompare(a.date))[0]||null}
 function totals(rows){return Object.fromEntries(keys.map(k=>{const known=rows.filter(v=>num(v[k]));return [k,{sum:known.reduce((n,v)=>n+v[k],0),known:known.length,missing:rows.length-known.length}]}))}
 function daily(s,d,rows=all(s)){const entries=rows.filter(v=>v.date===d);return {date:d,entries,totals:totals(entries),goal:goal(s,d)}}
 function period(s,d,mode){const first=mode==='week'?move(d,-((new Date(d+'T00:00:00Z').getUTCDay()+6)%7)):d.slice(0,7)+'-01',last=mode==='week'?move(first,6):new Date(Date.UTC(+d.slice(0,4),+d.slice(5,7),0)).toISOString().slice(0,10);const buckets=new Map(),days=[];
   for(const row of all(s)){
     if(row.date<first||row.date>last)continue;
     if(!buckets.has(row.date))buckets.set(row.date,[]);
     buckets.get(row.date).push(row);
   }
   const goals=[...state(s).goals].sort((a,b)=>a.date.localeCompare(b.date));
   let i=0,active=null;
   for(let day=first;day<=last;day=move(day,1)){
     while(i<goals.length&&goals[i].date<=day)active=goals[i++];
     const entries=buckets.get(day)||[];
     days.push({date:day,entries,totals:totals(entries),goal:active});
     if(day===last)break;
   }return {first,last,days}}
 function accessible(s,uid){return !state(s).owner||!uid||state(s).owner===uid}
 function draft(s,uid){if(!accessible(s,uid))throw Error('Dieses Ernährungstagebuch gehört zu einem anderen Konto. Bitte den eigenen Cloud-Stand laden.');const d=JSON.parse(JSON.stringify(state(s)));if(uid&&!d.owner)d.owner=uid;return d}
 function addEntry(d,v){if(v.source==='household'&&d.entries.some(e=>e.source==='household'&&e.ref===v.ref&&e.id!==v.id))return false;const i=d.entries.findIndex(e=>e.id===v.id);if(i<0)d.entries.push(v);else d.entries[i]=v;validate(d);return true}
 function matchesEntry(d,recipe,date){
   const norm=x=>x.trim().toLocaleLowerCase('de-DE').replace(/\s+/g,' ');
   return !!recipe&&d.entries.some(e=>e.date===date&&((e.source==='recipe'&&e.ref===recipe.id)||(e.source==='manual'&&norm(e.name)===norm(recipe.name))));
 }
 return {matchesEntry,keys,groups,num,date,move,empty,state,validate,unitValues,linked,all,goal,totals,daily,period,accessible,draft,addEntry};
})();