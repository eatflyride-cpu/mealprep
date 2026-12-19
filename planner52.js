'use strict';
const Planner52=(()=>{
 function quote(state,days,frozen){
   const w={id:'preview',days,frozen,batches:{}},ids=MealModel.batchIds(w);
   const costs=MealAnalytics.planQuote({...state,runs:{preview:{id:'preview'}},shopping:{}},w,FoodCatalog.market,()=>'-');
   const times=ids.map(id=>MealRecipeLibrary.total(MealModel.getRecipe(state,id)));
   return {...costs,time:times.includes(null)?null:times.reduce((a,b)=>a+b,0),recipes:ids.length};
 }
 function generate(state,o,locked=[],random=Math.random){
   const M=MealModel,L=MealRecipeLibrary,history=L.history(state);
   const avoid=o.exclude.toLowerCase().split(',').map(x=>x.trim()).filter(Boolean);
   const pool=L.rows(state,{...L.prefs({preferences:{}}),maxKcal:o.kcal,minProtein:o.protein}).filter(r=>{
     const text=[r.name,r.extra,...r.ingredients.map(i=>i.name)].join(' ').toLowerCase();
     return !avoid.some(a=>text.includes(a));
   });
   const fixed=locked.filter(Boolean);
   if(o.days<fixed.length||locked.slice(o.days).some(Boolean))throw Error('Fixierte Tage liegen außerhalb der Auswahl.');
   if(fixed.some(id=>!pool.some(r=>r.id===id)))throw Error('Ein fixiertes Gericht widerspricht den Filtern.');
   if(!pool.length)throw Error('Kein Rezept passt. Prüfe Nährwerte und Ausschlüsse.');
   const stock=new Map();
   if(o.stock)for(const x of state.stock)stock.set(x.recipeId,(stock.get(x.recipeId)||0)+x.qty);
   const recent=M.addMonths(M.today(),-1);
   const ranked=pool.map(r=>({id:r.id,score:random()+(o.recent&&history.get(r.id)?.last>=recent?2:0)-(stock.get(r.id)?4:0)})).sort((a,b)=>a.score-b.score);
   let best=null,missing=false,unknown=false;
   for(let trial=0;trial<24;trial++){
     const days=Array.from({length:7},(_,i)=>locked[i]||null);
     const ids=[...new Set(fixed)],limit=Math.min(o.count,o.days,pool.length);
     if(ids.length>o.count)throw Error('Zu viele verschiedene Gerichte fixiert.');
     for(let j=0;j<ranked.length&&ids.length<limit&&ids.length-new Set(fixed).size<o.days-fixed.length;j++){
       const id=ranked[(trial+j)%ranked.length].id;
       if(!ids.includes(id))ids.push(id);
     }
     const used=id=>days.filter(d=>d===id).length;
     for(let i=0;i<o.days;i++)if(!days[i]){
       const score=id=>used(id)*10-(used(id)<stock.get(id)?6:0)+(days[i-1]===id?1:0);
       days[i]=ids.slice().sort((a,b)=>score(a)-score(b))[0];
     }
     const left=new Map(stock);
     const frozen=days.map(id=>{if(!(left.get(id)>0))return false;left.set(id,left.get(id)-1);return true});
     const q=quote(state,days,frozen);
     missing||=!!q.missing;unknown||=q.time===null;
     if(o.budget!=null&&(q.buy==null||q.buy>o.budget+1e-8)||o.minutes!=null&&(q.time==null||q.time>o.minutes))continue;
     const score=frozen.filter(Boolean).length*10-ids.filter(id=>o.recent&&history.get(id)?.last>=recent).length;
     if(!best||score>best.score)best={days,frozen,q,score};
     if(score===0&&!stock.size)break;
     if(trial+1>=pool.length)break;
   }
   if(!best)throw Error('Kein passender Vorschlag gefunden. Prüfe Budget, Zeit oder Gerichtezahl.'+(missing?' Packungspreise fehlen.':'')+(unknown?' Zeitangaben fehlen.':''));
   return best;
 }
 return {generate,quote};
})();
