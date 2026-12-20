'use strict';
const Diary53=(()=>{
 const D=MealDiary;
 const snapshot=x=>({name:x.name,group:x.group,qty:x.qty,unit:x.unit,...D.unitValues(x)});
 const key=x=>JSON.stringify(Object.values(snapshot(x)));
 function budget(days){
   const planned=days.filter(x=>D.num(x.goal?.kcal));
   const target=planned.reduce((a,x)=>a+x.goal.kcal,0);
   const used=days.reduce((a,x)=>a+x.totals.kcal.sum,0);
   return {target,used,left:planned.length===7?target-used:null,days:planned.length,
     recorded:days.filter(x=>x.entries.length).length,missing:days.reduce((a,x)=>a+x.totals.kcal.missing,0)};
 }
 function week(days){
   const b=budget(days);
   return diaryCard('Wochenbudget',b.left===null?diaryNote('Kalorienziel für '+b.days+' von 7 Tagen hinterlegt. Für die Bilanz fehlen Zielwerte.'):
    '<h2>'+n(Math.abs(b.left),0)+' kcal '+(b.left<0?'über dem Ziel':'rechnerisch übrig')+'</h2>'+
    diaryNote(n(b.used,0)+' von '+n(b.target,0)+' kcal · '+b.recorded+'/7 Tage mit Einträgen · '+b.missing+' Einträge ohne Kalorien. Nur bekannte Werte berücksichtigt.'));
 }
 function valid(code){
   if(!/^(?:\d{8}|\d{12,14})$/.test(code))return false;
   return [...code].reverse().reduce((s,x,i)=>s+Number(x)*(i%2?3:1),0)%10===0;
 }
 // Run lengths of the four bars/spaces in each EAN digit.
 const widths=['3211','2221','2122','1411','1132','1231','1114','1312','1213','3112'];
 const parity=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
 function decode(runs){
   for(const size of [6,4]){
     const end=11+8*size;
     for(let i=1;i+end<runs.length;i+=2){
       const unit=(runs[i]+runs[i+1]+runs[i+2])/3;
       if(unit<1||runs[i-1]<unit*3||runs[i+end]<unit*3)continue;
       let digits='',pattern='';
       for(let j=0;j<size*2;j++){
         const k=i+3+j*4+(j>=size?5:0),a=runs.slice(k,k+4),sum=a.reduce((x,y)=>x+y);
         const w=a.map(x=>Math.round(x*7/sum)).join('');
         let d=widths.indexOf(w);
         if(d<0&&size===6&&j<size){d=widths.indexOf([...w].reverse().join(''));pattern+='G'}
         else if(j<size)pattern+='L';
         if(d<0)break;
         digits+=d;
       }
       if(digits.length!==size*2)continue;
       const code=size===6?parity.indexOf(pattern)+digits:digits;
       if(valid(code))return code;
     }
   }
 }
 async function scan(file){
   if(!file)return;
   const preview=$('#code53'),status=$('#status53');
   status.textContent='Foto wird gelesen …';
   try{
     const img=new Image(),url=URL.createObjectURL(file);
     try{img.src=url;await img.decode()}finally{URL.revokeObjectURL(url)}
     let code;
     if(window.BarcodeDetector)try{code=(await new BarcodeDetector().detect(img)).find(x=>valid(x.rawValue))?.rawValue}catch{}
     if(!code){
       const c=document.createElement('canvas'),ctx=c.getContext('2d',{willReadFrequently:true});
       for(const vertical of [false,true]){
         const w=vertical?img.height:img.width,h=vertical?img.width:img.height;
         c.width=Math.min(1800,w);c.height=Math.min(1400,h);
         if(vertical){ctx.translate(c.width,0);ctx.rotate(Math.PI/2)}
         ctx.drawImage(img,0,0,vertical?c.height:c.width,vertical?c.width:c.height);
         for(let y=5;y<c.height&&!code;y+=12){
           const data=ctx.getImageData(0,y,c.width,1).data;
           const line=Array.from({length:c.width},(_,i)=>data[4*i+1]);
           const threshold=(Math.min(...line)+Math.max(...line))/2;
           const runs=[0];
           for(const v of line){if((v<threshold)!==(runs.length%2===0))runs.push(0);runs[runs.length-1]++}
           code=decode(runs)||decode(runs.reverse());
         }
         if(code)break;
       }
     }
     if(!code)throw Error();
     preview.value=code;status.textContent='Nummer prüfen und Produkt suchen.';
   }catch{status.textContent='Barcode nicht erkannt. Bitte gerade fotografieren oder Nummer eintippen.'}
 }
 function product(p,unit){
   const a=p?.nutriments||{},read=k=>D.num(a[k])?a[k]/100:null;
   return {name:String(p?.product_name_de||p?.product_name||'').slice(0,200),qty:100,unit,
    kcal:read('energy-kcal_100g'),protein:read('proteins_100g'),kh:read('carbohydrates_100g'),fat:read('fat_100g')};
 }
 async function lookup(){
   const input=$('#code53'),status=$('#status53'),code=input.value.trim(),uid=diaryUser();
   if(!valid(code)){status.textContent='Nummer und Prüfziffer kontrollieren.';return}
   const button=$('#lookup53');button.disabled=true;status.textContent='Produkt wird gesucht …';
   try{
     const res=await fetch('https://world.openfoodfacts.org/api/v2/product/'+code+'.json?fields=product_name_de,product_name,nutriments',{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});
     if(res.status===404)throw Error('missing');
     if(!res.ok)throw Error();
     const data=await res.json();
     if(!data.product)throw Error('missing');
     if($('#code53')!==input||input.value.trim()!==code||uid!==diaryUser()||!D.accessible(s,uid))return;
     diaryEntryForm(null,'catalog',product(data.product,$('#unit53').value));
   }catch(e){status.textContent=e.message==='missing'?'Produkt unbekannt. Bitte manuell erfassen.':'Abruf fehlgeschlagen. Verbindung prüfen oder manuell erfassen.'}
   finally{button.disabled=false}
 }
 function barcode(){
   show('Barcode lesen',diaryNote('Barcode gerade und groß fotografieren. Das Foto bleibt lokal. Beim Suchen wird die Nummer an Open Food Facts gesendet.')+
    field('Kamera oder Foto','<input type="file" id="photo53" accept="image/*" capture="environment">')+
    field('Barcodenummer','<input inputmode="numeric" id="code53" maxlength="14">')+
    field('Bezugsgröße laut Packung','<select id="unit53"><option value="g">100 g</option><option value="ml">100 ml</option></select>')+
    '<p role="status" id="status53"></p><div class="actions">'+btn('diary53lookup','Produkt suchen','','primary','id="lookup53"')+btn('diaryManual','Manuell erfassen','','ghost')+'</div>'+
    '<p>Quelle: <a href="https://world.openfoodfacts.org/" target="_blank" rel="noopener noreferrer">Open Food Facts</a> (ODbL). Bitte Werte mit der Verpackung vergleichen.</p>','barcode53');
   $('#photo53').onchange=e=>scan(e.target.files[0]);
 }
 let choices=[];
 function library(){
   const d=D.state(s),seen=new Set(),recent=[];
   for(const x of D.all(s).reverse().sort((a,b)=>b.date.localeCompare(a.date))){
     if(!seen.has(key(x)))recent.push(x);
     seen.add(key(x));if(recent.length===10)break;
   }
   choices=[];
   const food=(x,fav)=>'<div class="item"><div class="grow">'+btn('diary53use',esc(x.name)+' · '+n(x.qty,2)+' '+esc(x.unit),choices.push(snapshot(x))-1,'link')+'</div>'+(fav?btn('diary53unfav','Entfernen',x.id,'small ghost'):'')+'</div>';
   const templates=(d.templates||[]).map(t=>'<div class="item"><div class="grow">'+btn('diary53apply',esc(t.name)+' ('+t.items.length+')',t.id,'link')+'</div>'+btn('diary53delete','Löschen',t.id,'small ghost')+'</div>').join('');
   show('Schnellauswahl · '+fmtDate(diaryDate),diaryCard('Vorlagen',templates||diaryNote('Speichere eine Mahlzeit über „Als Vorlage“.'))+diaryCard('Favoriten',(d.favorites||[]).map(x=>food(x,true)).join('')||diaryNote('Wähle bei einem Eintrag „Merken“.'))+diaryCard('Zuletzt verwendet',recent.map(x=>food(x,false)).join('')||diaryNote('Noch keine Einträge.')),'library53');
 }
 function insert(items,date){
   if(!D.date(date))return toast('Datum prüfen.');
   if(!confirm(items.map(x=>x.name+' · '+x.qty+' '+x.unit).join('\n')+'\nAls zusätzliche Einträge für '+fmtDate(date)+' speichern?'))return;
   if(diaryChange(d=>{for(const x of items)d.entries.push({...snapshot(x),date,id:M.uid('diary'),source:'manual'})})){
     diaryDate=date;close(false);render();toast('Einträge gespeichert.');
   }
 }
 function action(a,id){
   const d=D.state(s);
   if(a==='diary53code')return barcode();
   if(a==='diary53lookup')return lookup();
   if(a==='diary53library')return library();
   if(a==='diary53use'&&modal?.kind==='library53'){
     const x=choices[Number(id)];
     if(x)diaryEntryForm(null,'catalog',{...x,...D.unitValues(x,1/x.qty)});
     return;
   }
   if(a==='diary53delete'||a==='diary53unfav'){
     const k=a==='diary53delete'?'templates':'favorites';
     if(confirm('Aus der Schnellauswahl entfernen?')&&diaryChange(z=>z[k]=z[k].filter(x=>x.id!==id)))library();
     return;
   }
   if(a==='diary53apply'){
     const t=d.templates?.find(x=>x.id===id);if(t)insert(t.items,diaryDate);return;
   }
   const rows=D.daily(s,diaryDate).entries;
   if(a==='diary53template'){
     const items=rows.filter(x=>x.group===id).map(snapshot);
     const name=prompt('Name der Vorlage',D.groups.find(x=>x[0]===id)?.[1])?.trim();
     if(name&&diaryChange(z=>(z.templates??=[]).push({name,id:M.uid('tpl'),items})))toast('Vorlage gespeichert.');
     return;
   }
   const x=rows.find(v=>v.id===id);if(!x)return;
   if(a==='diary53fav'){
     if(d.favorites?.some(y=>key(y)===key(x)))return toast('Bereits gespeichert.');
     if(diaryChange(z=>(z.favorites??=[]).push({...snapshot(x),id:M.uid('fav')})))toast('Favorit gespeichert.');
   }else if(a==='diary53copy'){
     show('Kopieren · '+x.name,field('Zieldatum',diaryDateInput('dest53',M.today()))+btn('diary53confirm','Kopie erstellen',id,'primary'),'copy53');
   }else if(a==='diary53confirm')insert([x],$('#dest53').value);
 }
 return {action,week,budget,valid,decode,product,snapshot};
})();
