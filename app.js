'use strict';
const M=MealModel,$=s=>document.querySelector(s),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=(x,d=1)=>x==null?'–':Number(x).toLocaleString('de-DE',{maximumFractionDigits:d}),money=x=>x==null?'–':Number(x).toLocaleString('de-DE',{style:'currency',currency:'EUR'}),fmtDate=x=>x?new Date(x+'T12:00:00').toLocaleDateString('de-DE'):'–';
let loaded=M.load(),s=loaded.state,storageOK=loaded.ok,tab='home',filter='all',query='',recipeFilter='all',shopMode='week',shopId='',shopOpen=false,stockFilter='available',modal=null,draft=null,toastTimer,installPrompt=null;
const recipe=id=>M.getRecipe(s,id),activeWeek=()=>M.week(s),weekRun=w=>M.run(s,w),weekLabels=id=>M.weeks(s).filter(w=>w.days.includes(id)).map(w=>w.label);
const icons={diary:'<path d="M5 3h15v18H5zM3 7h4M3 12h4M3 17h4M10 8h7M10 12h5"/>',home:'<path d="M3 11 12 3l9 8v9H3z"/><path d="M9 20v-6h6v6"/>',plan:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 11h18m-13 4h2m4 0h2"/>',recipes:'<path d="M4 3h7a3 3 0 0 1 3 3v15H7a3 3 0 0 1-3-3zM14 5h6v16h-6M7 7h3m-3 4h3"/>',shop:'<path d="M2 5h3l3 11h11l3-8H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',stock:'<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M8 4l4 4 4-4M8 20l4-4 4 4"/>',track:'<path d="M4 20V10m5 10V4m5 16v-7m5 7V7M2 20h20"/>',cook:'<path d="M4 11h16v7a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3zM2 13h2m16 0h2M8 3v4m4-5v5m4-4v4"/>',heart:'<path d="M12 21S3 16 3 8a5 5 0 0 1 9-2 5 5 0 0 1 9 2c0 8-9 13-9 13z"/>'};
const ico=k=>'<svg class="svgicon" viewBox="0 0 24 24" aria-hidden="true">'+(icons[k]||icons.plan)+'</svg>';
const btn=(a,t,id='',cls='',attrs='')=>`<button class="${cls}" data-act="${a}" data-id="${esc(id)}" ${attrs}>${t}</button>`;
const pill=(v,cls='')=>`<span class="pill ${cls}">${esc(v)}</span>`, check=(a,id,on,label)=>btn(a,on?'✓':'○',id,'check '+(on?'on':''),`aria-pressed="${!!on}" aria-label="${esc(label)}"`);
const stat=(v,k)=>`<div class="stat"><b>${esc(v)}</b><small>${esc(k)}</small></div>`,bar=(a,b)=>`<div class="bar" role="progressbar" aria-valuenow="${a}" aria-valuemax="${b||1}" aria-valuemin="0"><i style="width:${b?Math.min(100,a/b*100):0}%"></i></div>`;
const field=(label,content)=>`<label class="field">${esc(label)}${content}</label>`;
const inpt=(name,val='',type='text',attrs='')=>`<input name="${name}" type="${type}" value="${esc(val)}" ${attrs}>`;
const opts=(values,selected)=>values.map(([id,label])=>`<option value="${esc(id)}" ${id===selected?'selected':''}>${esc(label)}</option>`).join('');
const cat=r=>r.cat==='Vegetarisch'?'veg':r.cat==='Fisch'?'fish':r.cat==='Vegan'?'veg':'meat';
const catPill=r=>pill(r.cat,cat(r)==='veg'?'accent':'');
function photo(r,big=false){const cls='photo '+cat(r)+(big?' heroimg':'');if(r.photo)return `<div class="${cls}"><img src="${esc(r.photo)}" alt="${esc(r.name)}" loading="lazy"></div>`;let c=cat(r)==='veg'?'#badb84':cat(r)==='fish'?'#82d2c4':'#e0ad7b';return `<div class="${cls}" role="img" aria-label="Gerichte-Illustration"><svg viewBox="0 0 120 100" fill="none" aria-hidden="true"><ellipse cx="60" cy="78" rx="45" ry="12" fill="#0002"/><circle cx="60" cy="50" r="36" fill="#e1dcc5" stroke="#f6f0dc" stroke-width="2"/><circle cx="60" cy="50" r="28" fill="#b9bca1"/><path d="M39 52q9-14 20-5t18-5q13 6 6 17-11 13-30 9T39 52" fill="${c}"/><path d="M42 43q12-12 25-2M55 61q8-10 23-8" stroke="#64884a" stroke-width="5" stroke-linecap="round"/><circle cx="49" cy="40" r="5" fill="#dc7d50"/><circle cx="75" cy="57" r="5" fill="#dd9c65"/><circle cx="64" cy="38" r="4" fill="#65884f"/><path d="M60 14v7M28 34l7 4M92 34l-7 4" stroke="#fff5" stroke-width="2" stroke-linecap="round"/></svg></div>`}
let undo51=null;
function shopToggle51(id){
 const list=currentShop(),before=!!list.checked[id];
 list.checked[id]=!before;
 if(!persist()){list.checked[id]=before;render();return}
 render();
 undo51={list,id,before};
 toast(before?'Wieder offen':'Abgehakt');
 clearTimeout(toastTimer);
 const button=document.createElement('button');
 button.type='button';button.textContent='Rückgängig';button.dataset.act='undo51';
 $('#toast').append(button);
 toastTimer=setTimeout(()=>{$('#toast').classList.add('hidden');undo51=null},7000);
}
function restore51(){
 const action=undo51;undo51=null;
 if(!action)return;
 const {list,id,before}=action;
 if(tab!=='shop'||currentShop()!==list||list.checked[id]!==!before)return toast('Liste hat sich geändert.');
 list.checked[id]=before;
 if(!persist()){list.checked[id]=!before;render();return}
 render();toast('Änderung zurückgenommen.');
}
function toast(t){$('#toast').textContent=t;$('#toast').classList.remove('hidden');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.add('hidden'),3000)}
function persist(){try{M.save(s);storageOK=true;return true}catch(e){storageOK=false;toast(!loaded.ok?'Lokale Daten unlesbar. Bitte Backup wiederherstellen.':e.message==='Anderer Tab aktiv'?'Anderer Tab hat Änderungen gespeichert. Bitte Backup exportieren und neu laden.':'Speicher voll oder gesperrt. Bitte Backup exportieren.');return false}}
function toggleMeal49(w,key){
 const slot=M.slots(w).find(v=>v.key===key);
 if(!slot)return;
 const r=weekRun(w),meal=recipe(slot.id),today=M.today(),link='plan:'+r.id+':'+key;
 const oldRun=M.clone(r),previous=s.diary48;
 if(!r.eaten[key]){
   const diary=MealDiary.state(s),override=diary.overrides.find(o=>o.id===link);
   if(!override?.hidden&&MealDiary.accessible(s,diaryUser())&&MealDiary.matchesEntry(diary,meal,override?.date||today)){
     if(!confirm('„'+meal.name+'“ steht für diesen Tag schon im Tagebuch. Eine zusätzliche Portion zählen? Mit „Abbrechen“ wird nur der Wochenplan abgehakt.')){
       const next=MealDiary.draft(s,diaryUser());
       next.overrides=next.overrides.filter(o=>o.id!==link);
       next.overrides.push({...override,id:link,hidden:true});
       try{MealDiary.validate(next)}catch(e){toast(e.message);return}
       s.diary48=next;
     }
   }
   r.eaten[key]=true;
   (r.mealDates??={})[key]=today;
   MealAnalytics.capture(r,'meal',key,meal);
 }else{
   r.eaten[key]=false;
   if(r.mealDates)delete r.mealDates[key];
   MealAnalytics.erase(r,'meal',key);
   if(previous&&MealDiary.accessible(s,diaryUser()))s.diary48={...previous,overrides:previous.overrides.filter(o=>o.id!==link)};
 }
 if(!persist()){s.runs[w.id]=oldRun;s.diary48=previous}
 render();
}
function update(){persist();render()}
function setTab(t){tab=t;filter='all';query='';recipeFilter='all';selectedTags=[];close(false);render();window.scrollTo(0,0)}
function setWeek(id){if(!M.weeks(s).some(w=>w.id===id))return;s.activeWeek=id;if(shopMode==='week')shopOpen=false;update();window.scrollTo(0,0)}
function show(title,html,kind,id='',keepScroll=false){let pos=keepScroll?$('#sheet').scrollTop:0;modal={kind,id};$('#sheet').setAttribute?.('aria-label',title);$('#sheet').innerHTML=`<div class="sheethead"><strong>${esc(title)}</strong>${btn('close','✕','','iconbtn ghost','aria-label="Schließen"')}</div>`+html;$('#overlay').classList.remove('hidden');document.body.style.overflow='hidden';$('#sheet').scrollTop=pos}
function close(guard=true){if(modal?.kind==='planner52')suggestion52=null;if(guard&&draft?.dirty&&['recipeForm','weekForm'].includes(modal?.kind)&&!confirm('Ungespeicherte Änderungen verwerfen?'))return false;modal=null;draft=null;$('#overlay').classList.add('hidden');document.body.style.overflow='';FoodCatalog.flush();return true}
function nav(){const list=[['home','Start'],['plan','Plan'],['recipes','Rezepte'],['shop','Einkauf'],['stock','Vorrat'],['diary','Tagebuch']];$('#nav').innerHTML=list.map(([t,l])=>btn('tab',ico(t)+esc(l),t,tab===t||(t==='home'&&tab==='track')?'active':'',tab===t?'aria-current="page"':'')).join('')}
function render(){FoodCatalog.mergeCatalog(s);const ws=M.weeks(s),w=activeWeek(),i=ws.findIndex(x=>x.id===w?.id);if(w&&s.activeWeek!==w.id)s.activeWeek=w.id;$('#weekbar').innerHTML=(['home','plan','shop','track'].includes(tab)||(tab==='recipes'&&s.preferences.recipeScope==='week'))&&ws.length?`${btn('weekprev','‹','','',`aria-label="Vorherige Woche" ${i<=0?'disabled':''}`)}<select id="activeWeek" aria-label="Woche auswählen">${opts(ws.map(x=>[x.id,x.label]),w.id)}</select>${btn('weeknext','›','','',`aria-label="Nächste Woche" ${i===ws.length-1?'disabled':''}`)}`:'';nav();
 const views={home,plan,recipes,shop,stock,track:analyticsView,diary:diaryView};$('#view').innerHTML=(['plan','recipes','shop','stock'].includes(tab)?window.houseLinkInfo?.()||'':'')+(!storageOK?'<div class="note warning">Daten konnten nicht gespeichert oder gelesen werden. Bitte Backup prüfen.</div>':'')+views[tab](w);
}
function getWeekShopCount(w){if(!w)return 0;const items=M.shoppingItems(s,'week'),c=M.checklist(s,M.scope(s,'week'));return FoodCatalog.market(items,c).filter(o=>!c.checked[M.itemKey(o)]&&!c.pantry[o.key]&&o.need!==0).length}
const batchSize=id=>M.servingCount(s,id);
function stepKey(id,i){let w=activeWeek();return w&&M.batchIds(w).includes(id)&&batchSize(id)===M.batchCount(w,id)?weekRun(w).id+'|'+id+'-'+i:id+'-'+i}
const stockTotal=()=>s.stock.reduce((a,x)=>a+x.qty,0);
function home(w){return `${UI50.dashboard(w)}<div class="grid quickgrid">${btn('startcook',ico('cook')+'<strong>Jetzt kochen</strong><small>Rezept & Kochmodus</small>','','quick')}${btn('shopweek',ico('shop')+'<strong>Einkaufen</strong><small>'+getWeekShopCount(w)+' offene Posten</small>','','quick')}${btn('tab',ico('stock')+'<strong>Gefrierschrank</strong><small>'+stockTotal()+' verfügbare Portionen</small>','stock','quick')}${btn('favoritestore',ico('heart')+'<strong>Favoriten</strong><small>Lieblingsrezepte</small>','','quick')}</div>
 ${w?`<div class="sectionhead"><h2>Diese Woche kochen</h2>${btn('editweek','Bearbeiten',w.id,'ghost small')}</div><div class="list">${M.batchIds(w).map(id=>batchRow(w,id)).join('')}</div>
 <div class="sectionhead"><h2>Wochenplan</h2>${btn('tab','Alle Tage','plan','ghost small')}</div><div class="list">${M.slots(w).filter(x=>!x.reserve).slice(0,3).map(x=>dayRow(w,x)).join('')}</div>`:''}
 <div class="sectionhead"><h2>Vorrat</h2>${btn('tab','Anzeigen','stock','ghost small')}</div><div class="card"><strong>${stockTotal()} Portionen eingefroren</strong><p class="muted tiny">Bestand, Einfrierdatum und Qualitätsrichtwert verwalten.</p></div>`}
function batchRow(w,id){let r=recipe(id),run=weekRun(w),p=M.batchCount(w,id),done=!!run.cooked[id];return `<div class="item"><div class="grow">${btn('viewrecipe',esc(r.name),id,'link')}<div class="tiny muted">${p} Portionen · ${money(M.recipeCost(r,p))} geplant</div></div>${check('cookbatch',id,done,done?'Als ungekocht markieren':'Als gekocht markieren')}</div>`}
function dayRow(w,d){let r=recipe(d.id),done=!!weekRun(w).eaten[d.key];return `<div class="item ${done?'done':''}"><div class="daybox">${w.frozen?.[Number(d.key.slice(4))]?"❄ ":""}${esc(d.day)}</div><div class="thumb50">${photo(r)}</div><div class="grow">${btn('viewrecipe',esc(r.name),r.id,'link name')}<div class="tiny muted">${n(r.protein)} g Protein · ${n(r.kcal,0)} kcal / Portion</div></div>${check('eat',d.key,done,done?'Als offen markieren':'Mahlzeit gegessen')}</div>`}

