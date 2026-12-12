// Runs actual game script with a minimal non-browser DOM. No network or dependencies.
// Usage: node tests/regression.cjs
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
function runCore(html,editor){
 const scripts=h=>[...h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>!m[1].includes("application/json")&&m[2].trim()).map(m=>m[2]);for(const h of [html,editor])for(const code of scripts(h))new Function(code);
 const src=scripts(html).find(s=>s.includes("const DEBUG_EVENTS=")),start=src.indexOf("Promise.resolve(window.scPublicSettingsReady).then(()=>{")+"Promise.resolve(window.scPublicSettingsReady).then(()=>{".length,end=src.lastIndexOf("if(new URLSearchParams(location.search).get('popupEditorPreview')");if(start<50||end<=start)throw Error("Runtime boundary changed");const core=src.slice(start,end);
 const events=JSON.parse(html.match(/const DEBUG_EVENTS=(\[[^\n]+\]);/)[1]),pop=JSON.parse(editor.match(/const POPUP_CATALOG=(\[[^\n]+\]);/)[1]),catalog=JSON.parse(editor.match(/<script id="catalog" type="application\/json">([\s\S]*?)<\/script>/)[1]);
 const active=events.map((e,i)=>({e,i})).filter(({e})=>!e.disabled).map(({i})=>i),ids=pop.filter(e=>/^\d+$/.test(e.id)).map(e=>Number(e.id));if(ids.length!==active.length||new Set(ids).size!==ids.length||active.some(i=>!ids.includes(i)))throw Error("Debug/editor IDs differ");
 const spec=h=>JSON.parse(h.match(/SC_EDITOR_SPEC=(\[[^\n]+\]);/)[1]);if(JSON.stringify(spec(html))!==JSON.stringify(spec(editor)))throw Error("Settings schemas differ");if(catalog.entries.some(r=>html.slice(r.offset,r.offset+r.old.length)!==r.old))throw Error("Catalog source offsets differ");
 const nodes=new Map(),store=new Map();function node(){let attrs={},n={style:{setProperty(){},removeProperty(){}},dataset:{},classList:{add(){},remove(){},toggle(){},contains(){return false}},value:"",checked:false,open:false,children:[],addEventListener(){},removeEventListener(){},setAttribute(k,v){attrs[k]=v},getAttribute(k){return attrs[k]??(k==="viewBox"?"0 0 800 600":null)},removeAttribute(k){delete attrs[k]},append(){},appendChild(x){return x},replaceChildren(){},querySelector(){return node()},querySelectorAll(){return []},getBoundingClientRect(){return {width:800,height:600,left:0,top:0}},close(){this.open=false},showModal(){this.open=true},scrollIntoView(){},matches(){return false},remove(){}};return n}
 const doc={getElementById(id){if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)},createElement:node,createElementNS:node,querySelectorAll(){return []},querySelector(){return node()},addEventListener(){},documentElement:node(),body:node(),head:node()},win={addEventListener(){},matchMedia(){return {matches:true,addEventListener(){}}},innerHeight:800},storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 const out=new Function("document","window","localStorage","requestAnimationFrame","cancelAnimationFrame","setTimeout","clearTimeout","setInterval","clearInterval","performance","getComputedStyle","crypto",core+`\n
 let results=[];const marker='regression-save-sentinel';localStorage.setItem(KEY,marker);
 for(let i=0;i<DEBUG_EVENTS.length;i++){const e=DEBUG_EVENTS[i];if(e.disabled)continue;debugSession={state:null};debugBuilding=true;running=false;job=null;try{debugStartEvent(e);if(!(s.pending||s.namingNotices?.some(n=>n.auto)))throw Error('No pending event');if(s.pending&&(!s.pending.title||!s.pending.options?.length))throw Error('Incomplete pending event');persist();if(localStorage.getItem(KEY)!==marker)throw Error('Debug altered saved game');if([208,209].includes(i)){const w=s.warriors.find(w=>w.id===s.pending.extra?.warriorId);if(!w||!active().includes(w)||awakeningPending(w)||birthRevealMode(s.pending,w)!=='glyph'||/잠들어|14~18세 사이에 각성/.test(s.pending.text))throw Error('Exceptional birth not battle-ready')}results.push({i,title:e.title,ok:true})}catch(err){results.push({i,title:e.title,error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}}

 debugSession={state:null};debugBuilding=true;running=false;job=null;
 try{
  debugFixture(false);s.stage=9;s.civ=6;s.civNamingEraAt={9:s.age-200};s.nextSurveyAge=0;s.nextMinorDiscoveryAge=0;s.theme='회귀검사용 미등록 테마';s.aiConcepts=[];
  const p=s.planets.at(-1);p.lifeOutcome='noLife';p.name=p.id;delete p.namedAt;delete p.concept;delete p.conceptFormedAt;s.celestialDiscoveries={};delete s.cultureAccumulation?.[p.id];
  if(bodyObserved(p)||!unnamedObservationMarkup(p).includes('미발견'))throw Error('undiscovered label');
  const due=rawNamingDue({body:p,type:'planet'});if(!Number.isFinite(due)||due>s.age)throw Error('space survey overdue');
  if(nextSurveyCandidate()?.e.body.id!==p.id)throw Error('major observation starved');
  nameObservedBodies();if(!bodyObserved(p)||p.namedAt!==s.age||!p.concept||p.name===p.id||!planetarySurveyComplete())throw Error('major body not named on discovery');
  if(!culturalScores(p).observed)throw Error('culture does not accrue on discovery');
  if(s.namingNotices.filter(n=>n.bodyId===p.id).length!==1)throw Error('missing or duplicate naming notice');
  const preserved=p.name;s.age+=5;nameObservedBodies();if(p.name!==preserved||s.namingNotices.filter(n=>n.bodyId===p.id).length!==1)throw Error('duplicate naming');
  s.nextSurveyAge=s.age+10000;s.spaceSurveyVersion=1;migrateSpaceSurvey();if(s.nextSurveyAge>s.age+4)throw Error('legacy cooldown not shortened');
  results.push({i:'space-survey',title:'우주 문명 행성 관측·명명 분리',ok:true});
 }catch(err){results.push({i:'space-survey',title:'우주 문명 행성 관측·명명 분리',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}

 debugSession={state:null};debugBuilding=true;running=false;job=null;
 try{
  debugFixture(false);s.stage=9;s.civ=6;s.theme='회귀검사용 미등록 테마';s.aiConcepts=[];s.nextSurveyAge=s.age+1000;s.nextMinorDiscoveryAge=s.age+1000;
  for(const p of s.planets){p.moon=false;p.extraMoons=[]}
  const home=s.planets[0],other=s.planets.at(-1);home.lifeOutcome='civilization';other.lifeOutcome='noLife';other.kind='사막';
  const slot=(id,size)=>({moon:true,moonBodyId:id,moonSize:size,moonBorn:s.age-1000,moonDiameterKm:size==='largeMoon'?3000:50,moonSeedIntact:true});
  Object.assign(home,slot('M-TEST-L','largeMoon'));home.extraMoons=[slot('M-TEST-S','smallMoon')];Object.assign(other,slot('M-TEST-N','smallMoon'));
  const large=satellites(home)[0],small=satellites(home)[1],nonhome=satellites(other)[0];
  if(!immediateCelestialNaming(large)||!immediateCelestialNaming(small)||immediateCelestialNaming(nonhome)||delayedMinorNaming(small)||!delayedMinorNaming(nonhome))throw Error('moon class');
  s.celestialDiscoveries={};for(const b of [large,small,nonhome])registerCelestialDiscovery(b,true);
  if(namingDue({body:small,type:namingType(small)},false)!==s.age||Number.isFinite(discoveryNamingAge(nonhome,false)))throw Error('legacy moon due');
  const star=s.stars[0];delete star.namedAt;delete star.concept;star.name=star.id;registerCelestialDiscovery(star,true);
  const previousCulture={unconscious:11,symbolism:11,at:s.age};s.cultureAccumulation[star.id]=previousCulture;
  const age=s.age;for(let j=0;j<3;j++)nameObservedBodies();
  const moons=satellites(home);if(star.namedAt!==age||moons.some(m=>m.namedAt!==age||!m.concept||m.name===m.id)||!star.concept||star.name===star.id)throw Error('immediate names missing');
  if(new Set([star,...moons].map(b=>b.concept)).size!==3||new Set([star,...moons].map(b=>b.name)).size!==3)throw Error('fallback collision');
  if(s.cultureAccumulation[star.id]!==previousCulture||previousCulture.unconscious!==11||previousCulture.symbolism!==11)throw Error('discovery culture reset');
  if(Number.isFinite(satellites(other)[0].namedAt))throw Error('ordinary moon named early');
  results.push({i:'immediate-major-naming',title:'항성·생명권 위성 즉시 명명 및 기존 발견 이관',ok:true});
 }catch(err){results.push({i:'immediate-major-naming',title:'항성·생명권 위성 즉시 명명 및 기존 발견 이관',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}

 try{
  for(const letter of ['S','W','D','J','C']){const type=letter+'-Type',label=combatTypeDisplay(type),markup=combatTypeTextMarkup(label);if(!markup.includes('combat-type-icon')||!markup.includes('TYPE-'+letter)||!combatTypeHelpMarkup(type).includes('combat-type-icon'))throw Error('missing icon '+letter)}
  for(const [old,letter] of [['≋','S'],['∿','W'],['⬡','D'],['»','J'],['⚑','C']]){const markup=combatTypeTextMarkup(old+' TYPE-'+letter);if(markup.includes(old)||!markup.includes('combat-type-icon'))throw Error('legacy icon '+letter)}
  for(const [letter,icon] of [['B','↶'],['N','➶'],['A','◎'],['H','✚'],['F','⊙']])if(combatTypeDisplay(letter+'-Type')!==icon+' TYPE-'+letter)throw Error('unchanged icon '+letter);
  if(!combatTypeTextMarkup('<script>TYPE-C</script>').includes('&lt;script&gt;'))throw Error('unescaped text');
  results.push({i:'combat-icon-svg',title:'전투 타입 SVG 및 기존 표시 호환',ok:true});
 }catch(err){results.push({i:'combat-icon-svg',title:'전투 타입 SVG 및 기존 표시 호환',error:String(err.message)})}
 return results;`)(doc,win,storage,()=>0,()=>{},()=>0,()=>{},()=>0,()=>{},{now:()=>0},()=>({top:"0",bottom:"0"}),{getRandomValues:a=>{a.fill(123);return a}});
 return {total:out.length,pass:out.filter(x=>x.ok).length,fail:out.filter(x=>!x.ok),catalog:catalog.entries.length,settings:spec(html).length};
}
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),editor=fs.readFileSync(path.join(root,'probability-editor.html'),'utf8');
const cat=JSON.parse(editor.match(/<script id="catalog" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const bytes=Buffer.from(html,'utf8'),sha=crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');if(cat.sourceSha!==sha)throw Error('Editor source SHA differs');
const report=runCore(html,editor);console.log(JSON.stringify(report,null,2));if(report.fail.length)process.exitCode=1;
