/* Bring! official recipe URL import. Only already-public default recipe data is linked. */
'use strict';
const MealBring=(()=>{
  const M=MealModel, defaults=M.initial();
  const base=(id)=>M.getRecipe(defaults,id);
  const items=(r,p)=>M.combine(M.scaled(r,p),r.extra?r.extra.split(/[,;]/).map(name=>({name:name.trim()})).filter(x=>x.name):[]);
  const equal=(a,b)=>a.length===b.length&&a.every((x,i)=>x.key===b[i].key&&x.name===b[i].name&&x.unit===b[i].unit&&x.qty===b[i].qty);
  function recipeExport(s,id,p){
    const r=M.getRecipe(s,id),original=base(id);
    if(!r||!original||!equal(items(r,p),items(original,p)))return null;
    return {path:'bring/recipe-'+id+'.html',name:r.name,base:original.portions,requested:p};
  }
  function exportFor(s,mode,id){
    if(mode==='recipe')return recipeExport(s,id,M.servingCount(s,id));
    if(mode==='custom'&&Object.keys(s.custom.recipes).length===1&&!s.custom.items.length){
      const [[rid,p]]=Object.entries(s.custom.recipes);return recipeExport(s,rid,p);
    }
    if(mode==='week'){
      const w=M.week(s);if(!w)return null;
      const original=defaults.weeks.find(x=>x.id===w.id);if(!original)return null;
      const current=M.shoppingItems(s,'week');defaults.activeWeek=original.id;
      const old=M.shoppingItems(defaults,'week');
      if(!equal(current,old))return null;
      return {path:'bring/'+original.id+'.html',name:w.label,base:M.batchTotal(original),requested:M.batchTotal(original)};
    }
    return null;
  }
  function link(entry,root){
    const url=new URL(entry.path,root),out=new URL('https://api.getbring.com/rest/bringrecipes/deeplink');
    out.searchParams.set('url',url.href);out.searchParams.set('source','web');
    out.searchParams.set('baseQuantity',entry.base);out.searchParams.set('requestedQuantity',entry.requested);
    return out.href;
  }
  return {exportFor,recipeExport,link,items};
})();