function weekDeleteDialog(id){
 const all=id==='all',targets=all?s.weeks:s.weeks.filter(w=>w.id===id);
 if(!targets.length){toast('Keine Wochen vorhanden.');return}
 if(!close())return;
 const label=all?'Alle '+targets.length+' Wochen löschen':targets[0].label+' löschen';
 show(label,'<div class="card"><h3>'+esc(label)+'</h3><p>Die Wochenplanung einschließlich zugehöriger Einkaufs- und Kochhaken wird entfernt. Rezepte, Tags, Favoriten, Vorräte, eigene Einkaufslisten und bestehende Archive bleiben erhalten.</p><label class="row" style="align-items:flex-start"><input type="checkbox" id="archiveDeletedWeeks" checked><span class="grow">Bisherigen Fortschritt vor dem Löschen archivieren (empfohlen)</span></label><p class="tiny muted">Nur Durchläufe mit dokumentiertem Fortschritt werden archiviert. Ohne Archivierung gehen deren Statistiken verloren. Auch bisher ausgeblendete leere Wochen werden bei „Alle Wochen“ entfernt.</p></div><div class="actions">'+btn('weekdeleteconfirm',esc(label),id,'danger')+btn('close','Abbrechen','','ghost')+'</div>','weekDelete',id);
}
function confirmWeekDelete(id){
 if(modal?.kind!=='weekDelete'||modal.id!==id)return;
 const archive=$('#archiveDeletedWeeks')?.checked===true,ids=id==='all'?s.weeks.map(w=>w.id):[id];
 try{const result=M.deleteWeeks(s,ids,archive);if(!result.deleted)return;
 M.save(result.next);s=result.next;storageOK=true;close(false);tab='plan';filter='all';shopOpen=false;update();
 toast(result.deleted+' Woche(n) gelöscht · '+result.archived+' archiviert.');
 }catch(e){toast('Löschen nicht gespeichert: '+e.message)}
}
function emptyWeekManager(){
 const empty=s.weeks.filter(w=>!M.weeks(s).some(x=>x.id===w.id));if(!empty.length)return '';
 return '<h3>Ausgeblendete leere Wochen ('+empty.length+')</h3><div class="list">'+empty.map(w=>'<div class="item"><div class="grow">'+esc(w.label)+'</div>'+btn('editweek','Bearbeiten',w.id,'small ghost')+btn('weekdelete','Löschen',w.id,'small danger')+'</div>').join('')+'</div>';
}

function plan(w){const ws=M.weeks(s);return `<div class="sectionhead"><h2>Wochenplanung</h2>${btn('newweek','+ Neue Woche','','primary small')}</div><div class="actions">${btn('generate52','Woche generieren','','primary')}</div>${w?`<div class="card"><div class="row between"><div><div class="eyebrow">Aktiver Plan</div><h1>${esc(w.label)}</h1></div>${pill(M.batchTotal(w)+' Portionen','accent')}</div>${w.frozen?.some(Boolean)?`<p class="note">❄ Aus dem Gefrierschrank · Entnahme selbst buchen. Bei Wiederholung Bestand prüfen.</p>`:""}${w.note?`<p class="muted tiny">${esc(w.note)}</p>`:''}<div class="actions">${btn('editweek','Woche bearbeiten',w.id,'primary')}${btn('repeatweek','Neu starten',w.id,'ghost')}${btn('weekdelete','Woche löschen',w.id,'danger')}</div></div>
 ${UI50.days(w)}<div class="seg">${[['all','Alle'],['open','Offen'],['done','Gegessen']].map(([k,l])=>btn('dayfilter',l,k,filter===k?'active':'')).join('')}</div>
 <p class="tiny muted">In „Alle“ kannst du Wochentage am Griff verschieben oder antippen und tauschen.</p><div class="list">${(filter==='all'?M.DAYS.map((_,i)=>planDayRow(w,i)):M.slots(w).filter(x=>!x.reserve).filter(x=>(filter==='done')===!!weekRun(w).eaten[x.key]).map(x=>dayRow(w,x))).join('')||'<div class="empty">Keine passenden Mahlzeiten.</div>'}</div>
 ${M.slots(w).some(x=>x.reserve)?`<h2>Reserveportionen</h2><div class="list">${M.slots(w).filter(x=>x.reserve).filter(x=>filter==='all'||(filter==='done')===!!weekRun(w).eaten[x.key]).map(x=>dayRow(w,x)).join('')||'<div class="empty">Keine passenden Reserven.</div>'}</div>`:''}
 <h2>Mealprep & Kosten</h2><p class="tiny muted">Aufbewahrung und Aufwärmen findest du in den Hinweisen der jeweiligen Rezepte.</p><div class="list">${M.batchIds(w).map(id=>batchRow(w,id)).join('')}</div><div class="card"><div class="row between"><strong>Geplant</strong><strong>${money(M.planCost(s,w))}</strong></div>${field('Tatsächliche Einkaufskosten (€)',inpt('actual',weekRun(w).actual??'','number','min="0" max="1000000" step="0.01" inputmode="decimal" id="actualCost"'))}</div>`: '<div class="card empty">Noch keine geplante Woche vorhanden.</div>'}
 <div class="sectionhead"><h2>Alle geplanten Wochen</h2><span class="pill">${ws.length}</span></div><div class="list">${ws.map(x=>{let z=M.summary(s,x);return `<div class="item"><div class="grow">${btn('selectweek',esc(x.label),x.id,'link')}<small class="muted">${z.recipes} Gerichte · ${z.eaten}/${z.meals} gegessen</small></div>${x.id===w?.id?pill('Aktiv','accent'):''}${btn('editweek','✎',x.id,'small ghost','aria-label="Woche bearbeiten"')}${btn('weekdelete','Löschen',x.id,'small danger')}</div>`}).join('')||'<div class="empty">Leg deine erste Woche an.</div>'}</div>${emptyWeekManager()}<div class="actions">${btn('track','Archiv & Statistiken öffnen','','ghost')}${s.weeks.length?btn('weekdelete','Alle Wochen löschen','all','danger'):''}</div>`}

const L=MealRecipeLibrary;
function recipePrefs(){return L.prefs(s)}
function saveRecipePrefs(p){s.preferences.recipeLibrary=p;persist()}
function setRecipePref(k,v){const p=recipePrefs();p[k]=v;saveRecipePrefs(p);render()}
function recipeControls(p){
 const active=L.limits.filter(([k])=>p[k]!==null).length;
 return '<div class="card recipe-controls"><div class="form-grid">'+field('Sortierung','<select id="recipeSort">'+opts(L.sorts,p.sort)+'</select>')+field('Kategorie','<select id="recipeCategory">'+opts(L.categories,p.category)+'</select>')+'</div><div class="actions">'+btn('recipelimits',p.expanded?'Filter ausblenden':'Zutaten, Nährwerte, Preis & Zeit'+(active?' ('+active+')':''),'','ghost small','aria-expanded="'+p.expanded+'"')+btn('recipereset','Alle Filter zurücksetzen','','ghost small')+'</div>'+(p.expanded?'<div class="form-grid" style="margin-top:12px">'+L.limits.map(([k,label,step])=>field(label,'<input type="number" min="0" max="1000000" step="'+step+'" inputmode="decimal" data-recipe-limit="'+k+'" value="'+esc(p[k]??'')+'" placeholder="Beliebig">')).join('')+'</div><p class="tiny muted">Leere Felder = kein Limit. Rezepte ohne den geforderten Wert werden bei aktivem Filter ausgeblendet. Sortiert stehen unbekannte Werte am Ende.</p>':'')+'</div>';
}
function recipeTime(r){const t=L.total(r);return t===null?'':(r.timeEstimated?'ca. ':'')+t+' Min.'}
function timeFields(r){
 return '<div class="card"><h3>Zubereitungszeit</h3><div class="form-grid">'+field('Vorbereitung (Min.)',inpt('prepMinutes',r.prepMinutes??'','number','min="0" max="10080" step="1" inputmode="numeric"'))+field('Garzeit (Min.)',inpt('cookMinutes',r.cookMinutes??'','number','min="0" max="10080" step="1" inputmode="numeric"'))+'</div><div class="row between" style="margin-top:10px"><strong>Gesamtzeit</strong><strong id="recipeTimeTotal">'+esc(recipeTime(r)||'–')+'</strong></div><label class="row" style="margin-top:8px"><input type="checkbox" name="timeEstimated" '+(r.timeEstimated?'checked':'')+'> Zeiten geschätzt</label><p class="tiny muted">Für die Basisportionen. Parallele Schritte nicht doppelt zählen; Auftauen und Abkühlen separat berücksichtigen. Leer = unbekannt.</p></div>';
}
function updateTimePreview(f){const a=f.querySelector('[name="prepMinutes"]').value,b=f.querySelector('[name="cookMinutes"]').value,t=$('#recipeTimeTotal');if(t)t.textContent=a!==''&&b!==''&&Number(a)>=0&&Number(b)>=0?((f.querySelector('[name="timeEstimated"]').checked?'ca. ':'')+(Number(a)+Number(b))+' Min.'):'–'}

let recipeOrigin='all';
function origin531(r){
 if(recipeOrigin==='fav')return !!s.favorites[r.id];
 if(recipeOrigin==='all')return true;
 return FoodCatalog.linked(r)===(recipeOrigin==='global');
}
function recipes(w){const p=recipePrefs();query=p.query;recipeFilter=p.category;selectedTags=p.tags;let scope=s.preferences.recipeScope==='week'&&w?'week':'all',pool=scope==='week'?s.recipes.filter(r=>w.days.includes(r.id)):s.recipes,rs=L.rows(s,p,pool.filter(origin531));
 return `<div class="sectionhead"><h2>Rezeptbuch</h2>${btn('newrecipe','+ Rezept','','primary small')}</div><div class="actions" style="margin-bottom:10px">${btn('foodCatalog','Katalog','','ghost')}${btn('recipetransfer','Import / Export','','ghost')}</div><div class="seg">${btn('recipescope','Alle Wochen','all',scope==='all'?'active':'')}${w?btn('recipescope',esc(w.label),'week',scope==='week'?'active':''):''}</div><div class="seg" aria-label="Rezeptquelle">${[['all','Alle'],['global','Global'],['own','Eigene'],['fav','Favoriten']].map(([key,title])=>btn('origin531',title,key,recipeOrigin===key?'active':'','aria-pressed="'+(recipeOrigin===key)+'"')).join('')}</div><input id="recipeSearch"  type="search" aria-label="Rezept suchen" placeholder="Rezept oder Zutat suchen …" value="${esc(query)}">${recipeControls(p)}${tagFilterUI()}<div class="row between muted tiny" style="margin-bottom:9px"><span>${rs.length} von ${pool.length} Rezepten</span><span>${s.recipes.length} insgesamt</span></div>
 <div class="grid recipegrid">${rs.map(r=>`<button class="card recipe-card" data-act="viewrecipe" data-id="${esc(r.id)}">${photo(r)}<div class="body"><div class="row between">${catPill(r)}${s.favorites[r.id]?'<span class="star">♥</span>':''}</div><h3>${esc(r.name)}</h3><div class="tag-preview">${tagsMarkup(r)}</div><span class="tiny muted">${esc([FoodCatalog.linked(r)?'Global':'Eigenes Rezept',...weekLabels(r.id)].join(' · '))}${r.rating?' · ★ '+r.rating+'/5':''}</span><div class="numbers"><b>${n(r.protein)} g Protein</b><span>${n(r.kcal,0)} kcal</span><span>${money(L.price(r))} / Port.</span><span>${r.ingredients.length} ${r.ingredients.length===1?"Zutat":"Zutaten"}</span>${recipeTime(r)?'<span>◷ '+esc(recipeTime(r))+'</span>':''}</div></div></button>`).join('')||'<div class="card empty" style="grid-column:1/-1">Keine passenden Rezepte.</div>'}</div>`}
