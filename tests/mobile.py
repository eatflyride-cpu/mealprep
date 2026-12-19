import json, threading, http.server
from playwright.sync_api import sync_playwright
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
group=dict(id='g1',name='Test',admin=True,rev=1,items=[],members=[dict(id='user',name='Anna',admin=True,self=True)])
rows=[]
changes=[]
def respond(route):
 r=route.request
 if r.url.endswith('mp4_read'):return route.fulfill(body=json.dumps(rows[0] if rows else None),content_type='application/json')
 if r.url.endswith('mp43_catalog'):return route.fulfill(json=dict(json.load(open('tests/catalog.json')),admin=True))
 if r.url.endswith('mp43_manage'):return route.fulfill(json=dict(roles=['user'],versions={}))
 if r.url.endswith('mp4_save'):
  changes.append(r.post_data_json)
  return route.fulfill(json=dict(user_id='user',revision=2,updated_at='2026-12-17T01:00:00Z'))
 if '/mealprep_data' in r.url:
  if r.method=='POST':rows.append(dict(data=r.post_data_json['data'],user_id='user',revision=1,updated_at='2026-12-17T00:00:00Z'))
  return route.fulfill(json=rows)
 if not r.url.endswith('mp_household'):
  return route.fulfill(json=[])
 op,args=r.post_data_json.values()
 res={'id':'g1'}
 if op=='list':res=[]
 if op=='read':res=group
 if op=='invite':group['inviteUntil']='2030-01-01';res={'code':'a'*32}
 if op=='write':
  for c in args['changes']:
   if c.get('id'):
    group['items']=[z for z in group['items'] if z['id']!=c['id']]
   if not c.get('drop'):
    group['items'].append(dict(c,id=c.get('id','row'+str(group['rev'])),rev=1))
   group['rev']+=1
 route.fulfill(json=res)
