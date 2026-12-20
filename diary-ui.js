'use strict';
let diaryDate='',diaryMode='day',diaryDraft=null;
const diaryLabels={kcal:'Kalorien',protein:'Protein',kh:'Kohlenhydrate',fat:'Fett'};
const diaryUser=()=>window.houseApi?.user()||null;
const diaryFmt=(v,k)=>n(v,k==='kcal'?0:1)+(k==='kcal'?' kcal':' g');
const diaryCard=(t,b)=>'<div class="card"><h3>'+esc(t)+'</h3>'+b+'</div>';
const diaryNote=t=>'<p class="tiny muted">'+esc(t)+'</p>';
const diaryDateInput=(id,value)=>'<input type="date" id="'+id+'" name="date" required value="'+esc(value)+'">';
const diaryNumber=(name,value,req=false,max=1000000)=>'<input type="number" step="any" min="'+(name==='qty'?'0.01':'0')+'" max="'+max+'" name="'+name+'" inputmode="decimal" '+(req?'required':'')+' value="'+esc(value??'')+'">';
const diarySelect=(name,rows,v)=>'<select name="'+name+'">'+opts(rows,v)+'</select>';
function diaryCommit(next){
 try{MealDiary.validate(next);const old=s.diary48;s.diary48=next;if(!persist()){if(old===undefined)delete s.diary48;else s.diary48=old;return false}return true}catch(e){toast(e.message);return false}
}
function diaryChange(fn){try{const next=MealDiary.draft(s,diaryUser());fn(next);return diaryCommit(next)}catch(e){toast(e.message);return false}}
function diaryView(){
 const D=MealDiary;diaryDate=D.date(diaryDate)?diaryDate:M.today();
 if(!D.accessible(s,diaryUser()))return diaryCard('Persönliches Ernährungstagebuch',diaryNote('Dieses lokale Tagebuch gehört zu einem anderen Konto. Lade deinen eigenen Cloud-Stand. Die Daten wurden nicht gelöscht.')+btn('cloud','Konto & Cloud','','primary'));
 const day=D.daily(s,diaryDate),goal=day.goal;
 const top='<div class="sectionhead"><h2>Ernährungstagebuch</h2>'+btn('tab','← Start','home','ghost small')+'</div><div class="row">'+btn('diaryShift','‹','-1','ghost','aria-label="Vorheriger Tag"')+diaryDateInput('diaryDate',diaryDate)+btn('diaryShift','›','1','ghost','aria-label="Nächster Tag"')+btn('diaryToday','Heute','','ghost small')+'</div><div class="seg">'+[['day','Tag'],['week','Woche'],['month','Monat']].map(([k,l])=>btn('diaryMode',l,k,k===diaryMode?'active':'')).join('')+'</div>';
 if(diaryMode!=='day')return top+diaryPeriod();
 const goals=D.keys.map(k=>{const v=day.totals[k],g=goal?.[k];return '<div style="margin-bottom:12px"><div class="row between"><strong>'+diaryLabels[k]+'</strong><span>'+esc(v.known?diaryFmt(v.sum,k):'–')+(g!=null?' / '+esc(diaryFmt(g,k)):'')+'</span></div>'+(g!=null&&v.known?bar(v.sum,g):'')+diaryNote(g!=null&&v.known&&!v.missing?(g-v.sum>=0?'Differenz zum Ziel: '+diaryFmt(g-v.sum,k):'Über dem Zielwert: '+diaryFmt(v.sum-g,k)):v.missing?v.missing+' Einträge ohne Wert · bisher bekannte Summe':!v.known?'Noch kein Wert dokumentiert.':'Kein Ziel gesetzt.')+'</div>'}).join('');
 const known=diaryCard('Tagesbilanz · '+day.entries.length+' Einträge',goals+btn('diaryGoals',goal?'Ziele ändern':'Eigene Ziele festlegen','','primary')+diaryNote(goal?'Ziel gültig ab '+goal.date+'. Ziele sind freiwillig; eine Tagesbilanz ist nur so vollständig wie deine Einträge.':'Es werden keine persönlichen Zielwerte vorausgesetzt.'));
 const add='<div class="actions">'+btn('diaryManual','+ Lebensmittel / Getränk','','primary')+btn('diaryRecipe','+ Rezeptportion','','ghost')+btn('diaryCatalog','+ Aus Zutatenkatalog','','ghost')+'</div>';
 const groups=D.groups.map(([k,label])=>{const rows=day.entries.filter(v=>v.group===k);return diaryCard(label,(rows.length?btn('diary53template','Als Vorlage',k,'small ghost'):'')+(rows.map(v=>'<div class="item"><div class="grow"><strong>'+esc(v.name)+'</strong><p class="tiny muted">'+esc(n(v.qty,2)+' '+v.unit+' · '+(v.kcal==null?'kcal unbekannt':diaryFmt(v.kcal,'kcal'))+' · '+(v.protein==null?'Protein unbekannt':diaryFmt(v.protein,'protein'))+(v.source==='plan'?' · Wochenplan':v.source==='household'?' · Haushalt':'')+(v.estimated?' · Altbestand':''))+'</p><div class="actions">'+btn('diaryEdit','Bearbeiten',v.id,'ghost small')+btn('diary53copy','Kopieren',v.id,'ghost small')+btn('diary53fav','Merken',v.id,'ghost small')+btn('diaryRemove',v.source==='plan'?'Ausblenden':'Löschen',v.id,'ghost small')+'</div></div></div>').join('')||diaryNote('Noch keine Einträge.')))}).join('');
 const pending=D.linked(s).filter(v=>!v.date||v.hidden);
 return top+known+'<div class="actions">'+btn('diary53code','Barcode','','primary')+btn('diary53library','Favoriten & Vorlagen','','ghost')+'</div>'+add+groups+(pending.length?diaryCard('Nicht zugeordnete oder ausgeblendete Mahlzeiten','<details><summary>'+pending.length+' Einträge anzeigen</summary>'+pending.map(v=>'<div class="item"><div class="grow">'+esc(v.name)+'<p class="tiny muted">'+esc(v.hidden?'Ausgeblendet': 'Kein gesichertes Essensdatum')+'</p></div>'+btn('diaryEdit','Zuordnen',v.id,'ghost small')+'</div>').join('')+'</details>'):'')+diaryCard('Daten & Export',diaryNote('Automatisch übernommen werden nur als gegessen markierte private Planportionen mit Essensdatum. Kochen und Gefrierschrank-Entnahmen zählen nicht als gegessen. Haushaltsmahlzeiten lassen sich bewusst in dein Tagebuch übernehmen. Änderungen im Tagebuch verändern den Wochenplan nicht.')+btn('diaryExport','CSV exportieren','','ghost')+diaryNote('Persönlich im bestehenden privaten Konto/Backup. Bei gemeinsam genutztem Browser bleiben lokale Daten sichtbar.'));
}
function diaryPeriod(){
 const D=MealDiary,p=D.period(s,diaryDate,diaryMode),recorded=p.days.filter(v=>v.entries.length);
 return (diaryMode==='week'?Diary53.week(p.days):'')+diaryCard(diaryMode==='week'?'Kalenderwoche':'Kalendermonat',diaryNote(p.first+' bis '+p.last+' · '+recorded.length+' Tage mit Einträgen. Keine Annahme über nicht dokumentierte Tage.')+'<div class="stats">'+D.keys.map(k=>{const all=recorded.flatMap(v=>v.entries),z=D.totals(all)[k],days=recorded.filter(v=>v.totals[k].known);return stat(z.known?diaryFmt(z.sum,k):'–',diaryLabels[k]+' gesamt')+stat(days.length?diaryFmt(z.sum/days.length,k):'–','Ø an '+days.length+' erfassten Tagen')}).join('')+'</div>'+diaryNote('Durchschnitt je Tag mit bekanntem Wert, nicht je Kalendertag. Teilweise erfasste Tage bleiben unvollständig.'))+diaryCard('Tagesverlauf',p.days.map(v=>'<div class="item"><div class="grow"><strong>'+esc(v.date)+'</strong><p class="tiny muted">'+esc(v.entries.length?(v.totals.kcal.known?diaryFmt(v.totals.kcal.sum,'kcal'):'kcal unbekannt')+' · '+(v.totals.protein.known?diaryFmt(v.totals.protein.sum,'protein'):'Protein unbekannt')+' · '+v.entries.length+' Einträge':'Keine Einträge')+'</p>'+(v.goal?.kcal!=null&&v.totals.kcal.known?bar(v.totals.kcal.sum,v.goal.kcal):'')+'</div>'+btn('diaryOpenDay','Öffnen',v.date,'ghost small')+'</div>').join(''))+btn('diaryExport','Zeitraum als CSV exportieren','','ghost');
}
function diaryGoalForm(){
 const D=MealDiary,d=D.date(diaryDate)?diaryDate:M.today(),g=D.goal(s,d)||{};
 show('Persönliche Ernährungsziele','<form id="diaryGoalForm">'+field('Gültig ab',diaryDateInput('diaryGoalDate',d))+D.keys.map(k=>field(diaryLabels[k]+(k==='kcal'?' (kcal)':' (g)'),diaryNumber(k,g[k]))).join('')+diaryNote('Leer lassen, wenn du keinen Zielwert möchtest. Änderungen gelten ab dem gewählten Datum bis zur nächsten Zieländerung. Frühere Ziele bleiben erhalten.')+'<button class="primary" type="submit">Ziele speichern</button></form>','diaryGoal');
}
function diaryPicker(source){
 const D=MealDiary;const rows=source==='recipe'?s.recipes.map(r=>[r.id,r.name]):MealNutrition.records().map((r,j)=>[String(j),r.name+' · '+(r.basis==='g'?'100 g':r.basis==='ml'?'100 ml':r.basis)+(r.personal?' (privat)':'')]);
 diaryDraft={source,records:source==='catalog'?MealNutrition.records():null};
 show(source==='recipe'?'Rezept auswählen':'Zutat auswählen','<form id="diaryPickForm">'+field('Suchen','<input id="diarySearch" type="search" placeholder="Name eingeben">')+field('Auswahl','<select id="diaryPick" name="pick" size="7" required>'+opts(rows,'')+'</select>')+'<button class="primary" type="submit">Weiter</button></form>','diaryPick');
 diaryDraft.choices=rows;
}
function diaryEntryForm(v=null,source='manual',base=null){
 const D=MealDiary;diaryDate=D.date(diaryDate)?diaryDate:M.today();
 const editing=!!v?.id,linked=v?.source==='plan',src=v?.source||source;
 if(editing&&!linked&&src!=='manual'&&v.qty>0)base=D.unitValues(v,1/v.qty);
 const qty=v?.qty??base?.qty??1,unit=v?.unit??base?.unit??'Port.';
 diaryDraft={id:v?.id||null,source:src,ref:v?.ref??base?.ref??null,linked,original:v,base:base};
 const name=v?.name??base?.name??'',g=v?.group??base?.group??'other',d=v?.date??diaryDate;
 const vals=editing?D.unitValues(v):base?D.unitValues(base,qty):D.unitValues(null);
 const description=linked?'Diese Portion ist mit dem Wochenplan verknüpft. Datum, Kategorie und verzehrte Menge können fürs Tagebuch angepasst werden.':src==='manual'?'Nährwerte für die gesamte tatsächlich verzehrte Menge eintragen. Leere Felder bleiben unbekannt.':editing?'Nährwerte gelten für die gesamte erfasste Menge.':'Nährwerte werden anhand der Menge berechnet und als eigener historischer Eintrag gespeichert. Bei Bedarf korrigieren.';
 show(editing?'Eintrag bearbeiten':'Zum Ernährungstagebuch','<form id="diaryEntryForm">'+field('Datum',diaryDateInput('diaryEntryDate',d))+field('Mahlzeit',diarySelect('group',D.groups,g))+field('Name','<input name="name" maxlength="200" required '+(linked?'readonly ':'')+'value="'+esc(name)+'">')+field('Menge',diaryNumber('qty',qty,true,100000))+field('Einheit','<input name="unit" maxlength="40" required '+(linked||base?'readonly ':'')+'value="'+esc(unit)+'">')+(linked?'':D.keys.map(k=>field(diaryLabels[k]+' gesamt',diaryNumber(k,vals[k]))).join(''))+diaryNote(description)+(src==='recipe'&&!editing?diaryNote('Wenn dieselbe Portion im Wochenplan als gegessen markiert wurde, nutze den automatisch erzeugten Eintrag statt einer zweiten Buchung.'):'')+'<button class="primary" type="submit">Eintrag speichern</button></form>','diaryEntry');
}
function diaryFromRecipe(id){const r=recipe(id);if(!r)return;diaryEntryForm(null,'recipe',{name:r.name,unit:'Port.',qty:1,ref:r.id,...MealDiary.unitValues(r)})}
function diaryFromHousehold(group,event,uid){
 if(!event||event.kind!=='analytics'||event.body.type!=='meal'||event.body.member!==uid||diaryUser()!==uid)return false;
 const b=event.body,ref='house:'+group.id+':'+event.id,D=MealDiary;
 if(D.state(s).entries.some(v=>v.source==='household'&&v.ref===ref)){toast('Bereits im persönlichen Tagebuch.');return false}
 if(!D.accessible(s,uid)){toast('Bitte eigenen Cloud-Stand laden.');return false}
 diaryDate=b.date;diaryMode='day';setTab('diary');diaryEntryForm(null,'household',{name:b.name,qty:b.amount,unit:'Port.',ref,...D.unitValues(Object.fromEntries(D.keys.map((k,j)=>[k,b.macros?.[j]])))});
 return true;
}
function diaryAction(a,id){
 const D=MealDiary;
 if(a==='diaryToday'){diaryDate=M.today();render();return}
 if(a==='diaryShift'){diaryDate=D.move(diaryDate,Number(id));render();return}
 if(a==='diaryMode'){diaryMode=id;render();return}
 if(a==='diaryOpenDay'){diaryDate=id;diaryMode='day';render();return}
 if(!D.accessible(s,diaryUser()))return toast('Bitte eigenen Cloud-Stand laden.');
 if(a.startsWith('diary53'))return Diary53.action(a,id);
 if(a==='diaryGoals')return diaryGoalForm();
 if(a==='diaryManual')return diaryEntryForm();
 if(a==='diaryCatalog'||a==='diaryRecipe')return diaryPicker(a==='diaryRecipe'?'recipe':'catalog');
 if(a==='diaryFromRecipe'){diaryDate=M.today();diaryMode='day';return diaryFromRecipe(id)}
 if(a==='diaryEdit'){const v=[...D.state(s).entries,...D.linked(s)].find(v=>v.id===id);if(v)return diaryEntryForm(v)}
 if(a==='diaryRemove'){
   const v=[...D.state(s).entries,...D.linked(s)].find(v=>v.id===id);if(!v||!confirm(v.source==='plan'?'Nur im Tagebuch ausblenden? Der Wochenplan bleibt unverändert.':'Eintrag löschen?'))return;
   if(diaryChange(d=>{if(v.source==='plan'){const old=d.overrides.find(o=>o.id===id);d.overrides=d.overrides.filter(o=>o.id!==id);d.overrides.push({...old,id,hidden:true})}else d.entries=d.entries.filter(o=>o.id!==id)}))render();return
 }
 if(a==='diaryExport'){const rows=diaryMode==='day'?D.daily(s,diaryDate).entries:D.period(s,diaryDate,diaryMode).days.flatMap(v=>v.entries),csv=MealAnalytics.csv([['Datum','Mahlzeit','Name','Menge','Einheit','kcal','Protein g','KH g','Fett g','Quelle'],...rows.map(v=>[v.date,D.groups.find(x=>x[0]===v.group)?.[1],v.name,v.qty,v.unit,...D.keys.map(k=>v[k]),v.source])]);const u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),el=document.createElement('a');el.href=u;el.download='Mealprep-Tagebuch-'+diaryDate+'.csv';el.click();setTimeout(()=>URL.revokeObjectURL(u),2000)}
}
function diarySubmit(f){
 const D=MealDiary,v=Object.fromEntries(new FormData(f)),num=k=>v[k]===''?null:Number(v[k]);
 try{
   if(f.id==='diaryGoalForm'){
     const entry={date:v.date,...Object.fromEntries(D.keys.map(k=>[k,num(k)]))};
     if(diaryChange(d=>{d.goals=d.goals.filter(x=>x.date!==entry.date);d.goals.push(entry)})){diaryDate=v.date;close(false);setTab('diary');toast('Ziele gespeichert.')}return
   }
   if(f.id==='diaryPickForm'){
     if(diaryDraft.source==='recipe')return diaryFromRecipe(v.pick);
     const r=diaryDraft.records[Number(v.pick)];if(!r)return toast('Zutat auswählen.');
     const factor=['g','ml'].includes(r.basis)?1/100:1;
     return diaryEntryForm(null,'catalog',{name:r.name,unit:r.basis,qty:factor===1?1:100,...D.unitValues(Object.fromEntries(D.keys.map((k,j)=>[k,r.values[j]])),factor)});
   }
   if(f.id!=='diaryEntryForm')return;
   const data=diaryDraft,qty=Number(v.qty),date=v.date;
   if(!D.date(date)||!D.num(qty,100000)||qty<=0)throw Error('Datum und Menge prüfen.');
   const ok=diaryChange(d=>{
     if(data.linked){d.overrides=d.overrides.filter(o=>o.id!==data.id);d.overrides.push({id:data.id,date,qty,group:v.group,hidden:false});return}
     const item={id:data.id||M.uid('diary'),date,group:v.group,name:v.name.trim(),qty,unit:v.unit.trim(),source:data.source,ref:data.ref,...Object.fromEntries(D.keys.map(k=>[k,num(k)]))};
     if(!data.id&&['recipe','manual'].includes(item.source)&&D.linked(s).some(x=>!x.hidden&&x.date===date&&D.matchesEntry({entries:[item]},{id:x.recipeId,name:x.name},date))&&!confirm('Dieses Rezept ist an diesem Tag schon über den Wochenplan erfasst. Eine zusätzliche Portion buchen?'))throw Error('Nicht gespeichert.');
     if(!D.addEntry(d,item))throw Error('Diese Haushaltsmahlzeit wurde bereits übernommen.');
   });
   if(ok){diaryDate=date;diaryMode='day';close(false);setTab('diary');toast('Eintrag gespeichert.')}
 }catch(e){toast(e.message)}
}
document.addEventListener('change',e=>{if(e.target.id==='diaryDate'&&MealDiary.date(e.target.value)){diaryDate=e.target.value;render()}});
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='diarySearch'&&diaryDraft?.choices){const q=el.value.toLocaleLowerCase('de-DE');$('#diaryPick').innerHTML=opts(diaryDraft.choices.filter(x=>x[1].toLocaleLowerCase('de-DE').includes(q)),'')}
 if(el.name==='qty'&&el.form?.id==='diaryEntryForm'&&diaryDraft?.base&&!diaryDraft.linked){const v=MealDiary.unitValues(diaryDraft.base,Number(el.value));MealDiary.keys.forEach(k=>{el.form.elements[k].value=v[k]==null?'':Number(v[k].toFixed(4))})}
});
document.addEventListener('submit',e=>{if(['diaryGoalForm','diaryPickForm','diaryEntryForm'].includes(e.target.id)){e.preventDefault();diarySubmit(e.target)}});