function groupName(name){let t=name.toLowerCase();if(/hähnchen|pute|rind|schwein|kabeljau|lachs|thunfisch/.test(t))return 'Fleisch & Fisch';if(/tofu|seitan|sojahack|sojagranulat|edamame/.test(t))return 'Pflanzliche Proteinquellen';if(/quark|skyr|käse|feta|milch|joghurt|\bei\b|eier|sahne|mozzarella/.test(t)&&!/kokosmilch/.test(t))return 'Kühlregal';if(/\(tk\)|tiefkühl/.test(t))return 'Tiefkühl';if(/salz|pfeffer|pulver|gewürz|öl|oregano|kümmel|muskat|zimt|petersilie|getrocknet|chili|curry/.test(t))return 'Gewürze & Öl';if(/kartoffel|paprika$|zucchini|zwiebel|gurke|champignon|spinat|brokkoli|blumenkohl|karotte|möhre|aubergine|kürbis|wirsing|kohl|lauch|zitrone|tomaten$|bohnen \(frisch|pilz|gemüse/.test(t)&&!/brühe|passierte|mark/.test(t))return 'Obst & Gemüse';return 'Vorrat & Sonstiges'}
function shop(w){if(shopMode==='recipe'&&!recipe(shopId))shopId=s.recipes[0]?.id||'';const r=recipe(shopId),scope=M.scope(s,shopMode,shopId),c=M.checklist(s,scope),items=FoodCatalog.market(M.shoppingItems(s,shopMode,shopId),c),open=items.filter(o=>!c.checked[M.itemKey(o)]&&!c.pantry[o.key]&&o.need!==0),done=items.length-open.length;let groups={};for(let o of (shopOpen?open:items).slice().sort((x,y)=>groupName(x.name).localeCompare(groupName(y.name),"de")||x.name.localeCompare(y.name,"de"))) (groups[groupName(o.name)]??=[]).push(o);
 const total=shopMode==='week'&&w?M.planCost(s,w):shopMode==='recipe'?M.recipeCost(r,r?batchSize(r.id):1):Object.entries(s.custom.recipes).reduce((a,[id,p])=>a===null||M.recipeCost(recipe(id),p)===null?null:a+M.recipeCost(recipe(id),p),0);
 return `<div class="sectionhead"><h2>Einkaufsliste</h2>${pill(open.length+' offen','accent')}</div><div class="seg">${[['week','Woche'],['recipe','Einzelrezept'],['custom','Eigene Liste']].map(([k,l])=>btn('shopmode',l,k,shopMode===k?'active':'')).join('')}</div>
 ${shopMode==='recipe'?`<div class="card">${field('Rezept auswählen',`<select id="shopRecipe">${opts(s.recipes.map(x=>[x.id,x.name]),shopId)}</select>`)}${r?`<div class="row between" style="margin-top:10px"><strong>Portionen</strong>${portionControl(r.id,batchSize(r.id),'shop')}</div>`:''}</div>`:shopMode==='custom'?customBuilder():w?`<div class="card"><div class="row between"><strong>${esc(w.label)}</strong>${pill(M.batchTotal(w)+' Portionen')}</div><p class="muted tiny">Alle Zutaten deiner geplanten Gerichte, automatisch zusammengeführt.</p></div>`:'<div class="card empty">Keine Woche geplant.</div>'}
 <div class="card"><div class="row between"><strong>${done} / ${items.length} erledigt oder vorhanden</strong><span class="pill">${total===null?'Keine Gesamtschätzung':money(total)+' Plan'}</span></div>${bar(done,items.length)}<p class="tiny muted"><b>${FoodCatalog.sums(open)}</b><br>Offene Artikel in ganzen Packungen · Richtpreise. Über „Menge“ kannst du Teilvorräte abziehen.</p><div class="actions">${btn('bringShop','Zu Bring! importieren','','primary',open.length?'':'disabled')}${btn('copyshop','Offene Liste kopieren','','ghost')}${btn('shopopen',shopOpen?'Alle anzeigen':'Nur offene','','ghost')}${btn('shareShop','Teilen','','ghost')}</div></div>
 ${Object.entries(groups).map(([g,arr])=>`<h2>${esc(g)}</h2><div class="list">${arr.map(o=>{let checked=!!c.checked[M.itemKey(o)],pantry=!!c.pantry[o.key]||o.need===0;return `<div class="item ${checked?'done':''} ${pantry?'pantry':''}">${check('shopcheck',M.itemKey(o),checked,'Artikel abhaken')}<div class="grow"><strong class="name">${esc(o.name)}</strong><div class="tiny muted">${o.qty===null?'Nach Bedarf':n(o.qty,2)+' '+esc(o.unit)}${o.have?' · davon '+n(o.have,2)+' vorhanden':''}</div><div class="tiny">${o.pack&&o.need>0?'Kauf '+o.count+' × '+n(o.pack.qty,3)+' '+esc(o.unit)+' · '+money(o.cost):o.need>0?'Noch '+n(o.need,3)+' '+esc(o.unit):''}</div>${o.qty!=null?btn('partial','Menge',o.key,'small ghost'):''}</div>${btn('pantry',pantry?'✓ Vorrat':'Vorrat',o.key,'small '+(pantry?'':'ghost'),'aria-pressed="'+pantry+'" aria-label="Bereits vorhanden"')}</div>`}).join('')}</div>`).join('')||'<div class="card empty">Keine offenen Zutaten in dieser Ansicht.</div>'}
 ${items.length?btn('resetshop','Haken dieser Liste zurücksetzen','','ghost'):''}`}
function customBuilder(){return `<div class="card"><h3>Rezepte zusammenstellen</h3><div class="row"><select id="customRecipe" aria-label="Rezept hinzufügen"><option value="">Rezept auswählen …</option>${opts(s.recipes.filter(r=>!s.custom.recipes[r.id]).map(r=>[r.id,r.name]),'')}</select>${btn('customadd','+','','iconbtn primary','aria-label="Rezept hinzufügen"')}</div>
 ${Object.entries(s.custom.recipes).map(([id,p])=>`<div class="item" style="padding:10px 0"><div class="grow"><strong>${esc(recipe(id)?.name||id)}</strong><div class="muted tiny">Portionen</div></div><input class="narrow" style="width:65px" aria-label="Portionen ${esc(recipe(id)?.name)}" type="number" min="1" max="100" step="1" value="${p}" data-custom-port="${id}">${btn('customremove','✕',id,'small ghost','aria-label="Rezept entfernen"')}</div>`).join('')}
 <h3 style="margin-top:15px">Eigene Artikel</h3>${s.custom.items.map(x=>`<div class="row" style="margin-top:7px"><div class="grow">${esc(x.name)} <span class="muted tiny">${x.qty===null?'nach Bedarf':n(x.qty,2)+' '+esc(x.unit)}</span></div>${btn('customitemremove','✕',x.id,'small ghost','aria-label="Artikel entfernen"')}</div>`).join('')}
 <form id="customItemForm" class="stack" style="margin-top:10px">${field('Artikel',inpt('name','','text','required maxlength="200" placeholder="z. B. Äpfel"'))}<div class="form-grid">${field('Menge (optional)',inpt('qty','','number','min="0.01" max="10000000" step="any"'))}${field('Einheit',inpt('unit','','text','maxlength="40" placeholder="Stk, g …"'))}</div><button class="primary" type="submit">Artikel hinzufügen</button></form></div>`}

const X=MealExtras;
let selectedTags=[],statsPeriod='all',suppressClickUntil=0;
function tagsMarkup(r){return (r.tags||[]).map(t=>pill(t,'accent')).join(' ')}
function tagManager(){
 const ts=X.allTags(s);
 show('Tags verwalten','<div class="card"><p class="muted">Tags gelten für alle Wochen. Umbenennen oder Entfernen wirkt auf alle betroffenen Rezepte.</p></div><div class="list">'+ts.map(t=>'<div class="item"><div class="grow">'+esc(t)+'<div class="tiny muted">'+s.recipes.filter(r=>(r.tags||[]).some(x=>X.tagKey(x)===X.tagKey(t))).length+' Rezepte</div></div>'+btn('tagrename','Umbenennen',t,'small ghost')+btn('tagremove','✕',t,'small ghost','aria-label="Tag entfernen"')+'</div>').join('')+'</div>'+(ts.length?'':'<div class="card empty">Noch keine Tags. Füge sie einem Rezept hinzu.</div>'),'tags');
}
function tagFilterUI(){
 const ts=X.allTags(s);return '<div class="actions">'+btn('tagmanager','Tags verwalten','','ghost small')+(selectedTags.length?btn('tagclear','Tag-Filter zurücksetzen','','ghost small'):'')+'</div>'+(ts.length?'<div class="tag-chips" aria-label="Tag-Filter">'+ts.map(t=>btn('tagfilter',esc(t),t,selectedTags.includes(X.tagKey(t))?'active':'','aria-pressed="'+selectedTags.includes(X.tagKey(t))+'"')).join('')+'</div>':'');
}
function setStockPref(k,v){const p=X.prefs(s);p[k]=v;s.preferences.stockFilters=p;update()}
function stockSearch(el){const p=X.prefs(s);p.query=el.value.slice(0,200);s.preferences.stockFilters=p;const pos=el.selectionStart;update();const next=$('#stockSearch');next?.focus();try{next?.setSelectionRange(pos,pos)}catch{}}
function stockHistoryView(){
 const history=s.stockHistory||[];
 show('Vorratsverlauf','<p class="note">Entnahmen dokumentieren die Bestandsänderung, nicht zwingend eine gegessene Mahlzeit. Frühere Änderungen vor Version 2.3 sind nicht rekonstruierbar.</p><div class="list">'+history.map(e=>'<div class="item"><div class="grow"><strong>'+esc(e.name)+'</strong><div class="tiny muted">'+fmtDate(e.date)+' · '+(e.after>e.before?'+':'')+(e.after-e.before)+' Portion(en)'+(e.undone?' · Rückgängig':'')+'</div></div>'+(X.canUndo(s,e)?btn('stockundo', 'Rückgängig',e.id,'ghost small'):'')+'</div>').join('')+'</div>'+(history.length?'':'<div class="card empty">Noch keine Zu- oder Abgänge erfasst.</div>'),'stockHistory');
}
function stock(w){
 const p=X.prefs(s),available=s.stock.filter(x=>x.qty>0),rows=X.rows(s,p),total=stockTotal(),count=k=>available.filter(x=>X.quality(x)===k).reduce((a,x)=>a+x.qty,0);
 const recommended=[...available].sort((a,b)=>a.until.localeCompare(b.until)||a.date.localeCompare(b.date))[0];
 const last=(s.stockHistory||[]).find(e=>!e.undone&&e.after<e.before&&X.canUndo(s,e));
 const status=[['good','Im Richtdatum','good'],['soon','Bald fällig','soon'],['past','Richtdatum vorbei','past']];
 return '<div class="sectionhead"><h2>Gefrierschrank</h2>'+btn('addstock','+ Einfrieren','','primary small')+'</div><div class="card hero"><div class="eyebrow">Dein Bestand</div><h1>'+total+(total===1?' Portion':' Portionen')+'</h1><p class="muted">'+available.length+(available.length===1?' aktiver Vorratseintrag':' aktive Vorratseinträge')+'</p><div class="stats">'+status.map(([k,l,c])=>btn('stockquick','<b>'+count(k)+'</b><small>'+l+'</small>',k,'stat stock-stat '+c+(p.quality===k?' chosen':''),'aria-pressed="'+(p.quality===k)+'"')).join('')+'</div><p class="tiny muted">Richtdatum = Qualitätsorientierung bei durchgehender Tiefkühlung, kein Sicherheits- oder Verfallsdatum. „Bald fällig“: 0–14 Tage.</p></div>'+
 (recommended?'<div class="card"><div class="eyebrow">Zuerst prüfen / verbrauchen</div><div class="row between"><div class="grow">'+(recommended.houseName?esc(recommended.houseName):btn('viewrecipe',esc(recipe(recommended.recipeId)?.name||'Rezept'),recommended.recipeId,'link'))+'<p class="tiny muted">Frühestes Richtdatum: '+fmtDate(recommended.until)+(X.quality(recommended)==='past'?' · Qualität und Kühlkette prüfen':'')+'</p></div>'+pill(recommended.qty+'×','accent')+'</div></div>':'')+
 '<input type="search" id="stockSearch" aria-label="Vorrat suchen" placeholder="Gericht suchen …" value="'+esc(p.query)+'"><div class="seg">'+[['available','Verfügbar'],['all','Alle Einträge'],['empty','Aufgebraucht']].map(([k,l])=>btn('stockfilter',l,k,p.availability===k?'active':'')).join('')+'</div><div class="tag-chips">'+[['all','Alle Richtdaten'],['good','Im Richtdatum'],['soon','Bald fällig'],['past','Vorbei']].map(([k,l])=>btn('stockquality',l,k,p.quality===k?'active':'')).join('')+'</div><div class="form-grid" style="margin-top:8px">'+field('Kategorie','<select id="stockCategory">'+opts(X.cats,p.category)+'</select>')+field('Sortierung','<select id="stockSort">'+opts(X.sorts,p.sort)+'</select>')+'</div><div class="actions">'+btn('stockfavorite',p.favorite?'♥ Favoriten':'♡ Favoriten','','ghost small','aria-pressed="'+p.favorite+'"')+btn('stockreset','Filter zurücksetzen','','ghost small')+btn('stockhistory','Verbrauchsarchiv','','ghost small')+'</div>'+
 (last?'<div class="actions">'+btn('stockundo','Letzte Entnahme rückgängig',last.id,'ghost small')+'</div>':'')+
 '<p class="tiny muted" style="margin:12px 0">'+rows.length+' Einträge · '+rows.reduce((a,x)=>a+x.qty,0)+' Portion(en)</p>'+
 (rows.map(x=>{const r=recipe(x.recipeId),days=X.daysLeft(x.until),q=X.quality(x),label=x.qty===0?'Aufgebraucht':days<0?Math.abs(days)+' Tage über Richtdatum':days===0?'Richtdatum heute':days+' Tage bis Richtdatum';return '<div class="card"><div class="row between"><div class="grow">'+(x.houseName?esc(x.houseName):btn('viewrecipe',esc(r?.name||'Rezept'),x.recipeId,'link'))+'<p class="tiny muted">'+esc(r?.cat||'')+' · '+n(r?.kcal,0)+' kcal · '+n(r?.protein)+' g Protein</p></div><strong class="stock-qty">'+x.qty+'×</strong></div><span class="pill stock-'+q+'">'+esc(label)+'</span><p class="tiny muted">Eingefroren '+fmtDate(x.date)+' · Richtdatum '+fmtDate(x.until)+'</p>'+(x.note?'<p class="tiny muted">'+esc(x.note)+'</p>':'')+'<div class="actions">'+btn('stocktake','− 1 Portion',x.id,'primary',x.qty<=0?'disabled':'')+btn('stockadd','+ Portion',x.id,'ghost',x.qty>=10000?'disabled':'') +btn('stockdispose','Entsorgen',x.id,'ghost',x.qty<=0?'disabled':'')+btn('stockedit','Bearbeiten',x.id,'ghost')+'</div></div>'}).join('')||'<div class="card empty">'+(s.stock.length?'Keine passenden Vorräte. Passe deine Filter an.':'Dein Gefrierschrank ist noch leer. Ergänze einen Vorrat über „Einfrieren“.')+'</div>');
}
function trackLegacy(w){
 const z=X.stats(s,statsPeriod),months=[...new Set([...s.archives.map(a=>a.ended?.slice(0,7)),...s.logs.map(l=>l.date?.slice(0,7)),...Object.values(s.runs).flatMap(r=>[r.started?.slice(0,7),r.actualDate?.slice(0,7),...Object.values(r.mealDates||{}).map(d=>d.slice(0,7)),...Object.values(r.cookDates||{}).map(d=>d.slice(0,7))]),...(s.stockHistory||[]).map(e=>e.date.slice(0,7))].filter(x=>/^\d{4}-\d{2}$/.test(x||'')))].sort().reverse();
 const monthOpts=[['all','Gesamter Zeitraum'],['month','Dieser Monat'],['year','Dieses Jahr'],...months.map(m=>[m,m.slice(5)+'.'+m.slice(0,4)])],max=Math.max(1,...z.monthly.map(m=>Math.max(m.actual,m.planned)));
 return '<div class="sectionhead"><h2>Statistik & Archiv</h2>'+btn('tab','← Start','home','ghost small')+'</div>'+field('Zeitraum','<select id="statsPeriod">'+opts(monthOpts,statsPeriod)+'</select>')+
 '<div class="card" style="margin-top:12px"><h3>Einkaufskosten</h3><div class="stats">'+stat(money(z.plan),'Geplant')+stat(z.actualCount?money(z.actual):'–','Tatsächlich')+stat(z.actualPortions?money(z.actual/z.actualPortions):'–','Ist / gepl. Portion')+'</div><p class="tiny muted">Vergleich nur bei '+z.paired+' Durchläufen mit Soll und Ist: '+(z.paired?money(z.pairedActual-z.pairedPlan):'–')+' Abweichung. Kosten werden pro Durchlauf dem Erfassungsmonat zugeordnet; nicht dokumentierte Istkosten bleiben offen.</p><h3>Monatsübersicht</h3>'+z.monthly.map(m=>'<div class="month-bars"><strong>'+esc(m.key)+'</strong><div class="tiny muted">Soll '+(m.planCount?money(m.planned):'–')+'</div>'+bar(m.planned,max)+'<div class="tiny muted">Ist '+(m.actualCount?money(m.actual):'–')+'</div><div class="bar actual-bar"><i style="width:'+Math.min(100,m.actual/max*100)+'%"></i></div></div>').join('')+'</div>'+
 '<div class="card"><h3>Nährwerte dokumentierter Mahlzeiten</h3><div class="stats">'+stat(z.kKnown?n(z.kcal,0):'–','kcal gesamt')+stat(z.pKnown?n(z.protein)+' g':'–','Protein gesamt')+stat(z.kKnown?n(z.kcal/z.kKnown,0):'–','Ø kcal')+stat(z.pKnown?n(z.protein/z.pKnown)+' g':'–','Ø Protein')+'</div><p class="tiny muted">Kalorien bekannt für '+z.kKnown+', Protein für '+z.pKnown+' von '+z.eaten+' dokumentierten Portionen. Keine vollständige Tagesbilanz.</p></div>'+
 '<div class="card"><h3>Mealprep-Aktivität</h3><div class="stats">'+stat(z.cooked,'Kochvorgänge')+stat(z.portions,'Kochportionen')+stat(z.eaten,'Mahlzeiten')+stat(z.consumed,'Vorrat entnommen')+stat(stockTotal(),'Aktueller Bestand')+stat(z.archived,'Archivierte Wochen')+'</div><p class="tiny muted">Vorratsentnahmen und gegessene Mahlzeiten werden getrennt gezählt. '+(z.estimated?'Ältere Ereignisse ohne genaues Datum sind dem Durchlaufstart bzw. Archivdatum zugeordnet.':'')+'</p></div>'+
 '<h2>Meistgekochte Rezepte</h2><div class="card">'+(z.freq.slice(0,12).map(o=>'<div class="row between"><strong class="grow">'+esc(o.name)+'</strong><span>'+o.count+'×</span></div>'+bar(o.count,z.freq[0].count)+'<p class="tiny muted">'+o.portions+' Portionen</p>').join('')||'<p class="muted">Noch keine Kochvorgänge erfasst.</p>')+'</div><h2>Kochhistorie</h2><div class="list">'+(z.history.map(h=>'<div class="item"><div class="grow"><strong>'+esc(h.name)+'</strong><div class="tiny muted">'+fmtDate(h.date)+(h.estimated?' (zugeordnet)':'')+'</div></div>'+pill(h.portions+' Port.')+'</div>').join('')||'<div class="empty">Keine Kochvorgänge im Zeitraum.</div>')+'</div><div class="actions">'+btn('stockhistory','Vorratsverlauf öffnen','','ghost')+'</div><h2>Wochenarchiv</h2>'+s.archives.filter(a=>statsPeriod==='all'||(statsPeriod==='month'?a.ended.slice(0,7)===M.today().slice(0,7):statsPeriod==='year'?a.ended.slice(0,4)===M.today().slice(0,4):a.ended.slice(0,7)===statsPeriod)).map(a=>'<div class="card"><div class="row between"><strong>'+esc(a.label)+'</strong>'+pill(fmtDate(a.ended))+'</div><p class="tiny muted">'+a.summary.eaten+'/'+a.summary.meals+' Mahlzeiten · '+money(a.summary.actual)+' Ist</p>'+btn('archivedetail','Details anzeigen',a.id,'small ghost')+'</div>').join('');
}
function planDayRow(w,i){
 const id=w.days[i],d={id,key:'day-'+i,day:M.DAYS[i],reserve:false};
 const grip='<button type="button" class="drag-handle ghost" data-drag-day="'+i+'" data-act="moveDayMenu" data-id="'+i+'" aria-label="'+M.DAYS[i]+' verschieben">⠿</button>';
 if(!id)return '<div class="item day-drop" data-drop-day="'+i+'"><div class="daybox">'+M.DAYS[i]+'</div><div class="grow muted">Kein Gericht</div>'+grip+'</div>';
 return dayRow(w,d).replace('class="item ', 'data-drop-day="'+i+'" class="day-drop item ').replace('</div>'+check('eat',d.key,!!weekRun(w).eaten[d.key],weekRun(w).eaten[d.key]?'Als offen markieren':'Mahlzeit gegessen'),'</div>'+grip+check('eat',d.key,!!weekRun(w).eaten[d.key],weekRun(w).eaten[d.key]?'Als offen markieren':'Mahlzeit gegessen'));
}
function moveDay(a,b,inDraft){
 if(inDraft&&draft?.kind==='week'){if(X.swapDays(draft.week,null,a,b)){draft.dirty=true;weekForm(draft.id)}return}
 const w=activeWeek();if(w&&X.swapDays(w,weekRun(w),a,b)){update();toast('Wochentage getauscht.')}
}
function moveDayMenu(i){
 const editing=modal?.kind==='weekForm';if(editing)return;const w=activeWeek();if(!w)return;show('Wochentag tauschen','<p class="muted">'+M.DAYS[i]+' mit welchem Tag tauschen?</p><div class="stack">'+M.DAYS.map((d,j)=>j===i?'':btn('swapDay',esc(d)+' · '+esc(recipe(w.days[j])?.name||'Frei'),i+':'+j,'ghost')).join('')+'</div>','dayMove');
}
function setupGestures(){
 const barEl=$('#weekbar');let swipe=null;
 barEl.addEventListener('touchstart',e=>{if(e.touches.length!==1||modal||e.target.closest('button')){swipe=null;return}const t=e.touches[0];swipe={x:t.clientX,y:t.clientY,axis:null}}, {passive:true});
 barEl.addEventListener('touchmove',e=>{if(!swipe||e.touches.length!==1)return;const t=e.touches[0],dx=t.clientX-swipe.x,dy=t.clientY-swipe.y;if(!swipe.axis&&Math.max(Math.abs(dx),Math.abs(dy))>12)swipe.axis=Math.abs(dx)>Math.abs(dy)*1.3?'x':'y';if(swipe.axis==='x'&&e.cancelable)e.preventDefault()}, {passive:false});
 barEl.addEventListener('touchend',e=>{if(!swipe)return;const t=e.changedTouches[0],dx=t.clientX-swipe.x,dy=t.clientY-swipe.y;swipe=null;if(Math.abs(dx)<55||Math.abs(dx)<Math.abs(dy)*1.4)return;if(e.cancelable)e.preventDefault();suppressClickUntil=Date.now()+350;const ws=M.weeks(s),i=ws.findIndex(w=>w.id===activeWeek()?.id),next=ws[i+(dx<0?1:-1)];if(next){setWeek(next.id);if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('#view').animate?.([{opacity:.55,transform:'translateX('+(dx<0?12:-12)+'px)'},{opacity:1,transform:'none'}],{duration:180})}}, {passive:false});
 barEl.addEventListener('touchcancel',()=>swipe=null);
 let drag=null;
 function clear(){document.querySelectorAll('.drag-target,.drag-source').forEach(el=>el.classList.remove('drag-target','drag-source'))}
 document.addEventListener('pointerdown',e=>{const h=e.target.closest('[data-drag-day]');if(!h||e.button!==0)return;drag={id:e.pointerId,from:Number(h.dataset.dragDay),draft:!!h.closest('#weekForm'),x:e.clientX,y:e.clientY,active:false,target:null,handle:h};h.setPointerCapture?.(e.pointerId)});
 document.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;if(!drag.active&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<9)return;drag.active=true;clear();drag.handle.closest('[data-drop-day]')?.classList.add('drag-source');const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-drop-day]');if(target&&!!target.closest('#weekForm')===drag.draft){drag.target=Number(target.dataset.dropDay);target.classList.add('drag-target')}else drag.target=null;if(e.cancelable)e.preventDefault()},{passive:false});
 document.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;clear();if(d.active){suppressClickUntil=Date.now()+400;if(d.target!==null)moveDay(d.from,d.target,d.draft)}});
 document.addEventListener('pointercancel',()=>{drag=null;clear()});
 document.addEventListener('click',e=>{if(Date.now()<suppressClickUntil&&(e.target.closest('#weekbar')||e.target.closest('[data-drag-day]'))){e.preventDefault();e.stopImmediatePropagation()}},true);
}