with sync_playwright() as pw:
 browser=pw.chromium.launch(args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':375,'height':750},service_workers='block',locale='de-DE')
 page.set_default_timeout(5000)
 page.on('pageerror',lambda e: print('ERROR',e))
 page.on('dialog',lambda d:d.accept())
 page.route('https://*.supabase.co/**',respond)
 page.add_init_script("""localStorage.setItem('philipp-mealprep-v2-session',JSON.stringify({access_token:'dummy',expires:Date.now()+3600000,user:{id:'user',email:'test@example.com'}}));window.WebSocket=class{close(){}}""")
 page.goto(url)
 page.evaluate('FoodCatalog.recalc()')
 page.click('#syncBar')
 page.click('#mpUpload')
 page.wait_for_function("document.querySelector('#syncStatus').textContent.includes('Synchronisiert')")
 page.click('#mpClose')
 page.click('#nav [data-id="recipes"]')
 page.click('[data-act=foodCatalog]')
 page.get_by_text('Katalog aus Supabase',exact=False).first.wait_for()
 page.click('[data-id=foods]')
 page.fill('#foodSearch','skyr')
 assert '63 kcal' in page.locator('#foodList').inner_text()
 page.click('#sheet [data-id=recipes]')
 page.locator('[data-act=foodCopy]').first.click()
 assert 'Kopie' in page.locator('#recipeForm [name=name]').input_value()
 page.click('#sheet .sheethead button')
 page.evaluate("s.recipes[0].note='Changed';persist()")
 page.wait_for_timeout(2100)
 assert changes and len(changes[-1]['changed'])==1 and 'recipes' not in changes[-1]['other_data'],len(changes)
 print('PASS catalog and delta')
 page.click('[data-act=foodCatalog]')
 page.click('[data-id=foods]')
 page.click('[data-act=foodEdit][data-id=""]')
 for k,val in dict(title='Hafer Test',aliases='Flocken',v0=400,v1=10,v2=60,v3=5,el=15,tl=5,stk=50).items():
  page.fill('#foodForm [name='+k+']',str(val))
 page.click('#foodForm [type=submit]')
 page.fill('#foodSearch','flocken')
 assert 'Hafer test' in page.locator('#foodList').inner_text()
 assert page.evaluate("['EL','TL','Stück','kg'].map(unit=>MealNutrition.calculate([{name:'Flocken',qty:1,unit}],1)[0])")==[60,20,200,4000]
 page.evaluate("Object.assign(s.recipes[0],{autoNutrition:true,portions:1,ingredients:[{name:'Flocken',qty:2,unit:'EL'}]})")
 page.locator('#foodList [data-act=foodEdit]').first.click()
 page.fill('#foodForm [name=v0]','300')
 page.click('#foodForm [type=submit]')
 assert page.evaluate('s.recipes[0].kcal')==90
 page.click('#sheet .sheethead button')
 print('PASS ingredients')
 page.evaluate("viewRecipe(s.recipes[0].id)")
 page.locator('#sheet summary').filter(has_text='Preise prüfen').click()
 page.locator('[data-act=packRecipe]').first.click()
 page.fill('#packForm [name=qty]','20')
 page.fill('#packForm [name=eur]','2')
 page.click('#packForm [type=submit]')
 assert page.evaluate('s.recipes[0].cost')==3,page.evaluate('[s.ownPrices,s.recipes[0].cost,FoodCatalog.quote(s.recipes[0])]')
 assert page.evaluate('FoodCatalog.quote(s.recipes[0]).buy')==4
 page.click('#sheet .sheethead button')
 page.click('[data-act=settings]')
 page.click('[data-act=adminOpen]')
 page.locator('#sheet summary').filter(has_text='Globale Rezepte').click()
 page.locator('[data-act=adminRecipe]').first.click()
 page.get_by_text('Global veröffentlichen',exact=True).wait_for()
 page.click('#sheet .sheethead button')
 print('PASS prices and admin')
 assert page.evaluate('s.recipes.every(r=>FoodCatalog.quote(r).ok)')
 assert page.evaluate("FoodCatalog.quote({portions:1,ingredients:[{name:'Skyr',qty:200,unit:'g'}]},1,{'skyr|g':{qty:200,eur:4}}).buy===4")
 assert page.evaluate("""()=>{let [x]=FoodCatalog.market([{name:'Skyr natur',qty:0.6,unit:'kg'},{name:'Skyr',qty:250,unit:'g'}],{amounts:{'skyr|g':400}});return x.qty===850&&x.need===450&&x.count===1&&x.cost===1.29}""")
 page.evaluate("openShopping('week')")
 page.wait_for_selector('[data-act=partial]')
 page.click('[data-act=bringShop]')
 page.wait_for_selector('#sheet [data-act=copyshop]')
 page.click('#sheet .sheethead button')
 page.evaluate("s.recipes[0].note='PRIVATE-NOTE'")
 page.click('#houseOpen')
 def click(label):
  page.locator('#house').get_by_role('button',name=label,exact=True).first.click()
 def field(name,value): page.locator('#house [name="'+name+'"]').last.fill(value)
 try:
  field('title','Test');field('nick','Anna');click('Haushalt erstellen')
  click('Neuer Code');page.wait_for_selector('.hCode')
  click('Zutaten');click('+ Zutat');field('title','Reis');field('qty','500');field('eur','1');click('Für Haushalt speichern');click('Aktivität')
  click('Rezepte');click('Aus Privat teilen');click('Vorschau');click('Gemeinsam speichern')
  click('Ansehen');click('‹ Zurück')
  assert 'PRIVATE-NOTE' not in json.dumps(group)
  click('Wochenplan');click('+ Gericht');field('qty','3');page.get_by_text('Portionen aufteilen',exact=True).click();field('member_user','1.3');click('Einplanen')
  page.wait_for_selector('[data-h=cart]')
  assert next(x for x in group['items'] if x['kind']=='plan')['body']['qty']==1.3
  click('Zutaten zum Einkauf');click('Auswahl hinzufügen');click('○');click('✓')
  click('Statistik');field('amount','12.50');click('Erfassen');page.get_by_text('Einkauf · 12,50',exact=False).first.wait_for();
  click('Vorrat');click('+ Vorrat');field('name','Suppe');field('qty','4');click('Speichern')
  click('−1');page.get_by_text('Suppe · 3',exact=False).first.wait_for()
  assert page.locator('#house').evaluate('d=>d.scrollWidth<=d.clientWidth+1')
  click('‹ Privat');assert page.evaluate("s.recipes[0].note")=='PRIVATE-NOTE'
  print('PASS mobile household flows')
 except:
  print(page.locator('#house').inner_text()[:1000]);raise

 assert page.evaluate("""()=>{const r=MealRecipe46.parse(JSON.stringify({'@type':'Recipe',name:'Test',recipeYield:'4 Portionen',recipeIngredient:['1/2 kg Reis','2 EL Öl'],recipeInstructions:[{'@type':'HowToStep',text:'Kochen'}],prepTime:'PT15M'}),'https://example.com/recipe');return r.portions===4&&r.ingredients[0].qty===0.5&&r.ingredients[0].unit==='kg'&&r.steps[0]==='Kochen'&&r.prepMinutes===15}""")
 assert page.evaluate("""()=>{const r=s.recipes[0],n=MealRecipe46.remember(r,{...r,name:'Geändert'});return n.history[0].recipe.name===r.name&&n.history.length<=5}""")
 assert page.evaluate("MealRecipe46.key('Hähnchen-Pfanne')===MealRecipe46.key('Hahnchen Pfanne')")
 print('PASS recipe 4.6')

 assert page.evaluate("""()=>{const A=MealAnalytics,r={id:'a',name:'A',portions:2,kcal:500,protein:40,kh:20,fat:10,cost:4},run={};A.capture(run,'meal','day-0',r);r.protein=100;return run.mealSnapshots['day-0'].protein===40&&run.mealSnapshots['day-0'].cost===2}""")
 assert page.evaluate("""()=>{const A=MealAnalytics,d={meals:[{date:'2026-12-01',protein:30,kcal:400},{date:'2026-12-01',protein:null,kcal:null}],cooks:[],costs:[{date:'2026-12-01',buy:10,actual:0}],runs:[],stock:[]},z=A.aggregate(d,A.range('month','2026-12-18'));return z.nutrients.protein.sum===30&&z.nutrients.protein.count===1&&z.amounts.actual.count===1&&z.variance===-10}""")
 assert page.evaluate("""()=>MealAnalytics.csv([['=HYPERLINK("x")']]).includes("'=HYPERLINK")""")
 page.evaluate("tab='track';render()")
 page.get_by_text('Analytics & Statistik',exact=True).wait_for()
 for label in ['Ernährung','Finanzen','Rezepte','Vorräte','Archiv','Übersicht']:
  page.locator('#view').get_by_role('button',name=label,exact=True).first.click()
 assert page.locator('#view').evaluate('d=>d.scrollWidth<=d.clientWidth+1')
 print('PASS analytics 4.7')

 assert page.evaluate("""()=>{const D=MealDiary,d=D.empty();d.goals.push({date:'2026-12-01',kcal:2000,protein:150,kh:null,fat:null},{date:'2026-12-10',kcal:2200,protein:160,kh:null,fat:null});D.validate(d);return D.goal({diary48:d},'2026-12-05').kcal===2000&&D.goal({diary48:d},'2026-12-10').kcal===2200&&!D.date('2026-02-30')}""")
 assert page.evaluate("""()=>{const D=MealDiary,q=M.clone(s),w=M.weeks(q)[0],r=M.run(q,w),v=M.slots(w)[0];r.eaten[v.key]=true;r.mealDates={[v.key]:'2026-12-18'};r.mealSnapshots={[v.key]:{name:'Test',recipeId:v.id,kcal:400,protein:40,kh:null,fat:10}};const id='plan:'+r.id+':'+v.key;q.diary48=D.empty();q.diary48.overrides.push({id,hidden:false,date:'2026-12-18',group:'lunch',qty:1.5});let d=D.daily(q,'2026-12-18');if(d.entries.filter(e=>e.id===id).length!==1||d.entries.find(e=>e.id===id).kcal!==600)return false;M.restart(q,w,true);d=D.daily(q,'2026-12-18');return d.entries.filter(e=>e.id===id).length===1&&d.entries.find(e=>e.id===id).kcal===600}""")
 page.evaluate("setTab('diary')")
 page.get_by_role('heading',name='Ernährungstagebuch',exact=True).wait_for()
 page.click('[data-act=diaryGoals]')
 page.fill('#diaryGoalForm [name=kcal]','2000')
 page.fill('#diaryGoalForm [name=protein]','150')
 page.locator('#diaryGoalForm button[type=submit]').click()
 page.wait_for_selector('[data-act=diaryManual]')
 page.click('[data-act=diaryManual]')
 page.fill('#diaryEntryForm [name=name]','Testgetränk')
 page.fill('#diaryEntryForm [name=kcal]','100')
 page.fill('#diaryEntryForm [name=protein]','0')
 page.locator('#diaryEntryForm button[type=submit]').click()
 page.get_by_text('Testgetränk',exact=True).wait_for()
 assert page.evaluate("MealDiary.daily(s,M.today()).totals.kcal.sum>=100")
 assert page.evaluate("M.importBackup(M.clone(s)).diary48.entries.some(v=>v.name==='Testgetränk'&&v.protein===0&&v.kh===null)")
 page.click('[data-act=diaryMode][data-id=week]')
 page.get_by_role('heading',name='Kalenderwoche').wait_for()
 page.click('[data-act=diaryMode][data-id=month]')
 page.get_by_role('heading',name='Kalendermonat').wait_for()
 page.click('[data-act=diaryMode][data-id=day]')
 page.click('[data-act=diaryRecipe]')
 page.locator('#diaryPick').select_option(index=0)
 page.locator('#diaryPickForm button[type=submit]').click()
 page.fill('#diaryEntryForm [name=qty]','1.5')
 assert page.evaluate("Number(document.querySelector('#diaryEntryForm [name=kcal]').value)>0")
 page.locator('#diaryEntryForm button[type=submit]').click()
 assert page.evaluate("MealDiary.state(s).entries.some(v=>v.source==='recipe'&&v.qty===1.5)")
 assert page.evaluate("!MealDiary.accessible(s,'other-user')")
 assert page.locator('#view').evaluate('d=>d.scrollWidth<=d.clientWidth+1')
 print('PASS diary 4.8')

 assert page.evaluate("""()=>{const D=MealDiary,d=D.empty(),v={id:'a',source:'household',ref:'house:1:2',name:'Test',date:'2026-12-19',group:'lunch',qty:2,unit:'Port.',kcal:800,protein:60,kh:null,fat:null};if(!D.addEntry(d,v)||D.addEntry(d,{...v,id:'b'}))return false;return D.addEntry(d,{...v,qty:1})&&d.entries.length===1&&d.entries[0].qty===1}""")
 page.evaluate("window.testDiaryEntry=MealDiary.state(s).entries.find(v=>v.source==='recipe').id")
 page.evaluate("diaryAction('diaryEdit',window.testDiaryEntry)")
 page.fill('#diaryEntryForm [name=qty]','2')
 page.locator('#diaryEntryForm button[type=submit]').click()
 assert page.evaluate("MealDiary.state(s).entries.find(v=>v.id===window.testDiaryEntry).qty===2")
 page.reload()
 page.evaluate("setTab('diary')")
 page.get_by_text('Testgetränk',exact=True).wait_for()
 assert page.evaluate("MealDiary.state(s).goals.some(v=>v.kcal===2000)")
 print('PASS diary persistence and duplicate protection')
 # 5.0 mobile navigation, editor and persisted appearance
 page.evaluate("setTab('home')")
 page.click('[data-act=settings]')
 page.click('[data-act=appearance][data-id=light]')
 assert page.evaluate("document.documentElement.dataset.theme==='light'")
 page.reload()
 assert page.evaluate("document.documentElement.dataset.theme==='light'")
 page.click('#nav [data-id=recipes]')
 page.click('[data-act=newrecipe]')
 page.locator('#recipeForm [name=steps]').fill('Schneiden\nKochen')
 page.get_by_role('button',name='Schritt 2 nach oben',exact=True).click()
 assert page.locator('#recipeForm [name=steps]').input_value()=='Kochen\nSchneiden'
 page.click('#sheet [data-act=close]')
 for width in [320,375,430,900]:
  page.set_viewport_size(dict(width=width,height=800))
  for section in ['home','plan','diary','recipes','shop','stock']:
   page.click('#nav [data-id='+section+']')
   assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),(width,section)
 print('PASS 5.0 navigation, theme persistence, editor and widths')
