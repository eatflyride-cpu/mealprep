'use strict';
// Local appearance preference stays independent of household and cloud data.
const UI50=(()=>{
 const key='mealprep-appearance', modes=['system','light','dark'], labels=['System','Hell','Dunkel'];
 const media=window.matchMedia?.('(prefers-color-scheme: dark)');
 let mode='system';
 try{const saved=localStorage.getItem(key);if(modes.includes(saved))mode=saved}catch{}
 function apply(){
   const dark=mode==='dark'||(mode==='system'&&media?.matches);
   document.documentElement.dataset.theme=dark?'dark':'light';
   document.querySelector('meta[name="theme-color"]').content=dark?'#101b1a':'#f6f7f1';
   document.querySelectorAll('[data-act="appearance"]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.id===mode)));
 }
 apply();media?.addEventListener?.('change',apply);
 function appearance(value){
   if(!modes.includes(value))return;
   mode=value;apply();
   try{localStorage.setItem(key,value)}catch{toast('Darstellung gilt nur für diese Sitzung.')}
 }
 function settings(){
   return '<div class="card"><h3>Darstellung</h3><div class="seg modes">'+modes.map((v,i)=>btn('appearance',labels[i],v,'','aria-pressed="'+(v===mode)+'"')).join('')+'</div></div>';
 }
 function days(w){
   const run=weekRun(w);
   return '<div class="week50" role="group" aria-label="Wochentage">'+M.DAYS.map((day,i)=>{
     const r=recipe(w.days[i]),done=r&&run.eaten['day-'+i];
     return btn('jumpDay',day+'<span>'+(done?'✓':r?'●':'+')+'</span>',i,done?'complete':r?'planned':'free','aria-label="'+esc(day+': '+(r?r.name+(done?', gegessen':', geplant'):', Gericht planen'))+'"');
   }).join('')+'</div>';
 }
 function today(){
   if(MealDiary.state(s).owner&&MealDiary.state(s).owner!==diaryUser())return btn('tab','Persönliches Tagebuch','diary','ghost');
   const d=MealDiary.daily(s,M.today());
   const cells=[['kcal','kcal'],['protein','Protein'],['kh','KH'],['fat','Fett']].map(([key,title])=>{
     const x=d.totals[key],target=d.goal?.[key],unit=key==='kcal'?'':' g';
     return '<div><small>'+title+'</small><b>'+(x.known?n(x.sum,0)+unit:'–')+'</b>'+
       (target!=null?bar(x.known?Math.min(x.sum,target):0,target)+'<small>Ziel '+n(target,0)+unit+'</small>':'')+'</div>';
   });
   return '<section class="card today50"><div class="row between"><h3>Heute</h3>'+btn('tab','Tagebuch öffnen →','diary','ghost small')+'</div><div class="macro50">'+cells.join('')+'</div>'+
     (!d.entries.length?'<p class="tiny muted">Noch keine Mahlzeit eingetragen.</p>':Object.values(d.totals).some(x=>x.missing)?'<p class="tiny muted">Einige Nährwerte fehlen.</p>':'')+'</section>';
 }
 function dashboard(w){
   if(!w)return '<section class="card"><h1>Dein Wochenplan</h1>'+btn('newweek','Erste Woche planen','','primary')+'</section>'+today();
   const z=M.summary(s,w),next=M.slots(w).find(x=>!x.reserve&&!weekRun(w).eaten[x.key]),r=next&&recipe(next.id);
   return '<section class="hero50"><div class="row between"><div class="eyebrow">'+esc(w.label)+'</div>'+btn('track',ico('track')+' Statistik','','ghost small')+'</div>'+
     '<div class="feature50"><div><small>'+(r?'Nächste Mahlzeit · '+esc(next.day):'Wochenplan')+'</small><h1>'+esc(r?r.name:z.meals?'Alle Mahlzeiten erledigt':'Noch keine Mahlzeiten')+'</h1>'+
     (r?'<p>'+[recipeTime(r),r.kcal!=null?n(r.kcal,0)+' kcal':'',r.protein!=null?n(r.protein)+' g Protein':''].filter(Boolean).join(' · ')+'</p>'+btn('viewrecipe','Zum Rezept →',r.id,'primary'):btn('editweek','Plan bearbeiten',w.id,'primary'))+'</div>'+(r?photo(r):'')+'</div>'+
     '<div class="row between progress50"><strong>'+z.eaten+' / '+z.meals+' gegessen</strong><span>'+z.cooked+' / '+z.recipes+' gekocht</span></div>'+bar(z.eaten,z.meals)+'<div class="cost50">'+z.portions+' Portionen · '+money(z.cost)+' geplant</div>'+'</section>'+days(w)+today();
 }
 function jump(w,i){
   if(!w||!Number.isInteger(i)||i<0||i>6)return;
   if(!w.days[i]){weekForm(w.id);$('#weekForm [data-drop-day="'+i+'"] select')?.focus();return}
   if(tab!=='plan'||filter!=='all')setTab('plan');
   const row=$('#view [data-drop-day="'+i+'"]');
   if(row){row.querySelector('button.link')?.focus({preventScroll:true});row.scrollIntoView({block:'center'})}
 }
 function editor(){
   const f=$('#recipeForm');
   const nav=document.createElement('div');nav.className='editor50';
   const sections=[['Basis','[name=name]'],['Werte','#calcHint'],['Zutaten','#knownIngredients'],['Schritte','[name=steps]'],['Foto','#recipePhoto']];
   sections.forEach(([label,selector])=>{
     const el=f.querySelector(selector);
     const target=el.tagName==='DATALIST'?el.nextElementSibling:el.closest('.card')||el.closest('label')||el;
     target.classList.add('anchor50');
     const button=document.createElement('button');button.type='button';button.textContent=label;
     button.onclick=()=>target.scrollIntoView({block:'start'});
     nav.append(button);
   });
   f.prepend(nav);
   const steps=f.querySelector('[name=steps]'),preview=document.createElement('ol');
   preview.className='preview50';steps.closest('label').after(preview);
   function refresh(){
     const lines=steps.value.split('\n').map(x=>x.trim()).filter(Boolean);
     preview.replaceChildren(...lines.map((text,i)=>{
       const li=document.createElement('li');li.textContent=text;
       if(lines.length<2)return li;
       const tools=document.createElement('div');tools.className='order50';
       for(const delta of [-1,1]){
         const j=i+delta,button=document.createElement('button');
         button.type='button';button.textContent=delta<0?'↑':'↓';
         button.disabled=j<0||j>=lines.length;
         button.setAttribute('aria-label','Schritt '+(i+1)+(delta<0?' nach oben':' nach unten'));
         button.onclick=()=>{
           if(button.disabled)return;
           [lines[i],lines[j]]=[lines[j],lines[i]];
           steps.value=lines.join('\n');
           steps.dispatchEvent(new Event('input',{bubbles:true}));
           preview.children[j].querySelector('button:not(:disabled)')?.focus();
         };
         tools.append(button);
       }
       li.append(tools);return li;
     }));
   }
   steps.addEventListener('input',refresh);refresh();
 }
 function cooking(r,index){
   const steps=r.steps.map((_,i)=>btn('cookJump',String(i+1),i,s.steps[stepKey(r.id,i)]?'complete':'','aria-label="Schritt '+(i+1)+'" aria-current="'+(i===index?'step':'false')+'"')).join('');
   const ingredients=M.scaled(r,batchSize(r.id)).map(x=>'<li><b>'+esc(n(x.qty,2))+' '+esc(x.unit)+'</b> '+esc(x.name)+'</li>').join('');
   return '<div class="steps50">'+steps+'</div><details class="ingredients50"><summary>Zutaten für '+batchSize(r.id)+' Portionen</summary><ul>'+ingredients+'</ul>'+esc(r.extra||'')+'</details>';
 }
 function timer(){
   return '<div class="presets50">'+[3,5,10,15].map(m=>btn('timerPreset',m+' Min.',m,'ghost small')).join('')+'</div>';
 }
 return {settings,appearance,days,dashboard,jump,editor,cooking,timer};
})();