function portionControl(id,p,origin='recipe'){return `<div class="stepper">${btn('portionminus','−',id,'','aria-label="Portion reduzieren" '+(p<=1?'disabled':''))}<input type="number" min="1" max="100" step="1" inputmode="numeric" aria-label="Portionen" data-serving="${esc(id)}" value="${p}">${btn('portionplus','+',id,'','aria-label="Portion erhöhen" '+(p>=100?'disabled':''))}</div>`}
function refreshDetail(){if(modal?.kind==='recipe')viewRecipe(modal.id,true);else if(modal?.kind==='cook')cookMode(modal.id,cookStep,true)}
function setServings(id,p){if(!recipe(id))return;s.recipePortions[id]=M.clampPort(p);persist();render();refreshDetail()}
function viewRecipe(id,keep=false){let r=recipe(id);if(!r)return;const p=batchSize(id),w=activeWeek(),inWeek=w&&M.batchIds(w).includes(id),done=r.steps.filter((_,i)=>s.steps[stepKey(id,i)]).length;
 show('Rezept',`${photo(r,true)}<div class="row between">${catPill(r)}${btn('favorite',s.favorites[id]?'♥ Favorit':'♡ Merken',id,'small ghost')}</div><h1>${esc(r.name)}</h1>${MealRecipe46.url(r.sourceUrl)?`<p><a href="${esc(MealRecipe46.url(r.sourceUrl))}" target="_blank" rel="noopener noreferrer">Originalrezept öffnen</a></p>`:""}${window.houseApi?.user()?btn("suggestRecipe","Für Katalog vorschlagen",id,"ghost small"):""}<div class="tag-chips">${tagsMarkup(r)}${btn('tagadd','+ Tag',id,'ghost small')}</div><p class="tiny muted">${esc(r.meta||'')} · ${esc(weekLabels(id).join(', ')||'Eigenes Rezept')}</p>${r.prepMinutes!=null||r.cookMinutes!=null?'<div class="card recipe-time-detail"><div class="stats">'+stat(r.prepMinutes==null?'–':r.prepMinutes+' Min.','Vorbereitung')+stat(r.cookMinutes==null?'–':r.cookMinutes+' Min.','Garzeit')+stat(recipeTime(r)||'–','Gesamt')+'</div>'+(r.timeEstimated?'<p class="tiny muted">Geschätzte Zeiten für die Basisportionen.</p>':'')+'</div>':''}<div class="stats">${stat(n(r.kcal,0),'kcal / Portion')}${stat(r.protein==null?'–':n(r.protein)+' g','Protein / Portion')}${stat(money(M.recipeCost(r,1)),'Plan / Portion')}</div><p class="tiny muted">Kohlenhydrate: ${r.kh==null?'–':n(r.kh)+' g'} · Fett: ${r.fat==null?'–':n(r.fat)+' g'} · pro Portion</p>
 <div class="card" style="margin-top:12px"><div class="row between"><div><strong>Portionen</strong><small class="muted" style="display:block">Basis: ${r.portions} Portionen</small></div>${portionControl(id,p)}</div><p class="tiny muted">Geschätzte Gesamtkosten: ${money(M.recipeCost(r,p))}. Zutaten werden auf die gewählte Menge hochgerechnet.</p><div class="actions">${btn('cookmode','Kochmodus starten',id,'primary')}${btn('diaryFromRecipe','Portion gegessen',id,'ghost')}${btn('shoprecipe','Einkaufsliste',id)}</div><div class="actions">${btn('customfromrecipe','Zur eigenen Liste',id,'ghost')}${btn('stockfromrecipe','Einfrieren',id,'ghost')}${btn('copyingredients','Zutaten kopieren',id,'ghost')}</div></div>
 ${inWeek&&p===M.batchCount(w,id)?btn('cookbatchdetail',weekRun(w).cooked[id]?'✓ In dieser Woche gekocht':'Als gekocht in '+esc(w.label)+' markieren',id,'ghost'):btn('logcook','Kochvorgang erfassen',id,'ghost')}
 ${r.autoNutrition?'<p class="tiny muted">Nährwerte aus den Zutaten berechnet · Richtwerte</p>':''}${FoodCatalog.breakdown(r,p)}<h2>Zutaten für ${p} Portionen</h2><div class="list">${M.scaled(r,p).map(o=>`<div class="item"><div class="grow">${esc(o.name)}</div><strong>${n(o.qty,2)} ${esc(o.unit)}</strong></div>`).join('')||'<div class="empty">Keine Zutaten hinterlegt.</div>'}</div>${r.extra?`<p class="note">Gewürze & Basis: ${esc(r.extra)}</p>`:''}
 <div class="sectionhead"><h2>Zubereitung</h2>${pill(done+'/'+r.steps.length)}</div>${bar(done,r.steps.length)}${p!==r.portions?'<p class="note">Die Anleitung stammt vom Basisrezept. Verwende die neu berechneten Zutatenmengen und passe Gefäßgröße/Garzeit bei Bedarf an.</p>':''}<div class="list">${r.steps.map((text,i)=>`<div class="item" style="align-items:flex-start">${check('stepcheck',stepKey(id,i),s.steps[stepKey(id,i)],'Kochschritt '+(i+1)+' erledigt')}<div class="grow"><div class="eyebrow">Schritt ${i+1}</div><p>${esc(text)}</p></div></div>`).join('')||'<div class="empty">Keine Kochschritte hinterlegt.</div>'}</div>${btn('resetsteps','Kochschritte zurücksetzen',id,'ghost small')}
 <h2>Aufbewahrung</h2><div class="card"><p class="muted tiny">${esc(r.storage||'Keine spezifischen Hinweise hinterlegt.')}</p>${r.allergens?`<p class="tiny muted">${esc(r.allergens)}</p>`:''}</div>
 <h2>Bewertung & Notizen</h2><div class="card"><div class="seg" aria-label="Bewertung">${[0,1,2,3,4,5].map(i=>btn('rate',i===0?'–':i+' ★',id+':'+i,r.rating===i?'active':'','aria-label="'+(i===0?'Keine Bewertung':i+' Sterne')+'"')).join('')}</div>${field('Persönliche Notiz',`<textarea id="recipeNote" data-noterecipe="${esc(id)}" placeholder="Was möchtest du beim nächsten Mal anders machen?">${esc(r.note||'')}</textarea>`)}<p class="tiny muted">Wird beim Verlassen des Feldes gespeichert.</p><div class="actions">${btn('editrecipe',FoodCatalog.linked(r)?'Eigene Variante erstellen':'Rezept bearbeiten',id,'primary')}${btn('duplicaterecipe','Duplizieren',id,'ghost')}${btn('recipeexportsingle','JSON exportieren',id,'ghost')}${btn('recipeShare46','Teilen',id,'ghost')}${btn('recipeHistory46','Rezeptverlauf',id,'ghost')}</div></div><p class="tiny muted">Nährwerte und Preise sind Schätzungen pro Portion bzw. für die angezeigte Menge. Nicht alle Originalrezepte enthalten alle Nährwerte.</p>`,'recipe',id,keep)
}
let cookStep=0;
function cookMode(id,index=0,keep=false){let r=recipe(id);if(!r)return;cookStep=Math.max(0,Math.min(r.steps.length-1,index));let text=r.steps[cookStep],key=stepKey(id,cookStep),done=r.steps.filter((_,i)=>s.steps[stepKey(id,i)]).length;let timer=s.preferences.timer;
 show('Kochmodus',`<div class="row between"><div class="eyebrow">${esc(r.name)}</div>${pill(batchSize(id)+' Portionen')}</div><h1>Schritt ${r.steps.length?cookStep+1:0} von ${r.steps.length}</h1>${bar(done,r.steps.length)}${UI50.cooking(r,cookStep)}<div class="card cookstep">${esc(text||'Noch keine Zubereitung hinterlegt.')}</div>${batchSize(id)!==r.portions?'<p class="note">Mengen und ggf. Garzeit an die gewählte Portionszahl anpassen.</p>':''}<div class="actions">${btn('cookprev','← Zurück',id,'ghost',cookStep<=0?'disabled':'')}${btn('cooknext',cookStep===r.steps.length-1?'Fertig ✓':'Erledigt & weiter →',id,'primary',!r.steps.length?'disabled':'')}</div><div class="card" style="margin-top:15px"><h3>Küchentimer</h3>${UI50.timer()}<div class="timer" id="timerDisplay">00:00</div>${field('Minuten',inpt('minutes',timer?.minutes||5,'number','min="1" max="240" step="1" id="timerMinutes" inputmode="numeric"'))}<div class="actions">${btn('timerstart','Timer starten','','primary')}${btn('timerstop','Stoppen','','ghost')}</div><p class="tiny muted">Der Timer wird anhand der Endzeit berechnet; ein Signal bei geschlossener App ist nicht garantiert.</p></div><div class="actions">${btn('viewrecipe','Zutaten & Rezept',id,'ghost')}${btn('finishcook','Kochvorgang erfassen',id,'ghost')}</div>`,'cook',id,keep);tickTimer()
}
function tickTimer(){let timer=s.preferences.timer,display=$('#timerDisplay');if(!timer){if(display)display.textContent='00:00';return}let sec=Math.max(0,Math.ceil((timer.end-Date.now())/1000));if(display)display.textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');if(sec===0){delete s.preferences.timer;persist();toast('Küchentimer abgelaufen!')}}
function finishCook(id){let w=activeWeek();if(w&&M.batchIds(w).includes(id)&&batchSize(id)===M.batchCount(w,id)){let r=weekRun(w);r.cooked[id]=true;(r.cookDates??={})[id]??=M.today();MealAnalytics.capture(r,'cook',id,recipe(id),M.batchCount(w,id));r.analyticsQuote??=MealAnalytics.planQuote(s,w,FoodCatalog.market,groupName);update();toast('In '+w.label+' als gekocht markiert.')}else{if(!confirm(batchSize(id)+' Portionen als separaten Kochvorgang erfassen?'))return;logCook(id)}viewRecipe(id)}
function logCook(id){let r=recipe(id);if(!r)return;s.logs??=[];s.logs.unshift({id:M.uid('log'),recipeId:id,name:r.name,portions:batchSize(id),date:M.today(),analytics:MealAnalytics.snap(r)});update();toast('Kochvorgang erfasst.')}
function weekForm(id=''){let current=s.weeks.find(w=>w.id===id);if(!draft||draft.kind!=='week'||draft.id!==id){draft={kind:'week',id,dirty:false,week:current?M.clone(current):{id:M.uid('week'),label:M.labelFor(s),days:Array(7).fill(null),batches:{},note:''}}}let w=draft.week,ids=M.batchIds(w);
 show(current?'Woche bearbeiten':'Neue Woche',`<form id="weekForm" class="stack">${field('Wochenname',inpt('label',w.label,'text','required maxlength="60"'))}<p class="tiny muted">Wähle die Mahlzeiten von Montag bis Sonntag. Nicht belegte Tage bleiben frei; eine komplett leere Woche wird nicht angezeigt.</p><div class="card">${M.DAYS.map((day,i)=>`<div class="row day-drop" data-drop-day="${i}" style="margin:8px 0"><button type="button" class="drag-handle ghost" data-drag-day="${i}" aria-label="${day} verschieben">⠿</button><div class="daybox">${day}</div><select aria-label="${day} Gericht" data-weekday="${i}"><option value="">Kein Gericht</option>${opts(s.recipes.map(r=>[r.id,r.name]),w.days[i]||'')}</select></div>`).join('')}</div>
 <h3>Kochmengen & Reserven</h3><div class="card">${ids.map(rid=>{let count=M.plannedCount(w,rid),p=M.batchCount(w,rid);return `<div class="row" style="margin:10px 0"><div class="grow"><strong>${esc(recipe(rid)?.name)}</strong><small class="muted" style="display:block">${count} geplante Mahlzeiten · ${p-count} Reserve</small></div><input style="width:76px" type="number" min="${count}" max="100" step="1" value="${p}" aria-label="Kochportionen ${esc(recipe(rid)?.name)}" data-weekbatch="${rid}"></div>`}).join('')||'<p class="muted">Wähle zuerst ein Gericht aus.</p>'}<p class="tiny muted">Die Kochmenge darf größer als die Anzahl eingeplanter Mahlzeiten sein. Überschuss erscheint als Reserve und wird in die Einkaufsliste übernommen.</p></div>${field('Notiz zur Woche',`<textarea name="note" maxlength="20000">${esc(w.note)}</textarea>`)}<div class="actions"><button type="submit" class="primary">Woche speichern</button>${btn('close','Abbrechen','','ghost','type="button"')}</div>${current?btn('weekdelete','Woche endgültig löschen',current.id,'danger','type="button"'):''}</form>`,'weekForm',id,true)
}
function updateWeekDraft(e){if(!draft||draft.kind!=='week')return;let el=e.target,w=draft.week;draft.dirty=true;if(el.name==='label')w.label=el.value;else if(el.name==='note')w.note=el.value;else if(el.dataset.weekday!==undefined){if(w.frozen)w.frozen[Number(el.dataset.weekday)]=false;w.days[Number(el.dataset.weekday)]=el.value||null;for(let id of M.batchIds(w))w.batches[id]=Math.max(M.plannedCount(w,id),w.batches[id]||0);weekForm(draft.id)}else if(el.dataset.weekbatch){let id=el.dataset.weekbatch;w.batches[id]=Math.max(M.plannedCount(w,id),M.clampPort(el.value));weekForm(draft.id)}}
function saveWeek(){let w=draft.week,original=s.weeks.find(x=>x.id===w.id);w.label=M.str(w.label,60);w.note=M.str(w.note,20000);if(!w.label){toast('Bitte einen Wochennamen eingeben.');return}if(s.weeks.some(x=>x.id!==w.id&&x.label.toLocaleLowerCase()===w.label.toLocaleLowerCase())){toast('Dieser Wochenname ist bereits vergeben.');return}if(!w.days.some(Boolean)&&!original){toast('Plane mindestens ein Gericht ein.');return}w.batches=Object.fromEntries(M.batchIds(w).map(id=>[id,M.batchCount(w,id)]));let structural=original&&(JSON.stringify(original.days)!==JSON.stringify(w.days)||JSON.stringify(original.batches)!==JSON.stringify(w.batches));if(structural&&M.hasProgress(s,original)){if(!confirm('Diese Woche hat bereits Fortschritt. Den bisherigen Durchlauf archivieren und mit dem neuen Plan starten?'))return;M.restart(s,original,true)}else if(structural)M.restart(s,original,false);if(original)s.weeks[s.weeks.findIndex(x=>x.id===w.id)]=M.clone(w);else{s.weeks.push(M.clone(w));s.runs[w.id]=M.run(s,w)}s.activeWeek=w.days.some(Boolean)?w.id:M.weeks(s)[0]?.id||'';draft.dirty=false;close(false);tab='plan';update();toast('Woche gespeichert.')}
function recipeForm(id='',duplicate=false){let original=recipe(id);if(!draft||draft.kind!=='recipe'||draft.source!==id||draft.duplicate!==duplicate){let r=original?M.clone(original):{id:M.uid('recipe'),name:'',cat:'Vegetarisch',portions:4,ingredients:[{name:'',qty:0,unit:'g',cost:null}],steps:[],kcal:null,protein:null,kh:null,fat:null,cost:null,meta:'',extra:'',storage:'',allergens:'',note:'',rating:0,photo:'',original:false};if(duplicate){delete r.catalog531;r.id=M.uid('recipe');r.name+=' (Kopie)';r.original=false;r.rating=0;r.note=''}draft={kind:'recipe',id:r.id,source:id,duplicate,dirty:false,recipe:r}}
 const r=draft.recipe,editing=original&&!duplicate;let ing=r.ingredients.map((x,i)=>`<div class="ingrow" data-ingrow="${i}"><input aria-label="Zutat ${i+1}" data-ing="name" list="knownIngredients" value="${esc(x.name)}" placeholder="Zutat" maxlength="200"><input aria-label="Menge ${i+1}" data-ing="qty" type="number" min="0" max="10000000" step="any" value="${x.qty||''}" placeholder="Menge"><input aria-label="Einheit ${i+1}" data-ing="unit" value="${esc(x.unit)}" placeholder="g / Stk" maxlength="40">${btn('removeing','✕',i,'ghost','type="button" aria-label="Zutat entfernen"')}</div>${MealNutrition.panel(x,i)}`).join('');
 show(draft.global?'Globales Rezept':editing?'Rezept bearbeiten':duplicate?'Rezept duplizieren':'Neues Rezept',`<form id="recipeForm" class="stack">${field('Rezeptname',inpt('name',r.name,'text','required maxlength="200"'))}<div class="form-grid">${field('Kategorie',`<select name="cat">${opts([...new Set(['Vegetarisch','Vegan','Fleisch','Mit Hähnchen','Fisch','Sonstiges',r.cat])].map(x=>[x,x]),r.cat)}</select>`)}${field('Basisportionen',inpt('portions',r.portions,'number','required min="1" max="100" step="1"'))}</div>${field('Tags (mit Komma trennen)',inpt('tags',(r.tags||[]).join(', '),'text','maxlength="2500" placeholder="High Protein, Ofengericht"'))}${timeFields(r)}${field('Zusatzinfo (z. B. Ofentemperatur)',inpt('meta',r.meta,'text','maxlength="1000" placeholder="z. B. 190 °C Umluft"'))}<div class="card"><h3>Nährwerte pro Portion</h3><label class="autoNut"><input type="checkbox" name="autoNutrition" ${r.autoNutrition?'checked':''}>Aus Zutaten berechnen</label><p class="nutHint" id="calcHint" role="status"></p><div class="form-grid">${[['kcal','Kalorien (kcal)'],['protein','Protein (g)'],['kh','Kohlenhydrate (g)'],['fat','Fett (g)']].map(([k,l])=>field(l,inpt(k,r[k]??'','number','min="0" max="1000000" step="any"'))).join('')}</div>${draft.global?'':`<label><input style="width:auto" type="checkbox" name="fixedCost" ${r.fixedCost?'checked':''}> Planpreis festhalten</label><p class="tiny muted">Bei vollständigen Preisen ersetzt die Berechnung den Planpreis, sofern er nicht festgelegt ist.</p>`}${field('Gesamtkosten für Basisportionen (€)',inpt('cost',r.cost??'','number','min="0" max="1000000" step="any"'))}<p class="tiny muted">Die Automatik verwendet Schätzwerte. Tippe unter einer Zutat auf die Werte, um eigene Packungsangaben einzutragen. Stückgrößen variieren. Freitext und Kosten werden nicht berechnet.</p></div><h3>Zutaten für Basisportionen</h3><datalist id="knownIngredients"></datalist><div class="card"><div class="tiny muted">Zutat · Menge · Einheit</div>${ing}${btn('adding','+ Zutat hinzufügen','','ghost','type="button"')}</div>${field('Gewürze / Zutaten nach Bedarf',`<textarea name="extra" maxlength="20000">${esc(r.extra)}</textarea>`)}${field('Kochschritte – pro Zeile ein Schritt',`<textarea name="steps" rows="6" maxlength="40000">${esc(r.steps.join('\n'))}</textarea>`)}${field('Aufbewahrung',`<textarea name="storage" maxlength="20000">${esc(r.storage)}</textarea>`)}${field('Allergene / Hinweise',`<textarea name="allergens" maxlength="20000">${esc(r.allergens)}</textarea>`)}${field('Persönliche Notiz',`<textarea name="note" maxlength="20000">${esc(r.note)}</textarea>`)}
 <div class="card"><h3>Rezeptbild</h3>${photo(r)}${field('Eigenes Foto auswählen','<input type="file" id="recipePhoto" accept="image/*">')}<p class="tiny muted">Das Bild wird verkleinert und lokal gespeichert. Ohne Foto erscheint eine Illustration.</p>${r.photo?btn('removephoto','Foto entfernen','','ghost','type="button"'):''}</div>
 <div class="actions"><button type="submit" class="primary">${draft.global?'Global veröffentlichen':'Rezept speichern'}</button>${btn('close','Abbrechen','','ghost','type="button"')}</div></form>`,'recipeForm',r.id,true);MealNutrition.bind($('#recipeForm'));UI50.editor()
}
function syncRecipeDraft(){if(draft?.kind!=='recipe')return;let f=$('#recipeForm');if(!f)return;let r=draft.recipe,fd=new FormData(f);for(let k of ['name','cat','meta','extra','storage','allergens','note'])r[k]=String(fd.get(k)||'');r.tags=X.tags(fd.get('tags'));for(const k of ['prepMinutes','cookMinutes']){const v=fd.get(k);r[k]=v===null||v===''?null:Number(v)}r.fixedCost=fd.has('fixedCost');r.autoNutrition=fd.has('autoNutrition');r.timeEstimated=fd.has('timeEstimated');r.portions=M.clampPort(fd.get('portions'));for(let k of ['kcal','protein','kh','fat','cost']){let val=fd.get(k);r[k]=val===''?null:Number(val)}r.steps=String(fd.get('steps')||'').split('\n').map(x=>x.trim()).filter(Boolean);let rows=[...f.querySelectorAll('[data-ingrow]')];r.ingredients=rows.map((row,i)=>{let name=row.querySelector('[data-ing="name"]').value,unit=row.querySelector('[data-ing="unit"]').value,qty=Number(row.querySelector('[data-ing="qty"]').value)||0,old=r.ingredients[i];const nutrients=MealNutrition.read(row);return {name,unit,qty,...(nutrients&&(r.autoNutrition||MealNutrition.valid(nutrients))?{nutrients}:{}),cost:old?.name===name&&old?.unit===unit&&old?.qty===qty?old.cost??null:null}});draft.dirty=true}
async function loadPhoto(file){if(!file)return;const d=draft;try{syncRecipeDraft();let url=URL.createObjectURL(file),img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=url});URL.revokeObjectURL(url);let scale=Math.min(1,800/Math.max(img.width,img.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);let photo=canvas.toDataURL('image/jpeg',.76);if(draft!==d)return;d.recipe.photo=photo;d.dirty=true;recipeForm(d.source,d.duplicate);toast('Foto eingefügt.')}catch{toast('Das Foto konnte nicht geladen werden.')}}
function saveRecipe(){
 const f=$('#recipeForm');
 if(!MealNutrition.refresh(f)){const bad=f.querySelector('.nutrow.missing');if(bad)bad.open=true;(bad||f.querySelector('#calcHint')).scrollIntoView({block:'center'});toast('Bitte fehlende Angaben ergänzen.');return}
 syncRecipeDraft();let r=draft.recipe;r.name=M.str(r.name,200);if(!r.name){toast('Bitte einen Rezeptnamen eingeben.');return}r.ingredients=r.ingredients.filter(x=>x.name.trim()).map(x=>({...x,name:M.str(x.name,200),unit:M.str(x.unit,40)}));if(r.ingredients.some(x=>x.nutrients&&!MealNutrition.valid(x.nutrients))){toast('Bitte alle vier eigenen Nährwerte ergänzen oder die Eingaben löschen.');return}
 if(!r.ingredients.length){toast('Bitte mindestens eine Zutat hinzufügen.');return}if(r.ingredients.some(x=>!M.number(x.qty,0,10000000)||x.qty<=0||!x.unit)){toast('Bitte für jede Zutat eine positive Menge und Einheit angeben.');return}if(!r.steps.length){toast('Bitte mindestens einen Kochschritt hinzufügen.');return}if(draft.global){FoodCatalog.publish(r);return}r=FoodCatalog.priced(r);let snapshot=M.clone(s),i=s.recipes.findIndex(x=>x.id===r.id);if(i>=0)s.recipes[i]=MealRecipe46.remember(s.recipes[i],M.clone(r));else s.recipes.push(M.clone(r));try{M.validate(s)}catch(e){s=snapshot;toast(e.message);return}let id=r.id;draft.dirty=false;close(false);tab='recipes';recipeOrigin='all';query='';recipeFilter='all';s.preferences.recipeScope='all';update();viewRecipe(id);toast('Rezept gespeichert.')}
