'use strict';
const MealAnalytics=(()=>{
 const fields=['kcal','protein','kh','fat','cost'],num=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:null;
 const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))?v:'';
 const shift=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
 const days=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000);
 const range=(p,today,from='',to='')=>{
   if(p==='all'||p.startsWith('run:'))return {from:'',to:'',run:p.startsWith('run:')?p.slice(4):''};
   if(p==='custom')return date(from)&&date(to)&&from<=to?{from,to}:{invalid:true};
   if(/^(7|30|90)$/.test(p))return {from:shift(today,1-Number(p)),to:today};
   if(p==='year')return {from:today.slice(0,4)+'-01-01',to:today};
   const month=p==='month'?today.slice(0,7):p;
   if(/^\d{4}-(0[1-9]|1[0-2])$/.test(month)){const end=new Date(Date.UTC(+month.slice(0,4),+month.slice(5),0)).toISOString().slice(0,10);return {from:month+'-01',to:p==='month'?today:end}}
   return {invalid:true};
 };
 const inside=(d,r,id='')=>!r.invalid&&(!r.run||r.run===id)&&(!r.from||date(d)&&d>=r.from&&d<=r.to);
 const previous=r=>r.from&&r.to?{from:shift(r.from,-1-days(r.from,r.to)),to:shift(r.from,-1)}:null;
 function snap(r){if(!r)return {};return {recipeId:r.id,name:r.name,cat:r.cat||'',tags:(r.tags||[]).slice(),...Object.fromEntries(fields.map(k=>[k,k==='cost'?(num(r.cost)!=null&&r.portions>0?r.cost/r.portions:null):num(r[k])]))}}
 function capture(run,type,key,r,qty=1){const map=type==='meal'?'mealSnapshots':'cookSnapshots';run[map]??={};if(r&&!run[map][key])run[map][key]={...snap(r),qty};}
 function erase(run,type,key){delete (run[type==='meal'?'mealSnapshots':'cookSnapshots']||{})[key]}
 function priceEvent(list,key,pack,scope='Privat'){if(!pack||num(pack.eur)==null||!(pack.qty>0))return;const item={key,qty:pack.qty,eur:pack.eur,date:pack.date||new Date().toISOString(),scope,estimate:!!pack.estimate};if(list.some(v=>v.key===key&&v.date===item.date&&v.scope===scope&&v.eur===item.eur&&v.qty===item.qty))return;list.unshift(item);if(list.length>5000)list.length=5000;}
 function planQuote(s,w,market,group){const parts=MealModel.batchIds(w).flatMap(id=>MealModel.scaled(MealModel.getRecipe(s,id),MealModel.batchCount(w,id)));const r=MealModel.run(s,w),rows=market(parts,s.shopping['week|'+r.id]||{});const categories=Object.create(null);let used=0,buy=0,missing=0;
   for(const x of rows){if(!x.pack){missing++;continue}const value=x.qty*x.pack.eur/x.pack.qty;used+=value;buy+=x.cost;const k=group(x.name);categories[k]=(categories[k]||0)+value;}
   const ingredientCosts=rows.filter(x=>x.pack).map(x=>({name:x.name,value:x.qty*x.pack.eur/x.pack.qty}));
   const extras=MealModel.batchIds(w).some(id=>MealModel.getRecipe(s,id)?.extra);
   return {used:missing?null:used,buy:missing?null:buy,categories,ingredientCosts,missing,extras:!!extras,date:MealModel.today()};
 }
 function collect(s){const out={meals:[],cooks:[],costs:[],runs:[],stock:[]},seen=new Set(),M=MealModel;
   const meal=(runId,key,d,snapshot,legacy=false)=>out.meals.push({...snapshot,runId,key,date:d,qty:1,estimated:legacy});
   const cook=(runId,id,d,snapshot,qty,legacy=false)=>out.cooks.push({...snapshot,recipeId:id||snapshot.recipeId,runId,date:d,qty:num(qty)||0,estimated:legacy});
   for(const a of s.archives||[]){if(seen.has(a.id))continue;seen.add(a.id);const r=a.run||{},sum=a.summary||{};out.runs.push({id:a.id,label:a.label,date:a.started||a.ended,planned:sum.meals||0,eaten:sum.eaten||0,archived:true});
     out.costs.push({runId:a.id,date:r.actualDate||a.ended,used:a.analyticsQuote?a.analyticsQuote.used:a.analyticsVersion===47?null:sum.cost??null,buy:a.analyticsQuote?.buy??null,actual:num(sum.actual),categories:a.analyticsQuote?.categories||{},ingredientCosts:a.analyticsQuote?.ingredientCosts||[],estimated:!a.analyticsQuote,extra:!!a.analyticsQuote?.extras});
     const eaten=(a.meals||[]).filter(v=>v.eaten);if(eaten.length===sum.allEaten){for(const v of eaten){const z=r.mealSnapshots?.[v.key]||v.analytics||{recipeId:v.id,name:v.name,kcal:num(v.kcal),protein:num(v.protein),kh:num(v.kh),fat:num(v.fat),cost:null};meal(a.id,v.key,v.date||a.ended,z,!r.mealSnapshots?.[v.key]||!v.date)}}
     else {const count=Math.min(10000,Math.max(0,Number(sum.allEaten)||0));for(let j=0;j<count;j++)meal(a.id,'legacy-'+j,a.ended,{name:'Archivierte Mahlzeit',kcal:sum.nutritionKnown===count?num(sum.kcal/count):null,protein:sum.nutritionKnown===count?num(sum.protein/count):null},true)}
     for(const v of a.cooked||[]){const z=r.cookSnapshots?.[v.id]||{name:v.name};cook(a.id,v.id,v.date||a.ended,z,z.qty??v.portions,!r.cookSnapshots?.[v.id]||!v.date)}
   }
   for(const w of M.weeks(s)){const r=M.run(s,w);if(seen.has(r.id))continue;seen.add(r.id);const slots=M.slots(w),regular=slots.filter(v=>!v.reserve);out.runs.push({id:r.id,label:w.label,date:r.started,planned:regular.length,eaten:regular.filter(v=>r.eaten[v.key]).length});
     if(r.actual!=null||r.analyticsQuote||M.hasProgress(s,w))out.costs.push({runId:r.id,date:r.actualDate||r.analyticsQuote?.date||r.started,used:r.analyticsQuote?.used??null,buy:r.analyticsQuote?.buy??null,actual:num(r.actual),categories:r.analyticsQuote?.categories||{},ingredientCosts:r.analyticsQuote?.ingredientCosts||[],estimated:!r.analyticsQuote,extra:!!r.analyticsQuote?.extras});
     for(const v of slots)if(r.eaten[v.key])meal(r.id,v.key,r.mealDates?.[v.key]||r.started,r.mealSnapshots?.[v.key]||{recipeId:v.id,name:M.getRecipe(s,v.id)?.name||v.id},!r.mealSnapshots?.[v.key]||!r.mealDates?.[v.key]);
     for(const id of M.batchIds(w))if(r.cooked[id]){const z=r.cookSnapshots?.[id]||{name:M.getRecipe(s,id)?.name||id};cook(r.id,id,r.cookDates?.[id]||r.started,z,z.qty??M.batchCount(w,id),!r.cookSnapshots?.[id]||!r.cookDates?.[id])}
   }
   const logIds=new Set();for(const l of s.logs||[])if(!logIds.has(l.id)){logIds.add(l.id);cook('',l.recipeId,l.date,l.analytics||{name:l.name},l.portions,!l.analytics)}
   for(const e of s.stockHistory||[])if(!e.undone)out.stock.push({...e,qty:Math.abs(e.after-e.before),kind:e.kind||(e.after>e.before?'add':'take')});
   return out;
 }
 function aggregate(data,r,filter=()=>true){const take=(rows,filtered=false)=>rows.filter(v=>inside(v.date,r,v.runId||v.id||'')&&(!filtered||filter(v))),meals=take(data.meals,true),cooks=take(data.cooks,true),costs=take(data.costs),runs=take(data.runs),stock=take(data.stock);
   const nutrients=Object.fromEntries(fields.map(k=>{const known=meals.filter(v=>num(v[k])!=null);return [k,{sum:known.reduce((n,v)=>n+v[k],0),count:known.length}]}));
   const amounts=Object.fromEntries(['used','buy','actual'].map(k=>{const known=costs.filter(v=>num(v[k])!=null);return [k,{sum:known.reduce((n,v)=>n+v[k],0),count:known.length}]}));
   const pairs=costs.filter(v=>num(v.buy)!=null&&num(v.actual)!=null),categories=Object.create(null),ingredientCosts=Object.create(null),freq=Object.create(null),months=Object.create(null);
   for(const v of costs){for(const [k,n] of Object.entries(v.categories||{}))if(num(n)!=null)categories[k]=(categories[k]||0)+n;for(const z of v.ingredientCosts||[])if(num(z.value)!=null)ingredientCosts[z.name]=(ingredientCosts[z.name]||0)+z.value;const k=v.date?.slice(0,7)||'Unbekannt';const o=months[k]??={buy:0,actual:0,buyCount:0,actualCount:0};for(const p of ['buy','actual'])if(num(v[p])!=null){o[p]+=v[p];o[p+'Count']++}}
   for(const v of cooks){const k=v.recipeId||v.name;const o=freq[k]??={count:0,qty:0,last:'',name:v.name};o.count++;o.qty+=v.qty;if(v.date>o.last)o.last=v.date;}
   return {meals,cooks,costs,runs,stock,nutrients,amounts,pairs:pairs.length,variance:pairs.reduce((n,v)=>n+v.actual-v.buy,0),categories,ingredientCosts,freq,months,planned:runs.reduce((n,v)=>n+v.planned,0),completed:runs.reduce((n,v)=>n+v.eaten,0),cookedQty:cooks.reduce((n,v)=>n+v.qty,0)};
 }
 function ranking(recipes,freq,key){const rows=recipes.map(r=>{const z=snap(r),f=freq[r.id]||{};return {...z,id:r.id,rating:num(r.rating)>0?r.rating:null,time:num(r.prepMinutes)!=null&&num(r.cookMinutes)!=null?r.prepMinutes+r.cookMinutes:null,density:z.kcal>0&&z.protein!=null?100*z.protein/z.kcal:null,proteinPrice:z.protein>0&&z.cost!=null?100*z.cost/z.protein:null,count:f.count||0,last:f.last||''}});
   const asc=['kcal','cost','proteinPrice','time','last'].includes(key);return rows.filter(v=>key==='last'||num(v[key])!=null).sort((a,b)=>(key==='last'?a.last.localeCompare(b.last):(asc?1:-1)*(a[key]-b[key]))||a.name.localeCompare(b.name,'de'));
 }
 function csv(rows){const cell=v=>{let s=String(v??'');if(/^[\s]*[=+\-@\t\r]/.test(s)&&typeof v!=='number')s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};return '\ufeff'+rows.map(r=>r.map(cell).join(';')).join('\r\n')}
 return {num,date,days,range,inside,previous,snap,capture,erase,priceEvent,planQuote,collect,aggregate,ranking,csv};
})();