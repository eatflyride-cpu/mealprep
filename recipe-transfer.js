'use strict';
const MealRecipeTransfer=(function recipeTransfer(M){
 const format="mealprep-recipes",version=1;
 const fail=(msg)=>{throw Error(msg)};
 const text=(x,label,max=200,required=false)=>{if(x==null&&!required)return "";if(typeof x!=="string"||x.length>max||required&&!x.trim())fail(label+" ist ungültig.");return x.trim()};
 const num=(x,label,lo=0,hi=1000000,required=false)=>{if(x==null&&!required)return null;if(!M.number(x,lo,hi))fail(label+" ist ungültig.");return x};
 const clean=(r,i=0)=>{
  const label="Rezept "+(i+1)+": ";
  if(!r||typeof r!=="object"||Array.isArray(r))fail(label+"Kein Rezeptobjekt.");
  const name=text(r.name,label+"Name",200,true),id=r.id==null?M.uid("recipe"):r.id;
  if(!M.validId(id))fail(label+"Ungültige ID.");
  const portions=num(r.portions,label+"Portionen",1,100,true);if(!Number.isInteger(portions))fail(label+"Portionen müssen ganzzahlig sein.");
  if(!Array.isArray(r.ingredients)||!r.ingredients.length||r.ingredients.length>200)fail(label+"1–200 Zutaten erforderlich.");
  if(!Array.isArray(r.steps)||!r.steps.length||r.steps.length>200)fail(label+"1–200 Kochschritte erforderlich.");
  const ingredients=r.ingredients.map((x,j)=>{if(!x||typeof x!=="object"||Array.isArray(x))fail(label+"Zutat "+(j+1)+" ist ungültig.");return {name:text(x.name,label+"Zutatenname",200,true),qty:num(x.qty,label+"Zutatenmenge",0.000001,10000000,true),unit:text(x.unit,label+"Einheit",40,true),cost:num(x.cost,label+"Zutatenkosten"),...(x.nutrients==null?{}:{nutrients:Array.isArray(x.nutrients)&&x.nutrients.length===4?x.nutrients.map(v=>num(v,label+"Nährwert",0,100000,true)):fail(label+"Vier Nährwerte pro Zutat erforderlich.")})}});
  const steps=r.steps.map(x=>text(x,label+"Kochschritt",20000,true));
  const photo=text(r.photo,label+"Foto",1500000);if(photo&&!/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(photo))fail(label+"Foto muss JPEG, PNG oder WebP als Data-URL sein.");
  const tags=r.tags??[];if(!Array.isArray(tags)||tags.length>50)fail(label+'Maximal 50 Tags.');const cleanTags=[...new Map(tags.map(t=>{const v=text(t,label+'Tag',40,true);return [v.toLocaleLowerCase('de-DE'),v]})).values()];
  const mins=k=>{const v=num(r[k],label+k,0,10080);if(v!==null&&!Number.isInteger(v))fail(label+k+' muss ganzzahlig sein.');return v};if(r.timeEstimated!==undefined&&typeof r.timeEstimated!=='boolean')fail(label+'timeEstimated muss true oder false sein.');
  return {id,name,sourceUrl:typeof r.sourceUrl==="string"?MealRecipe46.url(r.sourceUrl):"",...(r.autoNutrition===true?{autoNutrition:true}:{}),tags:cleanTags,prepMinutes:mins('prepMinutes'),cookMinutes:mins('cookMinutes'),timeEstimated:r.timeEstimated===true,cat:text(r.cat,label+"Kategorie",80)||"Sonstiges",portions,kcal:num(r.kcal,label+"Kalorien"),protein:num(r.protein,label+"Protein"),kh:num(r.kh,label+"Kohlenhydrate"),fat:num(r.fat,label+"Fett"),cost:num(r.cost,label+"Gesamtkosten"),ingredients,steps,meta:text(r.meta,label+"Kurzinfo",20000),extra:text(r.extra,label+"Zusätzliche Zutaten",20000),storage:text(r.storage,label+"Lagerung",20000),allergens:text(r.allergens,label+"Allergene",20000),note:text(r.note,label+"Notiz",20000),rating:num(r.rating,label+"Bewertung",0,5)??0,photo,original:false};
 };
 const pack=rs=>({format,version,recipes:rs.map(clean)});
 function parse(b){
  if(!b||b.format!==format||b.version!==version||!Array.isArray(b.recipes)||!b.recipes.length||b.recipes.length>3000)fail("Erwartet wird eine Mealprep-Rezeptdatei (Format mealprep-recipes, Version 1, 1–3000 Rezepte).");
  const recipes=b.recipes.map(clean),ids=new Set();for(const r of recipes){if(ids.has(r.id))fail("Doppelte Rezept-ID in der Datei: "+r.id);ids.add(r.id)}return recipes;
 }
 const nameKey=r=>MealRecipe46.key(r.name);
 function matches(rs,r){const byId=rs.find(x=>x.id===r.id),byName=rs.filter(x=>nameKey(x)===nameKey(r));return {byId,byName,any:!!byId||byName.length>0}}
 function merge(state,rs,policy="skip"){
  if(!["skip","copy","replace"].includes(policy))fail("Ungültige Importoption.");
  const next=M.clone(state);let added=0,replaced=0,skipped=0;
  for(const incoming of rs){
   const r=M.clone(incoming),m=matches(next.recipes,r);
   if(m.any&&policy==="skip"){skipped++;continue}
   if(m.any&&policy==="replace"){
    // ID wins only if there is no conflicting recipe with the same name.
    const target=m.byId||m.byName[0];
    if(m.byName.some(x=>x.id!==target.id)){skipped++;continue}
    const i=next.recipes.findIndex(x=>x.id===target.id);next.recipes[i]=MealRecipe46.remember(target,{...r,id:target.id,original:false});replaced++;continue;
   }
   if(m.any){r.id=M.uid("recipe");const base=r.name;let i=1;do{const suffix=i===1?" (Kopie)":" (Kopie "+i+")";r.name=base.slice(0,200-suffix.length)+suffix;i++}while(matches(next.recipes,r).any);}
   next.recipes.push(r);added++;
  }
  M.validate(next);return {next,added,replaced,skipped};
 }
 const template=()=>({format,version,recipes:[{id:"beispiel-rezept",name:"Beispiel: Skyr mit Beeren",tags:["High Protein"],prepMinutes:5,cookMinutes:0,timeEstimated:false,cat:"Vegetarisch",portions:2,kcal:200,protein:26,kh:20,fat:1,cost:3.2,ingredients:[{name:"Skyr natur",qty:500,unit:"g",cost:2},{name:"Beeren (TK)",qty:200,unit:"g",cost:1.2}],steps:["Beeren im Kühlschrank auftauen.","Skyr und Beeren auf zwei Schüsseln verteilen."],meta:"5 Min. (+ Auftauzeit)",extra:"",storage:"Gekühlt aufbewahren und zeitnah essen.",allergens:"Milch",note:"",rating:0,photo:""}]});
 return {pack,parse,merge,matches,template};
})(MealModel);