function stockForm(id='',recipeId=''){let old=s.stock.find(x=>x.id===id),rid=old?old.recipeId:recipeId||s.recipes[0]?.id||'',date=old?.date||M.today(),until=old?.until||M.addMonths(date,3);show(old?'Vorrat bearbeiten':'Portionen einfrieren',`<form id="stockForm" class="stack" data-id="${esc(id)}">${field('Rezept',`<select name="recipeId" ${old?.houseName?'':'required'}>${old?.houseName?'<option value="">'+esc(old.houseName)+'</option>':''}${opts(s.recipes.map(r=>[r.id,r.name]),rid)}</select>`)}${field('Verfügbare Portionen',inpt('qty',old?.qty??(recipeId?batchSize(recipeId):1),'number','min="0" max="10000" step="1" required'))}<div class="form-grid">${field('Einfrierdatum',inpt('date',date,'date','required'))}${field('Qualitätsrichtdatum',inpt('until',until,'date','required'))}</div><p class="note">Voreinstellung: 3 Monate als Qualitätsrichtwert. Passe ihn an die konkrete Speise und Lagerbedingungen an. Kein Verfallsdatum.</p>${field('Notiz',`<textarea name="note" maxlength="1000">${esc(old?.note||'')}</textarea>`)}<div class="actions"><button type="submit" class="primary">Bestand speichern</button>${btn('close','Abbrechen','','ghost','type="button"')}</div>${old?btn('stockdelete','Vorratseintrag löschen',old.id,'danger','type="button"'):''}</form>`,'stockForm',id)}
function saveStock(form){let f=new FormData(form),id=form.dataset.id||M.uid('stock'),val={id,recipeId:String(f.get('recipeId')),qty:Number(f.get('qty')),date:String(f.get('date')),until:String(f.get('until')),note:M.str(f.get('note'),1000)};if(!val.recipeId)val.houseName=s.stock.find(x=>x.id===id)?.houseName;if((!recipe(val.recipeId)&&!val.houseName)||!Number.isInteger(val.qty)||!M.number(val.qty,0,10000)||!val.date||!val.until||val.until<val.date){toast('Bitte gültige Portionen und Daten eingeben.');return}let i=s.stock.findIndex(x=>x.id===id);if(i>=0){X.lockStock(s,id);val.analytics=s.stock[i].recipeId===val.recipeId?s.stock[i].analytics:MealAnalytics.snap(recipe(val.recipeId));s.stock[i]=val}else{val.analytics=MealAnalytics.snap(recipe(val.recipeId));s.stock.push(val);if(val.qty>0)(s.stockHistory??=[]).unshift({id:M.uid('stockevent'),stockId:id,name:recipe(val.recipeId).name,date:val.date,before:0,after:val.qty,kind:'add',analytics:val.analytics,undone:false,locked:true})}close(false);tab='stock';update();toast('Vorrat gespeichert.')}
function settings(){
 let hasBeta=false;
 try{hasBeta=!!localStorage.getItem('mp-test-v3-20261217')}catch{}
 show('Einstellungen',`${UI50.settings()}<div class="card"><h3>Mealprep 5.3.3</h3><details><summary>Was ist neu?</summary><p><b>5.3.3</b> · Haushalt automatisch abgleichen.</p><p><b>5.3.2</b> · Private Vorräte gesammelt in den Haushalt kopieren.</p><p><b>5.3.1</b> · Globale Rezepte direkt im Rezeptbuch filtern, einplanen und als persönliche Variante bearbeiten.</p><p><b>5.3</b> · Barcode-Foto, Favoriten, Vorlagen, Kopieren und Wochenbudget im Tagebuch.</p><p><b>5.2</b> · Wochenplan mit Budget, Zeitlimit und Tiefkühlportionen generieren.</p><p><b>5.1</b> · Dezimalportionen im Haushalt, Einkaufshaken rückgängig machen, Ladeanzeigen und Update-Hinweise.</p><p><b>5.0</b> · Neues Dashboard, Tagesleiste, Farbschemata, Schrittfolge und Kochmodus.</p><p><b>4.9</b> · Verbesserter Offline-Start und Schutz vor Doppelbuchungen.</p></details>${window.houseApi?.user()?'<p class="tiny" style="overflow-wrap:anywhere">Konto-ID '+esc(window.houseApi.user())+'</p>':''}${FoodCatalog.admin()?btn('adminOpen','Administration','','primary'):''}<p class="muted">Nutze die App lokal oder verbinde deine Geräte über dein Google-Konto.</p>${btn('cloud','Konto & Cloud','','primary')}${btn('house','Meine Haushalte','','ghost')}</div><div class="card"><h3>Datensicherung</h3><p class="muted">Deine Rezepte, Wochen, Haken, Bestände, Fotos und Archivdaten werden lokal im verwendeten Browser gespeichert. Die Cloud ist optional. Der Versionsverlauf bleibt auf diesem Gerät. Sichere wichtige Daten zusätzlich als Datei.</p>${btn('versions','Versionsverlauf öffnen','','primary')}${hasBeta?btn('betaImport','Lokalen Beta-Stand übernehmen','','ghost'):''}<div class="actions">${btn('export','Backup exportieren','','primary')}${btn('import','Backup importieren','','ghost')}</div></div><div class="card"><h3>Als App installieren</h3><p class="muted">Auf dem iPhone in Safari öffnen → Teilen → Zum Home-Bildschirm. Auf anderen kompatiblen Browsern kann die App installiert werden. Nach erfolgreicher Zwischenspeicherung läuft sie auch offline.</p>${installPrompt?btn('install','App installieren','','primary'):''}<p class="tiny muted">Eine Offline-Installation benötigt die vollständige PWA über HTTPS (oder localhost). Die einzelne Vorschau-Datei dient nur der lokalen Vorschau.</p></div><div class="card"><h3>Verwaltung</h3><div class="actions">${btn('newweek','Neue Woche','','ghost')}${btn('newrecipe','Neues Rezept','','ghost')}${btn('track','Statistik & Archiv','','ghost')}${s.weeks.length?btn('weekdelete','Alle Wochen löschen','all','danger'):''}</div></div><div class="card"><h3>Über die App</h3><p class="tiny muted">Version 4.5 · 38 Ausgangsrezepte und 16 flexible Wochen. Eigene Pläne verändern nicht die Originaldateien. Nährwerte und Preise sind Schätzwerte; die App dokumentiert Mealprep, nicht deine vollständige Ernährung.</p></div>${btn('resetall','Alle App-Daten auf Ausgangszustand zurücksetzen','','danger')}`,'settings')}

