'use strict';
const FoodCatalog=(()=>{
 let base=M.initial().recipes,source='Mitgelieferter Katalog',mode='recipes';
 const cacheKey='mealprep-food-4';
 function install(payload,label){
   if(!Array.isArray(payload?.recipes)||!payload.recipes.length||!Array.isArray(payload.foods)||!payload.foods.length)throw Error('Katalog unvollständig');
   const recipes=MealRecipeTransfer.parse(MealRecipeTransfer.pack(payload.recipes));
   MealNutrition.install(payload.foods);
   base=recipes;source=label;
 }
 try{const data=localStorage.getItem(cacheKey);if(data)install(JSON.parse(data),'Gespeicherter Katalog')}catch{}
 function receive(payload){
   install(payload,'Katalog aus Supabase');
   try{localStorage.setItem(cacheKey,JSON.stringify(payload))}catch{}
 }
 function results(value=''){
   const query=value.trim().toLocaleLowerCase('de');
   const list=mode==='recipes'?base.filter(r=>[r.name,...r.ingredients.map(i=>i.name)].some(x=>x.toLocaleLowerCase('de').includes(query))).map(r=>
     '<div class="card"><h3>'+esc(r.name)+'</h3><p class="muted">'+r.ingredients.length+' Zutaten · '+n(r.kcal,0)+' kcal · '+n(r.protein)+' g Protein je Portion</p>'+btn('foodCopy','Als Kopie bearbeiten',r.id,'ghost small')+'</div>'):
     MealNutrition.entries().filter(([key])=>key.split('|')[0].includes(query)).sort(([a],[b])=>a.localeCompare(b,'de')).map(([key,v])=>{
       const [name,unit]=key.split('|'),basis=['g','ml'].includes(unit)?'100 '+unit:'1 '+unit;
       return '<div class="card"><strong>'+esc(name[0].toLocaleUpperCase('de')+name.slice(1))+'</strong> · '+esc(basis)+'<p class="tiny muted">'+n(v[0])+' kcal · '+n(v[1])+' g Protein · '+n(v[2])+' g KH · '+n(v[3])+' g Fett</p></div>';
     });
   $('#foodList').innerHTML='<p class="muted">'+list.length+' Treffer</p>'+list.join('');
 }
 function open(next='recipes'){
   mode=next;
   show('Katalog','<div class="seg">'+btn('foodMode','Standardrezepte','recipes',mode==='recipes'?'active':'')+btn('foodMode','Zutaten','foods',mode==='foods'?'active':'')+'</div><p class="tiny muted">'+esc(source)+' · '+(mode==='recipes'?'Neue Kopien verändern deine bisherigen Rezepte nicht.':'Geschätzte Werte. Eigene Packungsangaben haben im Rezept Vorrang.')+'</p><input id="foodSearch" type="search" aria-label="Katalog durchsuchen" placeholder="Katalog durchsuchen …"><div id="foodList"></div>','foodCatalog');
   $('#foodSearch').oninput=e=>results(e.target.value);
   results();
 }
 function copy(id){
   const item=base.find(r=>r.id===id);if(!item)return;
   const r=M.clone(item);r.id=M.uid('recipe');r.original=false;r.name+=' (Kopie)';
   close(false);draft={kind:'recipe',id:r.id,source:'',duplicate:true,dirty:false,recipe:r};
   recipeForm('',true);
 }
 return {receive,open,copy};
})();
