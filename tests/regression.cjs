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
  nameObservedBodies();if(!bodyObserved(p)||Number.isFinite(p.namedAt)||!unnamedObservationMarkup(p).includes('발견 완료')||!planetarySurveyComplete())throw Error('discovery depends on name');
  if(!culturalScores(p).observed)throw Error('culture does not accrue on discovery');
  const notices=s.namingNotices.filter(n=>n.bodyId===p.id&&n.title==='천체 발견').length;if(notices!==1)throw Error('missing discovery notice');
  s.age+=5;nameObservedBodies();if(s.namingNotices.filter(n=>n.bodyId===p.id&&n.title==='천체 발견').length!==1)throw Error('duplicate discovery');
  s.nextSurveyAge=s.age+10000;s.spaceSurveyVersion=1;migrateSpaceSurvey();if(s.nextSurveyAge>s.age+4)throw Error('legacy cooldown not shortened');
  results.push({i:'space-survey',title:'우주 문명 행성 관측·명명 분리',ok:true});
 }catch(err){results.push({i:'space-survey',title:'우주 문명 행성 관측·명명 분리',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}
 return results;`)(doc,win,storage,()=>0,()=>{},()=>0,()=>{},()=>0,()=>{},{now:()=>0},()=>({top:"0",bottom:"0"}),{getRandomValues:a=>{a.fill(123);return a}});
 return {total:out.length,pass:out.filter(x=>x.ok).length,fail:out.filter(x=>!x.ok),catalog:catalog.entries.length,settings:spec(html).length};
}
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),editor=fs.readFileSync(path.join(root,'probability-editor.html'),'utf8');
const cat=JSON.parse(editor.match(/<script id="catalog" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const bytes=Buffer.from(html,'utf8'),sha=crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');if(cat.sourceSha!==sha)throw Error('Editor source SHA differs');
const report=runCore(html,editor);console.log(JSON.stringify(report,null,2));if(report.fail.length)process.exitCode=1;
