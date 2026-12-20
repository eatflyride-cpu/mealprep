'use strict';
const FoodCatalog=(()=>{
 let base=M.initial().recipes,source='Mitgelieferter Katalog',mode='recipes';
 const cacheKey='mealprep-food-45';
 const N=MealNutrition;
 let adminId=null,rows=[],lastQuery='';
 const admin=()=>!!adminId&&adminId===window.houseApi?.user();
 const reference={"foods":[["hähnchenhack|g",[150,21,0,7]],["putenhackfleisch|g",[150,21,0,7]],["hähnchenbrust|g",[110,23,0,1.8]],["putenbrust|g",[110,23,0,1.8]],["rinderhack (mager, 5 % fett)|g",[137,21,0,5]],["rinderhack (mager)|g",[137,21,0,5]],["schweinefilet|g",[110,22,0,2]],["geflügelsalami|g",[260,22,2,18]],["kabeljau (tk)|g",[82,18,0,0.7]],["lachs (tk)|g",[208,20,0,14]],["nudeln (trocken)|g",[355,13,71,1.5]],["spaghetti (trocken)|g",[355,13,71,1.5]],["vollkornnudeln (trocken)|g",[350,13,65,2.5]],["reis (trocken)|g",[350,7,78,1]],["quinoa (trocken)|g",[368,14,60,6]],["bulgur (trocken)|g",[350,12,70,1.5]],["couscous (trocken)|g",[350,12,70,1.5]],["spätzle (frisch)|g",[165,6,30,2]],["gnocchi|g",[155,4,32,1]],["gnocchi (kühlregal)|g",[155,4,32,1]],["schupfnudeln (kühlregal)|g",[155,4,32,1]],["tortillas|g",[310,8,52,7]],["tortillas (klein)|g",[310,8,52,7]],["vollkorn-wraps|stk",[185,5,30,4.5]],["kartoffeln|g",[75,2,15,0.1]],["süßkartoffeln|g",[86,1.6,20,0.1]],["dinkelmehl|g",[345,12,69,1.5]],["haferflocken|g",[372,13,59,7]],["speisestärke|g",[350,0.3,87,0]],["sojagranulat (trocken)|g",[335,50,17,7]],["seitan|g",[145,25,5,2.8]],["naturtofu|g",[145,15,2,8]],["tofu|g",[145,15,2,8]],["räuchertofu|g",[180,19,2,10]],["linsen (rot, trocken)|g",[345,25,53,2]],["linsen (braun, trocken)|g",[345,25,53,2]],["weiße bohnen (abgetropft)|g",[105,7,15,0.7]],["kidneybohnen (abgetropft)|g",[105,7,15,0.7]],["schwarze bohnen (abgetropft)|g",[105,7,15,0.7]],["kichererbsen (abgetropft)|g",[135,7,19,2.5]],["edamame (tk, geschält)|g",[125,12,5,5]],["eier|stk",[78,6.8,0.4,5.4]],["eier|g",[143,13,0.7,10]],["eiklar (flüssig)|g",[48,11,0.7,0.2]],["magerquark|g",[67,12,4,0.2]],["skyr|g",[63,11,4,0.2]],["hüttenkäse light|g",[75,13,3,1]],["frischkäse light|g",[105,8,4,6]],["feta light|g",[170,19,1,10]],["reibekäse light|g",[270,30,1,16]],["reibekäse light (mikrobielles lab)|g",[270,30,1,16]],["leichter streukäse|g",[270,30,1,16]],["mozzarella light|g",[165,20,1,9]],["mozzarella|g",[250,18,1,19]],["milch 1,5 %|g",[47,3.4,4.9,1.5]],["kokosmilch light|g",[75,0.7,2,7]],["wasser|g",[0,0,0,0]],["milch 1,5 %|ml",[47,3.4,4.9,1.5]],["kokosmilch light|ml",[75,0.7,2,7]],["wasser|ml",[0,0,0,0]],["leichte sahne|ml",[160,3,4,15]],["gemüsebrühe|ml",[5,0.2,0.6,0.2]],["gemüsebrühe (pulver)|g",[180,5,25,7]],["passierte tomaten|g",[30,1.5,4.8,0.2]],["tomatenmark|g",[85,4,15,0.5]],["paprika|g",[31,1,5,0.3]],["rote paprika|g",[31,1,5,0.3]],["paprika|stk",[47,1.5,7.5,0.5]],["rote paprika|stk",[47,1.5,7.5,0.5]],["zwiebel|g",[40,1.1,8,0.1]],["zwiebel|stk",[32,0.9,6.4,0.1]],["knoblauch|g",[145,6,29,0.5]],["knoblauch|zehe",[5,0.2,1,0]],["zucchini|g",[16,0.9,2.4,0.2]],["gurke|g",[16,0.9,2.4,0.2]],["champignons|g",[22,3,1,0.3]],["blattspinat (tk)|g",[23,2.9,1.4,0.4]],["spinat|g",[23,2.9,1.4,0.4]],["brokkoli (tk)|g",[34,3,4,0.4]],["brokkoli|g",[34,3,4,0.4]],["erbsen (tk)|g",[80,5,12,0.5]],["grüne bohnen (tk)|g",[32,2,4,0.3]],["lauch|g",[32,2,4,0.3]],["karotten|g",[42,1,8,0.2]],["kürbis (hokkaido)|g",[42,1,8,0.2]],["gemüse (karotten/zucchini)|g",[35,1.5,5,0.4]],["gemüsemischung|g",[35,1.5,5,0.4]],["blumenkohl (tk)|g",[26,1.6,4,0.2]],["wirsing|g",[26,1.6,4,0.2]],["weißkohl|g",[26,1.6,4,0.2]],["aubergine|g",[26,1.6,4,0.2]],["sellerie (knolle)|g",[26,1.6,4,0.2]],["sauerkraut|g",[20,1,3,0.2]],["saure gurken / gewürzgurken|g",[20,1,3,0.2]],["mais|g",[85,3,15,1.5]],["mais (abgetropft)|g",[85,3,15,1.5]],["erdnussmus|g",[620,26,12,50]],["rapsöl|g",[900,0,0,100]],["olivenöl|g",[900,0,0,100]],["kokosöl|g",[900,0,0,100]],["öl zum einfetten|g",[900,0,0,100]],["olivenöl|ml",[828,0,0,92]],["rapsöl|ml",[828,0,0,92]],["zitronensaft|g",[25,0.4,4,0.2]],["senf|g",[100,6,6,6]],["sojasauce|g",[55,8,5,0.3]],["salz|g",[0,0,0,0]],["salz|tl",[0,0,0,0]],["pfeffer|g",[251,10.4,38.7,3.3]],["paprika edelsüß|g",[282,14.1,19.1,12.9]],["paprika geräuchert|g",[282,14.1,19.1,12.9]],["currypulver|g",[325,14.3,2.6,14]],["kreuzkümmel|g",[375,17.8,33.7,22.3]],["kurkuma|g",[312,9.7,44.4,3.3]],["kümmel|g",[333,19.8,11.9,14.6]],["chili|g",[305,12,36,10]],["chiliflocken|g",[305,12,36,10]],["ingwer gemahlen|g",[335,9,57.5,4.2]],["koriander gemahlen|g",[298,12.4,13.1,17.8]],["garam masala|g",[305,12,36,10]],["gewürze nach wahl|g",[305,12,36,10]],["muskat|g",[525,6,28,36]],["oregano|g",[265,9,26.4,4.3]],["dill getrocknet|g",[260,10,35,5]],["petersilie getrocknet|g",[260,10,35,5]],["schnittlauch getrocknet|g",[260,10,35,5]],["thymian|g",[260,10,35,5]],["basilikum|g",[260,10,35,5]],["zimt|g",[247,4,27.5,1.2]],["majoran|g",[260,10,35,5]],["italienische kräuter|tl",[4,0.1,0.7,0.1]],["oregano|tl",[3,0.1,0.3,0]],["backpulver|tl",[4,0,1,0]],["paprikapulver|el",[20,1,1.3,0.9]],["frische kräuter|g",[40,3,5,0.5]],["beeren (tk)|g",[45,1,8,0.5]]],"meta":{"hähnchenhack|g":{"aliases":[],"weights":{},"rev":1},"putenhackfleisch|g":{"aliases":[],"weights":{},"rev":1},"hähnchenbrust|g":{"aliases":["hähnchenbrustfilet"],"weights":{},"rev":1},"putenbrust|g":{"aliases":[],"weights":{},"rev":1},"rinderhack (mager, 5 % fett)|g":{"aliases":["rinderhack (mager, ca. 5 % fett)"],"weights":{},"rev":1},"rinderhack (mager)|g":{"aliases":[],"weights":{},"rev":1},"schweinefilet|g":{"aliases":[],"weights":{},"rev":1},"geflügelsalami|g":{"aliases":[],"weights":{},"rev":1},"kabeljau (tk)|g":{"aliases":[],"weights":{},"rev":1},"lachs (tk)|g":{"aliases":[],"weights":{},"rev":1},"nudeln (trocken)|g":{"aliases":["nudeln (ungekocht)"],"weights":{},"rev":1},"spaghetti (trocken)|g":{"aliases":[],"weights":{},"rev":1},"vollkornnudeln (trocken)|g":{"aliases":[],"weights":{},"rev":1},"reis (trocken)|g":{"aliases":[],"weights":{},"rev":1},"quinoa (trocken)|g":{"aliases":[],"weights":{},"rev":1},"bulgur (trocken)|g":{"aliases":[],"weights":{},"rev":1},"couscous (trocken)|g":{"aliases":[],"weights":{},"rev":1},"spätzle (frisch)|g":{"aliases":[],"weights":{},"rev":1},"gnocchi|g":{"aliases":[],"weights":{},"rev":1},"gnocchi (kühlregal)|g":{"aliases":[],"weights":{},"rev":1},"schupfnudeln (kühlregal)|g":{"aliases":[],"weights":{},"rev":1},"tortillas|g":{"aliases":[],"weights":{"stk":62},"rev":1},"tortillas (klein)|g":{"aliases":[],"weights":{"stk":40},"rev":1},"vollkorn-wraps|stk":{"aliases":[],"weights":{"stk":62},"rev":1},"kartoffeln|g":{"aliases":["kartoffel"],"weights":{"stk":150},"rev":1},"süßkartoffeln|g":{"aliases":[],"weights":{},"rev":1},"dinkelmehl|g":{"aliases":[],"weights":{"el":9,"tl":3},"rev":1},"haferflocken|g":{"aliases":[],"weights":{"el":6,"tl":2},"rev":1},"speisestärke|g":{"aliases":[],"weights":{"el":9,"tl":3},"rev":1},"sojagranulat (trocken)|g":{"aliases":[],"weights":{},"rev":1},"seitan|g":{"aliases":[],"weights":{},"rev":1},"naturtofu|g":{"aliases":[],"weights":{},"rev":1},"tofu|g":{"aliases":[],"weights":{},"rev":1},"räuchertofu|g":{"aliases":[],"weights":{},"rev":1},"linsen (rot, trocken)|g":{"aliases":[],"weights":{},"rev":1},"linsen (braun, trocken)|g":{"aliases":[],"weights":{},"rev":1},"weiße bohnen (abgetropft)|g":{"aliases":[],"weights":{},"rev":1},"kidneybohnen (abgetropft)|g":{"aliases":[],"weights":{},"rev":1},"schwarze bohnen (abgetropft)|g":{"aliases":[],"weights":{},"rev":1},"kichererbsen (abgetropft)|g":{"aliases":[],"weights":{},"rev":1},"edamame (tk, geschält)|g":{"aliases":[],"weights":{},"rev":1},"eier|stk":{"aliases":["ei"],"weights":{"stk":55},"rev":1},"eier|g":{"aliases":["eier (ohne schale)"],"weights":{"stk":55},"rev":1},"eiklar (flüssig)|g":{"aliases":[],"weights":{},"rev":1},"magerquark|g":{"aliases":[],"weights":{"el":15,"tl":5},"rev":1},"skyr|g":{"aliases":["skyr natur"],"weights":{"el":15,"tl":5},"rev":1},"hüttenkäse light|g":{"aliases":[],"weights":{},"rev":1},"frischkäse light|g":{"aliases":[],"weights":{"el":15,"tl":5},"rev":1},"feta light|g":{"aliases":[],"weights":{},"rev":1},"reibekäse light|g":{"aliases":[],"weights":{},"rev":1},"reibekäse light (mikrobielles lab)|g":{"aliases":[],"weights":{},"rev":1},"leichter streukäse|g":{"aliases":[],"weights":{},"rev":1},"mozzarella light|g":{"aliases":[],"weights":{},"rev":1},"mozzarella|g":{"aliases":[],"weights":{},"rev":1},"milch 1,5 %|g":{"aliases":[],"weights":{"el":15.45,"tl":5.15,"ml":1.03},"rev":1},"kokosmilch light|g":{"aliases":[],"weights":{"el":15,"tl":5,"ml":1},"rev":1},"wasser|g":{"aliases":[],"weights":{"el":15,"tl":5,"ml":1},"rev":1},"milch 1,5 %|ml":{"aliases":[],"weights":{"el":15.45,"tl":5.15,"ml":1.03},"rev":1},"kokosmilch light|ml":{"aliases":[],"weights":{"el":15,"tl":5,"ml":1},"rev":1},"wasser|ml":{"aliases":[],"weights":{"el":15,"tl":5,"ml":1},"rev":1},"leichte sahne|ml":{"aliases":[],"weights":{"el":15,"tl":5,"ml":1},"rev":1},"gemüsebrühe|ml":{"aliases":[],"weights":{"el":15,"tl":5,"ml":1},"rev":1},"gemüsebrühe (pulver)|g":{"aliases":[],"weights":{},"rev":1},"passierte tomaten|g":{"aliases":[],"weights":{"el":15,"tl":5},"rev":1},"tomatenmark|g":{"aliases":[],"weights":{"el":15,"tl":5},"rev":1},"paprika|g":{"aliases":[],"weights":{"stk":166.67},"rev":1},"rote paprika|g":{"aliases":[],"weights":{"stk":166.67},"rev":1},"paprika|stk":{"aliases":[],"weights":{"stk":166.67},"rev":1},"rote paprika|stk":{"aliases":[],"weights":{"stk":166.67},"rev":1},"zwiebel|g":{"aliases":["zwiebeln"],"weights":{"stk":100},"rev":1},"zwiebel|stk":{"aliases":[],"weights":{"stk":100},"rev":1},"knoblauch|g":{"aliases":[],"weights":{"zehe":5},"rev":1},"knoblauch|zehe":{"aliases":[],"weights":{"zehe":5},"rev":1},"zucchini|g":{"aliases":[],"weights":{"stk":250},"rev":1},"gurke|g":{"aliases":[],"weights":{"stk":350},"rev":1},"champignons|g":{"aliases":[],"weights":{},"rev":1},"blattspinat (tk)|g":{"aliases":[],"weights":{},"rev":1},"spinat|g":{"aliases":[],"weights":{},"rev":1},"brokkoli (tk)|g":{"aliases":[],"weights":{},"rev":1},"brokkoli|g":{"aliases":[],"weights":{},"rev":1},"erbsen (tk)|g":{"aliases":[],"weights":{},"rev":1},"grüne bohnen (tk)|g":{"aliases":[],"weights":{},"rev":1},"lauch|g":{"aliases":[],"weights":{},"rev":1},"karotten|g":{"aliases":[],"weights":{"stk":80},"rev":1},"kürbis (hokkaido)|g":{"aliases":[],"weights":{},"rev":1},"gemüse (karotten/zucchini)|g":{"aliases":[],"weights":{},"rev":1},"gemüsemischung|g":{"aliases":[],"weights":{},"rev":1},"blumenkohl (tk)|g":{"aliases":[],"weights":{},"rev":1},"wirsing|g":{"aliases":[],"weights":{},"rev":1},"weißkohl|g":{"aliases":[],"weights":{},"rev":1},"aubergine|g":{"aliases":[],"weights":{},"rev":1},"sellerie (knolle)|g":{"aliases":[],"weights":{},"rev":1},"sauerkraut|g":{"aliases":[],"weights":{},"rev":1},"saure gurken / gewürzgurken|g":{"aliases":[],"weights":{},"rev":1},"mais|g":{"aliases":[],"weights":{},"rev":1},"mais (abgetropft)|g":{"aliases":[],"weights":{},"rev":1},"erdnussmus|g":{"aliases":[],"weights":{"el":15,"tl":5},"rev":1},"rapsöl|g":{"aliases":[],"weights":{"el":13.8,"tl":4.6,"ml":0.92},"rev":1},"olivenöl|g":{"aliases":[],"weights":{"el":13.8,"tl":4.6,"ml":0.92},"rev":1},"kokosöl|g":{"aliases":[],"weights":{"el":13.8,"tl":4.6,"ml":0.92},"rev":1},"öl zum einfetten|g":{"aliases":[],"weights":{"el":13.8,"tl":4.6,"ml":0.92},"rev":1},"olivenöl|ml":{"aliases":[],"weights":{"el":13.8,"tl":4.6,"ml":0.92},"rev":1},"rapsöl|ml":{"aliases":[],"weights":{"el":13.8,"tl":4.6,"ml":0.92},"rev":1},"zitronensaft|g":{"aliases":[],"weights":{"el":15,"tl":5,"ml":1},"rev":1},"senf|g":{"aliases":[],"weights":{"el":15,"tl":5,"ml":1},"rev":1},"sojasauce|g":{"aliases":[],"weights":{"el":17.4,"tl":5.8,"ml":1.16},"rev":1},"salz|g":{"aliases":[],"weights":{"el":15,"tl":5},"rev":1},"salz|tl":{"aliases":[],"weights":{"el":15,"tl":5},"rev":1},"pfeffer|g":{"aliases":[],"weights":{"el":7,"tl":2.333},"rev":1},"paprika edelsüß|g":{"aliases":[],"weights":{"el":7,"tl":2.333},"rev":1},"paprika geräuchert|g":{"aliases":[],"weights":{"el":7,"tl":2.333},"rev":1},"currypulver|g":{"aliases":[],"weights":{"el":7,"tl":2.333},"rev":1},"kreuzkümmel|g":{"aliases":[],"weights":{"el":7,"tl":2.333},"rev":1},"kurkuma|g":{"aliases":[],"weights":{"el":7,"tl":2.333},"rev":1},"kümmel|g":{"aliases":[],"weights":{"el":7,"tl":2.333},"rev":1},"chili|g":{"aliases":[],"weights":{"el":7,"tl":2.333},"rev":1},"chiliflocken|g":{"aliases":[],"weights":{"el":7,"tl":2.333},"rev":1},"ingwer gemahlen|g":{"aliases":[],"weights":{"el":7,"tl":2.333},"rev":1},"koriander gemahlen|g":{"aliases":[],"weights":{"el":7,"tl":2.333},"rev":1},"garam masala|g":{"aliases":[],"weights":{"el":7,"tl":2.333},"rev":1},"gewürze nach wahl|g":{"aliases":[],"weights":{"el":7,"tl":2.333},"rev":1},"muskat|g":{"aliases":[],"weights":{"el":7,"tl":2.333},"rev":1},"oregano|g":{"aliases":[],"weights":{"el":3,"tl":1},"rev":1},"dill getrocknet|g":{"aliases":[],"weights":{"el":3,"tl":1},"rev":1},"petersilie getrocknet|g":{"aliases":[],"weights":{"el":3,"tl":1},"rev":1},"schnittlauch getrocknet|g":{"aliases":[],"weights":{"el":3,"tl":1},"rev":1},"thymian|g":{"aliases":[],"weights":{"el":3,"tl":1},"rev":1},"basilikum|g":{"aliases":[],"weights":{"el":3,"tl":1},"rev":1},"zimt|g":{"aliases":[],"weights":{"el":7,"tl":2.333},"rev":1},"majoran|g":{"aliases":[],"weights":{"el":3,"tl":1},"rev":1},"italienische kräuter|tl":{"aliases":[],"weights":{"el":3,"tl":1},"rev":1},"oregano|tl":{"aliases":[],"weights":{"el":3,"tl":1},"rev":1},"backpulver|tl":{"aliases":[],"weights":{"el":12,"tl":4},"rev":1},"paprikapulver|el":{"aliases":[],"weights":{"el":7,"tl":2.333},"rev":1},"frische kräuter|g":{"aliases":[],"weights":{},"rev":1},"beeren (tk)|g":{"aliases":[],"weights":{},"rev":1}},"prices":{"hähnchenhack|g":{"qty":400,"eur":3.49,"source":"https://www.aldi-sued.de/produkt/-fair-gut-haehnchen-hackfleisch-mild-gewuerzt-400-g-000000000000685231","date":"2026-12-17","estimate":true},"putenhackfleisch|g":{"qty":400,"eur":3.99,"source":null,"date":"2026-12-17","estimate":true},"hähnchenbrust|g":{"qty":600,"eur":6.79,"source":"https://www.aldi-sued.de/produkt/meine-metzgerei-haehnchen-brustfilet-600-g-000000000000211427","date":"2026-12-17","estimate":true},"putenbrust|g":{"qty":800,"eur":9.99,"source":"https://www.aldi-sued.de/produkt/meine-metzgerei-putenbrustfilet-800-g-000000000000488109","date":"2026-12-17","estimate":true},"rinderhack (mager, 5 % fett)|g":{"qty":400,"eur":5.49,"source":"https://www.aldi-sued.de/produkt/meine-metzgerei-rind-hackfleisch-5-fett-400-g-000000000000550895","date":"2026-12-17","estimate":true},"rinderhack (mager)|g":{"qty":400,"eur":5.49,"source":"https://www.aldi-sued.de/produkt/meine-metzgerei-rind-hackfleisch-5-fett-400-g-000000000000550895","date":"2026-12-17","estimate":true},"schweinefilet|g":{"qty":500,"eur":5.49,"source":null,"date":"2026-12-17","estimate":true},"geflügelsalami|g":{"qty":100,"eur":1.99,"source":"https://www.aldi-sued.de/produkt/gueldenhof-fettreduzierte-gefluegelsalami-100-g-klassik-000000000204565001","date":"2026-12-17","estimate":true},"kabeljau (tk)|g":{"qty":400,"eur":6.99,"source":null,"date":"2026-12-17","estimate":true},"lachs (tk)|g":{"qty":250,"eur":4.99,"source":"https://www.aldi-sued.de/produkt/golden-seafood-lachsfilets-250-g-000000000000191385","date":"2026-12-17","estimate":true},"nudeln (trocken)|g":{"qty":500,"eur":0.59,"source":"https://www.aldi-sued.de/produkt/cucina-fusilli-500-g-000000000000631120","date":"2026-12-17","estimate":true},"spaghetti (trocken)|g":{"qty":500,"eur":0.59,"source":"https://www.aldi-sued.de/produkt/cucina-spaghetti-500-g-000000000000631119","date":"2026-12-17","estimate":true},"vollkornnudeln (trocken)|g":{"qty":500,"eur":0.85,"source":"https://www.aldi-sued.de/produkt/bio-bio-vollkorn-farfalle-500-g-000000000000602245","date":"2026-12-17","estimate":true},"reis (trocken)|g":{"qty":1000,"eur":1.39,"source":"https://www.aldi-sued.de/produkt/bon-ri-parboiled-reis-1-kg-000000000000194682","date":"2026-12-17","estimate":true},"quinoa (trocken)|g":{"qty":500,"eur":3.49,"source":null,"date":"2026-12-17","estimate":true},"bulgur (trocken)|g":{"qty":500,"eur":1.69,"source":null,"date":"2026-12-17","estimate":true},"couscous (trocken)|g":{"qty":500,"eur":1.69,"source":null,"date":"2026-12-17","estimate":true},"spätzle (frisch)|g":{"qty":500,"eur":2.39,"source":"https://www.aldi-sued.de/produkt/gourmet-finest-cuisine-spaetzle-500-g-dinkel-000000000277810001","date":"2026-12-17","estimate":true},"gnocchi|g":{"qty":500,"eur":0.99,"source":"https://www.aldi-sued.de/produkt/cucina-gnocchi-500-g-000000000635994003","date":"2026-12-17","estimate":true},"gnocchi (kühlregal)|g":{"qty":500,"eur":0.99,"source":"https://www.aldi-sued.de/produkt/cucina-gnocchi-500-g-000000000635994003","date":"2026-12-17","estimate":true},"schupfnudeln (kühlregal)|g":{"qty":500,"eur":1.99,"source":null,"date":"2026-12-17","estimate":true},"tortillas|g":{"qty":496,"eur":1.59,"source":"https://www.aldi-sued.de/produkt/goldaehren-weizen-wraps-496-g-000000000000665948","date":"2026-12-17","estimate":true},"tortillas (klein)|g":{"qty":320,"eur":1.59,"source":null,"date":"2026-12-17","estimate":true},"vollkorn-wraps|stk":{"qty":6,"eur":2.29,"source":null,"date":"2026-12-17","estimate":true},"kartoffeln|g":{"qty":1500,"eur":1.69,"source":"https://www.aldi-sued.de/produkt/nur-nur-natur-bio-speisekartoffeln-festkochend-1-5-kg-000000000000606061","date":"2026-12-17","estimate":true},"süßkartoffeln|g":{"qty":1000,"eur":2.99,"source":null,"date":"2026-12-17","estimate":true},"dinkelmehl|g":{"qty":1000,"eur":0.99,"source":"https://www.aldi-sued.de/produkt/back-family-dinkelmehl-type-630-1-kg-000000000000740545","date":"2026-12-17","estimate":true},"haferflocken|g":{"qty":500,"eur":0.85,"source":"https://www.aldi-sued.de/produkt/nur-nur-natur-bio-haferflocken-zart-500-g-000000000000577773","date":"2026-12-17","estimate":true},"speisestärke|g":{"qty":400,"eur":1.98,"source":"https://www.aldi-sued.de/produkt/goldaehren-speisestaerke-400-g-000000000000187296","date":"2026-12-17","estimate":true},"sojagranulat (trocken)|g":{"qty":250,"eur":2.49,"source":null,"date":"2026-12-17","estimate":true},"seitan|g":{"qty":200,"eur":3.29,"source":null,"date":"2026-12-17","estimate":true},"naturtofu|g":{"qty":400,"eur":2.29,"source":"https://www.aldi-sued.de/produkt/my-vay-bio-tofu-natur-400-g-000000000648517001","date":"2026-12-17","estimate":true},"tofu|g":{"qty":400,"eur":2.29,"source":"https://www.aldi-sued.de/produkt/my-vay-bio-tofu-natur-400-g-000000000648517001","date":"2026-12-17","estimate":true},"räuchertofu|g":{"qty":360,"eur":2.29,"source":"https://www.aldi-sued.de/produkt/my-vay-bio-tofu-geraeuchert-360-g-000000000648517002","date":"2026-12-17","estimate":true},"linsen (rot, trocken)|g":{"qty":500,"eur":1.99,"source":null,"date":"2026-12-17","estimate":true},"linsen (braun, trocken)|g":{"qty":500,"eur":1.89,"source":null,"date":"2026-12-17","estimate":true},"weiße bohnen (abgetropft)|g":{"qty":240,"eur":0.99,"source":null,"date":"2026-12-17","estimate":true},"kidneybohnen (abgetropft)|g":{"qty":255,"eur":0.89,"source":null,"date":"2026-12-17","estimate":true},"schwarze bohnen (abgetropft)|g":{"qty":240,"eur":1.29,"source":null,"date":"2026-12-17","estimate":true},"kichererbsen (abgetropft)|g":{"qty":265,"eur":1,"source":"https://www.aldi-sued.de/produkt/king-s-crown-kichererbsen-265-g-000000000000276145","date":"2026-12-17","estimate":true},"edamame (tk, geschält)|g":{"qty":400,"eur":2.99,"source":null,"date":"2026-12-17","estimate":true},"eier|stk":{"qty":10,"eur":2.99,"source":"https://www.aldi-sued.de/produkt/landfreude-eier-aus-freilandhaltung-10er-packung-000000000000205265","date":"2026-12-17","estimate":true},"eier|g":{"qty":550,"eur":2.99,"source":"https://www.aldi-sued.de/produkt/landfreude-eier-aus-freilandhaltung-10er-packung-000000000000205265","date":"2026-12-17","estimate":true},"eiklar (flüssig)|g":{"qty":500,"eur":3.49,"source":null,"date":"2026-12-17","estimate":true},"magerquark|g":{"qty":500,"eur":1.19,"source":null,"date":"2026-12-17","estimate":true},"skyr|g":{"qty":500,"eur":1.29,"source":"https://www.aldi-sued.de/produkt/milsani-skyr-500-g-000000000000203092","date":"2026-12-17","estimate":true},"hüttenkäse light|g":{"qty":200,"eur":1.29,"source":null,"date":"2026-12-17","estimate":true},"frischkäse light|g":{"qty":200,"eur":1.29,"source":null,"date":"2026-12-17","estimate":true},"feta light|g":{"qty":150,"eur":2.19,"source":null,"date":"2026-12-17","estimate":true},"reibekäse light|g":{"qty":150,"eur":1.99,"source":null,"date":"2026-12-17","estimate":true},"reibekäse light (mikrobielles lab)|g":{"qty":150,"eur":1.99,"source":null,"date":"2026-12-17","estimate":true},"leichter streukäse|g":{"qty":150,"eur":1.99,"source":null,"date":"2026-12-17","estimate":true},"mozzarella light|g":{"qty":125,"eur":0.89,"source":"https://www.aldi-sued.de/produkt/cucina-mozzarella-125-g-light-000000000202689002","date":"2026-12-17","estimate":true},"mozzarella|g":{"qty":125,"eur":0.99,"source":null,"date":"2026-12-17","estimate":true},"milch 1,5 %|g":{"qty":1030,"eur":0.85,"source":"https://www.aldi-sued.de/produkt/milsani-frische-milch-1-5-1-l-fettarm-000000000330645001","date":"2026-12-17","estimate":true},"kokosmilch light|g":{"qty":400,"eur":1.19,"source":"https://www.aldi-sued.de/produkt/asia-green-garden-kokosnussmilch-400-ml-fettreduziert-000000000191455002","date":"2026-12-17","estimate":true},"wasser|g":{"qty":1000,"eur":0,"source":null,"date":"2026-12-17","estimate":true},"milch 1,5 %|ml":{"qty":1000,"eur":0.85,"source":"https://www.aldi-sued.de/produkt/milsani-frische-milch-1-5-1-l-fettarm-000000000330645001","date":"2026-12-17","estimate":true},"kokosmilch light|ml":{"qty":400,"eur":1.19,"source":"https://www.aldi-sued.de/produkt/asia-green-garden-kokosnussmilch-400-ml-fettreduziert-000000000191455002","date":"2026-12-17","estimate":true},"wasser|ml":{"qty":1000,"eur":0,"source":null,"date":"2026-12-17","estimate":true},"leichte sahne|ml":{"qty":250,"eur":1.39,"source":null,"date":"2026-12-17","estimate":true},"gemüsebrühe|ml":{"qty":5000,"eur":1.49,"source":null,"date":"2026-12-17","estimate":true},"gemüsebrühe (pulver)|g":{"qty":100,"eur":1.49,"source":null,"date":"2026-12-17","estimate":true},"passierte tomaten|g":{"qty":500,"eur":0.65,"source":"https://www.aldi-sued.de/produkt/king-s-crown-passierte-tomaten-500-g-000000000000263580","date":"2026-12-17","estimate":true},"tomatenmark|g":{"qty":200,"eur":0.89,"source":"https://www.aldi-sued.de/produkt/king-s-crown-tomatenmark-200-g-000000000000381423","date":"2026-12-17","estimate":true},"paprika|g":{"qty":500,"eur":2.49,"source":null,"date":"2026-12-17","estimate":true},"rote paprika|g":{"qty":500,"eur":2.49,"source":null,"date":"2026-12-17","estimate":true},"paprika|stk":{"qty":3,"eur":2.49,"source":null,"date":"2026-12-17","estimate":true},"rote paprika|stk":{"qty":3,"eur":2.49,"source":null,"date":"2026-12-17","estimate":true},"zwiebel|g":{"qty":1000,"eur":1.59,"source":null,"date":"2026-12-17","estimate":true},"zwiebel|stk":{"qty":10,"eur":1.59,"source":null,"date":"2026-12-17","estimate":true},"knoblauch|g":{"qty":200,"eur":0.69,"source":"https://www.aldi-sued.de/produkt/natur-lieblinge-knoblauch-200-g-000000000000229350","date":"2026-12-17","estimate":true},"knoblauch|zehe":{"qty":40,"eur":0.69,"source":"https://www.aldi-sued.de/produkt/natur-lieblinge-knoblauch-200-g-000000000000229350","date":"2026-12-17","estimate":true},"zucchini|g":{"qty":500,"eur":1.49,"source":null,"date":"2026-12-17","estimate":true},"gurke|g":{"qty":350,"eur":0.99,"source":null,"date":"2026-12-17","estimate":true},"champignons|g":{"qty":400,"eur":1.99,"source":null,"date":"2026-12-17","estimate":true},"blattspinat (tk)|g":{"qty":750,"eur":2.69,"source":"https://www.aldi-sued.de/produkt/bio-bio-gemuesesortiment-750-g-blattspinat-000000000584753002","date":"2026-12-17","estimate":true},"spinat|g":{"qty":300,"eur":1.99,"source":null,"date":"2026-12-17","estimate":true},"brokkoli (tk)|g":{"qty":750,"eur":2.69,"source":"https://www.aldi-sued.de/produkt/bio-bio-gemuesesortiment-750-g-broccoli-000000000584724002","date":"2026-12-17","estimate":true},"brokkoli|g":{"qty":500,"eur":1.79,"source":null,"date":"2026-12-17","estimate":true},"erbsen (tk)|g":{"qty":1000,"eur":2.39,"source":"https://www.aldi-sued.de/produkt/all-seasons-gemuesesortiment-1-kg-erbsen-000000000269837001","date":"2026-12-17","estimate":true},"grüne bohnen (tk)|g":{"qty":750,"eur":2.19,"source":null,"date":"2026-12-17","estimate":true},"lauch|g":{"qty":400,"eur":1.29,"source":null,"date":"2026-12-17","estimate":true},"karotten|g":{"qty":1000,"eur":1.29,"source":null,"date":"2026-12-17","estimate":true},"kürbis (hokkaido)|g":{"qty":1000,"eur":2.49,"source":null,"date":"2026-12-17","estimate":true},"gemüse (karotten/zucchini)|g":{"qty":500,"eur":1.49,"source":null,"date":"2026-12-17","estimate":true},"gemüsemischung|g":{"qty":1000,"eur":2.49,"source":null,"date":"2026-12-17","estimate":true},"blumenkohl (tk)|g":{"qty":750,"eur":2.69,"source":"https://www.aldi-sued.de/produkt/bio-bio-gemuesesortiment-750-g-blumenkohl-000000000584753004","date":"2026-12-17","estimate":true},"wirsing|g":{"qty":1000,"eur":1.69,"source":null,"date":"2026-12-17","estimate":true},"weißkohl|g":{"qty":1000,"eur":1.29,"source":null,"date":"2026-12-17","estimate":true},"aubergine|g":{"qty":300,"eur":1.49,"source":null,"date":"2026-12-17","estimate":true},"sellerie (knolle)|g":{"qty":800,"eur":1.49,"source":null,"date":"2026-12-17","estimate":true},"sauerkraut|g":{"qty":520,"eur":1.49,"source":"https://www.aldi-sued.de/produkt/nur-nur-natur-bio-sauerkraut-520-g-000000000586762002","date":"2026-12-17","estimate":true},"saure gurken / gewürzgurken|g":{"qty":360,"eur":2.65,"source":"https://www.aldi-sued.de/produkt/nur-nur-natur-bio-gewuerzgurken-360-g-000000000000510156","date":"2026-12-17","estimate":true},"mais|g":{"qty":285,"eur":0.99,"source":null,"date":"2026-12-17","estimate":true},"mais (abgetropft)|g":{"qty":285,"eur":0.99,"source":null,"date":"2026-12-17","estimate":true},"erdnussmus|g":{"qty":350,"eur":3.49,"source":null,"date":"2026-12-17","estimate":true},"rapsöl|g":{"qty":460,"eur":1.39,"source":"https://www.aldi-sued.de/produkt/bellasan-natives-rapsoel-500-ml-000000000000194677","date":"2026-12-17","estimate":true},"olivenöl|g":{"qty":690,"eur":5.49,"source":"https://www.aldi-sued.de/produkt/bellasan-olivenoel-extra-nativ-0-75-l-000000000000551553","date":"2026-12-17","estimate":true},"kokosöl|g":{"qty":200,"eur":2.99,"source":null,"date":"2026-12-17","estimate":true},"öl zum einfetten|g":{"qty":460,"eur":1.39,"source":"https://www.aldi-sued.de/produkt/bellasan-natives-rapsoel-500-ml-000000000000194677","date":"2026-12-17","estimate":true},"olivenöl|ml":{"qty":750,"eur":5.49,"source":"https://www.aldi-sued.de/produkt/bellasan-olivenoel-extra-nativ-0-75-l-000000000000551553","date":"2026-12-17","estimate":true},"rapsöl|ml":{"qty":500,"eur":1.39,"source":"https://www.aldi-sued.de/produkt/bellasan-natives-rapsoel-500-ml-000000000000194677","date":"2026-12-17","estimate":true},"zitronensaft|g":{"qty":200,"eur":0.99,"source":null,"date":"2026-12-17","estimate":true},"senf|g":{"qty":250,"eur":0.49,"source":"https://www.aldi-sued.de/produkt/delikato-senf-mittelscharf-250-ml-000000000000194373","date":"2026-12-17","estimate":true},"sojasauce|g":{"qty":290,"eur":1.39,"source":"https://www.aldi-sued.de/produkt/asia-green-garden-soja-sauce-250-ml-classic-000000000650283001","date":"2026-12-17","estimate":true},"salz|g":{"qty":500,"eur":0.39,"source":null,"date":"2026-12-17","estimate":true},"salz|tl":{"qty":100,"eur":0.39,"source":null,"date":"2026-12-17","estimate":true},"pfeffer|g":{"qty":50,"eur":0.75,"source":"https://www.aldi-sued.de/produkt/le-gusto-pfeffer-weiss-50-g-000000000616980002","date":"2026-12-17","estimate":true},"paprika edelsüß|g":{"qty":50,"eur":0.75,"source":"https://www.aldi-sued.de/produkt/le-gusto-paprika-edelsuess-gemahlen-50-g-000000000000194339","date":"2026-12-17","estimate":true},"paprika geräuchert|g":{"qty":45,"eur":1.99,"source":null,"date":"2026-12-17","estimate":true},"currypulver|g":{"qty":45,"eur":0.75,"source":"https://www.aldi-sued.de/produkt/le-gusto-curry-45-g-000000000616990001","date":"2026-12-17","estimate":true},"kreuzkümmel|g":{"qty":40,"eur":1.69,"source":null,"date":"2026-12-17","estimate":true},"kurkuma|g":{"qty":40,"eur":1.69,"source":null,"date":"2026-12-17","estimate":true},"kümmel|g":{"qty":40,"eur":1.29,"source":null,"date":"2026-12-17","estimate":true},"chili|g":{"qty":40,"eur":1.29,"source":null,"date":"2026-12-17","estimate":true},"chiliflocken|g":{"qty":35,"eur":1.69,"source":null,"date":"2026-12-17","estimate":true},"ingwer gemahlen|g":{"qty":40,"eur":1.69,"source":null,"date":"2026-12-17","estimate":true},"koriander gemahlen|g":{"qty":35,"eur":1.69,"source":null,"date":"2026-12-17","estimate":true},"garam masala|g":{"qty":40,"eur":1.99,"source":null,"date":"2026-12-17","estimate":true},"gewürze nach wahl|g":{"qty":50,"eur":1.29,"source":null,"date":"2026-12-17","estimate":true},"muskat|g":{"qty":20,"eur":2.29,"source":null,"date":"2026-12-17","estimate":true},"oregano|g":{"qty":12,"eur":0.75,"source":"https://www.aldi-sued.de/produkt/le-gusto-kraeutersortiment-oregano-12-g-000000000317380002","date":"2026-12-17","estimate":true},"dill getrocknet|g":{"qty":15,"eur":1.29,"source":null,"date":"2026-12-17","estimate":true},"petersilie getrocknet|g":{"qty":15,"eur":1.29,"source":null,"date":"2026-12-17","estimate":true},"schnittlauch getrocknet|g":{"qty":20,"eur":2.29,"source":"https://www.aldi-sued.de/produkt/nur-nur-natur-bio-kraeuter-schnittlauch-20-g-000000000622602001","date":"2026-12-17","estimate":true},"thymian|g":{"qty":20,"eur":0.75,"source":"https://www.aldi-sued.de/produkt/le-gusto-kraeutersortiment-thymian-20-g-000000000317380005","date":"2026-12-17","estimate":true},"basilikum|g":{"qty":15,"eur":1.29,"source":null,"date":"2026-12-17","estimate":true},"zimt|g":{"qty":68,"eur":0.99,"source":"https://www.aldi-sued.de/produkt/le-gusto-zimt-68-g-000000000000710971","date":"2026-12-17","estimate":true},"majoran|g":{"qty":15,"eur":1.29,"source":null,"date":"2026-12-17","estimate":true},"italienische kräuter|tl":{"qty":20,"eur":1.29,"source":null,"date":"2026-12-17","estimate":true},"oregano|tl":{"qty":12,"eur":0.75,"source":"https://www.aldi-sued.de/produkt/le-gusto-kraeutersortiment-oregano-12-g-000000000317380002","date":"2026-12-17","estimate":true},"backpulver|tl":{"qty":37,"eur":0.45,"source":"https://www.aldi-sued.de/produkt/back-family-backpulver-150-g-000000000000186882","date":"2026-12-17","estimate":true},"paprikapulver|el":{"qty":7,"eur":0.75,"source":"https://www.aldi-sued.de/produkt/le-gusto-paprika-edelsuess-gemahlen-50-g-000000000000194339","date":"2026-12-17","estimate":true},"frische kräuter|g":{"qty":30,"eur":1.29,"source":null,"date":"2026-12-17","estimate":true},"beeren (tk)|g":{"qty":300,"eur":3.69,"source":"https://www.aldi-sued.de/produkt/bio-bio-obstsortiment-300-g-beerenmischung-000000000615419001","date":"2026-12-17","estimate":true}}};
 N.install(reference.foods,reference.meta);
 let globalPriceHistory=[],prices=reference.prices,state={},priceReturn='',adminView=false;
 const unit=u=>({kg:'g',l:'ml','stück':'stk','stk.':'stk','esslöffel':'el','teelöffel':'tl'})[N.normal(u)]||N.normal(u);
 const size=u=>['kg','l'].includes(N.normal(u))?1000:1;
 const keyOf=x=>x.name+'|'+x.basis;
 const labelKey=k=>k.split('|').join(' · ');
 const privatePrices=()=>s.ownPrices||{};
 function lookup(it,house=null){
   const q=N.normal(it.name),b=unit(it.unit),qty=it.qty*size(it.unit);
   const options=N.records().filter(x=>(!house||!x.personal)&&(x.name===q||x.aliases.includes(q)));
   const candidates=[...new Set([...options.filter(x=>x.basis===b).map(keyOf),q+'|'+b,...options.map(keyOf)])];
   for(const table of [house||privatePrices(),prices])for(const k of candidates){
     const pack=table[k];if(!pack||!Number.isFinite(pack.eur)||!(pack.qty>0))continue;
     const basis=k.split('|')[1];
     if(basis===b)return {k,pack,qty};
     for(const x of options){
       const g=u=>u==='g'?1:Number(x.weights[u]);
       if(g(b)>0&&g(basis)>0)return {k,pack,qty:qty*g(b)/g(basis)};
     }
   }
   const preferred=options.find(x=>x.basis===b)||options.find(x=>(b==='g'||x.weights[b]>0)&&(x.basis==='g'||x.weights[x.basis]>0));
   return {k:preferred?keyOf(preferred):candidates[0],qty};
 }
 function market(items,c={},house=null){
   const map=new Map(),extra=[];
   for(const it of items){
     if(it.qty==null){extra.push(it);continue}
     const {k,pack,qty}=lookup(it,house);
     const [name,u]=k.split('|');
     const row=map.get(k)||{key:k,name:name.charAt(0).toUpperCase()+name.slice(1),unit:u,qty:0,pack,parts:[],unknownCost:!pack};
     row.qty=+(row.qty+qty).toFixed(6);row.parts.push(it);map.set(k,row);
   }
   for(const row of map.values()){
     const {key,qty,pack}=row;
     const legacy=row.parts.filter(x=>x.key&&x.key!==key&&(c.pantry?.[x.key]||c.checked?.[M.itemKey(x)])).reduce((a,x)=>a+lookup(x,house).qty,0);
     row.have=Math.min(qty,c.pantry?.[key]?qty:Math.max(0,Number(c.amounts?.[key])||0)+legacy);
     row.need=+(qty-row.have).toFixed(6);
     row.count=pack?Math.ceil(row.need/pack.qty-1e-10):0;
     row.buy=pack?row.count*pack.qty:row.need;
     row.cost=pack?row.count*pack.eur:null;
   }
   return [...map.values(),...extra];
 }
 function houseMacros(r,house){
   const items=r.ingredients.map(it=>{
     const x=lookup(it,house),u=x.k.split('|')[1],custom=house[x.k]?.values;
     const global=N.records().find(a=>!a.personal&&keyOf(a)===x.k);
     return {name:it.name,qty:x.qty,unit:u,nutrients:custom?.length===4?custom:global?.values||[]};
   });
   return N.calculate(items,r.portions);
 }
 function sums(rows){
   const missing=rows.filter(x=>!x.pack).length;
   return (missing?'Teilsumme ':'Kasse ca. ')+money(rows.reduce((a,x)=>a+(x.cost||0),0))+(missing?' · '+missing+' ohne Preis':'');
 }
 function shoppingLine(o){
   if(o.qty==null)return o.name+' (nach Bedarf)';
   return n(o.buy??o.qty,3)+' '+o.unit+' '+o.name+(o.pack&&o.count>1?' ('+o.count+' × '+n(o.pack.qty,3)+' '+o.unit+')':'');
 }
 function quote(r,p=r.portions,house=null){
   const groups=new Map(),missing=[],costs=[];
   let used=0,buy=0;
   for(const it of r.ingredients){
     const {k,pack,qty}=lookup(it,house);
     if(!pack){missing.push(k);continue}
     const cost=qty*pack.eur/pack.qty;
     costs.push(cost);used+=cost*p/r.portions;
     groups.set(k,{pack,qty:(groups.get(k)?.qty||0)+qty*p/r.portions});
   }
   for(const x of groups.values()){
     x.count=Math.ceil(x.qty/x.pack.qty-1e-10);buy+=x.count*x.pack.eur;
   }
   return {missing,groups,used,buy,costs,ok:!missing.length&&groups.size>0&&used<=1000000};
 }
 function priced(r){
   if(r.fixedCost){
     if(!r.priceBackup)return r;
     const {priceBackup,...rest}=r;
     return {...rest,ingredients:r.ingredients.map((x,i)=>({...x,cost:priceBackup.items[i]??null}))};
   }
   const z=quote(r);
   if(!z.ok){
     if(!r.priceBackup)return r;
     const {priceBackup,...rest}=r;
     return {...rest,cost:priceBackup.cost,ingredients:r.ingredients.map((x,i)=>({...x,cost:priceBackup.items[i]??null}))};
   }
   const cost=+z.used.toFixed(2);
   if(r.priceBackup&&r.cost===cost&&r.ingredients.every((x,i)=>x.cost===z.costs[i]))return r;
   return {...r,priceBackup:r.priceBackup||{cost:r.cost,items:r.ingredients.map(x=>x.cost)},cost,ingredients:r.ingredients.map((x,i)=>({...x,cost:z.costs[i]}))};
 }
 function priceInfo(k){
   const z=privatePrices()[k]||prices[k];if(!z)return 'Preis fehlt';
   const u=k.split('|')[1],big=u==='g'||u==='ml';
   return (privatePrices()[k]?'Privat':z.estimate?(z.source?'Richtpreis · ALDI SÜD':'Schätzwert'):'Global')+' · '+money(z.eur)+' / '+n(z.qty,3)+' '+esc(u)+' · '+money(z.eur*(big?1000:1)/z.qty)+' je '+esc(big?(u==='g'?'kg':'l'):u)+' · '+new Date(z.date).toLocaleDateString('de-DE')+(String(z.source||'').startsWith('https://www.aldi-sued.de/produkt/')?' · <a target="_blank" rel="noopener noreferrer" href="'+esc(z.source)+'">Referenzprodukt</a>':'');
 }
 function breakdown(r,p){
   const z=quote(r,p);
   return '<div class="card"><h3>Kosten für '+n(p,0)+' Portionen</h3>'+
    (z.ok?'<div class="stats">'+stat(money(z.used),'Verbrauch')+stat(money(z.used/p),'je Portion')+stat(money(z.buy),'Einkauf')+'</div>':'<p class="muted">Planwert bleibt erhalten. '+z.missing.length+' Preisangaben oder Umrechnungen fehlen.</p>')+
    '<p class="tiny muted">Einkauf in ganzen Packungen ohne Vorräte. Freitext und Gewürznotizen sind ausgenommen.</p><details><summary>Preise prüfen und ergänzen</summary>'+
    [...new Set([...z.missing,...z.groups.keys()])].map(k=>'<p>'+esc(labelKey(k))+' · '+(z.groups.has(k)?z.groups.get(k).count+' × ':'')+priceInfo(k)+'</p>'+btn('packRecipe','Preis bearbeiten',k,'small ghost','data-back="'+esc(r.id)+'"')).join('')+'</details></div>';
 }
 function priceForm(k,back='',global=false){
   priceReturn=back;
   const z=(global?prices[k]:privatePrices()[k]||prices[k])||{};
   show('Packungspreis','<form id="packForm" class="stack"><div class="card"><h3>'+esc(labelKey(k))+'</h3><p class="muted">'+(global?'Für alle Nutzer':'Privater Preis hat Vorrang')+'</p>'+
    '<label>Packungsinhalt in '+esc(k.split('|')[1])+'<input type="number" step="any" min="0.000001" max="10000000" required name="qty" inputmode="decimal" value="'+esc(String(z.qty??''))+'"></label>'+
    '<label>Packungspreis in €<input type="number" step="0.01" min="0" max="1000000" required name="eur" inputmode="decimal" value="'+esc(String(z.eur??''))+'"></label><p class="tiny">'+priceInfo(k)+'</p></div>'+
    '<button class="primary" type="submit">'+(global?'Für alle speichern':'Privat speichern')+'</button>'+
    (!global&&privatePrices()[k]?btn('packReset','Privatpreis entfernen',k,'ghost','type="button"'):'')+
    (admin()?btn(global?'packPrivate':'packGlobal',global?'Privaten Preis pflegen':'Globalen Preis pflegen',k,'ghost','type="button"'):'')+btn('packBack','Zurück','','ghost','type="button"')+'</form>','pack');
   const f=$('#packForm');
   f.onsubmit=async e=>{
     e.preventDefault();e.stopPropagation();
     const body={qty:+f.elements.qty.value,eur:+f.elements.eur.value,date:new Date().toISOString()};
     try{
       if(global){
         if(!confirm('Preis für alle übernehmen?'))return;
         await change('price',{key:k,body,expected:z.date??null});recalc(true);
       }else saveLocal(k,body);
       if(f.isConnected)backPrice();
     }catch(err){toast(err.message)}
   };
 }
 function saveLocal(k,body){
   const old=s,ownPrices={...privatePrices()},priceHistory=[...(s.analyticsPriceHistory||[])];
   MealAnalytics.priceEvent(priceHistory,k,ownPrices[k]);MealAnalytics.priceEvent(priceHistory,k,body);
   if(body)ownPrices[k]=body;else delete ownPrices[k];
   s={...s,ownPrices,analyticsPriceHistory:priceHistory};
   try{recalc(true)}catch(e){s=old;throw e}
 }
 function backPrice(){if(priceReturn)viewRecipe(priceReturn);else if(adminView)dashboard();else open('foods')}
 const rpc=(op,arg={})=>window.catalogRpc(op,arg);
 async function change(op,arg){
   const owner=window.houseApi.user(),data=await rpc(op,arg);
   if(!owner||owner!==window.houseApi.user())throw Error('Konto geändert');
   receive(data,owner);
 }
 const clean=r=>MealRecipeTransfer.pack([{...r,photo:'',note:'',rating:0,cost:r.priceBackup?r.priceBackup.cost:r.cost,ingredients:r.ingredients.map(x=>({...x,cost:null}))}]).recipes[0];
 async function dashboard(){
   const owner=window.houseApi.user();
   const data=await rpc('list');
   const fresh=await rpc('catalog');
   if(!owner||owner!==window.houseApi.user()||!fresh.admin)return;
   receive(fresh,owner);state=data;adminView=true;
   const foods=N.records().filter(x=>!x.personal);
   const missing=new Set(foods.filter(x=>!prices[keyOf(x)]).map(keyOf));
   const unmatched=new Set();
   for(const r of base)for(const it of r.ingredients){
     const key=N.normal(it.name)+'|'+unit(it.unit);
     if(!foods.some(x=>x.name===N.normal(it.name)||x.aliases.includes(N.normal(it.name))))unmatched.add(key);
   }
   const opts=foods.map(keyOf).sort().map(k=>'<option value="'+esc(k)+'">'+esc(labelKey(k))+'</option>').join('');
   const pending=data.pending||[];
   const section=(title,body)=>'<details class="card"><summary><strong>'+esc(title)+'</strong></summary>'+body+'</details>';
   const actions={grant:'Admin erteilt',revoke:'Admin entfernt',price:'Preis',publish:'Veröffentlicht',archive:'Archiviert',merge:'Zusammengeführt',reject:'Abgelehnt'};
   show('Administration','<div class="stack" style="overflow-wrap:anywhere"><div class="card"><h3>Globaler Katalog</h3><p>'+base.length+' Rezepte · '+foods.length+' Zutaten</p><div class="actions">'+btn('foodMode','Zutaten & Preise','foods','ghost')+btn('adminNew','+ Rezept','','primary')+'</div></div>'+
     section('Vorschläge · '+pending.length,pending.map(x=>'<p>'+esc(String(x.body?.name||'Unbekannt'))+'</p>'+btn('review','Prüfen',x.id,'small primary')+btn('reject','Ablehnen',x.id,'small ghost')).join('')||'<p>Alles geprüft.</p>')+
     section('Globale Rezepte',base.map(r=>'<p>'+esc(r.name)+'</p>'+btn('adminRecipe','Bearbeiten',r.id,'small ghost')+btn('archiveFood','Archivieren',r.id,'small ghost')).join(''))+
     section('Fehlende Angaben','<p>'+unmatched.size+' unbekannte Zutaten in Rezepten</p>'+[...unmatched].map(k=>'<p>'+esc(labelKey(k))+'</p>'+btn('globalEdit','Zutat anlegen','','small ghost')).join('')+'<p>'+missing.size+' fehlende globale Preise</p>'+[...missing].sort().map(k=>btn('adminPrice',esc(labelKey(k)),k,'small ghost')).join(''))+
     section('Doppelte Zutaten zusammenführen','<p>Der erste Name wird zum Alias des Ziels. Werte und Gewichte des Ziels gelten für beide. Der Zielpreis hat Vorrang.</p><label>Duplikat<select id="dupe">'+opts+'</select></label><label>Behalten<select id="target">'+opts+'</select></label>'+btn('mergeFoods','Zusammenführen','','ghost'))+
     section('Rollen verwalten','<p>Die Konto-ID steht in den Einstellungen des jeweiligen Nutzers. Admins können alle Stammdaten und Rollen ändern.</p>'+data.roles.map(id=>'<p>'+esc(id)+'</p>'+(id===owner?'Du':btn('revokeAdmin','Admin entfernen',id,'ghost small'))).join('')+'<input id="newRole" placeholder="Konto-ID">'+btn('grantAdmin','Admin hinzufügen','','ghost'))+
     section('Letzte 100 Änderungen',(data.log||[]).map(x=>'<p>'+esc(actions[x.action]||x.action)+' · '+esc(x.label||'')+'<br><small>'+new Date(x.at).toLocaleString('de-DE')+' · '+esc(x.actor||'')+'</small></p>').join('')||'<p>Noch keine Änderungen.</p>')+'</div>','admin');
 }
 function editor(r,proposal){
   close(false);
   if(!r){recipeForm('');r=draft.recipe}
   else r=MealRecipeTransfer.parse(MealRecipeTransfer.pack([r]))[0];
   if(proposal)r.id=M.uid('recipe');
   draft={kind:'recipe',id:r.id,source:'',duplicate:true,dirty:false,recipe:r,global:true,proposal,expected:state.versions[r.id]??null};
   recipeForm('',true);
 }
 async function publish(r){
   if(!admin()||!confirm('Dieses Rezept im globalen Katalog veröffentlichen? Notiz, Bewertung und Bild bleiben privat.'))return;
   const current=draft;
   try{
     await change('publish',{key:r.id,body:clean(r),expected:current.expected,proposal:current.proposal});
     if(current===draft){close(false);await dashboard();toast('Veröffentlicht')}
   }catch(e){toast(e.message)}
 }
 async function action(a,id,el){
   try{
     switch(a){
       case 'packRecipe':return priceForm(id,el.dataset.back);
       case 'packFood':adminView=false;return priceForm(id);
       case 'packBack':return backPrice();
       case 'packGlobal':return priceForm(id,priceReturn,true);
       case 'packPrivate':return priceForm(id,priceReturn);
       case 'packReset':saveLocal(id,null);return backPrice();
       case 'adminPrice':return priceForm(id,'',true);
       case 'adminOpen':return await dashboard();
       case 'adminNew':return editor();
       case 'adminRecipe':return editor(base.find(r=>r.id===id));
       case 'review':return editor(state.pending.find(x=>x.id===id).body,id);
       case 'suggestRecipe':
         if(confirm('Rezept einschließlich Zutaten, Texten, Tags und Planpreis zur Prüfung und möglichen Veröffentlichung einreichen? Notiz, Foto und Bewertung bleiben privat.')){
           await rpc('suggest',{body:clean(recipe(id))});toast('Zur Prüfung eingereicht')
         }
         return;
       case 'mergeFoods':{
         const key=$('#dupe').value,target=$('#target').value;
         if(key===target||key.split('|')[1]!==target.split('|')[1])return toast('Zwei verschiedene Zutaten mit gleicher Einheit wählen');
         if(!confirm(labelKey(key)+' in '+labelKey(target)+' zusammenführen? Diese Änderung gilt für alle.'))return;
         await change('merge',{key,target});recalc(true);break;
       }
       default:{
         const op={grantAdmin:'grant',revokeAdmin:'revoke',archiveFood:'archive',reject:'reject'}[a];
         const key=op==='grant'?$('#newRole').value.trim():id;
         if(!confirm(el.textContent+' · '+key+'?'))return;
         await change(op,{key,expected:state.versions[key]??null});
       }
     }
     await dashboard()
   }catch(err){toast(err.message)}
 }
 // Keep stable application IDs so existing weeks, stock and annotations stay attached.
 const defaults531=new Map(base.map(r=>[r.id,r]));
 let lastRecipes,lastBase,pending=false;
 let activeIds=new Set(base.map(r=>r.id));
 const identity=r=>JSON.stringify([MealRecipe46.key(r.name),r.portions,r.ingredients.map(x=>[x.name,x.qty,x.unit]),r.steps]);
 function linked(r){
   return !!r&&!!r.catalog531&&activeIds.has(r.catalog531);
 }
 function mergeCatalog(state){
   if(lastRecipes===state.recipes&&lastBase===base)return;
   const byId=new Map(state.recipes.map((r,i)=>[r.id,i]));
   const links=new Map(),same=new Map();
   state.recipes.forEach((r,i)=>{
     if(r.catalog531)links.set(r.catalog531,i);
     else if(!r.history?.length)same.set(identity(r),i);
   });
   const seen=new Set(),online=source!=='Mitgelieferter Katalog';
   for(const item of base){
     if(seen.has(item.id))continue;
     seen.add(item.id);
     let index=links.get(item.id);
     if(index===undefined){
       const i=byId.get(item.id),candidate=state.recipes[i],original=defaults531.get(item.id);
       if(candidate&&!candidate.catalog531&&!candidate.history?.length&&
          (identity(candidate)===identity(item)||candidate.original&&original&&identity(candidate)===identity(original)))index=i;
       else if(same.has(identity(item))){
         const match=same.get(identity(item));
         if(!state.recipes[match].catalog531)index=match;
       }
     }
     const prior=state.recipes[index];
     if(prior?.catalog531&&!online)continue;
     if(!prior&&(!online||state.recipes.length>=3000))continue;
     const id=prior?.id??(byId.has(item.id)?M.uid('global'):item.id);
     const next={...M.clone(item),id,original:true,catalog531:item.id,
       note:prior?.note??'',rating:prior?.rating??0,photo:prior?.photo??''};
     if(prior?.history)next.history=prior.history;
     if(prior?.tags)next.tags=[...new Set([...(item.tags||[]),...prior.tags])].slice(0,50);
     const result=online?priced(next):{...prior,catalog531:item.id};
     if(online&&result.autoNutrition){
       const vals=N.calculate(result.ingredients,result.portions);
       if(vals)N.fields.forEach((k,i)=>result[k]=vals[i]);
     }
     if(prior)state.recipes[index]=result;
     else{byId.set(id,state.recipes.length);state.recipes.push(result)}
   }
   lastRecipes=state.recipes;lastBase=base;pending=false;
 }
 document.addEventListener('focusout',()=>{
   if(pending)setTimeout(()=>{if(!document.activeElement?.matches('input,textarea,select,[contenteditable=true]'))flush()},0);
 });
 function flush(){
   if(pending&&!modal)render();
 }
 function recalc(force=false){
   if(modal&&!force)return 0;
   if(!modal)mergeCatalog(s);
   let changed=0;
   const recipes=s.recipes.map(r=>{
     const updated=priced(r);if(updated!==r){changed++;r=updated}
     if(r.autoNutrition!==true)return r;
     const vals=N.calculate(r.ingredients,r.portions);
     if(!vals||N.fields.every((k,i)=>r[k]===vals[i]))return r;
     changed++;
     return {...r,...Object.fromEntries(N.fields.map((k,i)=>[k,vals[i]]))};
   });
   if(changed||force){
     const next={...s,recipes};
     M.save(next);s=next;render();
   }
   return changed;
 }
 function cards(query){
   rows=N.records().filter(x=>[x.name,...x.aliases].some(a=>a.includes(query))).sort((a,b)=>Number(!!b.personal)-Number(!!a.personal)||a.name.localeCompare(b.name,'de'));
   return rows.map((x,i)=>{
     const v=x.values;
     return '<div class="card" style="overflow-wrap:anywhere"><div class="tiny muted">'+(x.personal?'Privat':x.rev>1?'Global':'Global · Schätzung')+' · '+esc(N.units[x.basis])+'</div><h3>'+esc(x.name[0].toUpperCase()+x.name.slice(1))+'</h3>'+
       (x.aliases.length?'<p class="tiny">'+esc(x.aliases.join(' · '))+'</p>':'')+
       '<p class="tiny muted">'+n(v[0])+' kcal · '+n(v[1])+' g Protein · '+n(v[2])+' g KH · '+n(v[3])+' g Fett</p>'+
       '<p class="tiny muted">'+priceInfo(keyOf(x))+'</p>'+btn('packFood','Preis',keyOf(x),'ghost small')+'<div class="actions">'+btn('foodEdit',x.personal?'Bearbeiten':'Privat anpassen',i,'ghost small')+(!x.personal&&admin()?btn('globalEdit','Global bearbeiten',i,'ghost small'):'')+'</div></div>';
   });
 }
 function edit(id,global=false){
   if(global&&!admin())return;
   const x=id===''?null:rows[id],locked=x&&(global||x.personal);
   const number=(k,title,val,required=false)=>'<label>'+title+'<input type="number" step="any" inputmode="decimal" max="100000" '+(required?'required min="0"':'min="0.0001"')+' name="'+k+'" value="'+esc(String(val??''))+'"></label>';
   show(global?'Globale Zutat':'Private Zutat',
     '<form id="foodForm"><div class="card"><p class="muted">'+(global?'Änderungen gelten für alle Nutzer.':'Deine Angaben haben in deinen Rezepten Vorrang.')+'</p>'+
     '<label>Name<input name="title" required maxlength="100" '+(locked?'readonly':'')+' value="'+esc(x?.name??'')+'"></label>'+
     '<label>Weitere Namen, mit Semikolon trennen<input name="aliases" placeholder="z. B. Erdäpfel; Kartoffel" value="'+esc(x?.aliases.join('; ')??'')+'"></label>'+
     '<label>Werte je<select name="basis" '+(locked?'disabled':'')+'>'+Object.entries(N.units).map(([k,t])=>'<option value="'+k+'" '+(x?.basis===k?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'+
     '<div class="nutgrid">'+['kcal','Protein (g)','KH (g)','Fett (g)'].map((l,i)=>number('v'+i,l,x?.values[i],true)).join('')+'</div></div>'+
     '<div class="card"><h3>Umrechnung</h3><p class="tiny muted">Gramm pro Einheit. Unbekannte Gewichte leer lassen. Bei einer Basis außer Gramm auch das Gewicht der Basiseinheit angeben, um umzurechnen.</p><div class="nutgrid">'+
     ['stk','el','tl','ml','zehe'].map(k=>number(k,'g je '+(k==='ml'?'1 ml':N.units[k]),x?.weights[k])).join('')+'</div></div>'+
     '<p id="foodError" role="alert"></p><div class="actions"><button type="submit" class="primary">'+(global?'Für alle speichern':'Privat speichern')+'</button>'+btn('foodMode','Zurück','foods','ghost','type="button"')+'</div></form>','foodEdit');
   const f=$('#foodForm');
   f.onsubmit=async e=>{
     e.preventDefault();e.stopPropagation();
     const get=k=>f.elements[k].value, fail=t=>f.querySelector('#foodError').textContent=t;
     const name=N.normal(get('title')),basis=get('basis'),aliases=[...new Set(get('aliases').split(';').map(N.normal).filter(a=>a&&a!==name))];
     const weights=Object.fromEntries(['stk','el','tl','ml','zehe'].filter(k=>get(k)).map(k=>[k,+get(k)]));
     const food={name,basis,aliases,weights,values:[0,1,2,3].map(i=>+get('v'+i))};
     if(!name||aliases.length>20||[name,...aliases].some(a=>a.includes('|')||a.length>100))return fail('Namen prüfen. Maximal 20 weitere Namen ohne |.');
     const same=y=>y.name===name&&y.basis===basis;
     if(N.records().some(y=>!!y.personal!==global&&(same(y)?!locked:y.name!==name&&[y.name,...y.aliases].some(a=>[name,...aliases].includes(a)))))return fail('Name bereits vergeben. Öffne den vorhandenen Eintrag.');
     const submit=f.querySelector('[type=submit]');
     try{
       if(global){
         if(!admin()||!confirm('Globale Nährwerte für alle Nutzer speichern?'))return;
         submit.disabled=true;
         const owner=adminId,payload=await window.editGlobalFood(food,x?.rev??-1);
         if(window.houseApi.user()!==owner)return;
         receive(payload,owner);
         if(!f.isConnected)return;
       }else{
         const before=s;
         const complete=r=>r.autoNutrition===true&&N.calculate(r.ingredients,r.portions);
         const ready=s.recipes.filter(complete);
         s={...s,personalFoods:[...(s.personalFoods||[]).filter(y=>!same(y)),food]};
         try{
           if(ready.some(r=>!complete(r)))throw Error('Ein Rezept braucht den bisherigen Namen oder das Gewicht. Bitte beibehalten.');
           const count=recalc(true);open('foods');toast('Privat gespeichert · '+count+' Rezepte aktualisiert');return;
         }catch(err){s=before;throw err}
       }
       const count=recalc(true);open('foods');toast('Global gespeichert · '+count+' eigene Rezepte aktualisiert');
     }catch(err){fail(global?'Bitte Katalog neu laden und Berechtigung sowie Namen prüfen.':err.message)}
     finally{submit.disabled=false}
   };
 }
 function install(payload,label){
   if(!Array.isArray(payload?.recipes)||!payload.recipes.length||!Array.isArray(payload.foods)||!payload.foods.length)throw Error('Katalog unvollständig');
   const recipes=MealRecipeTransfer.parse(MealRecipeTransfer.pack(payload.recipes));
   MealNutrition.install(payload.foods,payload.meta);
   prices=payload.prices||prices;globalPriceHistory=Array.isArray(payload.priceHistory)?payload.priceHistory:globalPriceHistory;base=recipes;activeIds=new Set(base.map(r=>r.id));source=label;
 }
 try{const data=localStorage.getItem(cacheKey);if(data)install(JSON.parse(data),'Gespeicherter Katalog')}catch{}
 function receive(payload,owner){
   adminId=payload.admin?owner:null;
   install(payload,'Katalog aus Supabase');
   pending=true;
   if(!modal&&!document.activeElement?.matches('input,textarea,select,[contenteditable=true]'))flush();
   try{localStorage.setItem(cacheKey,JSON.stringify({...payload,admin:false}))}catch{}
 }
 function results(value=''){
   lastQuery=value;
   const query=value.trim().toLocaleLowerCase('de');
   const list=mode==='recipes'?base.filter(r=>[r.name,...r.ingredients.map(i=>i.name)].some(x=>x.toLocaleLowerCase('de').includes(query))).map(r=>
     '<div class="card"><h3>'+esc(r.name)+'</h3><p class="muted">'+r.ingredients.length+' Zutaten · '+n(r.kcal,0)+' kcal · '+n(r.protein)+' g Protein je Portion</p>'+btn('foodCopy','Als Kopie bearbeiten',r.id,'ghost small')+'</div>'):
     cards(query);
   $('#foodList').innerHTML='<p class="muted">'+list.length+' Treffer</p>'+list.join('');
 }
 function open(next='recipes'){
   mode=next;
   show('Katalog','<div class="seg">'+btn('foodMode','Standardrezepte','recipes',mode==='recipes'?'active':'')+btn('foodMode','Zutaten','foods',mode==='foods'?'active':'')+'</div><p class="tiny muted">'+esc(source)+' · '+(mode==='recipes'?'Neue Kopien verändern deine bisherigen Rezepte nicht.':'Angaben im Rezept haben Vorrang. Änderungen aktualisieren eigene Rezepte mit automatischer Berechnung.')+'</p><input id="foodSearch" type="search" aria-label="Katalog durchsuchen" placeholder="Katalog durchsuchen …"><div id="foodList"></div>','foodCatalog');
   $('#foodSearch').oninput=e=>results(e.target.value);
   if(mode==='foods'){
     $('#foodSearch').insertAdjacentHTML('beforebegin','<div class="actions">'+btn('foodEdit','+ Eigene Zutat','','primary')+(admin()?btn('globalEdit','+ Globale Zutat','','ghost'):'')+'</div>');
   }
   results();
 }
 function copy(id){
   const item=base.find(r=>r.id===id);if(!item)return;
   const r=M.clone(item);r.id=M.uid('recipe');r.original=false;r.name+=' (Kopie)';
   close(false);draft={kind:'recipe',id:r.id,source:'',duplicate:true,dirty:false,recipe:r};
   recipeForm('',true);
 }
 return {linked,mergeCatalog,flush,analyticsPrices:()=>{const out=[...(s.analyticsPriceHistory||[])];for(const v of globalPriceHistory)MealAnalytics.priceEvent(out,v.key,v,'Global');for(const [k,v] of Object.entries(prices))MealAnalytics.priceEvent(out,k,v,'Global');for(const [k,v] of Object.entries(privatePrices()))MealAnalytics.priceEvent(out,k,v);return out},market,houseMacros,sums,shoppingLine,admin,action,priced,publish,breakdown,quote,receive,open,copy,edit,recalc};
})();

render();