let recipeImportPending=[];
function recipeJsonDownload(payload,name){
 const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'})),a=document.createElement('a');
 a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function exportRecipeList(rs){
 if(!rs.length){toast('Bitte mindestens ein Rezept auswählen.');return}
 try{recipeJsonDownload(MealRecipeTransfer.pack(rs),'Mealprep-Rezepte-'+M.today()+'.json');toast(rs.length+' Rezept(e) exportiert.')}catch(e){toast('Export nicht möglich: '+e.message)}
}
function recipeTransferMenu(){
 const rs=[...s.recipes].sort((a,b)=>a.name.localeCompare(b.name,'de'));
 show('Rezepte importieren / exportieren', '<div class="card"><h3>Webrezept importieren</h3>'+btn('recipeWeb46','URL oder Rezeptdaten importieren','','primary')+'</div><div class="card"><h3>JSON importieren</h3><p class="muted">Ein oder mehrere Rezepte aus einer Datei hinzufügen. Wochen, Vorräte und Tracking werden nicht importiert.</p>'+field('Rezeptdatei auswählen','<input id="recipeImportFile" type="file" accept=".json,application/json">')+'<div class="actions">'+btn('recipetemplate','JSON-Vorlage herunterladen','','ghost')+'</div><p class="tiny muted">Format: mealprep-recipes · Version 1. Nährwerte pro Portion, Zutatenmengen und Kosten für das gesamte Basisrezept. Fehlende Nährwerte: null.</p></div><div class="card"><h3>Rezepte exportieren</h3><p class="muted">Alle oder einzelne Rezepte auswählen. Notizen, Bewertungen und eigene Fotos sind in der Datei enthalten.</p><div class="actions">'+btn('recipeexportall','Alle '+rs.length+' exportieren','','primary')+'</div><div class="actions">'+btn('recipeexportselect','Alle auswählen','all','ghost')+btn('recipeexportselect','Auswahl leeren','none','ghost')+'</div><div class="list" style="margin-top:12px">'+rs.map(r=>'<label class="item"><input type="checkbox" data-recipe-export value="'+esc(r.id)+'"><span class="grow">'+esc(r.name)+'</span></label>').join('')+'</div>'+btn('recipeexportselected','Auswahl exportieren','','primary')+'</div>','recipeTransfer');
}
async function readRecipeImport(file){
 if(!file)return;
 try{if(file.size>20*1024*1024)throw Error('Datei ist größer als 20 MB. Bitte in kleinere Dateien aufteilen.');
 const parsed=MealRecipeTransfer.parse(JSON.parse(await file.text())).map(MealRecipe46.matchIngredients);
 if(modal?.kind!=='recipeTransfer')return;
 recipeImportPending=parsed;
 const duplicates=parsed.filter(r=>MealRecipeTransfer.matches(s.recipes,r).any).length;
 show('Import prüfen','<div class="card"><h3>'+parsed.length+' Rezept(e) erkannt</h3><p class="muted">'+duplicates+' mögliche Duplikate (gleiche ID oder gleicher Name).</p>'+field('Bei Duplikaten','<select id="recipeImportPolicy"><option value="skip">Überspringen (empfohlen)</option><option value="copy">Als Kopie hinzufügen</option><option value="replace">Vorhandenes Rezept ersetzen</option></select>')+'<p class="note">Ersetzen ändert auch Rezepte in bestehenden Plänen und Vorräten. Mehrdeutige Treffer werden übersprungen. Andere App-Daten bleiben unverändert.</p></div><div class="list">'+parsed.map(r=>'<div class="item"><div class="grow"><strong>'+esc(r.name)+'</strong><div class="tiny muted">'+r.portions+' Portionen · '+r.ingredients.length+' Zutaten</div></div>'+ (MealRecipeTransfer.matches(s.recipes,r).any?pill('Duplikat','amber'):pill('Neu','accent'))+'</div>').join('')+'</div><div class="actions">'+btn('recipeimportconfirm','Rezepte importieren','','primary')+btn('recipetransfer','Abbrechen','','ghost')+'</div>','recipeImportPreview');
 }catch(e){toast('Import nicht möglich: '+e.message)}
}
function confirmRecipeImport(){
 try{const policy=$('#recipeImportPolicy')?.value||'skip';if(policy==='replace'&&!confirm('Vorhandene Rezepte wirklich ersetzen?'))return;
 const result=MealRecipeTransfer.merge(s,recipeImportPending,policy);
 M.save(result.next);s=result.next;storageOK=true;recipeImportPending=[];close(false);tab='recipes';recipeOrigin='all';query='';recipeFilter='all';s.preferences.recipeScope='all';update();toast(result.added+' neu · '+result.replaced+' ersetzt · '+result.skipped+' übersprungen');
 }catch(e){toast('Import nicht gespeichert: '+e.message)}
}

function downloadBackup(){let a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify({version:2,state:s},null,2)],{type:'application/json'}));a.href=url;a.download='Mealprep-Backup-'+M.today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
async function importFile(file){if(!file)return;try{await MealVersions.replace(JSON.parse(await file.text()),'Backup')}catch(e){toast('Import fehlgeschlagen. '+e.message)}}
async function copy(txt){if(!txt){toast('Keine offenen Zutaten.');return}try{await navigator.clipboard.writeText(txt);toast('Kopiert!')}catch{let t=document.createElement('textarea');t.value=txt;t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();try{if(!document.execCommand('copy'))throw Error();toast('Kopiert!')}catch{prompt('Liste zum Kopieren:',txt)}t.remove()}}
function openShopText(){let c=M.checklist(s,M.scope(s,shopMode,shopId));return FoodCatalog.market(M.shoppingItems(s,shopMode,shopId),c).filter(x=>!c.checked[M.itemKey(x)]&&!c.pantry[x.key]&&x.need!==0).map(FoodCatalog.shoppingLine).join('\n')}
function bringShop(){
 const items=M.shoppingItems(s,shopMode,shopId),c=currentShop(),excluded=items.filter(x=>c.checked[M.itemKey(x)]||c.pantry[x.key]),selection=MealBring.exportFor(s,shopMode,shopId);
 if(!items.length||items.length===excluded.length){toast('Keine offenen Zutaten.');return}
 const root=new URL('./',location.href);
 const link=(entry,label)=>`<a class="bring-link" href="${esc(MealBring.link(entry,root))}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;
 let html='<div class="card"><h3>In Bring! übernehmen</h3><p>Bring! öffnet die Zutatenliste. Wähle dort deine Einkaufsliste und bestätige den Import.</p>';
 const exact=openShopText();
 if(!exact)return toast('Keine offenen Zutaten.');
 html+='<div class="card"><strong>Offene Packungen</strong><p style="white-space:pre-line">'+esc(exact)+'</p>'+btn('copyshop','Packungsliste kopieren','','primary')+'</div>';
 if(excluded.length||Object.values(c.amounts||{}).some(Boolean)||FoodCatalog.market(items,c).some(o=>o.have||c.checked[M.itemKey(o)])){html+='<p>Für deine gefilterte Liste bitte die Packungen kopieren. Der öffentliche Link würde erledigte Zutaten wieder hinzufügen.</p>'}
 else if(selection){html+='<p>Der Direktimport verwendet die Rezeptmengen. Für gerundete Packungen nutze die Kopie.</p>';html+=link(selection,'Bring! öffnen – '+selection.name);if(excluded.length)html+='<p class="note warning">Bitte diese bereits vorhandenen oder erledigten Zutaten in Bring! abwählen. Die Import-Schnittstelle übernimmt die vollständige Ausgangsliste:</p><ul>'+excluded.map(x=>'<li>'+esc(x.name)+'</li>').join('')+'</ul>'}
 else {
  html+='<p class="note">Diese Liste wurde individuell zusammengestellt oder verändert. Bring! kann nur öffentlich erreichbare Rezeptdaten einlesen. Deine lokalen Änderungen werden nicht veröffentlicht.</p>';
  const w=activeWeek(),chosen=shopMode==='week'&&w?M.batchIds(w).map(id=>[id,M.batchCount(w,id)]):shopMode==='custom'?Object.entries(s.custom.recipes):[];
  const available=chosen.map(([id,p])=>MealBring.recipeExport(s,id,p)).filter(Boolean);
  if(available.length)html+='<p class="tiny muted">Unveränderte Einzelrezepte kannst du separat importieren. Prüfe dabei die Mengen und wähle vorhandene Zutaten in Bring! ab.</p>'+available.map(entry=>link(entry,entry.name+' · '+entry.requested+' Port.')).join('');
  html+='<p class="tiny muted">Die exakte offene Liste inklusive eigener Artikel kannst du kopieren und anderweitig weiterverwenden. Ein automatischer Import dieser Textliste ist nicht garantiert.</p>';
 }
 html+='<p class="tiny muted">Nur der ausgewählte öffentliche Rezeptlink und die Portionszahl werden beim Öffnen an Bring! übergeben. Keine Kontodaten.</p>'+btn('copyshop','Offene Liste kopieren','','ghost')+'</div>';
 show('Bring! Import',html,'bring');
}
function openShopping(mode,id=''){shopMode=mode;shopId=id;shopOpen=false;setTab('shop')}
function currentShop(){return M.checklist(s,M.scope(s,shopMode,shopId))}
function cookingChoice(){let w=activeWeek();show('Was möchtest du kochen?',`<div class="list">${(w?M.batchIds(w).map(id=>recipe(id)):s.recipes.slice(0,6)).map(r=>`<div class="item"><div class="grow">${btn('viewrecipe',esc(r.name),r.id,'link')}</div>${btn('cookplanned','Start',r.id,'small primary')}</div>`).join('')}</div>${btn('tab','Alle Rezepte anzeigen','recipes','ghost')}`,'choice')}
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-act]');if(!el||el.disabled)return;e.preventDefault();
 const a=el.dataset.act,id=el.dataset.id||'',w=activeWeek();
 if(a.startsWith('diary')){diaryAction(a,id);return}
 switch(a){
  case 'packRecipe':case 'packFood':case 'packBack':case 'packGlobal':case 'packPrivate':case 'packReset':case 'adminPrice':case 'adminOpen':case 'adminNew':case 'adminRecipe':case 'review':case 'suggestRecipe':case 'mergeFoods':case 'grantAdmin':case 'revokeAdmin':case 'archiveFood':case 'reject':FoodCatalog.action(a,id,el);break;
  case'appearance':UI50.appearance(id);break;
  case'jumpDay':UI50.jump(w,Number(id));break;
  case'cookJump':if(modal?.kind==='cook')cookMode(modal.id,Number(id));break;
  case'timerPreset':if(modal?.kind==='cook'){$('#timerMinutes').value=id;$('#timerMinutes').focus()}break;
  case'tab':setTab(id);break;
  case'track':setTab('track');break;
  case'archivedetail':{let ar=s.archives.find(x=>x.id===id);if(!ar)break;show('Archiv · '+ar.label,`<div class="card"><p class="muted">Durchlauf: ${fmtDate(ar.started)} – ${fmtDate(ar.ended)}</p><div class="stats">${stat(ar.summary.eaten+'/'+ar.summary.meals,'Mahlzeiten')}${stat(ar.summary.cooked,'Gekocht')}${stat(money(ar.summary.actual),'Istkosten')}</div></div><h2>Mahlzeiten</h2><div class="list">${(ar.meals||[]).map(d=>`<div class="item"><div class="daybox">${w.frozen?.[Number(d.key.slice(4))]?"❄ ":""}${esc(d.day)}</div><div class="thumb50">${photo(r)}</div><div class="grow">${esc(d.name)}</div>${pill(d.eaten?'Gegessen':'Offen',d.eaten?'accent':'')}</div>`).join('')||'<div class="empty">Keine Einzelmahlzeiten im Archiv gespeichert.</div>'}</div><h2>Gekochte Gerichte</h2><div class="list">${ar.cooked.map(c=>`<div class="item"><div class="grow">${esc(c.name)}</div>${c.portions} Port.</div>`).join('')||'<div class="empty">Keine Kochvorgänge erfasst.</div>'}</div>`,'archive',id);break}

  case'weekprev':case'weeknext':{let ws=M.weeks(s),i=ws.findIndex(x=>x.id===w?.id),newW=ws[i+(a==='weekprev'?-1:1)];if(newW)setWeek(newW.id);break}
  case'selectweek':setWeek(id);setTab('plan');break;
  case'house':if(close())$('#houseOpen').click();break;
  case'cloud':if(close())window.openMealCloud();break;
  case'betaImport':try{await MealVersions.replace(JSON.parse(localStorage.getItem('mp-test-v3-20261217')),'Lokale Beta-Daten von diesem Gerät')}catch(e){toast(e.message)}break;
  case'versions':MealVersions.open();break;
  case'settings':if(close())settings();break;
  case'close':close();break;
  case'generate52':if(close())open52();break;
  case'preview52':preview52();break;
  case'save52':save52();break;
  case'newweek':if(close())weekForm();break;
  case'editweek':if(close())weekForm(id);break;
  case'weekdelete':weekDeleteDialog(id);break;
  case'weekdeleteconfirm':confirmWeekDelete(id);break;
  case'repeatweek':{let target=s.weeks.find(x=>x.id===id);if(!target)break;if(confirm('Woche neu starten? Der bisherige Fortschritt wird archiviert. Einkaufs- und Mahlzeitenhaken dieses neuen Durchlaufs sind wieder offen.')){M.restart(s,target,true);update();toast('Neuer Durchlauf gestartet.')}break}
  case'dayfilter':filter=id;render();break;
  case'eat':if(w)toggleMeal49(w,id);break;
  case'cookbatch':case'cookbatchdetail':if(w&&M.batchIds(w).includes(id)){let r=weekRun(w);r.cooked[id]=!r.cooked[id];r.cookDates??={};if(r.cooked[id]){r.cookDates[id]=M.today();MealAnalytics.capture(r,'cook',id,recipe(id),M.batchCount(w,id));r.analyticsQuote??=MealAnalytics.planQuote(s,w,FoodCatalog.market,groupName)}else{delete r.cookDates[id];MealAnalytics.erase(r,'cook',id)}update();refreshDetail()}break;
  case'viewrecipe':if(close())viewRecipe(id);break;
  case'recipeWeb46':webRecipe46();break;
  case'recipeWebLoad46':loadWebRecipe46();break;
  case'recipeShare46':shareRecipe46(id);break;
  case'recipeHistory46':historyRecipe46(id);break;
  case'recipeRestore46':restoreRecipe46(id);break;
  case'recipetransfer':if(close())recipeTransferMenu();break;
  case'recipeexportsingle':{let r=recipe(id);if(r)exportRecipeList([r]);break}
  case'recipeexportall':exportRecipeList(s.recipes);break;
  case'recipeexportselect':document.querySelectorAll('[data-recipe-export]').forEach(x=>x.checked=id==='all');break;
  case'recipeexportselected':exportRecipeList([...document.querySelectorAll('[data-recipe-export]:checked')].map(x=>recipe(x.value)).filter(Boolean));break;
  case'recipetemplate':recipeJsonDownload(MealRecipeTransfer.template(),'Mealprep-Rezeptvorlage.json');break;
  case'recipeimportconfirm':confirmRecipeImport();break;
  case'foodCatalog':FoodCatalog.open();break;
  case'foodEdit':FoodCatalog.edit(id);break;
  case'globalEdit':FoodCatalog.edit(id,true);break;
  case'foodMode':FoodCatalog.open(id);break;
  case'foodCopy':FoodCatalog.copy(id);break;
  case'newrecipe':if(close())recipeForm();break;
  case'editrecipe':if(close())recipeForm(id,FoodCatalog.linked(recipe(id)));break;
  case'duplicaterecipe':if(close())recipeForm(id,true);break;
  case'adding':syncRecipeDraft();draft.recipe.ingredients.push({name:'',qty:0,unit:'g',cost:null});recipeForm(draft.source,draft.duplicate);break;
  case'removeing':syncRecipeDraft();draft.recipe.ingredients.splice(Number(id),1);recipeForm(draft.source,draft.duplicate);break;
  case'removephoto':syncRecipeDraft();draft.recipe.photo='';recipeForm(draft.source,draft.duplicate);break;
  case'origin531':recipeOrigin=id;render();break;
  case'recipescope':s.preferences.recipeScope=id==='week'?'week':'all';update();break;
  case'recipefilter':setRecipePref('category',id);break;
  case'recipelimits':setRecipePref('expanded',!recipePrefs().expanded);break;
  case'recipereset':recipeOrigin='all';s.preferences.recipeLibrary={...L.defaults,tags:[]};s.preferences.recipeScope='all';update();break;
  case'tagfilter':{const k=X.tagKey(id);const p=recipePrefs();setRecipePref('tags',p.tags.includes(k)?p.tags.filter(x=>x!==k):[...p.tags,k]);break}
  case'tagclear':setRecipePref('tags',[]);break;
  case'tagmanager':if(close())tagManager();break;
  case'tagadd':{const r=recipe(id),raw=prompt('Tag hinzufügen (max. 40 Zeichen)');if(r&&raw?.trim()){r.tags=X.tags([...(r.tags||[]),raw]);update();refreshDetail()}break}
  case'tagrename':{const raw=prompt('Neuer Tag-Name',id);if(raw?.trim()){X.renameTag(s,id,raw.trim().slice(0,40));s.preferences.recipeLibrary={...recipePrefs(),tags:[]};update();tagManager()}break}
  case'tagremove':if(confirm('Tag „'+id+'“ von allen Rezepten entfernen?')){X.renameTag(s,id,'');s.preferences.recipeLibrary={...recipePrefs(),tags:recipePrefs().tags.filter(x=>x!==X.tagKey(id))};update();tagManager()}break;
  case'moveDayMenu':moveDayMenu(Number(id));break;
  case'swapDay':{const [a,b]=id.split(':').map(Number);close(false);moveDay(a,b,false);break}
  case'favoritestore':recipeOrigin='fav';setTab('recipes');s.preferences.recipeScope='all';s.preferences.recipeLibrary={...L.defaults,tags:[]};update();break;
  case'favorite':s.favorites[id]=!s.favorites[id];update();refreshDetail();break;
  case'rate':{let [rid,rate]=id.split(':');let r=recipe(rid);if(r){r.rating=Number(rate);update();refreshDetail()}break}
  case'portionminus':case'portionplus':setServings(id,batchSize(id)+(a==='portionminus'?-1:1));break;
  case'copyingredients':{let r=recipe(id);if(r)copy(M.scaled(r,batchSize(id)).map(o=>n(o.qty,2)+' '+o.unit+' '+o.name).join('\n')+(r.extra?'\n'+r.extra:''));break}
  case'startcook':if(close())cookingChoice();break;
  case'cookplanned':if(w&&M.batchIds(w).includes(id)){s.recipePortions[id]=M.batchCount(w,id);persist()}
  case'cookmode':{let r=recipe(id);if(r){let first=r.steps.findIndex((_,i)=>!s.steps[stepKey(id,i)]);cookMode(id,Math.max(0,first))}break}
  case'cookprev':cookMode(id,cookStep-1);break;
  case'cooknext':{let r=recipe(id);if(!r?.steps.length)break;s.steps[stepKey(id,cookStep)]=true;persist();if(cookStep>=r.steps.length-1){const open=r.steps.findIndex((_,i)=>!s.steps[stepKey(id,i)]);if(open>=0){cookMode(id,open);toast('Noch offene Schritte')}else{viewRecipe(id);toast('Alle Kochschritte abgeschlossen.')}}else cookMode(id,cookStep+1);break}
  case'stepcheck':s.steps[id]=!s.steps[id];persist();refreshDetail();break;
  case'resetsteps':if(confirm('Kochschritte dieses Rezepts zurücksetzen?')){recipe(id)?.steps.forEach((_,i)=>delete s.steps[stepKey(id,i)]);persist();refreshDetail()}break;
  case'finishcook':finishCook(id);break;
  case'logcook':if(confirm(batchSize(id)+' Portionen als separaten Kochvorgang erfassen?'))logCook(id);break;
  case'timerstart':{if(s.preferences.timer?.end>Date.now()&&!confirm('Laufenden Timer ersetzen?'))break;let min=Number($('#timerMinutes')?.value);if(!Number.isInteger(min)||min<1||min>240){toast('Bitte 1 bis 240 Minuten eingeben.');break}s.preferences.timer={end:Date.now()+min*60000,minutes:min};persist();tickTimer();toast('Timer gestartet.');break}
  case'timerstop':delete s.preferences.timer;persist();tickTimer();break;
  case'shopweek':openShopping('week');break;
  case'shoprecipe':openShopping('recipe',id);break;
  case'shopmode':shopMode=['week','recipe','custom'].includes(id)?id:'week';shopOpen=false;render();break;
  case'shopopen':shopOpen=!shopOpen;render();break;
  case'bringShop':bringShop();break;
  case'copyshop':copy(openShopText());break;
  case'shareShop':{let text=openShopText();if(!text){toast('Keine offenen Zutaten.');break}try{if(navigator.share)await navigator.share({title:'Mealprep – Einkaufsliste',text});else copy(text)}catch(e){if(e.name!=='AbortError')copy(text)}break}
  case'shopcheck':shopToggle51(id);break;
  case'undo51':restore51();break;
  case'reload51':
   if(modal||document.querySelector('dialog[open]')||draft?.dirty||!storageOK||!navigator.onLine||document.querySelector('[aria-busy="true"]')){toast('Bitte Eingaben abschließen, Speicher und Verbindung prüfen.');break}
   if(confirm('Jetzt neu laden? Noch nicht gespeicherte Eingaben gehen verloren.'))location.reload();
   break;
  case'partial':{let c=currentShop(),v=prompt('Vorratsmenge in '+id.split('|')[1],String(c.amounts?.[id]||0));if(v===null)break;let value=Number(v.replace(',','.'));if(!Number.isFinite(value)||value<0)return toast('Menge prüfen');(c.amounts??={})[id]=value;c.pantry[id]=false;update();break}
  case'pantry':{let c=currentShop();if(c.amounts?.[id]){delete c.amounts[id];c.pantry[id]=false;update();break}c.pantry[id]=!c.pantry[id];update();break}
  case'resetshop':if(confirm('Haken und Vorratsmarkierungen dieser Einkaufsliste zurücksetzen?')){s.shopping[M.scope(s,shopMode,shopId)]={checked:{},pantry:{}};update()}break;
  case'customadd':{let r=recipe($('#customRecipe')?.value||'');if(!r){toast('Bitte ein Rezept auswählen.');break}s.custom.recipes[r.id]=batchSize(r.id);update();break}
  case'customfromrecipe':s.custom.recipes[id]=batchSize(id);persist();openShopping('custom');toast('Rezept zur eigenen Liste hinzugefügt.');break;
  case'customremove':delete s.custom.recipes[id];update();break;
  case'customitemremove':s.custom.items=s.custom.items.filter(x=>x.id!==id);update();break;
  case'stockfilter':setStockPref('availability',id);break;
  case'stockquality':setStockPref('quality',id);break;
  case'stockquick':{const p=X.prefs(s);s.preferences.stockFilters={...X.defaults,quality:p.quality===id?'all':id};update();break}
  case'stockfavorite':setStockPref('favorite',!X.prefs(s).favorite);break;
  case'stockreset':s.preferences.stockFilters={...X.defaults};update();break;
  case'stockhistory':if(close())stockHistoryView();break;
  case'stockadd':if(X.moveStock(s,id,1)){update();toast('Eine Portion hinzugefügt. Nur denselben Einfrierbatch ergänzen.')}break;
  case'stockundo':if(X.undoStock(s,id)){update();if(modal?.kind==='stockHistory')stockHistoryView();toast('Bestandsänderung rückgängig.')}else toast('Dieser Vorgang kann nicht mehr rückgängig gemacht werden.');break;
  case'addstock':if(close())stockForm();break;
  case'stockedit':if(close())stockForm(id);break;
  case'stockfromrecipe':if(close())stockForm('',id);break;
  case'analyticsTab':analyticsTab=id;render();break;
  case'analyticsCsv':analyticsExport();break;
  case'stockdispose':if(confirm('Eine Portion als entsorgt erfassen?')&&X.moveStock(s,id,-1,'dispose')){update();toast('Entsorgung dokumentiert.')}break;
  case'stocktake':if(X.moveStock(s,id,-1)){update();toast('Eine Portion entnommen. Rückgängig im Vorratsverlauf.')}break;
  case'stockdelete':if(confirm('Diesen Vorratseintrag löschen?')){X.lockStock(s,id);s.stock=s.stock.filter(x=>x.id!==id);close(false);update();toast('Vorrat gelöscht.')}break;
  case'export':downloadBackup();break;
  case'import':$('#backupFile').click();break;
  case'install':if(installPrompt){await installPrompt.prompt();installPrompt=null;settings()}break;
  case'resetall':if(confirm('Alle eigenen Rezepte, Planänderungen, Vorräte und Tracking-Daten zurücksetzen? Sichere sie vorher per Backup.')){s=M.initial();close(false);tab='home';shopMode='week';shopId='';update();toast('Ausgangszustand wiederhergestellt.')}break;
 }
});
document.addEventListener('submit',e=>{e.preventDefault();let f=e.target;if(f.id==='weekForm')saveWeek();else if(f.id==='recipeForm')saveRecipe();else if(f.id==='stockForm')saveStock(f);else if(f.id==='customItemForm'){let fd=new FormData(f),name=M.str(fd.get('name'),200),unit=M.str(fd.get('unit'),40),raw=fd.get('qty'),qty=raw===''?null:Number(raw);if(!name||qty!==null&&(!M.number(qty,0.01,10000000)||!unit)){toast('Bitte Artikel und (bei Menge) Einheit eingeben.');return}s.custom.items.push({id:M.uid('item'),name,unit,qty});update();toast('Artikel hinzugefügt.')}});
document.addEventListener('input',e=>{let el=e.target;if(el.id==='recipeSearch'){query=el.value;const p=recipePrefs();p.query=query.slice(0,200);saveRecipePrefs(p);let pos=el.selectionStart;render();let z=$('#recipeSearch');z.focus();try{z.setSelectionRange(pos,pos)}catch{}}else if(el.id==='stockSearch')stockSearch(el);else if(el.closest('#weekForm')&&(el.name==='label'||el.name==='note'))updateWeekDraft(e);else if(el.closest('#recipeForm')){if(draft)draft.dirty=true;if(['prepMinutes','cookMinutes','timeEstimated'].includes(el.name))updateTimePreview(el.closest('#recipeForm'))}});
document.addEventListener('change',e=>{let el=e.target;if(el.id==='recipeSort')setRecipePref('sort',el.value);else if(el.id==='recipeCategory')setRecipePref('category',el.value);else if(el.dataset.recipeLimit){const v=el.value===''?null:Number(el.value);if(v!==null&&(!Number.isFinite(v)||v<0||v>1000000)){toast('Bitte gültiges Filterlimit eingeben.');render()}else setRecipePref(el.dataset.recipeLimit,v)}else if(el.id==='stockCategory')setStockPref('category',el.value);else if(el.id==='stockSort')setStockPref('sort',el.value);else if(el.id==='statsPeriod'){statsPeriod=el.value;render()}else if(el.id==='activeWeek')setWeek(el.value);else if(el.id==='shopRecipe'){shopId=el.value;shopOpen=false;render()}else if(el.dataset.serving)setServings(el.dataset.serving,el.value);else if(el.dataset.customPort){s.custom.recipes[el.dataset.customPort]=M.clampPort(el.value);update()}else if(el.id==='actualCost'&&activeWeek()){let val=el.value===''?null:Number(el.value);if(val!==null&&!M.number(val)){toast('Bitte einen gültigen Betrag eingeben.');return}weekRun(activeWeek()).actual=val;weekRun(activeWeek()).actualDate=val===null?null:M.today();if(val!==null)weekRun(activeWeek()).analyticsQuote??=MealAnalytics.planQuote(s,activeWeek(),FoodCatalog.market,groupName);update()}else if(el.dataset.noterecipe){let r=recipe(el.dataset.noterecipe);if(r){r.note=M.str(el.value,20000);persist()}}else if(el.closest('#weekForm'))updateWeekDraft(e);else if(el.id==='recipePhoto')loadPhoto(el.files[0]);else if(el.id==='recipeImportFile'){readRecipeImport(el.files[0]);el.value=''}else if(el.id==='backupFile'){importFile(el.files[0]);el.value=''}else if(el.closest('#stockForm')&&el.name==='date'){let until=el.closest('form').querySelector('[name="until"]');if(el.value)until.value=M.addMonths(el.value,3)}});
$('#overlay').addEventListener('click',e=>{if(e.target===$('#overlay'))close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal)close()});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e});
if('serviceWorker' in navigator&&['https:','http:'].includes(location.protocol)&&document.querySelector('link[rel="manifest"]'))window.addEventListener('load',async()=>{
 const sw=navigator.serviceWorker;
 const check=()=>{
   const channel=new MessageChannel();
   channel.port1.onmessage=e=>{
     if(e.data==='mealprep-shell-v533')return;
     if(/^mealprep-shell-v[0-9]+$/.test(e.data))$('#update51').hidden=false;
   };
   sw.controller?.postMessage('version', [channel.port2]);
 };
 sw.addEventListener('controllerchange',check);
 try{
   const registration=await sw.register('./sw.js');
   check();
   let last=Date.now();
   const poll=()=>{
     if(document.hidden||!navigator.onLine||Date.now()-last<60000)return;
     last=Date.now();registration.update().catch(()=>{});
   };
   document.addEventListener('visibilitychange',poll);
   window.addEventListener('online',poll);
   setInterval(poll,900000);
 }catch(e){console.warn('Offline-Speicher nicht verfügbar',e)}
});
setInterval(tickTimer,500);
// Persist a successful legacy migration on first load, but do not replace unreadable data.
if(loaded.ok){
 const previous=localStorage.getItem(M.KEY);
 if(previous)MealVersions.store(previous,'Ausgangsstand','initial');
 if(persist()&&!previous)MealVersions.store(localStorage.getItem(M.KEY),'Ausgangsstand','initial');
}
setupGestures();tickTimer();

function webRecipe46(){show('Webrezept importieren','<div class="card">'+field('Rezept-URL','<input id="webRecipeUrl" type="url" placeholder="https://…">')+field('Optional: HTML-Quelltext oder Recipe-JSON-LD','<textarea id="webRecipeHtml" rows="6"></textarea>')+'<p class="tiny muted">Direkter Abruf funktioniert nur, wenn die Website Browserzugriffe erlaubt. Alternativ Quelltext oder JSON-LD einfügen. Mengen und Portionen vor dem Speichern prüfen.</p>'+btn('recipeWebLoad46','Rezept prüfen','','primary')+'</div>','webRecipe46')}
async function loadWebRecipe46(){const u=MealRecipe46.url($('#webRecipeUrl').value),raw=$('#webRecipeHtml').value;try{let html=raw;if(!html){if(!u)throw Error('Gültige URL eingeben.');const res=await fetch(u,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});if(!res.ok)throw Error('Abruf fehlgeschlagen.');html=await res.text()}if(html.length>5000000)throw Error('Rezeptdaten zu groß.');if(modal?.kind!=='webRecipe46')return;const r=MealRecipe46.matchIngredients(MealRecipeTransfer.parse({format:'mealprep-recipes',version:1,recipes:[MealRecipe46.parse(html,u)]})[0]);close(false);draft={kind:'recipe',id:r.id,source:'',duplicate:false,dirty:true,recipe:r};recipeForm();toast('Bitte Zutaten und Portionszahl prüfen.')}catch(e){toast('Import nicht möglich. '+e.message+' Ggf. Quelltext einfügen.')}}
async function shareRecipe46(id){const r=recipe(id);if(!r)return;const txt=[r.name,r.portions+' Portionen',...r.ingredients.map(x=>x.qty+' '+x.unit+' '+x.name),'',...r.steps.map((x,i)=>(i+1)+'. '+x),MealRecipe46.url(r.sourceUrl)].filter(Boolean).join('\n');try{if(navigator.share){await navigator.share({title:r.name,text:txt});return}}catch(e){if(e.name==='AbortError')return}copy(txt)}
function historyRecipe46(id){const r=recipe(id);if(!r)return;show('Rezeptverlauf','<p class="muted">Bis zu fünf frühere Bearbeitungsstände. Bilder bleiben beim Wiederherstellen unverändert.</p>'+ (r.history||[]).map((v,j)=>'<div class="card"><strong>'+esc(new Date(v.at).toLocaleString('de-DE'))+'</strong><p>'+esc(v.recipe.name)+' · '+v.recipe.ingredients.length+' Zutaten</p>'+btn('recipeRestore46','Wiederherstellen',id+':'+j,'ghost')+'</div>').join('')+(!(r.history||[]).length?'<p>Keine früheren Bearbeitungen.</p>':'')+btn('viewrecipe','Zurück',id,'ghost'),'history46',id)}
function restoreRecipe46(value){const j=value.lastIndexOf(':'),id=value.slice(0,j),r=recipe(id),v=r?.history?.[Number(value.slice(j+1))];if(!v||!confirm('Diesen Rezeptstand wiederherstellen?'))return;const next=MealRecipe46.remember(r,{...M.clone(v.recipe),id,photo:r.photo});const i=s.recipes.indexOf(r);s.recipes[i]=next;try{M.validate(s);if(!persist())throw Error('Speichern fehlgeschlagen');render();viewRecipe(id)}catch(e){s.recipes[i]=r;toast(e.message)}}

let suggestion52=null;
function open52(){
 suggestion52=null;
 const goal=(!MealDiary.state(s).owner||MealDiary.state(s).owner===diaryUser())?MealDiary.goal(s,M.today()):null;
 const number=(key,label,value='',max=1000000,min=0)=>field(label,inpt(key,value,'number','min="'+min+'" max="'+max+'" step="'+(max===7?'1" required':'any"')));
 const box=(key,label)=>'<label><input style="width:auto" type="checkbox" name="'+key+'" checked> '+label+'</label>';
 show('Woche generieren','<form id="options52" class="stack"><div class="form-grid">'+
 number('days','Tage ab Montag',7,7,1)+number('count','Gerichte (Wunsch)',3,7,1)+
 number('kcal','Max. kcal je Portion')+number('protein','Min. Protein (g) je Portion')+
 number('budget','Einkauf bis (€)')+number('minutes','Kochzeit gesamt (Min.)')+'</div>'+
 (goal?'<small>Tagesziele zur Orientierung · '+esc(n(goal.kcal,0))+' kcal · '+esc(n(goal.protein))+' g Protein</small>'+btn('share52','Ein Drittel der Tagesziele einsetzen','','ghost','type="button"'):'')+
 field('Ausschlüsse, mit Komma trennen',inpt('exclude','','text','placeholder="z. B. Thunfisch" maxlength="400"'))+
 box('stock','Tiefkühlportionen bevorzugen')+box('recent','Im letzten Monat Gekochtes seltener wählen')+
 '<small>Eine Mahlzeit pro Tag. Textsuche in Rezeptname und Zutaten, keine Allergieprüfung. Packungspreise ohne Freitext, Kochzeit einmal je frischem Gericht.</small>'+
 btn('preview52','Vorschlag berechnen','','primary','type="button"')+'</form><div id="result52" aria-live="polite"></div>','planner52');
 const form=$('#options52');
 if(goal)form.querySelector('[data-act=share52]').onclick=()=>{
   if(goal.kcal!=null)form.elements.kcal.value=Math.floor(goal.kcal/3);
   if(goal.protein!=null)form.elements.protein.value=Math.ceil(goal.protein/3);
   form.oninput();
 };
 form.onsubmit=e=>{e.preventDefault();preview52()};
 form.oninput=()=>{const save=$('#result52 [data-act="save52"]');if(save)save.disabled=true};
}
function options52(){
 const f=$('#options52'),v=Object.fromEntries(new FormData(f));
 for(const k of ['days','count','kcal','protein','minutes','budget'])v[k]=v[k]===''?null:Number(v[k]);
 return v;
}
function preview52(){
 if(!$('#options52').reportValidity())return;
 const view=$('#result52'),o=options52(),locks=M.DAYS.map((_,i)=>$('#lock52-'+i)?.checked?suggestion52?.days[i]:null);
 try{
   const p=Planner52.generate(s,o,locks);
   suggestion52={...p,options:JSON.stringify(o),state:JSON.stringify(s)};
   const q=p.q;
   view.innerHTML='<h2>Vorschlag</h2><p>'+esc(q.buy==null?'Packungspreise fehlen für '+q.missing+' Zutaten':money(q.buy)+' Einkauf')+' · '+(q.time==null?'Zeitangaben fehlen':q.time+' Min.')+' · '+new Set(p.days.filter(Boolean)).size+' Gerichte</p>'+
   '<p class="tiny muted">Haken fixieren das Gericht beim Neuberechnen. ❄ Bestand selbst prüfen und entnehmen. Es wird nichts reserviert.</p>'+
   p.days.map((id,i)=>{if(!id)return '';const r=recipe(id);return '<label class="item"><input style="width:22px;flex:none" type="checkbox" id="lock52-'+i+'" '+(locks[i]?'checked':'')+'><span>'+M.DAYS[i]+' · '+(p.frozen[i]?'❄ ':'')+esc(r.name)+'<br><small>'+n(r.kcal,0)+' kcal · '+n(r.protein)+' g Protein</small></span></label>'}).join('')+
   '<div class="actions">'+btn('preview52','Neu berechnen','','ghost')+btn('save52','Als neue Woche speichern','','primary')+'</div>';
   view.scrollIntoView({block:'start'});
 }catch(e){
   let warning=$('#warning52');
   if(!warning){warning=document.createElement('p');warning.id='warning52';warning.className='note warning';view.prepend(warning)}
   warning.textContent=e.message;warning.scrollIntoView({block:'center'});
 }
}
function save52(){
 const p=suggestion52;
 if(!p||p.options!==JSON.stringify(options52())||p.state!==JSON.stringify(s))return toast('Bitte Vorschlag neu berechnen.');
 const w={id:M.uid('week'),label:M.labelFor(s),days:p.days,frozen:p.frozen,batches:{},note:''};
 for(const id of M.batchIds(w))w.batches[id]=M.plannedCount(w,id);
 const old=s.activeWeek;
 s.weeks.push(w);s.activeWeek=w.id;M.run(s,w);
 if(!persist()){s.weeks.pop();delete s.runs[w.id];s.activeWeek=old;return}
 suggestion52=null;setTab('plan');toast(w.label+' gespeichert');
}
