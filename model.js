/* Persistent domain model. No network calls. */
'use strict';
const MealModel=(()=>{
  const DEFAULTS=window.MEAL_DEFAULTS, KEY='philipp-mealprep-v2', OLD='philipp-mealprep-v1';
  const DAYS=['Mo','Di','Mi','Do','Fr','Sa','So'];
  const clone=x=>JSON.parse(JSON.stringify(x));
  const uid=prefix=>prefix+'-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10));
  const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
  const addMonths=(iso,count)=>{const [y,m,d]=iso.split('-').map(Number),end=new Date(y,m-1+count+1,0);const out=new Date(y,m-1+count,Math.min(d,end.getDate()));return [out.getFullYear(),String(out.getMonth()+1).padStart(2,'0'),String(out.getDate()).padStart(2,'0')].join('-')};
  const freshRun=()=>({id:uid('run'),started:today(),eaten:{},cooked:{},actual:null});
  const validId=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(x)&&!['constructor','prototype','__proto__'].includes(x);
  const number=(x,lo=0,hi=1000000)=>typeof x==='number'&&Number.isFinite(x)&&x>=lo&&x<=hi;
  const nullable=(x,lo=0,hi=1000000)=>x===null||number(x,lo,hi);
  const text=(x,max=10000)=>typeof x==='string'&&x.length<=max;
  const str=(x,max=10000)=>String(x??'').trim().slice(0,max);
  const qty=x=>Math.round(x*1000000)/1000000;
  const clampPort=x=>Math.max(1,Math.min(100,Math.round(Number(x)||1)));
  function initial(){
    const recipes=DEFAULTS.flatMap(w=>w.recipes.map(r=>({...clone(r),note:r.note||'',rating:r.rating??0,photo:r.photo||'',original:true})));
    const weeks=DEFAULTS.filter(w=>w.days.length&&w.recipes.length).map(w=>({id:'week-'+w.id,label:w.label,days:w.days.map(d=>d.id),batches:Object.fromEntries(w.recipes.map(r=>[r.id,r.portions])),note:w.cook.note}));
    return {schema:2,catalogVersion:1,stockHistory:[],recipes,weeks,activeWeek:weeks[0]?.id||'',runs:Object.fromEntries(weeks.map(w=>[w.id,freshRun()])),archives:[],stock:[],logs:[],favorites:{},steps:{},recipePortions:{},shopping:{},custom:{recipes:{},items:[]},preferences:{recipeScope:'all'}};
  }
  const getRecipe=(s,id)=>s.recipes.find(r=>r.id===id);
  const plannedCount=(w,id)=>w.days.filter((x,i)=>x===id&&!w.frozen?.[i]).length;
  function batchIds(w){return [...new Set(w.days.filter((id,i)=>id&&!w.frozen?.[i]))]}
  const batchCount=(w,id)=>Math.max(plannedCount(w,id),Number(w.batches[id])||0);
  const batchTotal=w=>batchIds(w).reduce((a,id)=>a+batchCount(w,id),0);
  function slots(w){const regular=w.days.flatMap((id,i)=>id?[{id,key:'day-'+i,day:DAYS[i],reserve:false}]:[]);const reserves=batchIds(w).flatMap(id=>Array.from({length:Math.max(0,batchCount(w,id)-plannedCount(w,id))},(_,i)=>({id,key:'reserve-'+id+'-'+i,day:'Extra',reserve:true})));return [...regular,...reserves]}
  function weeks(s){return s.weeks.filter(w=>w.days.some(id=>id&&getRecipe(s,id)))}
  function week(s){return weeks(s).find(w=>w.id===s.activeWeek)||weeks(s)[0]||null}
  function run(s,w){return s.runs[w.id]||(s.runs[w.id]=freshRun())}
  const servingCount=(s,id)=>clampPort(s.recipePortions[id]||getRecipe(s,id)?.portions||1);
  function scaled(r,p){return r.ingredients.map(it=>({...it,qty:qty(it.qty*p/r.portions),cost:typeof it.cost==='number'?qty(it.cost*p/r.portions):null}))}
  const recipeCost=(r,p)=>r&&number(r.cost)?r.cost*p/r.portions:null;
  function planCost(s,w){const costs=batchIds(w).map(id=>recipeCost(getRecipe(s,id),batchCount(w,id)));return costs.every(x=>x!==null)?costs.reduce((a,x)=>a+x,0):null}
  const keyName=(name,unit)=>name.trim().toLocaleLowerCase('de-DE')+'|'+unit.trim().toLocaleLowerCase('de-DE');
  function combine(parts,extras=[]){const map=new Map();for(const it of parts){const k=keyName(it.name,it.unit),o=map.get(k)||{key:k,name:it.name,unit:it.unit,qty:0,cost:0,unknownCost:false};o.qty=qty(o.qty+it.qty);if(number(it.cost))o.cost+=it.cost;else o.unknownCost=true;map.set(k,o)}for(const it of extras){const name=it.name.trim(),k='extra|'+name.toLocaleLowerCase('de-DE');if(!map.has(k))map.set(k,{key:k,name,unit:'',qty:null,cost:null,unknownCost:true})}return [...map.values()].sort((a,b)=>a.name.localeCompare(b.name,'de'))}
  function shoppingItems(s,mode,id){
    let rs=[],parts=[],extras=[];
    if(mode==='recipe'){let r=getRecipe(s,id);if(r)rs=[[r,servingCount(s,id)]]}
    else if(mode==='week'){let w=week(s);if(w)rs=batchIds(w).map(i=>[getRecipe(s,i),batchCount(w,i)]).filter(x=>x[0])}
    else if(mode==='custom'){rs=Object.entries(s.custom.recipes).map(([id,p])=>[getRecipe(s,id),p]).filter(x=>x[0]);parts=s.custom.items.filter(x=>x.qty!==null).map(x=>({...x,cost:null}));extras=s.custom.items.filter(x=>x.qty===null)}
    for(let [r,p] of rs){parts.push(...scaled(r,p));if(r.extra)extras.push(...r.extra.split(/[,;]/).map(name=>({name:name.trim()})).filter(x=>x.name))}
    return combine(parts,extras)
  }
  function scope(s,mode,id){if(mode==='week'){let w=week(s);return w?'week|'+run(s,w).id:'week|none'}return mode==='recipe'?'recipe|'+id:'custom'}
  function checklist(s,scope){return s.shopping[scope]||(s.shopping[scope]={checked:{},pantry:{}})}
  const itemKey=o=>o.key+'|'+(o.qty===null?'extra':o.qty);
  function summary(s,w){const r=run(s,w),sl=slots(w),regular=sl.filter(x=>!x.reserve),eaten=sl.filter(x=>r.eaten[x.key]);return {meals:regular.length,eaten:regular.filter(x=>r.eaten[x.key]).length,allEaten:eaten.length,portions:batchTotal(w),cooked:batchIds(w).filter(id=>r.cooked[id]).length,recipes:batchIds(w).length,cost:planCost(s,w),actual:r.actual,kcal:eaten.reduce((a,x)=>a+(getRecipe(s,x.id)?.kcal||0),0),protein:eaten.reduce((a,x)=>a+(getRecipe(s,x.id)?.protein||0),0),nutritionKnown:eaten.filter(x=>getRecipe(s,x.id)?.kcal!=null&&getRecipe(s,x.id)?.protein!=null).length}}
  function snapshot(s,w){
    const r=run(s,w),sum=summary(s,w);return {id:r.id,weekId:w.id,label:w.label,started:r.started,ended:today(),summary:sum,analyticsQuote:r.analyticsQuote||null,analyticsVersion:47,cooked:batchIds(w).filter(id=>r.cooked[id]).map(id=>({id,name:getRecipe(s,id)?.name||id,portions:batchCount(w,id),date:r.cookDates?.[id]||null})),week:clone(w),run:clone(r),meals:slots(w).map(x=>({...x,name:getRecipe(s,x.id)?.name||x.id,eaten:!!r.eaten[x.key],date:r.mealDates?.[x.key]||null,kcal:r.mealSnapshots?.[x.key]?.kcal??null,protein:r.mealSnapshots?.[x.key]?.protein??null,analytics:r.mealSnapshots?.[x.key]||null})),shopping:clone(s.shopping['week|'+r.id]||{checked:{},pantry:{}})}
  }
  function hasProgress(s,w){const r=run(s,w),check=s.shopping['week|'+r.id];return Object.values(r.eaten).some(Boolean)||Object.values(r.cooked).some(Boolean)||r.actual!==null||!!(check&&[...Object.values(check.checked),...Object.values(check.pantry)].some(Boolean))}
  function restart(s,w,archive=true){if(archive&&hasProgress(s,w))s.archives.unshift(snapshot(s,w));s.runs[w.id]=freshRun()}
  function deleteWeeks(state,ids,archive=true){
    const s=clone(state),wanted=new Set(ids),targets=s.weeks.filter(w=>wanted.has(w.id));
    let archived=0;
    for(const w of targets){
      const r=run(s,w),prefix=r.id+'|',steps=Object.fromEntries(Object.entries(s.steps).filter(([k,v])=>k.startsWith(prefix)&&v===true));
      if(archive&&(hasProgress(s,w)||Object.keys(steps).length)){
        const snap=snapshot(s,w);snap.steps=steps;s.archives.unshift(snap);archived++;
      }
      delete s.runs[w.id];delete s.shopping['week|'+r.id];
      for(const k of Object.keys(s.steps))if(k.startsWith(prefix))delete s.steps[k];
    }
    s.weeks=s.weeks.filter(w=>!wanted.has(w.id));
    if(!weeks(s).some(w=>w.id===s.activeWeek))s.activeWeek=weeks(s)[0]?.id||'';
    if(!s.activeWeek)s.preferences.recipeScope='all';
    if(!s.weeks.length)delete s.shopping['week|none'];
    validate(s);return {next:s,deleted:targets.length,archived};
  }
  function labelFor(s){let i=0;while(true){let value=i+1,label='';while(value){value--;label=String.fromCharCode(65+value%26)+label;value=Math.floor(value/26)}if(!s.weeks.some(w=>w.label==='Woche '+label))return 'Woche '+label;i++}}
  function migrate(old,oldWeek){
    const s=initial();if(!old||typeof old!=='object')return s;
    if(old.favorites&&typeof old.favorites==='object')s.favorites=Object.fromEntries(Object.entries(old.favorites).filter(([id,v])=>validId(id)&&v===true));
    if(old.steps&&typeof old.steps==='object')s.steps=Object.fromEntries(Object.entries(old.steps).filter(([id,v])=>validId(id)&&v===true));
    for(let d of DEFAULTS){let w=s.weeks.find(x=>x.id==='week-'+d.id);if(!w)continue;let r=run(s,w);
      d.days.forEach((v,i)=>{if(old.eaten?.[v.key])r.eaten['day-'+i]=true});
      const reserves=slots(w).filter(x=>x.reserve);d.reserve.forEach((v,i)=>{if(old.eaten?.[v.key]&&reserves[i])r.eaten[reserves[i].key]=true});
      for(let id of d.cook.ids){if(old.cooked?.[id])r.cooked[id]=true;getRecipe(s,id)?.steps.forEach((_,i)=>{if(old.steps?.[id+'-'+i])s.steps[r.id+'|'+id+'-'+i]=true})}
      if(number(old.actual?.[d.cook.key]))r.actual=old.actual[d.cook.key];
      const sc='week|'+r.id,items=combine(d.shop.items);for(let o of items)if(old.shopping?.[d.shop.key+'|'+o.name+'|'+o.unit])checklist(s,sc).checked[itemKey(o)]=true;
    }
    for(let r of s.recipes)for(let it of combine(r.ingredients))if(old.shopping?.['recipe|'+r.id+'|'+it.name+'|'+it.unit])checklist(s,'recipe|'+r.id).checked[itemKey(it)]=true;
    if(s.weeks.some(w=>w.id==='week-'+oldWeek))s.activeWeek='week-'+oldWeek;
    return s
  }
  function validate(s){
    if(!s||s.schema!==2||!Array.isArray(s.recipes)||s.recipes.length>3000||!Array.isArray(s.weeks)||s.weeks.length>1000||!Array.isArray(s.archives)||!Array.isArray(s.stock)||!s.runs||!s.custom||!s.shopping)throw Error('Ungültiges Backupformat.');
    const ids=new Set();
    for(let r of s.recipes){if(Array.isArray(r.ingredients)&&r.ingredients.some(x=>x?.nutrients!=null&&(!Array.isArray(x.nutrients)||x.nutrients.length!==4||!x.nutrients.every(v=>number(v,0,100000)))))throw Error('Ungültige Nährwerte einer Zutat.');if(!validId(r.id)||ids.has(r.id)||!text(r.name,200)||!r.name.trim()||!number(r.portions,1,100)||!Number.isInteger(r.portions)||!text(r.cat,80)||!Array.isArray(r.ingredients)||r.ingredients.length>200||!Array.isArray(r.steps)||r.steps.length>200||!r.steps.every(x=>text(x,20000))||!['kcal','protein','kh','fat','cost'].every(k=>nullable(r[k]))||!r.ingredients.every(x=>text(x.name,200)&&text(x.unit,40)&&number(x.qty,0,10000000)&&(x.cost==null||number(x.cost)))||!['meta','extra','storage','allergens','note'].every(k=>text(r[k]??'',20000))||!number(r.rating??0,0,5)||!text(r.photo??'',1500000)||r.photo&&!/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(r.photo))throw Error('Ungültige Rezeptdaten.');if(r.tags!==undefined&&(!Array.isArray(r.tags)||r.tags.length>50||!r.tags.every(t=>text(t,40)&&t.trim())))throw Error('Ungültige Rezept-Tags.');if(!['prepMinutes','cookMinutes'].every(k=>r[k]===undefined||r[k]===null||Number.isInteger(r[k])&&number(r[k],0,10080))||r.timeEstimated!==undefined&&typeof r.timeEstimated!=='boolean')throw Error('Ungültige Zubereitungszeiten.');ids.add(r.id)}
    if(s.houseLink!=null){
      const h=s.houseLink;
      if(!validId(h.owner)||!validId(h.group)||!validId(h.token)||!text(h.name,100)||!Array.isArray(h.links))throw Error('Ungültige Haushaltsverbindung.');
      if(h.checks!=null&&(!Array.isArray(h.checks)||!h.checks.every(c=>c&&text(c.id,500)&&typeof c.done==='boolean')))throw Error('Ungültige Einkaufshaken im Haushalt.');
      if(h.selection!=null&&(!h.selection||typeof h.selection!=='object'||!Object.entries(h.selection).every(([id,n])=>validId(id)&&Number.isInteger(n)&&number(n,0,100))))throw Error('Ungültige Rezeptauswahl im Haushalt.');
      for(const kind of ['links','shopping','recipe','plan']){
        const links=h[kind]??[];
        if(!Array.isArray(links)||!links.every(l=>l&&text(l.id,110)&&l.id&&(l.remote===null||validId(l.remote))&&l.base&&typeof l.base==='object')||new Set(links.map(l=>l.id)).size!==links.length)throw Error('Ungültige Zuordnung im Haushalt.');
      }
    }
    const wi=new Set();for(let w of s.weeks){if(!validId(w.id)||wi.has(w.id)||!text(w.label,60)||!Array.isArray(w.days)||w.days.length!==7||!w.days.every(x=>x===null||x===''||ids.has(x))||w.frozen!=null&&(!Array.isArray(w.frozen)||w.frozen.length!==7||w.frozen.some((v,i)=>typeof v!=="boolean"||v&&!w.days[i]))||!w.batches||!Object.entries(w.batches).every(([id,n])=>ids.has(id)&&number(n,1,100)&&Number.isInteger(n))||!text(w.note??'',20000))throw Error('Ungültige Wochenplanung.');wi.add(w.id)}
    const validRun=r=>r&&validId(r.id)&&text(r.started,30)&&r.eaten&&typeof r.eaten==='object'&&r.cooked&&typeof r.cooked==='object'&&nullable(r.actual);
    for(let [id,r] of Object.entries(s.runs))if(!wi.has(id)||!validRun(r))throw Error('Ungültiges Tracking.');
    if(!s.archives.every(a=>a&&validId(a.id)&&text(a.label,60)&&text(a.ended,30)&&a.summary&&['meals','eaten','allEaten','portions','cooked','recipes'].every(k=>number(a.summary[k]))&&nullable(a.summary.actual)&&nullable(a.summary.cost)&&Array.isArray(a.cooked)&&a.cooked.every(c=>validId(c.id)&&text(c.name,200)&&number(c.portions))))throw Error('Ungültiges Archiv.');
    if(!s.stock.every(x=>validId(x.id)&&(ids.has(x.recipeId)||x.recipeId===''&&text(x.houseName,200)&&x.houseName.trim())&&number(x.qty,0,10000)&&Number.isInteger(x.qty)&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&/^\d{4}-\d{2}-\d{2}$/.test(x.until)&&text(x.note??'',1000)))throw Error('Ungültiger Vorrat.');
    if(!s.custom.recipes||!Object.entries(s.custom.recipes).every(([id,p])=>ids.has(id)&&number(p,1,100)&&Number.isInteger(p))||!Array.isArray(s.custom.items)||!s.custom.items.every(x=>validId(x.id)&&text(x.name,200)&&text(x.unit,40)&&nullable(x.qty,0,10000000)))throw Error('Ungültige Einkaufsliste.');
    for(let k of ['favorites','steps','recipePortions'])if(!s[k]||typeof s[k]!=='object')throw Error('Ungültige Einstellungen.');
    for(let [k,v] of Object.entries(s.shopping))if(!v||typeof v.checked!=='object'||!v.checked||typeof v.pantry!=='object'||!v.pantry)throw Error('Ungültige Einkaufshaken.');
    s.stockHistory=s.stockHistory??[];if(!Array.isArray(s.stockHistory)||s.stockHistory.length>100000||!s.stockHistory.every(x=>x&&validId(x.id)&&validId(x.stockId)&&text(x.name,200)&&text(x.date,30)&&number(x.before,0,10000)&&number(x.after,0,10000)&&Number.isInteger(x.before)&&Number.isInteger(x.after)&&typeof x.undone==='boolean'&&typeof x.locked==='boolean'))throw Error('Ungültige Vorratshistorie.');s.logs=s.logs||[];if(!Array.isArray(s.logs)||!s.logs.every(x=>validId(x.id)&&ids.has(x.recipeId)&&text(x.name,200)&&number(x.portions,1,100)&&text(x.date,30)))throw Error('Ungültige Kochhistorie.');s.preferences=s.preferences&&typeof s.preferences==='object'&&!Array.isArray(s.preferences)?s.preferences:{recipeScope:'all'};if(s.preferences.timer&&(!number(s.preferences.timer.end,0,10000000000000)||!number(s.preferences.timer.minutes,1,240)))delete s.preferences.timer;if(s.diary48!==undefined)MealDiary.validate(s.diary48);if(!wi.has(s.activeWeek))s.activeWeek=weeks(s)[0]?.id||'';return s
  }
  const previousTuna={"id":"3-G","code":"G","name":"Thunfisch-Kartoffel-Auflauf mit Erbsen","cat":"Fisch","portions":4,"kcal":585.67,"protein":67.415,"kh":51.74,"fat":10.223999999999998,"cost":12.7752,"meta":"50 Min.","ingredients":[{"name":"Thunfisch (in Wasser, abgetropft)","qty":600,"unit":"g","cost":7.2},{"name":"Kartoffeln","qty":720,"unit":"g","cost":1.08},{"name":"Erbsen (TK)","qty":480,"unit":"g","cost":1.2},{"name":"Hüttenkäse light","qty":400,"unit":"g","cost":2},{"name":"Milch 1,5 %","qty":200,"unit":"g","cost":0.22999999999999998},{"name":"Reibekäse light (mikrobielles Lab)","qty":60,"unit":"g","cost":0.6},{"name":"Zwiebeln","qty":160,"unit":"g","cost":0.24},{"name":"Rapsöl","qty":12,"unit":"g","cost":0.036},{"name":"Salz","qty":3.2,"unit":"g","cost":0.0032},{"name":"Pfeffer","qty":1.2,"unit":"g","cost":0.042},{"name":"Dill getrocknet","qty":2.8,"unit":"g","cost":0.112},{"name":"Muskat","qty":0.8,"unit":"g","cost":0.032}],"steps":["Kartoffeln in dünne Scheiben schneiden und 8–10 Minuten vorkochen. Erbsen nach Packung garen, Thunfisch abtropfen lassen.","Zwiebeln im Öl anschwitzen. Hüttenkäse mit Milch, Dill und Muskat verrühren oder pürieren.","Kartoffeln, Erbsen, Thunfisch und Zwiebeln in einer Form mischen. Sauce darübergeben und mit Käse bestreuen.","Bei 190 °C Umluft 25–30 Minuten backen, bis die Kartoffeln weich sind und der Auflauf vollständig heiß ist."],"storage":"Rasch in flachen Boxen abkühlen (spätestens nach 2 Std. kalt stellen; Reis möglichst binnen 1 Std.). Bei max. 4 °C nur die ersten 1–2 Tage kühlen, Rest am Kochtag einfrieren (−18 °C, ideal 2–3 Monate). Über Nacht im Kühlschrank auftauen und auf mindestens 74 °C durcherhitzen. Fischauflauf rasch abkühlen; nur die Portion für den Folgetag kühlen, Rest einfrieren.","extra":"","allergens":"","weekLabel":"Woche P"};
  const refreshTuna=s=>(function migrateTuna(s,defaults,old){
 const current=s.recipes.find(x=>x.id===old.id),replacement=defaults.flatMap(w=>w.recipes).find(x=>x.id===old.id);
 if(!current||!replacement||current.name===replacement.name)return s;
 if(s.recipes.some(x=>x.id==="3-G-haehnchen"))return s;
 const core=["name","cat","portions","kcal","protein","kh","fat","cost","meta","ingredients","steps","storage","extra","allergens"];
 const equal=core.every(k=>JSON.stringify(current[k])===JSON.stringify(old[k]));
 const used=s.stock.some(x=>x.recipeId===old.id)||s.logs.some(x=>x.recipeId===old.id)||s.weeks.some(w=>{const run=s.runs[w.id];return w.days.includes(old.id)&&run&&(run.cooked[old.id]||w.days.some((id,i)=>id===old.id&&run.eaten["day-"+i])||Object.keys(run.eaten).some(k=>k.startsWith("reserve-"+old.id+"-")&&run.eaten[k]))});
 if(equal&&!used){Object.assign(current,JSON.parse(JSON.stringify(replacement)));return s;}
 // Preserve custom edits and historical references; only replace unstarted plans if the old recipe was not customized.
 const next={...JSON.parse(JSON.stringify(replacement)),id:"3-G-haehnchen",original:false,note:"",rating:0,photo:""};s.recipes.push(next);
 if(equal){for(const w of s.weeks){if(!w.days.includes(old.id))continue;const run=s.runs[w.id];if(run&&(Object.values(run.eaten).some(Boolean)||Object.values(run.cooked).some(Boolean)))continue;w.days=w.days.map(id=>id===old.id?next.id:id);if(Object.hasOwn(w.batches,old.id)){w.batches[next.id]=w.batches[old.id];delete w.batches[old.id];}}}
 return s;
})(s,DEFAULTS,previousTuna);
  function refreshTimes(s){
    const defaults=DEFAULTS.flatMap(w=>w.recipes);
    for(const r of s.recipes){
      if(r.prepMinutes!==undefined||r.cookMinutes!==undefined)continue;
      const d=defaults.find(x=>(x.id===r.id||r.id==='3-G-haehnchen'&&x.id==='3-G')&&x.name===r.name&&x.meta===r.meta&&JSON.stringify(x.steps)===JSON.stringify(r.steps));
      if(d){r.prepMinutes=d.prepMinutes;r.cookMinutes=d.cookMinutes;r.timeEstimated=true}
    }return s;
  }
  function refreshCatalog(s){
    if(s.catalogVersion===1)return s;
    const defaults=DEFAULTS.flatMap(w=>w.recipes),newIds=new Set(['cheeseburger-one-pot','gnocchi-hack-auflauf','hackfleisch-wrap-spiesse','schupfnudel-hack-pfanne','pizza-muffins','cheeseburger-one-pot-rind']);
    const sameIngredients=(a,b)=>a.length===b.length&&a.every((x,i)=>x.name===b[i].name&&x.qty===b[i].qty&&x.unit===b[i].unit);
    for(const d of defaults){
      const r=getRecipe(s,d.id);
      if(!r){if(newIds.has(d.id)&&!s.recipes.some(x=>x.name.trim().toLocaleLowerCase('de-DE')===d.name.trim().toLocaleLowerCase('de-DE')))s.recipes.push({...clone(d),note:d.note||'',rating:0,photo:'',original:true});continue}
      if(r.name!==d.name||r.portions!==d.portions||!sameIngredients(r.ingredients,d.ingredients)||JSON.stringify(r.steps)!==JSON.stringify(d.steps))continue;
      r.tags=[...new Map([...(d.tags||[]),...(r.tags||[])].map(t=>[t.toLocaleLowerCase('de-DE'),t])).values()].slice(0,50);
      if(r.cat==='Fleisch'||['Auflauf','Ofengericht','Pfannengericht','Snack'].includes(r.cat)&&newIds.has(d.id))r.cat=d.cat;
      if(r.id==='cheeseburger-one-pot'){
        if(r.prepMinutes==null&&r.cookMinutes==null){r.prepMinutes=d.prepMinutes;r.cookMinutes=d.cookMinutes;r.timeEstimated=true}
        if(r.cost===d.cost&&r.ingredients.every(x=>x.cost==null))r.ingredients.forEach((x,i)=>x.cost=d.ingredients[i].cost);
      }
      if(newIds.has(r.id)&&d.extra===''&&r.extra&&d.note===r.extra){r.note=[r.note,r.extra].filter(Boolean).join('\n');r.extra=''}
      if(d.note&&r.id==='cheeseburger-one-pot'&&!r.note?.includes('Zeitaufteilung und anteilige Zutatenpreise geschätzt.'))r.note=[r.note,'Zeitaufteilung und anteilige Zutatenpreise geschätzt.'].filter(Boolean).join('\n');
    }s.catalogVersion=1;return s;
  }
  function load(){try{const raw=localStorage.getItem(KEY);if(raw)return {state:refreshCatalog(refreshTimes(refreshTuna(validate(JSON.parse(raw))))),ok:true};const prev=localStorage.getItem(OLD);return {state:prev?migrate(JSON.parse(prev),localStorage.getItem(OLD+'-week')):initial(),ok:true}}catch(e){return {state:initial(),ok:false,error:'Gespeicherte Daten konnten nicht gelesen werden. Sie wurden nicht gelöscht.'}}}
  const save=s=>{localStorage.setItem(KEY,JSON.stringify(s));return true};
  function importBackup(b){if(b?.version===1&&b.state)return migrate(b.state,null);return refreshCatalog(refreshTimes(refreshTuna(validate(clone(b?.state??b)))))}
  return {KEY,DEFAULTS,DAYS,clone,uid,today,addMonths,str,qty,clampPort,initial,getRecipe,plannedCount,batchIds,batchCount,batchTotal,slots,weeks,week,run,servingCount,scaled,planCost,recipeCost,combine,shoppingItems,scope,checklist,itemKey,summary,snapshot,hasProgress,restart,deleteWeeks,labelFor,load,save,validate,importBackup,validId,number};
})();
