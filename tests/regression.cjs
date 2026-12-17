// Runs actual game script with a minimal non-browser DOM. No network or dependencies.
// Usage: node tests/regression.cjs
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
function testRestartKeywords(html){
 const a=html.indexOf('function restartKeywordPayload('),b=html.indexOf('function generate(theme',a);
 if(a<0||b<a)throw Error('Restart helper missing');
 const body=html.slice(a,b);
 const run=new Function('let s,debugSession=null,activeAIGeneration=null;const DIFF=["쉬움","보통","어려움","극한"];const nodes=new Map();const $=id=>{if(!nodes.has(id))nodes.set(id,{});return nodes.get(id)};const clone=v=>JSON.parse(JSON.stringify(v));const isSolarTheme=t=>t==="태양계",bannedTheme=()=>false,strictThemePool=t=>t==="색상"?["빨강","파랑"]:null,themeParts=t=>[t],singleThemePool=strictThemePool,validAIConcepts=v=>Array.isArray(v)&&v.length>0&&v.every(x=>typeof x==="string");const normalizeAICharacterColors=(v,a)=>(v||[]).filter(r=>a.includes(r.name)),normalizeCharacterImportance=normalizeAICharacterColors,normalizeNamingRoots=normalizeAICharacterColors,normalizeMoonMotifRelations=(v,a)=>(v||[]).filter(r=>a.includes(r.a)&&a.includes(r.b));let accepted=true,saveOK=true,calls=[];const confirm=()=>accepted,freshWorldSeed=()=>"new-seed";const protectedWorldChange=f=>saveOK&&f();const generate=(...args)=>{calls.push(args);s={theme:args[0],seed:args[2],diff:args[1],aiConcepts:args[4],lifeGuarantee:args[3]};applyRestartKeywordMetadata(s,args[6]);return true};'+body+';const original={theme:"버튜버",diff:2,seed:"old-seed",hasLife:false,lifeGuarantee:true,aiConcepts:["호시마치 스이세이","토키노 소라"],aiCharacterColors:[{name:"호시마치 스이세이",colors:["blue"]}],aiNamingRoots:[{name:"토키노 소라",word:"Sky"}]};s=clone(original);accepted=false;if(restartWithKeywords()||calls.length)throw Error("cancel changed world");accepted=true;saveOK=false;if(restartWithKeywords()||calls.length)throw Error("save failure changed world");saveOK=true;if(!restartWithKeywords()||calls.length!==1||s.seed==="old-seed"||s.diff!==2||!s.lifeGuarantee||JSON.stringify(s.aiConcepts)!==JSON.stringify(original.aiConcepts)||s.aiNamingRoots[0].word!=="Sky"||s.aiCharacterColors[0].name!=="호시마치 스이세이")throw Error("retention failed");s=clone(original);s.sandbox=true;if(restartWithKeywords())throw Error("sandbox restart allowed");s={theme:"태양계"};if(restartWithKeywords())throw Error("solar restart allowed");s={theme:"unknown"};if(restartWithKeywords())throw Error("missing pool allowed");s={theme:"색상",diff:1,seed:"old",hasLife:false};if(!restartWithKeywords()||s.lifeGuarantee||s.aiConcepts!==null)throw Error("fixed or legacy restart failed");s=clone(original);activeAIGeneration={};if(restartWithKeywords())throw Error("concurrent generation allowed");return 8');
 return run()
}
function runCore(html,editor,stress=null){
 testRestartKeywords(html);
 const scripts=h=>[...h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>!m[1].includes("application/json")&&m[2].trim()).map(m=>m[2]);for(const h of [html,editor])for(const code of scripts(h))new Function(code);
 const src=scripts(html).find(s=>s.includes("const DEBUG_EVENTS=")),start=src.indexOf("Promise.resolve(window.scPublicSettingsReady).then(()=>{")+"Promise.resolve(window.scPublicSettingsReady).then(()=>{".length,end=src.lastIndexOf("if(new URLSearchParams(location.search).get('popupEditorPreview')");if(start<50||end<=start)throw Error("Runtime boundary changed");const core=src.slice(start,end);
 const events=JSON.parse(html.match(/const DEBUG_EVENTS=(\[[^\n]+\]);/)[1]),pop=JSON.parse(editor.match(/const POPUP_CATALOG=(\[[^\n]+\]);/)[1]),catalog=JSON.parse(editor.match(/<script id="catalog" type="application\/json">([\s\S]*?)<\/script>/)[1]);
 const active=events.map((e,i)=>({e,i})).filter(({e})=>!e.disabled).map(({i})=>i),ids=pop.filter(e=>/^\d+$/.test(e.id)).map(e=>Number(e.id));if(ids.length!==active.length||new Set(ids).size!==ids.length||active.some(i=>!ids.includes(i)))throw Error("Debug/editor IDs differ");
 const spec=h=>JSON.parse(h.match(/SC_EDITOR_SPEC=(\[[^\n]+\]);/)[1]);if(JSON.stringify(spec(html))!==JSON.stringify(spec(editor)))throw Error("Settings schemas differ");if(catalog.entries.some(r=>html.slice(r.offset,r.offset+r.old.length)!==r.old))throw Error("Catalog source offsets differ");

 // Editor apply scopes and transactional storage.
 const sectionSource=editor.slice(editor.indexOf('function prefSectionMatches('),editor.indexOf('function prefSectionRead('));
 const specRows=spec(editor),scope=new Function('SC_EDITOR_SPEC','prefSectionGroup','cultureTechnologyPreference',sectionSource+';return {prefSectionMatches,prefSectionMerge}') (specRows,g=>['score','damage'].includes(g)?'power':g.startsWith('culture')?'culture':g,(id,g)=>id==='cultureTechnologyMode'||g==='cultureTechnologyStage');
 const s1=scope.prefSectionMerge({values:{cultureStarWorshipMin:250,cultureStarWorshipBaseRate:3},defaultSpeed:1,alignments:{}},{values:{cultureStarWorshipMin:400,cultureStarWorshipBaseRate:9,culturePromotion10Grade5:10}},'culturePromotion');if(s1.values.cultureStarWorshipMin!==250||s1.values.cultureStarWorshipBaseRate!==3||s1.values.culturePromotion10Grade5!==10)throw Error('Individual culture scope leaked');const s2=scope.prefSectionMerge(s1,{values:{}},'culture');if(s2.values.cultureStarWorshipMin!==250)throw Error('Legacy minimum lost on reset');
 const txSource=editor.slice(editor.indexOf('function editorApplyTransaction('),editor.indexOf("$('applyAllEditor').onclick"));const tx=new Function(txSource+';return editorApplyTransaction')();const mem=new Map([['a','old']]);let fail=false;const storeTx={getItem:k=>mem.get(k)??null,setItem:(k,v)=>{if(k==='bad')throw Error('quota');mem.set(k,v)},removeItem:k=>mem.delete(k)};try{tx(storeTx,[['a',1],['new',2],['bad',3]])}catch{fail=true}if(!fail||mem.get('a')!=='old'||mem.has('new'))throw Error('Bulk save rollback failed');tx(storeTx,[['a',1],['new',2]]);if(mem.get('a')!=='1'||mem.get('new')!=='2')throw Error('Bulk save failed');
 const scopes=['speedEra','speedGuardian','cultureSpeed','cultureDistance','cultureTech','culturePromotion','cultureSecular','powerBase','powerDamage','powerScore'];if(scopes.some(id=>!editor.includes('data-pref-save="'+id+'"'))||editor.indexOf('id="applyAllEditor"')>editor.indexOf('id="preferences"'))throw Error('Apply controls missing');
 const nodes=new Map(),store=new Map();function node(){let attrs={},n={style:{setProperty(){},removeProperty(){}},dataset:{},classList:{add(){},remove(){},toggle(){},contains(){return false}},value:"",checked:false,open:false,children:[],childNodes:[],addEventListener(){},removeEventListener(){},setAttribute(k,v){attrs[k]=v},getAttribute(k){return attrs[k]??(k==="viewBox"?"0 0 800 600":null)},removeAttribute(k){delete attrs[k]},append(){},appendChild(x){return x},replaceChildren(){},hasChildNodes(){return false},querySelector(){return node()},querySelectorAll(){return []},getBoundingClientRect(){return {width:800,height:600,left:0,top:0}},close(){this.open=false},showModal(){this.open=true},scrollIntoView(){},matches(){return false},remove(){}};return n}
 const doc={createTreeWalker(){return {nextNode(){return null}}},getElementById(id){if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)},createElement:node,createElementNS:node,querySelectorAll(){return []},querySelector(){return node()},addEventListener(){},documentElement:node(),body:node(),head:node()},win={addEventListener(){},matchMedia(){return {matches:true,addEventListener(){}}},innerHeight:800},storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 if(stress?.settings)win.scPublicSettingsRead=k=>stress.settings[k]??null;
 const out=new Function("document","window","localStorage","requestAnimationFrame","cancelAnimationFrame","setTimeout","clearTimeout","setInterval","clearInterval","performance","getComputedStyle","crypto",'const NodeFilter={SHOW_TEXT:4};'+core+`\n
 let results=[];const STRESS_CONFIG=${JSON.stringify(stress)};
 function runLongScenario(diff,limit,late=false){
 debugSession={state:null};debugBuilding=true;debugOutcome=null;running=false;job=null;
 const seed='stability-v1-'+diff;
 if(late){debugFixture(false);s.diff=diff;s.debugEllisFixture=false;debugClearQueues();schedule()}
 else generate('색상',diff,seed,true);
 const targets=[100000000,1000000000,10000000000,100000000000],reached=targets.filter(x=>s.age>=x),startAge=s.age;
 let steps=0,stationary=0,maxStationary=0,eventCount=0,choiceCount=0,maxBytes=0;const types={};
 function assertWorld(){
  if(!Number.isFinite(s.age)||!Number.isFinite(s.next)||!Number.isFinite(s.starLife)||!Number.isFinite(s.energy)||!Number.isFinite(s.stability))throw Error('non-finite world field at '+s.age);
  if(!valid(s))throw Error('invalid save at '+s.age+' / '+(s.pending?.type||'none')+' / next '+s.next);
  if(s.checkpoints.length>18)throw Error('unbounded checkpoints');
  if(new Set(s.warriors.map(w=>w.id)).size!==s.warriors.length)throw Error('duplicate warrior ID');
  if(s.pending&&(!s.pending.options.length||!s.pending.title))throw Error('invalid pending event');
 }
 assertWorld();
 while(steps<limit&&!s.dead&&s.age<targets.at(-1)){
  const age=s.age;
  if(s.pending){
   const p=s.pending;types[p.type]=(types[p.type]||0)+1;
   const choice=p.options.find(o=>o[0]==='ok')||p.options.find(o=>o[0]==='balanced')||p.options[0];
   if(!choice)throw Error('missing choice at '+age);
   resolve(choice[0]);choiceCount++;
  }else{
   if(!Number.isFinite(nextProgressAge()))throw Error('no scheduled progress at '+age);
   nextEvent();eventCount++;
  }
  steps++;if(s.age<age)throw Error('unexpected time reversal at '+age+' -> '+s.age);
  stationary=s.age===age?stationary+1:0;maxStationary=Math.max(maxStationary,stationary);
  if(stationary>80)throw Error('no age progress for 81 consecutive steps at '+s.age+' / '+(s.pending?.type||'none'));
  assertWorld();
  for(const target of targets)if(s.age>=target&&!reached.includes(target))reached.push(target);
  if(steps%20===0||s.dead||steps===limit){
   const raw=JSON.stringify(s);maxBytes=Math.max(maxBytes,raw.length);
   const copy=JSON.parse(raw);if(!valid(copy)||copy.age!==s.age||copy.rng!==s.rng)throw Error('invalid serialized save at '+s.age);
  }
 }
 return {diff,late,startAge,age:s.age,steps,eventCount,choiceCount,maxStationary,maxSaveChars:maxBytes,reached,ending:s.dead?'world-ended':s.age>=targets.at(-1)?'target-reached':'step-budget',types,digest:JSON.stringify({age:s.age,rng:s.rng,stage:s.stage,history:s.history,warriors:s.warriors,pending:s.pending})}
}
function analyzeWorlds(config){
 const {worlds,diff,limit,horizon,seedPrefix}=config;
 const tally=(obj,key)=>{obj[key]=(obj[key]||0)+1};
 const stats=()=>({count:0,sum:0,min:null,max:null});
 const add=(o,v)=>{if(!Number.isFinite(v))return;o.count++;o.sum+=v;o.min=o.min===null?v:Math.min(o.min,v);o.max=o.max===null?v:Math.max(o.max,v)};
 const summary=o=>({count:o.count,mean:o.count?o.sum/o.count:null,min:o.min,max:o.max});
 const results={worlds,completed:0,failed:0,outcomes:{},endings:{},births:0,firstAwakenings:0,birthGrades:{},birthSymbolismStacks:{},ordinaryBirthSymbolismStacks:{},birthsByType:{},awakeningByType:{},worldsWithBirth:0,worldsWithAwakening:0,worldsWithCrystal:0,worldsWithKingdom:0,worldsWithKingdomLoss:0,kingdomsFounded:0,kingdomsLost:0,firstWorldBirth:stats(),firstWorldAwakening:stats(),firstCrystal:stats(),firstKingdom:stats(),steps:stats(),finalAge:stats(),errors:[],examples:[]};
 const sentinel='analysis-save-sentinel';localStorage.setItem(KEY,sentinel);
 const bucket=(w,b)=>w.constellation?'성좌':b?cultureType(b):'기타';
 for(let n=0;n<worlds;n++){
  const seed=seedPrefix+'-'+diff+'-'+n;let steps=0,stationary=0,reason='step-budget',births=new Map(),awake=new Map(),founded=new Map(),lost=new Set(),crystalAt=null,failed=null;
  function inspect(){
   for(const w of s.warriors||[]){
    if(w.artificial||w.foreign||w.nonSailor)continue;
    if(!births.has(w.id)){
     const b=sharedSeedBody(w),points=symbolismPoints(w.faith?.score);
     births.set(w.id,{type:bucket(w,b),age:Number.isFinite(w.born)?w.born:s.age,grade:grade(Number.isInteger(w.birthGrade)?w.birthGrade:w.g),stack:symbolismStack(points),ordinary:!w.constellation&&!w.exceptionalBirthAge&&!w.inheritedSymbolBirth});
    }
    if(!awake.has(w.id)&&!awakeningPending(w)&&(w.awakenedOnce||w.alive&&!w.awakeningVersion)){
     awake.set(w.id,{type:births.get(w.id).type,age:Number.isFinite(w.awakenedAt)?w.awakenedAt:s.age});
    }
   }
   if(crystalAt===null&&s.crystals>0)crystalAt=s.age;
   for(const [id,d] of Object.entries(s.royalDomains||{})){const k=d?.kingdom;if(!k)continue;if(!founded.has(id))founded.set(id,Number.isFinite(k.foundedAt)?k.foundedAt:s.age);if(k.status==='멸망')lost.add(id)}
  }
  function settle(){
   // Mirror the state-changing preamble of the actual render, without drawing the UI or invoking network metadata.
   if(s.dead)return;
   enforceLocalRareCombatRoles();removeCivilizationlessInvasion();refreshPendingRevoltResponse();syncGlyphs();chooseRep();showQueuedNotice();
  }
  try{
   debugSession={state:null};debugBuilding=true;debugOutcome=null;running=false;job=null;
   generate('색상',diff,seed,true);settle();inspect();
   while(steps<limit){
    if(s.dead){reason='world-ended';break}
    if(s.age>=horizon){reason='horizon';break}
    const before=s.age;
    if(s.pending){
     const opts=s.pending.options||[],choice=opts.find(o=>o[0]==='ok')||opts.find(o=>o[0]==='balanced')||opts[0];
     if(!choice)throw Error('missing choice: '+s.pending.type);
     resolve(choice[0]);
    }else{
     const next=nextProgressAge();
     if(!Number.isFinite(next))throw Error('no scheduled progress');
     if(next>horizon){reason='horizon';break}
     nextEvent();
    }
    steps++;settle();inspect();
    if(s.age<before){reason='time-reversal';break}
    stationary=s.age===before?stationary+1:0;
    if(stationary>120)throw Error('no age progress for 121 steps: '+(s.pending?.type||'none'));
    if(!Number.isFinite(s.age)||!Number.isFinite(s.energy)||!Number.isFinite(s.stability)||new Set(s.warriors.map(w=>w.id)).size!==s.warriors.length)throw Error('invalid world state');
   }
   if(s.dead)reason='world-ended';
   if(!valid(s))throw Error('invalid final save');
   persist();if(localStorage.getItem(KEY)!==sentinel)throw Error('analysis altered save');
  }catch(err){failed=String(err.message);reason='error'}
  finally{debugBuilding=false;running=false;job=null}
  tally(results.outcomes,reason);
  if(failed){results.failed++;if(results.errors.length<30)results.errors.push({seed,age:s?.age,steps,error:failed});continue}
  results.completed++;add(results.steps,steps);add(results.finalAge,s.age);
  if(reason==='world-ended')tally(results.endings,s.ending?.type||'unspecified');
  if(births.size){results.worldsWithBirth++;add(results.firstWorldBirth,Math.min(...Array.from(births.values(),r=>r.age)))}
  if(awake.size){results.worldsWithAwakening++;add(results.firstWorldAwakening,Math.min(...Array.from(awake.values(),r=>r.age)))}
  if(crystalAt!==null){results.worldsWithCrystal++;add(results.firstCrystal,crystalAt)}
  if(founded.size){results.worldsWithKingdom++;add(results.firstKingdom,Math.min(...founded.values()))}
  if(lost.size)results.worldsWithKingdomLoss++;
  results.kingdomsFounded+=founded.size;results.kingdomsLost+=lost.size;
  for(const r of births.values()){
   results.births++;tally(results.birthGrades,r.grade);tally(results.birthSymbolismStacks,String(r.stack));if(r.ordinary)tally(results.ordinaryBirthSymbolismStacks,String(r.stack));tally(results.birthsByType,r.type);
  }
  for(const r of awake.values()){
   results.firstAwakenings++;const row=results.awakeningByType[r.type]||(results.awakeningByType[r.type]={count:0,firstAge:stats()});row.count++;add(row.firstAge,r.age);
  }
  if(results.examples.length<5)results.examples.push({seed,reason,age:s.age,steps,births:births.size,awakenings:awake.size,crystalAt,kingdoms:founded.size,lost:lost.size});
 }
 for(const k of ['firstWorldBirth','firstWorldAwakening','firstCrystal','firstKingdom','steps','finalAge'])results[k]=summary(results[k]);
 for(const r of Object.values(results.awakeningByType))r.firstAge=summary(r.firstAge);
 const horizonObserved=results.outcomes.horizon||0,ended=results.outcomes['world-ended']||0;
 results.survival={atHorizon:horizonObserved,endedBeforeHorizon:ended,censored:worlds-horizonObserved-ended,observedRate:horizonObserved+ended?horizonObserved/(horizonObserved+ended):null};
 return results;
}
if(STRESS_CONFIG?.analysis){return [{i:'population-analysis',ok:true,analysis:analyzeWorlds(STRESS_CONFIG.analysis)}]}
if(STRESS_CONFIG){
 const diff=STRESS_CONFIG.diff,limit=STRESS_CONFIG.limit;
 try{
  const first=runLongScenario(diff,Math.min(limit,12)),second=runLongScenario(diff,Math.min(limit,12));
  if(first.digest!==second.digest)throw Error('same-seed replay differs');
  const fresh=runLongScenario(diff,limit),late=runLongScenario(diff,Math.min(limit,40),true);
  delete fresh.digest;delete late.digest;
  results.push({i:'long-simulation-'+diff,ok:true,seedReplay:true,fresh,late})
 }catch(err){results.push({i:'long-simulation-'+diff,error:String(err.message)})}
 return results
}
 const marker='regression-save-sentinel';localStorage.setItem(KEY,marker);
 for(let i=0;i<DEBUG_EVENTS.length;i++){const e=DEBUG_EVENTS[i];if(e.disabled)continue;debugSession={state:null};debugBuilding=true;running=false;job=null;try{debugStartEvent(e);if(!(s.pending||s.namingNotices?.some(n=>n.auto)))throw Error('No pending event');if(s.pending&&(!s.pending.title||!s.pending.options?.length))throw Error('Incomplete pending event');persist();if(localStorage.getItem(KEY)!==marker)throw Error('Debug altered saved game');if([208,209].includes(i)){const w=s.warriors.find(w=>w.id===s.pending.extra?.warriorId);if(!w||!active().includes(w)||awakeningPending(w)||birthRevealMode(s.pending,w)!=='glyph'||/잠들어|14~18세 사이에 각성/.test(s.pending.text))throw Error('Exceptional birth not battle-ready')}results.push({i,title:e.title,ok:true})}catch(err){results.push({i,title:e.title,error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}}

 debugSession={state:null};debugBuilding=true;running=false;job=null;
 try{
  debugFixture(false);
  for(const [concept,attack,element] of [['불','화염','火'],['얼음','얼음','水'],['번개','번개','木'],['바람','바람','天'],['바다','물','海'],['시간','이공간','冥'],['금속','금속','光'],['정신','정신','冥']]){
   const w={attribute:'코스모스',concept,attack};if(attackElementFor(w,undefined,.99)!==element)throw Error('classification '+concept)
  }
  {const previousSolar=s.solarEasterEgg;s.solarEasterEgg=false;try{
   for(const [concept,theme,favored] of [['해바라기','꽃','火'],['빨강','색깔','火'],['수국','꽃',null],['화강암','암석',null],['사자','동물',null],['연필','문구',null],['미등록 개념','임의 테마',null]]){
    const counts={};for(let i=0;i<700;i++){const p=diverseMotifCombat(concept,theme,'case-'+i);if(!p||!ATTACK_ELEMENT_MAP[p.element]||!ATTACK_ATTRIBUTES.has(p.attack))throw Error('motif assignment '+concept);counts[p.element]=(counts[p.element]||0)+1;const w={concept,attribute:'코스모스',attack:p.attack,motifPrimaryElement:p.element};if(warriorAttackLabel(w)!==p.attack||attackElementFor(w,theme,.99)!==p.element)throw Error('motif persistence '+concept)}
    if(Object.keys(counts).length<5||favored&&Object.entries(counts).some(([k,v])=>k!==favored&&v>counts[favored]))throw Error('motif variety '+concept+' '+JSON.stringify(counts))
   }
   {const flowers=Object.keys(FLOWER_HUES),sets=[['꽃',flowers],['꽃',['장미']],['꽃',['은방울꽃']],['꽃',['해바라기']],['꽃',['수국']],['색깔',['빨강','파랑','초록','흰색','노랑','보라']],['암석',['화강암','현무암','석회암','사암']],['임의 테마',['미등록 개념','미등록 이름','알 수 없는 물체']]];
    for(const [theme,concepts] of sets){const distribution={};let total=0;
     for(let seed=0;seed<256;seed++){const roster=[];for(let n=0;n<18;n++){const concept=concepts[(seed+n)%concepts.length],p=diverseMotifCombat(concept,theme,'flower-'+seed+'|P-'+n,roster);if(!p)throw Error('ordinary motif missing '+concept);roster.push({attackElement:p.element});distribution[p.element]=(distribution[p.element]||0)+1;total++}}
     if(Object.keys(distribution).length!==7||Math.max(...Object.values(distribution))/total>.18||Math.min(...Object.values(distribution))/total<.10)throw Error('ordinary roster distribution '+theme+' '+concepts[0]+' '+JSON.stringify(distribution));
    }
    const oldTheme=s.theme;try{s.theme='꽃';const parent={id:'flower-parent-regression',name:'테스트 모행성',concept:'해바라기',color:'#ffdf00'},moon={smallType:'largeMoon',parent},basis=moonGuardianBasis(moon),p=diverseMotifCombat(parent.concept,s.theme,s.seed+'|'+parent.id,[],parent.color);if(!basis||basis.element!==p.element||basis.attack!==p.attack||moonGuardianBasis(moon).element!==basis.element)throw Error('unguarded parent motif fallback')}finally{s.theme=oldTheme}
   }
   for(const concept of ['불','얼음','금속','번개'])if(diverseMotifCombat(concept,'자연','fixed'))throw Error('fixed element changed');
   if(characterCombatProfile('제갈량','삼국지').role!=='S-Type'||characterCombatProfile('슈퍼맨','DC').role!=='N-Type')throw Error('known character role');
   const roles=new Set();for(let i=0;i<700;i++)roles.add(newBirthCombatRole('N-Type','없음',keywordCombatProfile('사랑','감정'),'role-'+i,[],{diverse:true,attribute:'코스모스',roster:[]}));
   if(roles.size<7||roles.has('F-Type')||roles.has('C-Type'))throw Error('generic role variety');
  }finally{s.solarEasterEgg=previousSolar}}
  const c={attribute:'카오스',concept:'불',attack:'어둠·화염'},w={attribute:'코스모스',concept:'불',attack:'화염',rare:'없음'};
  if(attackElementFor(c,undefined,0)!=='闇'||attackElementFor(c,undefined,1)!=='火'||attackElementFor(w,undefined,0)!=='聖'||attackElementFor(w,undefined,1)!=='火'||attackElementFor({attribute:'인공',concept:'불',attack:'화염'},undefined,0)!=='火')throw Error('rare element restrictions');
  if(attackElementFor({...w,attackElement:'闇'},undefined,1)==='闇'||attackElementFor({...c,attackElement:'聖'},undefined,1)==='聖')throw Error('invalid stored element');
  if(attackElementFor({...w,attackElement:'火'},undefined,0)!=='火')throw Error('established element rerolled');
  for(const [a,d] of Object.entries(ELEMENT_CYCLE_WIN)){
   if(elementDamageMultiplier(a,d)!==1.25||elementDamageMultiplier(d,a)!==.8||elementDamageMultiplier(a,'光')!==.75||elementDamageMultiplier('光',a)!==1)throw Error('element cycle '+a+' '+d)
  }
  if(elementDamageMultiplier('闇','光')!==1.5||elementDamageMultiplier('光','闇')!==.8||elementDamageMultiplier('聖','闇')!==1.5||elementDamageMultiplier('闇','聖')!==.8||elementDamageMultiplier('火','天')!==1||elementDamageMultiplier('水','水')!==1||elementDamageMultiplier('火',null)!==1)throw Error('special matchups');
  const x={kind:'외부 문명',faction:'테스트',externalRoster:[{id:'e1',name:'테스트 목 전사',attribute:'코스모스',attackElement:'木',power:100,hp:100}]},bb={ctx:{a:100},waveIndex:0,waves:[{enemies:[{sourceId:'e1',name:'테스트 목 전사',weight:1,hp:100}]}]},ally={attribute:'코스모스',attackElement:'火'};
  ensureBattleEnemyElements(x,bb);if(bb.waves[0].enemies[0].attackElement!=='木'||battleElementMultiplier(bb,x,ally)!==1.25||battleElementMultiplier(bb,x,ally,true)!==.8)throw Error('wave matchup');
  bb.waves[0].enemies[0].hp=0;if(battleElementMultiplier(bb,x,ally)!==1)throw Error('defeated enemy still counts');
  if(!attackElementHelpMarkup('光').includes('빛과 금속, 에너지를 조작')||!attackElementHelpMarkup('冥').includes('시간, 이공간, 정신을 조작')||!attackElementHelpMarkup('光').includes('방어 우위'))throw Error('matchup tooltip');
  const holy={...w,attackElement:'聖'};if(chaosSpecialMultiplier(holy,'카오스')!==2.5||chaosSpecialMultiplier(holy,'외교')!==1||chaosSpecialMultiplier({...holy,rare:'창생'},'카오스')!==2.5||chaosSpecialAttack(holy))throw Error('holy damage or rare power coupling');
  for(const row of ATTACK_ELEMENT_ROWS){const m=attackElementHelpMarkup(row[0]);if(!m.includes(row[2])||!m.includes(row[3])||!m.includes('aria-describedby')||!m.includes('memory-help-trigger'))throw Error('element tooltip '+row[0])}
  const target=s.warriors[0];target.rare='없음';target.attackElement='光';delete target.equipment;for(const crystal of crystalList().filter(c=>c.holderId===target.id))crystal.holderId=null;
  const profile=birthNoticeText(target,true);if(/희귀 권능:|아이템:|특공 대상:/.test(profile))throw Error('empty optional rows');
  results.push({i:'attack-elements-nine',title:'공격 속성 9계열·희귀 조건·카오스 특공·도움말·빈 항목 생략',ok:true});
 }catch(err){results.push({i:'attack-elements-nine',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}

 debugSession={state:null};debugBuilding=true;running=false;job=null;
 try{
  for(const id of [20,21,22,23,208,209]){
   if(id<=23){debugFixture(false);debugClearQueues();if(id===21||id===22){s.artPowerSource=id===21?'seed':'crystal';newArt(null,'초월 문명',null,s.planets[0].id)}else newArt(s.warriors[0],'우주급 전사','bracelet')}else debugStartEvent(DEBUG_EVENTS[id]);const w=s.warriors.find(v=>v.id===s.pending.extra?.warriorId);if(!w)throw Error('missing awakening warrior');
   const expected=[w.constellation?'수호 성좌':'수호성','전투 타입','전사 유형','전사 등급','키워드','수호 상징',...(personalityEligible(w)?['성격']:[]),'전사 속성','공격 속성'];const itemRows=birthItems(w).length?['아이템']:[];w.attackElement='光';
   const check=(text,want)=>{const keys=text.split('\\n').slice(1).filter(line=>line.includes(': ')).map(line=>line.split(': ')[0]);if(JSON.stringify(keys)!==JSON.stringify(want)||/성계 연령:|동력원:|동력 상태:|탄생 경로:|유지비:|핵심 키워드:/.test(text))throw Error('awakening rows: '+keys.join(','))};
   w.rare='없음';check(birthNoticeText(w,true),[...expected,...itemRows,'테마 컬러']);
   w.rare='창생';w.attribute='빛';check(birthNoticeText(w,true),[...expected,'특공 대상','희귀 권능',...itemRows,'테마 컬러']);if(!birthNoticeText(w,true).includes('특공 대상: 카오스')||birthNoticeText(w,true).includes('×2.5'))throw Error('special target label');
   if(w.artificial){s.energy=0;w.upkeep=100;w.active=false;refreshArtPower();if(!w.alive||!w.active||s.energy!==0)throw Error('energy-free artificial power');w.core=false;refreshArtPower();if(w.active)throw Error('destroyed core active');w.core=true;refreshArtPower();if(w.artType==='종속형'){const master=s.warriors.find(v=>v.id===w.masterId);master.alive=false;refreshArtPower();if(w.active||!w.alive)throw Error('dependency status');master.alive=true;refreshArtPower();if(!w.active)throw Error('dependency restoration')}}
  }
  results.push({i:'awakening-profile-no-upkeep',title:'공통 각성 프로필·특공 대상·인공 전사 무유지비',ok:true});
 }catch(err){results.push({i:'awakening-profile-no-upkeep',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}

 debugSession={state:null};debugBuilding=true;running=false;job=null;
 try{
  debugFixture(false);s.stage=9;s.civ=6;s.civNamingEraAt={9:s.age-200};s.nextSurveyAge=0;s.nextMinorDiscoveryAge=0;s.theme='회귀검사용 미등록 테마';s.aiConcepts=[];
  const p=s.planets.at(-1);p.lifeOutcome='noLife';p.name=p.id;delete p.namedAt;delete p.concept;delete p.conceptFormedAt;s.celestialDiscoveries={};delete s.cultureAccumulation?.[p.id];
  if(bodyObserved(p)||!unnamedObservationMarkup(p).includes('미발견'))throw Error('undiscovered label');
  const due=rawNamingDue({body:p,type:'planet'});if(!Number.isFinite(due)||due>s.age)throw Error('space survey overdue');
  if(nextSurveyCandidate()?.e.body.id!==p.id)throw Error('major observation starved');
  nameObservedBodies();if(!bodyObserved(p)||Number.isFinite(p.namedAt)||p.concept||p.name!==p.id||!planetarySurveyComplete())throw Error('major discovery without theme candidate');if(namingCandidates().some(e=>e.body.id===p.id))throw Error('blocked discovery rescheduled');s.aiConcepts=['회귀모티브가'];nameObservedBodies();if(p.namedAt!==s.age||p.concept!=='회귀모티브가'||p.name===p.id)throw Error('major naming after valid candidate');
  if(!culturalScores(p).observed)throw Error('culture does not accrue on discovery');
  if(s.namingNotices.filter(n=>n.bodyId===p.id&&n.kind!=='minorEvent').length!==1)throw Error('missing or duplicate naming notice');
  const preserved=p.name;s.age+=5;nameObservedBodies();if(p.name!==preserved||s.namingNotices.filter(n=>n.bodyId===p.id&&n.kind!=='minorEvent').length!==1)throw Error('duplicate naming');
  s.nextSurveyAge=s.age+10000;s.spaceSurveyVersion=1;migrateSpaceSurvey();if(s.nextSurveyAge>s.age+4)throw Error('legacy cooldown not shortened');
  results.push({i:'space-survey',title:'우주 문명 행성 관측·명명 분리',ok:true});
 }catch(err){results.push({i:'space-survey',title:'우주 문명 행성 관측·명명 분리',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}

 debugSession={state:null};debugBuilding=true;running=false;job=null;
 try{
  debugFixture(false);s.history=[];s.lifeNotices=[];s.namingNotices=[];delete s.firstNaturalDeathNoticeSeen;const [w,v]=s.warriors;s.rep=w.id;const death=(x,age=s.age)=>({kind:'return',title:'세일러 전사 자연사',text:x.name+'의 스타 시드가 수호성으로 돌아갔습니다.',warriorId:x.id,age,key:x.id+'|natural|'+age});
  s.lifeNotices=[death(w),death(v)];if(!showNextLifeNotice()||s.pending?.type!=='warriorLife'||!s.firstNaturalDeathNoticeSeen||s.lifeNotices.length!==1)throw Error('first natural death must block');
  s.pending=null;planetResume=null;running=true;const savedJob={type:'test'};job=savedJob;if(showNextLifeNotice()||s.pending||!running||job!==savedJob||s.namingNotices.length!==1||s.namingNotices[0].eventType!=='warriorLife'||!s.namingNotices[0].auto||s.namingNotices[0].minorToggle!==false)throw Error('repeat natural death interrupted play');
  if(toastEventEyebrow(s.namingNotices[0])!=='전사 생애 · WARRIOR LIFE')throw Error('wrong toast category');
  s.lifeNotices=[{...death(w),kind:'lost',title:'스타 시드의 상실'}];if(!showNextLifeNotice()||s.pending?.type!=='warriorLife')throw Error('seed loss must block');
  s.pending=null;planetResume=null;delete s.firstNaturalDeathNoticeSeen;s.history=[{age:s.age-1,text:'세일러 과거 자연사 — 500세'}];s.lifeNotices=[death(v)];if(showNextLifeNotice()||s.pending||!s.firstNaturalDeathNoticeSeen)throw Error('legacy death history ignored');
  s.solarEasterEgg=true;s.lifeNotices=[death(w)];if(!showNextLifeNotice()||s.pending?.type!=='warriorLife')throw Error('solar history must block');
  s.solarEasterEgg=false;s.pending=null;planetResume=null;s.history=[];s.namingNotices=[];s.lifeNotices=[];s.firstNaturalDeathNoticeSeen=true;s.rep=w.id;
  const base=s.age;const z=s.warriors[2];s.lifeNotices=[death(v,base),death(z,base+5)];if(showNextLifeNotice()||s.namingNotices.length!==1||s.namingNotices[0].lifeRows.length!==2||!s.namingNotices[0].title.includes('2명')||s.history.length!==2)throw Error('natural group or individual archive');
  s.lifeNotices=[death(w,base+6)];if(!showNextLifeNotice()||s.pending?.type!=='warriorLife')throw Error('representative must block');
  s.pending=null;planetResume=null;s.lifeNotices=[{...death(z,base+7),important:true}];if(!showNextLifeNotice())throw Error('former queen/representative must block');
  s.pending=null;planetResume=null;s.lifeNotices=[death(z,base+11)];if(showNextLifeNotice()||s.namingNotices.length!==2)throw Error('group interval exceeded');
  s.pending=null;planetResume=null;s.history=[];delete s.firstRebirthNoticeSeen;s.namingNotices=[];const rebirth=x=>({...death(x),kind:'reborn',title:'스타 시드의 환생',life:2});s.lifeNotices=[rebirth(v),rebirth(z)];if(!showNextLifeNotice()||!s.firstRebirthNoticeSeen)throw Error('first rebirth must block');s.pending=null;planetResume=null;if(showNextLifeNotice()||s.namingNotices[0]?.lifeBatch!=='reborn')throw Error('repeat rebirth must not block');
  s.lifeNotices=[{...rebirth(v),title:'특수 재생 · 아기 환생'}];if(!showNextLifeNotice())throw Error('special rebirth must block');
  s.pending=null;planetResume=null;s.birthQueue=[];v.reincarnations=1;v.rare='없음';v.awakenedOnce=true;v.awakenedAt=s.age;delete v.awakenAt;delete v.regenerationMatureAt;delete v.saturnInfant;s.birthQueue=[v.id];if(showNextBirth()||!s.namingNotices.some(n=>n.lifeBatch==='awakening'))throw Error('routine reawakening must not block');
  v.rare='창생';s.birthQueue=[v.id];if(!showNextBirth()||s.pending?.type!=='warriorBirth')throw Error('rare reawakening must block');
  s.pending=null;planetResume=null;v.reincarnations=0;s.birthQueue=[v.id];if(!showNextBirth()||s.pending?.type!=='warriorBirth')throw Error('initial awakening must block');
  s.pending=null;planetResume=null;v.reincarnations=1;v.rare='없음';v.firstAwakeningNoticeAt=v.awakenedAt;s.birthQueue=[v.id];if(!showNextBirth()||s.pending?.title!=='세일러 전사 최초 각성')throw Error('first actual awakening after childhood death must block');
  const savedLifePrefs=warriorLifeNoticeSettings,savedDebug=debugSession;try{
   debugSession=null;s.pending=null;planetResume=null;s.history=[];s.namingNotices=[];s.lifeNotices=[];s.solarEasterEgg=false;s.firstNaturalDeathNoticeSeen=true;s.firstRebirthNoticeSeen=true;s.rep=w.id;
   warriorLifeNoticeSettings=normalizeWarriorLifeNoticeSettings({representative:false});
   if(warriorLifeNoticeAllowed({warriorId:w.id})||!warriorLifeNoticeAllowed({warriorId:v.id})||!warriorLifeNoticeAllowed({warriorId:w.id,representative:false}))throw Error('life notice category');
   const hidden={...death(w,base+20),representative:true};s.lifeNotices=[hidden];if(showNextLifeNotice()||s.pending||s.namingNotices.length||s.history.length!==1)throw Error('disabled representative death or archive');
   warriorLifeNoticeSettings={representative:true,regular:true};queueRoutineLifeToast({...death(w,base+21),representative:true},'natural');queueRoutineLifeToast({...death(v,base+22),representative:false},'natural');
   warriorLifeNoticeSettings={representative:false,regular:true};reconcileWarriorLifeToasts();if(s.namingNotices.length!==1||s.namingNotices[0].lifeRows.length!==1||s.namingNotices[0].lifeRows[0].warriorId!==v.id||s.history.length!==3)throw Error('mixed batch filtering');
   warriorLifeNoticeSettings={representative:false,regular:false};reconcileWarriorLifeToasts();if(s.namingNotices.length||s.history.length!==3)throw Error('all off archive');
   v.rare='없음';delete v.firstAwakeningNoticeAt;s.lifeNotices=[{...rebirth(v),representative:false}];if(showNextLifeNotice()||s.pending||s.namingNotices.length||s.history.length!==4)throw Error('disabled repeated rebirth');
   s.firstNaturalDeathNoticeSeen=false;s.lifeNotices=[death(v,base+24)];if(!showNextLifeNotice()||s.pending?.type!=='warriorLife')throw Error('first death remains visible');
  }finally{warriorLifeNoticeSettings=savedLifePrefs;debugSession=savedDebug}
  s.pending=null;planetResume=null;s.history=[];s.namingNotices=[];const glyphW=s.warriors.find(x=>!x.artificial&&x.bodyId&&!warriorSeedExtinguished(x));if(!glyphW)throw Error('missing glyph fixture');glyphW.alive=true;glyphW.reincarnations=1;glyphW.awakenedAt=s.age;delete glyphW.awakenAt;delete glyphW.saturnInfant;glyphW.color='#000080';const glyphId=warriorGlyphId(glyphW);if(!glyphSpec(glyphId))throw Error('missing glyph id');const glyphNotice={kind:'reborn',title:'세일러 전사 재각성',text:birthNoticeText(glyphW),warriorId:glyphW.id,age:s.age,key:'glyph-replay'};archiveRoutineLifeNotice(glyphNotice,'awakening');const glyphHistory=s.history.at(-1);if(glyphHistory.popup.guardianGlyph?.id!==glyphId||glyphHistory.popup.guardianGlyph?.color!=='#000080'||!historyGuardianGlyphMarkup(glyphHistory,glyphNotice.text).includes('glyph-large'))throw Error('routine awakening glyph snapshot');glyphW.color='#ff0000';if(!historyGuardianGlyphMarkup(glyphHistory,glyphNotice.text).includes('#000080'))throw Error('history glyph recolored');if(validatedHistoryGuardianGlyph({id:-1,color:'#000080'})||validatedHistoryGuardianGlyph({id:glyphId,color:'red'}))throw Error('invalid imported glyph');
  const anim=historyGuardianGlyphMarkup(glyphHistory,glyphNotice.text),svg=glyphSVG(glyphId,'#000080',true),savedProfile='<div class="birth-intro">각성</div>'+svg+'<dl class="birth-grid"></dl>',savedAnim=animateHistoryAwakeningMarkup(savedProfile,glyphHistory,{title:'세일러 전사 재각성',body:glyphNotice.text});if(!anim.includes('birth-glyph-base')||!anim.includes('birth-glyph-light')||(anim.match(/<svg/g)||[]).length!==2||!savedAnim.includes('birth-glyph-reveal')||!savedAnim.includes('<dl class="birth-grid"></dl>')||animateHistoryAwakeningMarkup(savedAnim,glyphHistory,{title:'세일러 전사 재각성'})!==savedAnim||animateHistoryAwakeningMarkup(savedProfile,{popup:{type:'warriorBirth',title:'세일러 전사 탄생'}},{title:'세일러 전사 탄생',body:'탄생했습니다.'})!==savedProfile)throw Error('history awakening glyph animation');
  for(const [type,detail] of Object.entries(COMBAT_TYPE_HELP)){const display=displayCombatTypeNames(type),label=combatTypeDisplay(type),replay=historyBirthMarkup('각성\\n전투 타입: '+label),row='<dt class="birth-key">전투 타입</dt><dd class="birth-value"><span>'+combatTypeTextMarkup(label)+'</span></dd>',restored=restoreHistoryCombatTypeHelp(row,{popup:{type:'warriorBirth'}});if(recordedHistoryCombatType(type)!==type||recordedHistoryCombatType(label)!==type||!replay.includes('combat-type-help-trigger')||!replay.includes(detail[1])||!restored.includes('combat-type-help-trigger')||!restored.includes(display)||!restored.includes(detail[1])||restoreHistoryCombatTypeHelp(restored,{popup:{type:'warriorBirth'}})!==restored)throw Error('history type help '+type)}
  for(const unknown of ['기록 없음','TYPE-X','', 'TYPE-S / TYPE-W']){if(recordedHistoryCombatType(unknown)||historyCombatTypeHelpMarkup(unknown).includes('memory-help-trigger'))throw Error('unknown historical type '+unknown)}
  for(const rule of REBIRTH_MEMORY_RULES){const detail=rebirthMemoryPersonalityDescription(rule.label),value=rule.label+' · 기존 능력치 안내',expanded=rebirthMemoryHelpValue(value),legacy='<dt>기억 보존</dt><dd><span>'+rule.label+'</span></dd>',replay=restoreHistoryRebirthMemoryHelp(legacy,{popup:{type:'warriorBirth'}},{body:['각성','기억 보존: '+value].join(String.fromCharCode(10))});if(!detail||!expanded.includes(detail)||!expanded.includes('기존 능력치 안내')||rebirthMemoryHelpValue(expanded)!==expanded||!expanded.includes(String.fromCharCode(10,10)+detail)||rebirthMemoryHelpValue(expanded.replace(String.fromCharCode(10,10),' · '))!==expanded||!rebirthMemoryHelpMarkup(value).includes('<span class="rebirth-memory-help-gap" aria-hidden="true"></span>'+detail)||rebirthMemoryHelpMarkup(value).includes(String.fromCharCode(10,10))||!replay.includes('rebirth-memory-help-gap')||!rebirthMemoryHelpMarkup(value).includes(detail)||!replay.includes(detail)||!replay.includes('기존 능력치 안내')||!historyBirthMarkup(['각성','기억 보존: '+rule.label].join(String.fromCharCode(10))).includes(detail))throw Error('memory personality help '+rule.id)}
  for(const [label,legacy,short] of [['완전 소실','주요 성격과 보조 성격을 모두 재추첨하여 기존 성격이 달라질 수 있습니다.','주요·보조 성격 재추첨'],['일부 보존','주요 성격은 유지하고 보조 성격만 재추첨합니다.','주요 성격 유지, 보조 성격 재추첨'],['완전 보존','주요 성격과 보조 성격을 모두 유지합니다.','주요·보조 성격 유지']]){const value=label+' · 기존 능력치 안내';if(rebirthMemoryPersonalityDescription(label)!==short||rebirthMemoryHelpValue(value+' · '+legacy)!==rebirthMemoryHelpValue(value)||rebirthMemoryHelpValue(value+String.fromCharCode(10,10)+legacy)!==rebirthMemoryHelpValue(value))throw Error('concise memory help '+label)}
  if(!rebirthMemoryHelpValue('완전 소실 · 콜드론 재생으로 새 능력치 배정').includes('콜드론 재생으로 새 능력치 배정')||rebirthMemoryHelpValue('기록 없음')!=='기록 없음')throw Error('memory help preservation');
  results.push({i:'repeat-natural-death',title:'성계 최초 자연사·환생 확인 및 주요 전사 예외·통합 자동 알림',ok:true});
 }catch(err){results.push({i:'repeat-natural-death',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null;debugSession={state:null}}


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
  const age=s.age;for(let j=0;j<3;j++)nameObservedBodies();if(Number.isFinite(star.namedAt)||satellites(home).some(m=>Number.isFinite(m.namedAt))||namingCandidates().some(e=>[star.id,large.id,small.id].includes(e.body.id)))throw Error('fallback theme violation');s.aiConcepts=['회귀모티브가','회귀모티브나','회귀모티브다'];for(let j=0;j<3;j++)nameObservedBodies();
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

 debugSession={state:null};debugBuilding=true;running=false;job=null;const savedDamage={...SC_EDITOR_PREFS.values};
 try{
  debugFixture(false);const letters='BNASWDHJFC';const trial=(version,letter,pct,finish=false)=>{s.rng=finish?1:123456;SC_EDITOR_PREFS.values['damageType'+letter]=pct;const u={id:'test-'+letter,name:'회귀 전사',role:letter+'-Type',hp:100,power:100,attack:'빛',trainingRole:0,trainingDefense:0,summonAction:'공격',equipment:'테스트 장비',equipmentProfile:{ability:'direct',mode:0}};const b={balanceVersion:version,units:[u],ctx:{d:100,a:100},round:finish?4:1,enemyHP:100,initialPower:100,last:[],turns:[],unionTurns:0,summonedIds:[u.id]};runBattleTurn({kind:'일반',faction:'회귀 상대'},b,finish?'finish:'+u.id:'balanced');return 100-b.enemyHP};
  for(const version of [1,2])for(const letter of letters){const zero=trial(version,letter,0),base=trial(version,letter,100),high=trial(version,letter,200);if(zero!==0||(letter==='F'&&base===0?high!==0:base<=0||Math.abs(high-2*base)>2))throw Error('turn damage '+version+' '+letter+' '+[zero,base,high]);delete SC_EDITOR_PREFS.values['damageType'+letter]}
  for(const version of [1,2])for(const pct of [0,50,100,200])if(trial(version,'F',pct,true)!==Math.min(100,pct))throw Error('finisher '+version+' '+pct);
  for(const letter of letters)for(const pct of [0,25,100,150,300]){const u={id:'exact-'+letter,name:'정확 피해량',role:letter+'-Type',hp:40,power:400};SC_EDITOR_PREFS.values['damageType'+letter]=pct;const expected=400*pct/100;if(combatTypeDamagePower(u)!==expected)throw Error('raw damage '+letter+' '+pct);if(letter!=='F'&&combatTypeAttackPower(u,trainedRoleStats(u.role,0),160)!==expected)throw Error('role coefficient or HP applied '+letter+' '+pct);if(letter==='F'){const b={enemyHP:30,ctx:{a:1000}};if(combatTypeFinisherStrike(b,{legacy:false,damage:expected})!==Math.min(30,Math.round(expected/10)))throw Error('finisher residual HP dependence '+pct)}}
  for(const letter of letters)delete SC_EDITOR_PREFS.values['damageType'+letter];
  results.push({i:'combat-type-damage',title:'10종 타입 피해량 실제 전투 적용',ok:true});
 }catch(err){results.push({i:'combat-type-damage',title:'10종 타입 피해량 실제 전투 적용',error:String(err.message)})}finally{SC_EDITOR_PREFS.values=savedDamage;debugBuilding=false;running=false;job=null}
 debugSession={state:null};debugBuilding=true;running=false;job=null;
 try{
  debugFixture(false);const context={attribute:'코스모스',beast:{}};let f=0,c=0;for(let i=0;i<10000;i++){const role=newBirthCombatRole('N-Type','파멸',null,'rarity-'+i,[],context);if(role==='F-Type')f++;if(role==='C-Type')c++}if(f>150||c>150||!f||!c)throw Error('rarity '+f+' '+c);
  for(let i=0;i<100;i++)if(['F-Type','C-Type'].includes(newBirthCombatRole('N-Type','없음',null,'ordinary-'+i,[],{attribute:'코스모스'})))throw Error('ineligible specialist');
  const w={...s.warriors[0],born:s.age,awakenAt:s.age+16};delete w.awakenedAt;if(birthNoticeAgeRows(w).length||/나이 0세/.test(birthNoticeText(w)))throw Error('zero birth age visible');
  Object.assign(w,{birthOrigin:'native',birthOriginAt:s.age,exceptionalBirthAge:16,awakenedAt:s.age});delete w.awakenAt;if(birthNoticeAgeRows(w).join()!=='신체 연령 16세')throw Error('special age');
  results.push({i:'rare-types-birth-age',title:'희귀 타입 출현 및 탄생 나이 표시',ok:true});
 }catch(err){results.push({i:'rare-types-birth-age',title:'희귀 타입 출현 및 탄생 나이 표시',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}

 debugSession={state:null};debugBuilding=true;running=false;job=null;
 try{
  debugFixture(false);s.stage=7;s.civ=4;s.theme='회귀검사용 미등록 테마';s.aiConcepts=[];s.nextSurveyAge=s.age+100000;s.nextMinorDiscoveryAge=s.age+100000;s.celestialDiscoveries={};
  const host=s.stars[0],home=s.planets[0],near=s.planets[1],far=s.planets.at(-1);
  for(const p of s.planets){p.lifeOutcome=p===home?'civilization':'noLife';delete p.settlement;p.hostIds=[host.id];p.orbitAU=p===home?1:p===near?2:1000;p.diameterKm=p===far?4000:12000}
  const targets=[host,home,near];if(new Set(targets).size!==3||near===far)throw Error('fixture insufficient');
  far.name=far.id;delete far.namedAt;delete far.concept;delete far.conceptFormedAt;delete s.cultureAccumulation[far.id];
  for(const b of targets){b.name=b.id;delete b.namedAt;delete b.concept;delete b.conceptFormedAt;delete s.cultureAccumulation[b.id]}
  if(completeModernMajorSurvey().length||targets.some(bodyObserved))throw Error('premature guaranteed survey');
  s.stage=8;s.civ=5;
  const moon=smallBodies().find(b=>b.formed&&!b.lost);if(moon){delete s.celestialDiscoveries[moon.id];if(moon.parent){const ms=moonSlot(moon);delete ms.moonNamedAt}else delete moon.namedAt}
  const a=s.age,cooldown=s.nextSurveyAge,minorCooldown=s.nextMinorDiscoveryAge;
  for(const b of targets)if(namingDue({body:b,type:b.type?'star':'planet'})!==a)throw Error('modern observation not due');
  if(observationProfile(near).distance>8||observationProfile(far).distance<=8||modernMajorSurveyRequired(far)||Number.isFinite(rawNamingDue({body:far,type:'planet'})))throw Error('distant visibility bypassed');
  const count=completeModernMajorSurvey().length;
  if(count!==0||targets.some(b=>!bodyObserved(b)||Number.isFinite(b.namedAt)||b.concept||b.name!==b.id)||bodyObserved(far))throw Error('incorrect modern discovery');
  s.aiConcepts=['회귀모티브가','회귀모티브나','회귀모티브다'];if(completeModernMajorSurvey().length!==targets.length||targets.some(b=>b.namedAt!==a||!s.aiConcepts.includes(b.concept)||b.name===b.id))throw Error('incorrect modern naming');
  if(s.nextSurveyAge!==cooldown||s.nextMinorDiscoveryAge!==minorCooldown)throw Error('minor cooldown changed');
  if(moon&&bodyObserved(smallBodies().find(b=>b.id===moon.id)))throw Error('minor body incorrectly observed');
  const names=targets.map(b=>b.name).join('|'),notices=s.namingNotices.length;
  if(completeModernMajorSurvey().length||targets.map(b=>b.name).join('|')!==names||s.namingNotices.length!==notices)throw Error('duplicate survey');
  results.push({i:'modern-major-survey',title:'현대 문명 근거리 행성 관측 보장 및 원거리 관측 조건 유지',ok:true});
 }catch(err){results.push({i:'modern-major-survey',title:'현대 문명 근거리 행성 관측 보장 및 원거리 관측 조건 유지',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}

 debugSession={state:null};debugBuilding=true;running=false;job=null;
 try{
  debugFixture(false);debugSession=null;s.sandbox=true;s.pending=null;s.birthQueue=[];s.stage=8;s.civ=5;
  if(worldSaveKey()!==SANDBOX_KEY||worldSaveKey({})!==KEY)throw Error('save isolation');
  const star=s.stars[0];const b=sandboxCreateBody({kind:'planet',parent:star.id,planetKind:'암석',orbit:0.001,color:'#abcdef',name:'테스트 수호성',concept:'시간'});
  if(!b.seedIntact||!sandboxOrbitRisk(b)||!Number.isFinite(b.sandboxOrbitReviewAt))throw Error('unsafe orbit not reviewed');
  const w=sandboxCreateWarrior(b.id,{grade:12,role:'N-Type',rare:'시공',attribute:'코스모스',attack:'빛',awake:'yes',crystal:'no'});
  if(w.g!==12||w.role!=='N-Type'||w.rare!=='시공'||awakeningPending(w))throw Error('warrior settings');
  enforceRareCombatRole(w);if(w.role!=='N-Type'||w.rare!=='시공')throw Error('forced settings overwritten');
  let duplicate=false;try{sandboxCreateWarrior(b.id,{})}catch{duplicate=true}if(!duplicate)throw Error('duplicate seed');
  sandboxAppoint(w);if(s.rep!==w.id)throw Error('representative');
  s.sandbox=false;let blocked=false;try{sandboxCreateBody({})}catch{blocked=true}if(!blocked)throw Error('normal mode editing');
  results.push({i:'sandbox-mode',title:'샌드박스 분리·천체·전사·궤도 위험·대표 지정',ok:true});
 }catch(err){results.push({i:'sandbox-mode',title:'샌드박스 분리·천체·전사·궤도 위험·대표 지정',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null;debugSession={state:null}}

 debugSession={state:null};debugBuilding=true;running=false;job=null;
 try {
  const sentinel='normal-sandbox-isolation';localStorage.setItem(KEY,sentinel);
  generate('색상',1,'sandbox-new-test',false,null,true);debugSession=null;
  if(!s.sandbox||s.planets.length!==0||s.stars.length!==0||s.stage!==2||!valid(s))throw Error('new sandbox invalid');
  if(!sandboxAwaitingStar()||s.starLost||nextEvent()||nextProgressAge()!==Infinity)throw Error('empty sandbox advances');
  persist();const empty=JSON.parse(localStorage.getItem(SANDBOX_KEY));if(!valid(empty)||empty.stars.length)throw Error('empty save');
  s=empty;initExtended();if(s.stars.length)throw Error('migration creates star');
  let noHost=false;try{sandboxCreateBody({kind:'planet',planetKind:'암석'})}catch{noHost=true}if(!noHost)throw Error('planet without star');
  const first=sandboxCreateBody({kind:'star',starType:'G',separation:''});if(first.id!=='S-001'||s.systemLayout!=='single'||s.starSeparation!==0||s.starLost||sandboxAwaitingStar())throw Error('first star');
  $('sbKind').value='planet';sandboxRefresh();if($('sbParent').value!==first.id)throw Error('default parent');
  const p=sandboxCreateBody({kind:'planet',parent:'',planetKind:'생명 후보',orbit:'',color:'#abcdef',name:'테스트',concept:'빛'});
  schedule();if(!s.planets.includes(p)||!Number.isFinite(p.orbitAU)||!inGoldilocks(p)||!Number.isFinite(nextProgressAge())||!valid(s))throw Error('automatic planet creation');
  if(s.civ||s.stage!==2||p.lifeOutcome==='civilization'||typeof sandboxCivilize!=='undefined')throw Error('direct civilization editing available');
  for(const [kind,visible] of [['star',['sbStarType','sbSeparation']],['planet',['sbParent','sbPlanetKind','sbOrbit']],['moon',['sbParent']],['dwarf',[]],['asteroid',[]],['comet',[]]]){
   $('sbKind').value=kind;sandboxUpdateBodyFields();
   for(const id of ['sbParent','sbPlanetKind','sbStarType','sbOrbit','sbSeparation'])if($(id+'Field').hidden===visible.includes(id)||$(id).disabled===visible.includes(id))throw Error('body field visibility '+kind+' '+id);
  }
  if(!sandboxSyncColor('#AB12CD',true)||$('sbColorHex').value!=='#ab12cd'||$('sbColorPreview').style.backgroundColor!=='#ab12cd'||sandboxSyncColor('invalid'))throw Error('color selection synchronization');
  const a=sandboxCreateBody({kind:'star',starType:'M',separation:100,color:'#9299a6',name:'테스트 항성',concept:'달'});
  const m=sandboxCreateBody({kind:'moon',parent:p.id,diameter:100,color:'#9299a6',name:'테스트 위성',concept:'밤'});
  const d=sandboxCreateBody({kind:'dwarf',diameter:500,color:'#9299a6',name:'테스트 왜행성',concept:'별'});
  migrateCelestialColors();
  if(a.color!=='#9299a6'||!a.colorAssigned||moonSlot(m).moonColor!=='#9299a6'||!moonSlot(m).moonColorAssigned||d.color!=='#9299a6'||!d.colorAssigned||p.color!=='#abcdef')throw Error('custom color overwritten');
  let invalidColor=false;try{sandboxCreateBody({kind:'comet',color:'invalid'})}catch{invalidColor=true}if(!invalidColor)throw Error('invalid color accepted');
  if(s.civ||[a,p,d].some(b=>b.lifeOutcome==='civilization'))throw Error('civilization assigned on creation');
  // Test-only naturally established civilization fixture for royal appointment.
  p.lifeOutcome='civilization';p.civilizationFoundedAt=s.age;s.hasLife=true;s.habitable=true;s.civ=5;s.stage=8;enterCivEra();
  const w=sandboxCreateWarrior(p.id,{grade:7,role:'C-Type',rare:'창생',attribute:'코스모스',attack:'빛',awake:'yes',beast:'공격',crystal:'no'});
  if(!warriorGuardianBeast(w))throw Error('beast missing');
  sandboxAppoint(w,true);
  if(w.royalRank!=='퀸'||!warriorPersonalCrystal(w)||!queenRetired(w))throw Error('queen failed');
  s.pending=null;sandboxAbdicate(w);updateRoyalCivilizations();if(w.royalRank==='퀸')throw Error('queen reappointed');
  schedule();persist();
  if(!valid(s)||!JSON.parse(localStorage.getItem(SANDBOX_KEY)).sandbox||localStorage.getItem(KEY)!==sentinel||localStorage.getItem(MODE_KEY)!=='sandbox')throw Error('sandbox save isolation failed');
  results.push({i:'sandbox-new-queen',title:'신규 샌드박스·천체별 입력·문명 직접 설정 차단·퀸·저장 분리',ok:true});
 }catch(err){results.push({i:'sandbox-new-queen',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null;debugSession={state:null}}

 debugSession={state:null};debugBuilding=true;running=false;job=null;
 try{
  generate('색상',1,'sandbox-delete-test',false,null,true);debugSession=null;
  const host=sandboxCreateBody({kind:'star',starType:'G'}),other=sandboxCreateBody({kind:'star',starType:'M',separation:''});if(!(s.starSeparation>=50&&s.starSeparation<=500))throw Error('automatic star gap');
  const p=sandboxCreateBody({kind:'planet',parent:host.id,planetKind:'암석',orbit:1});
  const m=sandboxCreateBody({kind:'moon',parent:p.id,diameter:100});
  const q=sandboxCreateBody({kind:'planet',parent:other.id,planetKind:'암석',orbit:1});
  const o={grade:7,role:'N-Type',rare:'없음',attribute:'코스모스',attack:'빛',awake:'yes',crystal:'no'};
  const w=sandboxCreateWarrior(p.id,o),v=sandboxCreateWarrior(m.id,o),old=w.id;
  s.pending=null;sandboxAppoint(w);s.pending=null;sandboxDeleteWarrior(w.id);
  if(s.warriors.some(x=>x.id===old)||s.rep===old||!p.seedIntact||!sandboxBodies().some(x=>x.id===p.id))throw Error('warrior deletion damaged body or representative');
  s.pending=null;const replacement=sandboxCreateWarrior(p.id,o);if(replacement.id===old||replacement.id===v.id)throw Error('warrior ID reused');
  s.pending=null;sandboxDeleteBody(p.id);if(sandboxBodies().some(x=>x.id===p.id||x.id===m.id)||s.warriors.some(x=>[v.id,replacement.id].includes(x.id)))throw Error('planet cascade failed');
  const fresh=sandboxCreateBody({kind:'planet',parent:host.id,planetKind:'암석',orbit:1});if(fresh.id===p.id)throw Error('body ID reused');
  s.pending=null;sandboxDeleteBody(other.id);if(s.stars.length!==1||s.systemLayout!=='single'||s.planets.includes(q)||!s.planets.includes(fresh))throw Error('star cascade failed');
  let blocked=false;try{sandboxDeleteBody(host.id)}catch{blocked=true}if(!blocked)throw Error('last star deletion allowed');
  const x=sandboxCreateBody({kind:'dwarf',diameter:500});const moon=sandboxCreateBody({kind:'moon',parent:x.id,diameter:20});sandboxDeleteBody(moon.id);if(sandboxBodies().some(b=>b.id===moon.id)||!s.minorBodies.includes(x))throw Error('individual moon deletion failed');
  schedule();persist();if(!valid(s)||!JSON.parse(localStorage.getItem(SANDBOX_KEY)).sandboxDeletedBodyIds.includes(p.id))throw Error('deletion save invalid');
  s.sandbox=false;blocked=false;try{sandboxDeleteBody(x.id)}catch{blocked=true}if(!blocked)throw Error('normal deletion allowed');
  results.push({i:'sandbox-delete',title:'샌드박스 삭제·종속 천체·전사·ID·세이브 검증',ok:true});
 }catch(err){results.push({i:'sandbox-delete',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null;debugSession={state:null}}

 debugSession={state:null};debugBuilding=true;running=false;job=null;
 try{
  debugFixture(false);
  const rows=[['사무르그이스','와/과','사무르그이스와'],['루멘','와/과','루멘과'],['사무르그이스','과/와','사무르그이스와'],['별','로/으로','별로'],['빛','으로/로','빛으로'],['바다','가/이','바다가'],['달','는/은','달은'],['별','를/을','별을'],['사무르그이스 ','와 / 과','사무르그이스와']];
  for(const [word,pair,expected] of rows)if(withKoreanParticle(word,pair)!==expected)throw Error('particle '+word+' '+pair);
  const sample='사무르그이스 와/과 서로의 힘에 공명\\n루멘과/와 계약\\n별(으)로 이동\\n달 이(가) 탄생\\n빛 을 / 를 선택\\n사무르그이스와(과) 계약\\n바다 는/은 푸르다';
  const expected='사무르그이스와 서로의 힘에 공명\\n루멘과 계약\\n별로 이동\\n달이 탄생\\n빛을 선택\\n사무르그이스와 계약\\n바다는 푸르다';
  if(normalizeKoreanParticles(sample)!==expected||displayProse(sample)!==expected)throw Error('legacy particle normalization '+normalizeKoreanParticles(sample));
  if(normalizeKoreanParticles(expected)!==expected||normalizeKoreanParticles('공격/방어 · 21/100 · TYPE-W')!=='공격/방어 · 21/100 · TYPE-W')throw Error('unrelated prose changed');
  if(!combatTypeTextMarkup('루멘 와/과 계약').includes('루멘과 계약'))throw Error('markup particle');
  results.push({i:'korean-particles',title:'받침·역순·슬래시·괄호·띄어쓰기·기존 문구 조사 검증',ok:true});
 }catch(err){results.push({i:'korean-particles',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null;debugSession={state:null}}

 debugSession={state:null};debugBuilding=true;running=false;job=null;
 try{
  debugFixture(false);
  const p=s.planets[0],q=s.planets[1],lost={id:'P-LOST',name:'소실성'},positions=new Map([[p.id,{x:10,y:10}],[q.id,{x:20,y:20}],[lost.id,{x:30,y:30}]]),bodies=[p,q],history=[lost];
  const check=(note,expected)=>{const got=liveNoticeSkyTargets(note,bodies,history,positions);if(got.join('|')!==expected.join('|'))throw Error('sky targets '+JSON.stringify(note)+' => '+got)};
  check({bodyId:p.id},[p.id]);check({bodyId:lost.id,bodyIds:[q.id]},[]);check({bodyIds:[p.id,lost.id,q.id]},[p.id,q.id]);check({extra:{beastContract:{bodyId:p.id}}},[p.id]);check({text:'해당 행성: '+p.name},[p.id]);check({text:'해당 행성: '+lost.name},[]);check({title:'무관한 사건'},[]);
  s.pending=null;s.namingNotices=[];minorBodyNotice(p,'궤도 변화','확인 필요','planetEvent',[q],true);if(!showNextNamingNotice()||s.pending.bodyId!==p.id||s.pending.bodyIds[0]!==q.id)throw Error('modal target metadata lost');
  skyLastPositions=positions;syncPlanetSkyFocus();if($('planetSkyFocus').hidden)throw Error('modal target button hidden');const pending=s.pending;planetSkyViewing=pending;syncPlanetSkyFocus();if($('planetSkyReturn').hidden||!returnPlanetSkyView()||s.pending!==pending||!$('planetDialog').open)throw Error('event view did not preserve pending');$('planetDialog').close();
  s.pending={type:'planetEvent',bodyId:lost.id};syncPlanetSkyFocus();if(!$('planetSkyFocus').hidden||!$('planetSkyReturn').hidden)throw Error('lost target button visible');
  clearPlanetSkyViewing();results.push({i:'celestial-modal-sky',title:'천체 팝업 관측도 이동·소실 제외·대기 사건 보존',ok:true});
 }catch(err){results.push({i:'celestial-modal-sky',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null;debugSession={state:null}}

 debugSession={state:null};debugBuilding=true;running=false;job=null;
 try{
  debugFixture(false);s.theme='회귀검사용 미등록 테마';s.aiConcepts=['푸른 용'];s.aiNamingRoots=[{name:'푸른 용',language:'English',word:'Blue',stem:'Blue',reading:'블루',basis:'푸른 용의 색상'}];const b={id:'P-COLOR',name:'P-COLOR',concept:'푸른 용',color:'#2a3439'};
  if(namingConceptColorCompatible(b,b.concept)||westernPlanetName(b,new Set(),b.concept)!==null)throw Error('incompatible root accepted');
  s.theme='색상';if(namingConceptColorCompatible(b,'레드')||namingConceptColorCompatible(b,'스카이 블루'))throw Error('wrong color concept accepted');
  if(!namingConceptColorCompatible(b,'건메탈'))throw Error('matching color rejected');
  const chosen=formCulturalConcept(b,new Set(),true);if(chosen!=='건메탈')throw Error('color theme selected '+chosen);
  if(formCulturalConcept(b,new Set(['건메탈']),true)!==null)throw Error('exhausted color pool selected mismatch');
  if(conciseNameLore('창작 표기: Test\\n색상 불일치: 건메탈 · 기존 이름 유지\\n문화적 해석: 상징').includes('불일치'))throw Error('legacy mismatch text remained');
  results.push({i:'strict-color-naming',title:'색상 불일치 후보·어근 차단 및 레거시 문구 제거',ok:true});
  s.theme='꽃';s.aiConcepts=[];s.aiNamingRoots=[];const neutral={id:'S-NEUTRAL',name:'S-NEUTRAL',type:'M',color:'#c2c0b8'};if(flowerColorFamily(neutral.color)!=='neutral')throw Error('nacre palette family');const flowerUsed=new Set(['장미','에델바이스','에린기움 실버 스톤']);const neutralMotif=formCulturalConcept(neutral,flowerUsed,true);if(neutralMotif!=='브루니아'||!namingConceptColorCompatible(neutral,neutralMotif)||namingConceptColorCompatible(neutral,'장미'))throw Error('neutral stellar flower naming '+neutralMotif);const neutralName=westernPlanetName({...neutral,concept:neutralMotif},new Set(),neutralMotif);if(!neutralName||!/[가-힣]/.test(neutralName)||/\d/.test(neutralName)||!s.bodyNameOrigins[neutralName]?.en||neutral.color!=='#c2c0b8')throw Error('neutral stellar proper name');if(formCulturalConcept(neutral,new Set([...flowerUsed,'브루니아']),true)!==null)throw Error('exhausted neutral flower pool should wait');
  results.push({i:'neutral-stellar-flower',title:'회색 항성 꽃 모티브 및 한글 명명·후보 소진 보존',ok:true});
  const available=new Set(['장미','에델바이스','에린기움 실버 스톤','브루니아']),normalChoice=surveyNamingChoice(neutral,new Set(['장미','에델바이스','에린기움 실버 스톤']));if(normalChoice?.concept!=='브루니아'||normalChoice.fallback)throw Error('normal flower must outrank fallback');
  const fallback=surveyNamingChoice(neutral,available);if(!fallback?.fallback||!themedConceptPool().includes(fallback.concept)||namingConceptColorCompatible(neutral,fallback.concept)||!available.has(fallback.concept))throw Error('theme-only fallback');
  const fb={...neutral,concept:fallback.concept,namedAt:s.age,formed:true};fb.name=creativeBodyName({...fb,themeNamingFallback:true,allowIndependentName:true},new Set([neutralName]));s.bodyNameOrigins[fb.name].themeNamingFallback=true;s.stars.push(fb);const beforeName=fb.name;if(!/[가-힣]/.test(fb.name)||/\d/.test(fb.name)||!compatibleStoredNameOrigin(fb.name,s.bodyNameOrigins[fb.name])||fb.color!==neutral.color)throw Error('fallback name or lore');migrateGroundedBodyNames();if(fb.name!==beforeName)throw Error('fallback rename on load');s.stars.pop();
  if(surveyNamingChoice(neutral,new Set(themedConceptPool()))!==null)throw Error('fallback must not reuse exhausted theme');
  results.push({i:'theme-only-naming-fallback',title:'색상 후보 우선·테마 내 무작위 예외·고유명 보존',ok:true});
  for(const theme of ['감정','정서','인간의 감정','감정의 종류','emotions','감정 테마']){
   s.theme=theme;s.aiConcepts=['사랑','파동','금속','별','푸른 행성의 상징','분노'];
   const fixed=strictThemePool(theme),valid=cleanAIConcepts(s.aiConcepts,theme);
   if(!fixed||fixed.length<50||valid.join(',')!=='사랑,분노'||themedConceptPool().some(k=>!fixed.includes(k)))throw Error('emotion strict pool '+theme);
   const body={id:'P-EMOTION',name:'P-EMOTION',formed:true,seedIntact:true,kind:'암석',color:'#d4b0e9'};
   const used=new Set(fixed);if(immediateNamingConcept(body,used)!==null)throw Error('emotion fallback leaked '+theme);
   const choice=immediateNamingConcept(body,new Set());if(!choice||!fixed.includes(choice))throw Error('emotion candidate '+theme+' '+choice);
  }
  s.theme='감정 + 원소';if(!themeKeywordAllowed('산소',s.theme)||!themeKeywordAllowed('슬픔',s.theme)||themeKeywordAllowed('파동',s.theme))throw Error('mixed emotion theme');
  results.push({i:'strict-emotion-naming',title:'감정 테마·복합 테마 검증 및 소진 시 무관 키워드 차단',ok:true});
  for(const theme of ['꽃','원소','동물','보석','숫자','도형','직업','감정 + 원소','색상','회귀검사용 미등록 테마']){
   s.theme=theme;s.aiConcepts=['푸른 행성의 상징','회귀모티브가'];const pool=themedConceptPool(),body={id:'P-CATEGORY',name:'P-CATEGORY',formed:true,seedIntact:true,kind:'암석',color:'#d4b0e9'};
   if(pool.some(genericCelestialFallbackKeyword)||cleanAIConcepts(['푸른 행성의 상징'],theme).length)throw Error('synthetic keyword '+theme);
   if(immediateNamingConcept(body,new Set([...pool,...colorKeywordRows().map(r=>r[0])]))!==null)throw Error('exhausted theme leaked '+theme);
  }
  results.push({i:'strict-all-theme-naming',title:'전 테마 후보 소진·범용 키워드 금지·AI 필터 검증',ok:true});
  for(const theme of ['버튜버','버추얼 유튜버','VTuber','홀로라이브','니지산지','스트리머','유튜버','아이돌','가수','배우','성우','프로게이머','축구선수']){
   if(!namedBeingTheme(theme))throw Error('person theme not recognized '+theme);
   for(const k of ['스트리밍 졸업','방송 데뷔','졸업 방송','합방','팬덤','아바타','홀로라이브','기획사'])if(themeKeywordAllowed(k,theme))throw Error('generic creator keyword '+theme+' '+k);
  }
  for(const theme of ['버튜버 방송 장비','버튜버 콘텐츠 종류','버튜버 업계 용어','아이돌 의상','아이돌 그룹명','VTuber equipment'])if(creatorPersonThemePart(theme))throw Error('explicit category misclassified '+theme);
  s.theme='버튜버';s.aiConcepts=['호시마치 스이세이','시라카미 후부키','토키노 소라','스트리밍 졸업','팬덤'];
  s.aiNamingRoots=[];if(groundedNamingRoots('마이','버튜버').length||groundedNamingRoots('시라누이 마이','버튜버').length||characterCombatProfile('시라누이 마이','버튜버')||personalityMotif('마이','버튜버'))throw Error('creator cross-theme identity');if(!groundedNamingRoots('마이','킹오파').some(r=>r.word==='Flame'))throw Error('KOF root lost');
  if(cleanAIConcepts(s.aiConcepts,s.theme).join(',')!=='호시마치 스이세이,시라카미 후부키,토키노 소라'||themedConceptPool().some(creatorNonPersonKeyword))throw Error('creator candidate filtering');
  if(!themeKeywordAllowed('산소','버튜버 + 원소')||themeKeywordAllowed('스트리밍 졸업','버튜버 + 원소'))throw Error('mixed creator theme');
  results.push({i:'creator-person-naming',title:'인물 중심 활동명·업계 용어 차단·명시 범주 보존',ok:true});
 }catch(err){results.push({i:'strict-color-naming',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null;debugSession={state:null}}

 debugSession={state:null};debugBuilding=true;running=false;job=null;
 try{
  generate('색상',1,'sandbox-default-star-test',false,null,true);debugSession=null;
  const empty=clone(s);const legacy=()=>{s=clone(empty);s.stars=[createStar(0,'G',1e8+STAR_LIFETIMES.G)];Object.assign(s.stars[0],{name:'S-001',formed:true,seedIntact:true,formedAt:1e8,colorAssigned:true});syncStars();return s.stars[0]};
  legacy();initExtended();schedule();if(s.stars.length||!sandboxAwaitingStar()||!valid(s)||nextEvent())throw Error('old default star survived migration');
  legacy();s.history.push({age:s.age,text:'[샌드박스] S-001 생성'});initExtended();if(s.stars.length!==1)throw Error('manual legacy star removed');
  legacy();s.sandbox=false;initExtended();if(s.stars.length!==1)throw Error('normal star removed');
  const a=legacy();sandboxCreateBody({kind:'planet',parent:a.id,planetKind:'암석',orbit:1});initExtended();if(s.stars.length!==1||s.planets.length!==1)throw Error('occupied legacy star removed');
  s=clone(empty);const first=sandboxCreateBody({kind:'star',starType:'G',color:STAR_COLORS.G});initExtended();if(s.stars.length!==1||!first.sandboxCreated)throw Error('new manual star removed');
  sandboxDeleteBody(first.id);schedule();persist();if(!sandboxAwaitingStar()||!valid(s)||nextEvent()||JSON.parse(localStorage.getItem(SANDBOX_KEY)).stars.length)throw Error('last isolated star deletion failed');
  const next=sandboxCreateBody({kind:'star',starType:'M'});schedule();if(next.id===first.id||!valid(s)||sandboxAwaitingStar())throw Error('restart after last star deletion failed');
  results.push({i:'sandbox-legacy-default-star',title:'기존 기본 항성 제거·사용자 항성 보존·빈 성계 복귀',ok:true});
 }catch(err){results.push({i:'sandbox-legacy-default-star',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null;debugSession={state:null}}

 debugSession={state:null};debugBuilding=true;running=false;job=null;
 try{
  generate('색상',1,'sandbox-instant-birth',false,null,true);debugSession=null;installSandboxControls();
  const host=sandboxCreateBody({kind:'star',starType:'G'}),p=sandboxCreateBody({kind:'planet',parent:host.id,planetKind:'암석',orbit:1}),m=sandboxCreateBody({kind:'moon',parent:p.id,diameter:100});
  const age=s.age;sandboxRefresh();
  for(const [body,awake,crystal] of [[host,'yes','no'],[p,'yes','yes'],[m,'no','no']]){
   s.pending=null;$('sbGuardianBody').value=body.id;for(const [id,v] of Object.entries({sbGrade:'7',sbRole:'N-Type',sbRare:'없음',sbAttribute:'코스모스',sbAttack:'光',sbAwake:awake,sbCrystal:crystal,sbBeast:'',sbWarriorName:''}))$(id).value=v;
   $('sbCreateWarrior').onclick();const w=s.warriors.find(v=>v.bodyId===body.id);
   if(!w||s.age!==age||s.civ||s.pending?.type!=='warriorBirth'||s.pending.extra.warriorId!==w.id||$('sbWarrior').value!==w.id||awakeningPending(w)!==(awake==='no')||w.g!==7||w.role!=='N-Type')throw Error('instant creation UI '+body.id+' '+$('sbStatus').textContent);
   if(awake==='yes'&&(!active().includes(w)||birthRevealMode(s.pending,w)!=='glyph'))throw Error('instant awakening missing');
   if(crystal==='yes'&&(!warriorPersonalCrystal(w)||!s.crystalBloomNotices.some(n=>n.warriorId===w.id)))throw Error('crystal notice lost');
   if(!JSON.parse(localStorage.getItem(SANDBOX_KEY)).warriors.some(v=>v.id===w.id))throw Error('instant creation not saved');
  }
  results.push({i:'sandbox-instant-birth',title:'문명 이전 즉시 생성·각성/미각성 팝업·크리스탈·저장',ok:true});
 }catch(err){results.push({i:'sandbox-instant-birth',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null;debugSession={state:null}}

 debugSession={state:null};debugBuilding=true;running=false;job=null;
 try{
  generate('색상',1,'sandbox-sky-move',false,null,true);debugSession=null;
  const a=sandboxCreateBody({kind:'star',starType:'G'}),b=sandboxCreateBody({kind:'star',starType:'M',separation:100}),p=sandboxCreateBody({kind:'planet',parent:a.id,planetKind:'생명 후보',orbit:1.2}),m=sandboxCreateBody({kind:'moon',parent:p.id,diameter:100});
  renderSky();const pos=skyLastPositions.get(p.id),radius=skyMapDistance(20,.001,100000,pos.bounds.planetInner,pos.bounds.planetOuter),d=sandboxSkyTarget(p.id,{clientX:pos.cx+radius,clientY:pos.cy},{a:1,b:0,c:0,d:1,e:0,f:0});
  if(!d||Math.abs(d.value-20)>.001)throw Error('AU mapping');sandboxApplySkyMove(d);if(p.orbitAU!==20||!p.orbitalClimateBlocked)throw Error('orbit climate update');
  sandboxApplySkyMove({id:b.id,kind:'star',value:40});if(s.starSeparation!==40||!sandboxOrbitRisk(p)||!Number.isFinite(p.sandboxOrbitReviewAt))throw Error('star separation risk');
  sandboxApplySkyMove({id:m.id,kind:'visual',phase:1,radius:25});renderSky();if(s.sandboxSkyPoses[m.id].radius!==25||Math.abs(skyLastPositions.get(m.id).x-skyLastPositions.get(p.id).x-25*Math.cos(1))>.001)throw Error('moon layout');
  schedule();persist();if(!valid(s)||JSON.parse(localStorage.getItem(SANDBOX_KEY)).sandboxSkyPoses[m.id].radius!==25)throw Error('move save');
  sandboxDeleteBody(m.id);if(s.sandboxSkyPoses[m.id])throw Error('deleted pose retained');
  s.sandbox=false;let blocked=false;try{sandboxApplySkyMove(d)}catch{blocked=true}if(!blocked||sandboxSkyMovable(p.id))throw Error('normal move allowed');
  results.push({i:'sandbox-sky-move',title:'샌드박스 관측도 이동·AU·환경·위성 배치·세이브',ok:true});
 }catch(err){results.push({i:'sandbox-sky-move',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null;debugSession={state:null}}
 debugSession={state:null};debugBuilding=true;running=false;job=null;
 try{
let maxAsteroids=0,maxMoons=0;
 for(let i=0;i<256;i++){
  s={seed:'minor-balance-'+i,age:1e8,sandbox:true};
  const sandboxBodies=buildMinorBodies();s.sandbox=false;const natural=buildMinorBodies();
  if(JSON.stringify(sandboxBodies)!==JSON.stringify(natural))throw Error('natural/sandbox formation difference');
  maxAsteroids=Math.max(maxAsteroids,natural.filter(b=>b.smallType==='asteroid').length);
  const p={id:'P-'+i,kind:'가스 거대',formed:true,moonPlan:{kind:'disk',at:s.age+1}};formExtraMoons(p);
  maxMoons=Math.max(maxMoons,p.extraMoonPlans.length+1);
  const stored=JSON.stringify(p);formExtraMoons(p);if(JSON.stringify(p)!==stored)throw Error('existing plans modified');
 }
 if(maxAsteroids<35||maxMoons<35)throw Error('old limits still active '+maxAsteroids+'/'+maxMoons);
 debugFixture(false);s.solarEasterEgg=false;
 const raw={id:'A-test',name:'A-test',concept:'',smallType:'asteroid',formed:true};
 s.celestialDiscoveries={};
 if(celestialRegistered(raw)||registeredMinorBodies([raw]).length)throw Error('unnamed minor registered');
 s.celestialDiscoveries[raw.id]={at:s.age};
 if(celestialRegistered(raw))throw Error('observed but unnamed registered');
 if(!skyMinorBodyMarkup(raw,1,2,3,'#aaa').startsWith('<circle'))throw Error('unnamed map not lightweight');
 Object.assign(raw,{name:'테스트 천체',namedAt:s.age,concept:'별'});
 if(!celestialRegistered(raw)||registeredMinorBodies([raw]).length!==1)throw Error('named minor not registered');
 if(!celestialRegistered({id:'P-test'})||!celestialRegistered({id:'S-test'}))throw Error('major body hidden');
 const host={id:'P-test',name:'테스트 행성',formed:true,kind:'가스 거대',extraMoons:Array.from({length:40},(_,i)=>({moonBodyId:'M-test-'+i,moonSeedIntact:true,moonDiameterKm:40,moonSize:'smallMoon'}))};
 if(satellites(host).length!==40||registeredMinorBodies(satellites(host)).length||satelliteListMarkup(host)!=='')throw Error('hidden moons or physical count');
 Object.assign(host.extraMoons[0],{moonName:'테스트 위성',moonNamedAt:s.age,moonConcept:'별'});
 if(registeredMinorBodies(satellites(host)).length!==1||!satelliteListMarkup(host).includes('위성 1개')||satelliteListMarkup(host).includes('테스트 위성'))throw Error('closed moon menu');openSatelliteMenus.add(host.id+'-'+satellites(host)[0].smallType);if(!satelliteListMarkup(host).includes('테스트 위성'))throw Error('named moon missing when expanded');
 s.minorBodies=Array.from({length:80},(_,i)=>({id:'A-'+i,name:'A-'+i,smallType:'asteroid',formed:true,seedIntact:true}));if(!valid(s))throw Error('large save rejected');
 results.push({i:'minor-body-balance',title:'천체 수 제한 해제·미명명 지도 전용·명명 후 목록 등록·대규모 세이브 검증',ok:true});
 }catch(err){results.push({i:'minor-body-balance',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null;debugSession={state:null}}
 try{const normal=birthNoteMarkup(['스타 시드의 힘은 아직 잠들어 있습니다','14~18세 사이에 각성합니다']),solar=birthNoteMarkup(['크리스탈의 힘은 아직 잠들어 있습니다.','16세에 각성합니다.']),other=birthNoteMarkup(['다른 안내 문장','14~18세 사이에 각성합니다']),separate=birthNoteMarkup(['스타 시드의 힘은 아직 잠들어 있습니다','다른 안내 문장','14~18세 사이에 각성합니다']);if(!normal.includes('birth-note-awakening-continuation">14~18세')||!solar.includes('birth-note-awakening-continuation">16세')||other.includes('birth-note-awakening-continuation')||separate.includes('birth-note-awakening-continuation'))throw Error('awakening spacing scope');results.push({i:'birth-awakening-spacing',title:'미각성 안내 문장 사이 여백만 축소',ok:true})}catch(err){results.push({i:'birth-awakening-spacing',error:String(err.message)})}
 debugSession={state:null};debugBuilding=true;running=false;job=null;
 try{
  generate('색상',1,'sandbox-render-transaction',false,null,true);debugSession=null;installSandboxControls();
  const host=sandboxCreateBody({kind:'star',starType:'G'}),p=sandboxCreateBody({kind:'planet',parent:host.id,planetKind:'암석',orbit:1});
  const fill=(id,awake,crystal,attack='火')=>{ $('sbGuardianBody').value=id;for(const [k,v] of Object.entries({sbGrade:'7',sbRole:'N-Type',sbRare:'없음',sbAttribute:'코스모스',sbAttack:attack,sbAwake:awake,sbCrystal:crystal,sbBeast:'',sbWarriorName:''}))$(k).value=v;};
  debugBuilding=false;running=true;fill(host.id,'no','yes');$('sbCreateWarrior').onclick();
  if(!running||s.warriors.length||!$('sbStatus').textContent.includes('미각성'))throw Error('invalid crystal request paused simulation');
  fill(host.id,'yes','no','闇');$('sbCreateWarrior').onclick();if(!running||s.warriors.length)throw Error('invalid element paused simulation');
  fill(host.id,'yes','yes');$('sbCreateWarrior').onclick();
  if(s.warriors.length!==1||awakeningPending(s.warriors[0])||s.pending?.type!=='warriorBirth'||!$('planetDialog').open||!JSON.parse(localStorage.getItem(SANDBOX_KEY)).warriors.length)throw Error('real render creation failed: '+$('sbStatus').textContent);
  s.pending=null;running=true;fill(host.id,'yes','no');$('sbCreateWarrior').onclick();
  if(!running||s.warriors.length!==1||!$('sbStatus').textContent.includes('이미'))throw Error('duplicate request not rolled back: '+$('sbStatus').textContent);
  s.pending=null;fill(p.id,'yes','no');const realRender=render;try{render=()=>{throw Error('forced display failure')};$('sbCreateWarrior').onclick()}finally{render=realRender}
  if(s.warriors.length!==2||s.pending?.type!=='warriorBirth'||!$('sbStatus').textContent.includes('화면 표시 오류')||JSON.parse(localStorage.getItem(SANDBOX_KEY)).warriors.length!==2)throw Error('render failure lost warrior: '+$('sbStatus').textContent);
  results.push({i:'sandbox-create-render-transaction',title:'즉시 생성 실제 렌더 경로·잘못된 조합·중복 요청·표시 오류 저장 보존',ok:true});
 }catch(err){results.push({i:'sandbox-create-render-transaction',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null;debugSession={state:null}}
 try{const el=$('sbRole'),prior=el.value;const roles=ROLES.map(r=>[r[0],r[0]]);sandboxOptions('sbRole',roles);for(const [v] of roles){if(!el.innerHTML.includes('value="'+v+'">TYPE-'+v[0]+'</option>'))throw Error('option value or label changed: '+v)}el.value='N-Type';sandboxOptions('sbRole',roles);if(el.value!=='N-Type')throw Error('selection lost');el.value=prior;results.push({i:'sandbox-role-option-values',title:'샌드박스 전투 타입 내부값 보존',ok:true})}catch(err){results.push({i:'sandbox-role-option-values',error:String(err.message)})}
 try{for(const [id] of ROLES){for(const alias of [id,displayCombatTypeNames(id),displayCombatTypeNames(id).toLowerCase()])if(sandboxCanonicalRole(alias)!==id)throw Error('alias '+alias)}for(const invalid of ['',null,'TYPE-Z','unknown'])if(sandboxCanonicalRole(invalid)!==null)throw Error('invalid alias accepted');results.push({i:'sandbox-role-aliases',title:'전투 타입 표시값 및 내부값 호환',ok:true})}catch(err){results.push({i:'sandbox-role-aliases',error:String(err.message)})}
 debugSession={state:null};debugBuilding=true;running=false;job=null;
 try{const assert=(v,m)=>{if(!v)throw Error(m)};const close=(a,b)=>Math.abs(a-b)<1e-9;
 const u={id:'lead',role:'B-Type',hp:50,power:100},v={id:'other',role:'B-Type',hp:0,power:100},b={units:[u,v],leaderSkill:{...leaderSkillForType('F-Type'),warriorId:'lead'}};
 assert(ROLES.every(([id])=>leaderSkillForType(id)?.type===id)&&Object.keys(LEADER_SKILLS).length===10,'all ten types');
 assert(close(leaderPowerFactor(b),1.3),'F average HP');u.hp=100;v.hp=100;assert(close(leaderPowerFactor(b),1),'F full HP');u.hp=0;assert(leaderPowerFactor(b)===1,'KO leader disabled');u.hp=50;v.hp=0;
 assert(leaderTargetWeight(u,{...leaderSkillForType('B-Type'),warriorId:'lead'})===4.4&&leaderTargetWeight(v,{...leaderSkillForType('B-Type'),warriorId:'lead'})===2.2,'B leader only');
 assert(leaderDirectFactor(leaderSkillForType('N-Type'))===1.2&&leaderDirectFactor(leaderSkillForType('N-Type'),true)===1&&leaderDirectFactor(leaderSkillForType('A-Type'),true)===1.25,'N/A separate');
 const c=leaderSummonEffect({direct:100,barrier:100,heal:100,fire:100,weak:100},leaderSkillForType('C-Type'));assert(c.direct===125&&c.barrier===125&&c.heal===125&&c.fire===100&&c.weak===100,'C scope');
 assert(close(combatTypeCounterMultiplier([{role:'W-Type',hp:100,power:100}],100,0,leaderSkillForType('W-Type')),.64),'W weakening');
 assert(leaderSkillForType('D-Type').protection===.85&&leaderSkillForType('H-Type').heal===1.25&&leaderSkillForType('S-Type').buff===1.2,'support effects');
 assert(leaderSkillForType('J-Type').attack===1.08&&leaderSkillForType('J-Type').protection===.92&&leaderSkillForType('J-Type').heal===1.08,'J balance');
 debugFixture(false);s.sandbox=true;const w=s.warriors[0];w.sandboxRepresentative=true;s.rep=w.id;for(const [id] of ROLES){w.role=id;assert(representativeLeaderSkill(w)?.type===id,'representative '+id)}s.rep=null;assert(!representativeLeaderSkill(w),'temporary leader');
 function sample(run,leader,roles,hps=[100,100,100,100,100],actions=[]){
  s.rng=123456;s.solarEasterEgg=false;
  const units=roles.map((role,i)=>({id:'unit'+i,name:'unit'+i,role,attack:'빛',attackElement:'光',attribute:'코스모스',rare:'없음',hp:hps[i],power:100,trainingRole:0,trainingDefense:0,summonAction:actions[i]}));
  const bb={balanceVersion:2,ctx:{a:500,d:500},units,initialPower:500,enemyHP:100,round:1,turns:[],summonedIds:units.map(u=>u.id),leaderSkill:leader?{...leaderSkillForType(leader),warriorId:units[0].id}:null};run({kind:'테스트',faction:'테스트'},bb,'balanced');assert(Number.isFinite(bb.enemyHP)&&bb.units.every(u=>Number.isFinite(u.hp)),'finite battle '+leader);return bb
 }
 for(const run of [runLegacyBattleTurn,runPrincessBattleTurn]){
  const n=['N-Type','N-Type','N-Type','N-Type','N-Type'],a=['A-Type','A-Type','A-Type','A-Type','A-Type'],d=['D-Type','N-Type','N-Type','N-Type','N-Type'],c=['C-Type','C-Type','C-Type','C-Type','C-Type'];
  assert(sample(run,'N-Type',n).enemyHP<sample(run,null,n).enemyHP,'N attack integration');
  assert(sample(run,'A-Type',a).enemyHP<sample(run,null,a).enemyHP,'A attack integration');
  assert(sample(run,'D-Type',d).units.reduce((s,u)=>s+u.hp,0)>sample(run,null,d).units.reduce((s,u)=>s+u.hp,0),'D damage integration');
  assert(sample(run,'C-Type',c,undefined,Array(5).fill('공격')).enemyHP<sample(run,null,c,undefined,Array(5).fill('공격')).enemyHP,'C damage integration');
  for(const [id] of ROLES)sample(run,id,[id,'N-Type','A-Type','H-Type','W-Type'],[50,50,50,50,50]);
 }
results.push({i:'typed-leader-skills',title:'전투 타입별 리더 스킬·효과·양쪽 전투 경로',ok:true})}catch(err){results.push({i:'typed-leader-skills',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null;debugSession={state:null}}
 debugSession={state:null};debugBuilding=true;running=false;job=null;try{debugFixture(false);s.solarEasterEgg=false;const counts={};for(let i=0;i<700;i++){const w={id:'unknown-'+i,concept:'미등록 고유명'+i,attack:'에테르',attribute:'코스모스'};const v=attackElementFor(w,undefined,.99);counts[v]=(counts[v]||0)+1;if(attackElementFor(w,undefined,.99)!==v)throw Error('unstable element');}if(Object.keys(counts).length!==7||Object.values(counts).some(n=>n<50||n>150))throw Error('unclassified distribution '+JSON.stringify(counts));for(const [concept,attack,element] of [['불','화염','火'],['얼음','얼음','水'],['번개','번개','木'],['바람','바람','天'],['바다','물','海'],['시간','이공간','冥'],['금속','금속','光'],['에테르','에테르','光']])if(attackElementFor({concept,attack,attribute:'코스모스'},undefined,.99)!==element)throw Error('known motif '+concept);if(attackElementFor({concept:'미등록 이름',attack:'에테르',attribute:'코스모스',attackElement:'光'})!=='光')throw Error('stored element changed');if(attackElementFor({concept:'미등록 이름',attribute:'카오스'},undefined,0)!=='闇'||attackElementFor({concept:'미등록 이름',attribute:'코스모스'},undefined,0)!=='聖')throw Error('rare odds changed');results.push({i:'element-fallback-diversity',title:'미분류 공격 속성 7계열 분산·명확한 모티브와 기존 속성 보존',ok:true});}catch(err){results.push({i:'element-fallback-diversity',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null;debugSession={state:null}}
 debugSession={state:null};debugBuilding=true;running=false;job=null;try{debugFixture(false);s.solarEasterEgg=false;s.theme='삼국지';s.pending=null;const counts={};let repaired=0;
 for(let i=0;i<350;i++){const w={id:'legacy'+i,concept:i%2?'유비':'미분류 고유명',attack:'에테르',attribute:'코스모스',attackElement:'光'};if(repairLegacyDefaultAttackElement(w,s.theme))repaired++;counts[w.attackElement]=(counts[w.attackElement]||0)+1;const v=w.attackElement;repairLegacyDefaultAttackElement(w,s.theme);if(w.attackElement!==v)throw Error('unstable repair')}
 if(repaired<250||Object.keys(counts).length!==7)throw Error('legacy spread '+JSON.stringify(counts));
 for(const w of [{concept:'빛',attack:'빛'},{concept:'에테르',attack:'에테르'},{concept:'미등록 이름',attack:'에테르',sandboxConfigured:true}]){w.attackElement='光';w.attribute='코스모스';if(repairLegacyDefaultAttackElement(w,s.theme)||w.attackElement!=='光')throw Error('explicit value changed')}
 s.pending={extra:{battle:{}}};const w={id:'in-battle',concept:'미등록 이름',attack:'에테르',attackElement:'光',attribute:'코스모스'};if(repairLegacyDefaultAttackElement(w,s.theme)||w.attackElement!=='光')throw Error('active battle changed');
 s.pending=null;s.solarEasterEgg=true;if(repairLegacyDefaultAttackElement(w,s.theme)||w.attackElement!=='光')throw Error('solar changed');s.solarEasterEgg=false;
 results.push({i:'legacy-light-repair',title:'기존 자동 광속성 및 인물 에테르 편중 보정·직접 지정과 전투 보존',ok:true});}catch(err){results.push({i:'legacy-light-repair',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null;debugSession={state:null}}
 debugSession={state:null};debugBuilding=true;running=false;job=null;try{debugFixture(false);s.solarEasterEgg=false;const host=s.stars[0];const p={...s.planets[0],id:'P-ice-test',name:'P-ice-test',kind:'얼음 거대',physicalKind:'얼음 거대',formed:true,hostIds:[host.id],orbitAU:1.58,diameterKm:39438};const before=JSON.stringify(p),climate=iceGiantClimateText(p),summary=planetDetailOrbit(p);if(!climate.includes('평형 온도')||!summary.includes('AU')||/평형 온도|추정 질량|대기 손실 상대 지표/.test(summary))throw Error('ice giant list summary');if(JSON.stringify(p)!==before)throw Error('display mutated planet');const other={...p,kind:'해양',physicalKind:'해양'};if(planetDetailOrbit(other)!==summary)throw Error('planet summaries differ');results.push({i:'ice-giant-compact-list',title:'거대 얼음의 목록 소개 공통화 및 물리 계산 보존',ok:true});}catch(err){results.push({i:'ice-giant-compact-list',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null;debugSession={state:null}}
 debugSession={state:null};debugBuilding=true;running=false;job=null;try{debugFixture(false);s.solarEasterEgg=false;const w=s.warriors[0];w.reincarnations=1;w.awakenedAt=s.age;for(const rule of REBIRTH_MEMORY_RULES){w.rebirthMemory={...rule,life:1,born:w.born};const text=birthNoticeText(w,true),markup=birthNoticeMarkup(w);if(!text.includes('기억 보존: '+rule.label)||!markup.includes('birth-memory-row')||markup.lastIndexOf('기억 보존')<markup.lastIndexOf('테마 컬러'))throw Error('memory row '+rule.id)}delete w.rebirthMemory;if(birthNoticeMarkup(w).includes('birth-memory-row'))throw Error('memory on first life');const el=document.createElement('div');if(!updateSectionMarkup(el,'alpha')||updateSectionMarkup(el,'alpha')||!updateSectionMarkup(el,'beta'))throw Error('section cache');clearSectionMarkup(el);if(!updateSectionMarkup(el,'beta'))throw Error('cache clear');lastSavedWorld=s;lastSavedAt=1000;if(autosaveDue(s,10999)||!autosaveDue(s,11000)||!autosaveDue({},1001))throw Error('autosave timing');const legacy=['축하합니다! 세일러 테스트가 다시 각성했습니다','수호성','테스트','전투 타입','전사 유형','정규 세일러 전사','전사 등급','준행성급','공격 속성','光','테마 컬러','애저','전생 기억 · 일부 보존 · 직전 생 능력치 50% 계승'].join(String.fromCharCode(10));const parsed=historyBirthRows(legacy);if(parsed.rows.find(x=>x[0]==='전투 타입')[1]!=='기록 없음'||parsed.rows.find(x=>x[0]==='전사 유형')[1]!=='정규 세일러 전사'||!historyBirthMarkup(legacy).includes('birth-memory-row'))throw Error('legacy replay');const owner={},hist=[];historyReplayRecord(hist,1,owner,{title:'test',body:'test',type:'test',markup:'<div>test</div>'});if(hist[0].popup.markup!=='<div>test</div>')throw Error('snapshot not stored');results.push({i:'performance-memory-replay',title:'자동 저장·중복 목록 갱신·재각성 기억 및 기존 연대기 서식',ok:true});}catch(err){results.push({i:'performance-memory-replay',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null;debugSession={state:null}}
 try{debugSession={state:null};debugBuilding=true;debugFixture(false);const original=s,originalJSON=JSON.stringify(s),normalSave=localStorage.getItem(KEY),sandboxSave=localStorage.getItem(SANDBOX_KEY),modeSave=localStorage.getItem(MODE_KEY);const session={state:original};debugSession=session;tutorialSession={original:session,index:0};try{if(TUTORIAL_STEPS.length!==11||new Set(TUTORIAL_STEPS.map(x=>x.chapter)).size!==7)throw Error('chapter coverage');for(let i=0;i<TUTORIAL_STEPS.length;i++){tutorialSession.index=i;const practice=tutorialPrepare(i);if(practice===original||practice.name!=='튜토리얼 성계'||running||job||!TUTORIAL_STEPS[i].text())throw Error('practice isolation '+i);if(i===0&&(practice.stage!==0||!tutorialFreeRun()))throw Error('first lesson state');if(i>0&&(!practice.pending||tutorialFreeRun()))throw Error('event preparation '+i);if(i===6&&practice.pending.type!=='battle')throw Error('battle lesson');if(i===10&&!practice.pending.text.includes('기억 보존: 일부 보존'))throw Error('memory lesson');if(persist()!==false)throw Error('practice saved');}if(JSON.stringify(original)!==originalJSON||localStorage.getItem(KEY)!==normalSave||localStorage.getItem(SANDBOX_KEY)!==sandboxSave||localStorage.getItem(MODE_KEY)!==modeSave)throw Error('original changed');results.push({i:'tutorial-isolation',title:'7장 11개 체험 준비·공통 규칙 참조·원본 성계 및 두 저장 슬롯 보존',ok:true})}finally{tutorialSession=null;debugSession={state:null};debugBuilding=false;running=false;job=null;s=original}}catch(err){results.push({i:'tutorial-isolation',error:String(err.message)})}
 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugBuilding=false;debugSession=null;running=false;job=null;
  const original=s,write=localStorage.setItem,originalMode=localStorage.getItem(MODE_KEY);
  if(!persist())throw Error('baseline save');
  const normal=localStorage.getItem(KEY),sandbox=localStorage.getItem(SANDBOX_KEY),mode=localStorage.getItem(MODE_KEY);let called=false;
  try{
   localStorage.setItem=(k,v)=>{if(k===KEY)throw Error('quota');return write(k,v)};
   if(protectedWorldChange(()=>{called=true;return true})||called||s!==original||localStorage.getItem(KEY)!==normal)throw Error('failed current save allowed switch');
   if(persist()||!$('message').textContent.includes('저장 실패'))throw Error('false save success');
   localStorage.setItem=(k,v)=>{if(k===SANDBOX_KEY)throw Error('quota');return write(k,v)};
   if(protectedWorldChange(()=>{s=clone(original);s.sandbox=true;return persist()})||s!==original||localStorage.getItem(KEY)!==normal||localStorage.getItem(SANDBOX_KEY)!==sandbox||localStorage.getItem(MODE_KEY)!==mode)throw Error('failed destination save not rolled back');
   localStorage.setItem=(k,v)=>{if(k===MODE_KEY)throw Error('quota');return write(k,v)};
   if(protectedWorldChange(()=>{s=clone(original);s.sandbox=true;return persist()})||s!==original||localStorage.getItem(SANDBOX_KEY)!==sandbox||localStorage.getItem(MODE_KEY)!==mode)throw Error('mode failure wrote destination');
  }finally{localStorage.setItem=write}
  // A second write must never occur from candidate/rollback rendering or a failed preparation.
  const liveBefore=JSON.stringify(s),savedBefore=localStorage.getItem(KEY),modeBefore=localStorage.getItem(MODE_KEY);
  let stagedWrites=0;
  try{
   localStorage.setItem=(k,v)=>{if(k===SANDBOX_KEY)stagedWrites++;return write(k,v)};
   if(protectedWorldChange(()=>{s=clone(original);s.sandbox=true;persist();return false})||stagedWrites||s!==original||localStorage.getItem(SANDBOX_KEY)!==sandbox||localStorage.getItem(MODE_KEY)!==modeBefore)throw Error('intermediate save committed');
  }finally{localStorage.setItem=write}
  const sameSlotBaseline=JSON.stringify(s);let normalWrites=0;
  try{
   localStorage.setItem=(k,v)=>{if(k===KEY&&++normalWrites===2)throw Error('same slot quota');return write(k,v)};
   if(protectedWorldChange(()=>{s=clone(original);s.theme='new test';return persist()})||s!==original||localStorage.getItem(KEY)!==sameSlotBaseline||normalWrites!==2)throw Error('same slot rollback failed');
  }finally{localStorage.setItem=write}
  if(worldChangeStaging)throw Error('staging leaked');
  if(!protectedWorldChange(()=>{s=clone(original);s.sandbox=true;return persist()})||!s.sandbox||localStorage.getItem(MODE_KEY)!=='sandbox')throw Error('normal switch failed');
  results.push({i:'protected-world-save',title:'저장 실패 시 원본·대상 슬롯 및 모드 보호',ok:true});
 }catch(err){results.push({i:'protected-world-save',error:String(err.message)})}finally{debugSession={state:null};debugBuilding=false;running=false;job=null}
 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();debugOutcome=null;
  const first={type:'eventResourceNotice',title:'자원 부족 검사',text:'테스트',options:[['ok','확인']],extra:{resume:{running:true,job:null}}};
  const follow={type:'battleOutcomeNotice',title:'전투 결과 검사',text:'테스트',options:[['ok','확인']],extra:{resume:{running:false,job:null}}};
  first.extra.nextPending=follow;first.extra.nextPlanetResume={running:false,job:null};s.pending=first;running=false;job=null;
  const before=JSON.stringify(s);
  if(resolve('invalid',first)!==false||JSON.stringify(s)!==before)throw Error('invalid choice mutated state');
  resolve('ok',first);
  if(s.pending!==follow||!follow.playbackResume?.running||running)throw Error('nested notice lost resume');
  const second=JSON.stringify(s);
  if(resolve('ok',first)!==false||JSON.stringify(s)!==second)throw Error('stale notice consumed follow-up');
  const stored=JSON.parse(JSON.stringify(s));if(!valid(stored))throw Error('nested notice save invalid');
  s=stored;const restored=s.pending;resolve('ok',restored);
  if(s.pending||!running||job)throw Error('follow-up failed to resume');
  debugClearQueues();celestialNotice('첫 확인','테스트');const old=s.pending;bindPlanetConfirm(old);const stale=$('planetConfirm').onclick;
  celestialNotice('후속 확인','테스트');const current=s.pending;bindPlanetConfirm(current);
  if(stale({detail:1})!==false||s.pending!==current)throw Error('stale modal click accepted');
  if($('planetConfirm').onclick({detail:2})!==false||s.pending!==current)throw Error('double click consumed next notice');
  $('planetConfirm').onclick({detail:1});if(s.pending)throw Error('single confirmation failed');
  results.push({i:'event-chain-guards',title:'연쇄 이벤트·저장 복원·잘못된 선택·중복 확인 보호',ok:true})
 }catch(err){results.push({i:'event-chain-guards',error:String(err.message)})}finally{debugSession={state:null};debugBuilding=false;running=false;job=null}
 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);
  const sample=[{id:'a',hostIds:['A'],orbitAU:8},{id:'b',hostIds:['B'],orbitAU:2},{id:'c',hostIds:['A'],orbitAU:1},{id:'d',hostIds:['A'],orbitAU:1},{id:'e',hostIds:['B'],orbitAU:3}];
  const original=JSON.stringify(sample);
  for(const wide of [false,true]){
   const ranks=skyPlanetGroups(sample,wide);
   for(const p of sample){const old=(wide?sample.filter(q=>q.hostIds[0]===p.hostIds[0]):sample).slice().sort((a,b)=>Number.isFinite(a.orbitAU)&&Number.isFinite(b.orbitAU)?a.orbitAU-b.orbitAU:0);
    const rank=ranks.get(p);if(rank.index!==old.indexOf(p)||rank.length!==old.length)throw Error('orbit layout changed '+p.id)}
  }
  if(JSON.stringify(sample)!==original)throw Error('planet order mutated');
  let writes=0;const fake={set innerHTML(v){writes++}};
  if(!updateSectionMarkup(fake,'alpha')||updateSectionMarkup(fake,'alpha')||!updateSectionMarkup(fake,'beta')||writes!==2)throw Error('duplicate DOM write');
  const w=s.warriors[0];if(rosterSeedAngle(w,true)!==.28)throw Error('unstable initial seed frame');
  listSeedAngles.set(w.id,1.25);if(rosterSeedAngle(w,true)!==.28)throw Error('rotating markup changes');
  w.alive=false;if(rosterSeedAngle(w,false)!==1.25)throw Error('stopped seed angle lost');
  results.push({i:'mobile-render-cache',title:'중복 목록 갱신 방지·회전 프레임 유지·관측도 정렬 동등성',ok:true})
 }catch(err){results.push({i:'mobile-render-cache',error:String(err.message)})}finally{debugSession={state:null};debugBuilding=false;running=false;job=null}
 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugSession=null;
  const controller=()=>({signal:{aborted:false},abort(){this.signal.aborted=true}});
  const world=s,request={world,controller:controller(),disabled:{generateSystem:false,import:true}};
  activeAIGeneration=request;$('generateSystem').disabled=true;$('import').disabled=true;
  if(!generationCurrent(request))throw Error('current request rejected');
  if(metadataRetryDelay({status:429})!==300000||metadataRetryDelay({status:403})!==600000||metadataRetryDelay({})!==60000)throw Error('retry delay');
  for(const value of [null,[],42]){let rejected=false;try{aiPayloadObject(value)}catch{rejected=true}if(!rejected)throw Error('malformed payload accepted')}
  cancelAIGeneration();if(generationCurrent(request)||!request.controller.signal.aborted||activeAIGeneration||$('generateSystem').disabled||!$('import').disabled||!$('aiCancel').hidden||s!==world)throw Error('cancel did not restore controls/world');
  const newer={world,controller:controller(),disabled:{}};activeAIGeneration=newer;finishAIGeneration(request);if(activeAIGeneration!==newer)throw Error('stale request cleared newer request');finishAIGeneration(newer);
  const metadata={world,controller:controller()};activeMetadataRequest=metadata;cancelMetadataRequest();if(!metadata.controller.signal.aborted)throw Error('metadata cancel failed');activeMetadataRequest=null;
  results.push({i:'ai-request-lifecycle',title:'AI 요청 취소·중복 완료 방지·응답 검증·재시도 간격',ok:true})
 }catch(err){results.push({i:'ai-request-lifecycle',error:String(err.message)})}finally{activeAIGeneration=null;activeMetadataRequest=null;debugSession={state:null};debugBuilding=false;running=false;job=null}
 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();
  const world=clone(s);world.pending=null;
  if(!valid(world))throw Error('valid baseline rejected');
  for(const field of ['planets','warriors','allies','history']){const bad=clone(world);bad[field].push(null);if(valid(bad))throw Error('null record accepted '+field)}
  const notice={type:'planetEvent',title:'검사',text:'본문',options:[['ok','확인']]};
  const good=clone(world);good.pending=notice;if(!valid(good))throw Error('valid pending rejected');
  for(const options of [[],[null],[['ok']],[['ok','확인'],['ok','다시']]]){const bad=clone(good);bad.pending.options=options;if(valid(bad))throw Error('malformed options accepted')}
  const nested=clone(good);nested.pending.extra={nextPending:{...notice,options:[]}};if(valid(nested))throw Error('invalid nested pending accepted');
  const old={type:'battleResult',title:'기존 전투 결과',text:'원래 전투 기록',options:[['ok','확인']]},war={faction:'회귀 세력',outcome:'승리'};
  migrateLegacyBattleResult(old,war);const once=JSON.stringify(old);for(let i=0;i<5;i++)migrateLegacyBattleResult(old,war);if(JSON.stringify(old)!==once)throw Error('battle result migration not idempotent');
  const header='전투 상대: '+war.faction+'\\n전투 결과: '+localBattleOutcomeLabel(war.outcome)+'\\n\\n';old.text=header+old.text;migrateLegacyBattleResult(old,war);if(JSON.stringify(old)!==once)throw Error('duplicated legacy heading not repaired');
  const prev=localStorage.getItem(KEY),prevSandbox=localStorage.getItem(SANDBOX_KEY);
  try{
   const mismatched={...world,sandbox:true};localStorage.setItem(KEY,JSON.stringify(mismatched));localStorage.setItem(SANDBOX_KEY,JSON.stringify(world));
   for(const key of [KEY,SANDBOX_KEY]){const raw=localStorage.getItem(key);let rejected=false;try{readStoredWorld(key)}catch{rejected=true}if(!rejected||localStorage.getItem(key)!==raw)throw Error('wrong slot accepted or modified')}
   localStorage.setItem(KEY,JSON.stringify(world));if(!readStoredWorld(KEY)||readStoredWorld(KEY).seed!==world.seed)throw Error('normal slot read failed');
  }finally{for(const [key,raw] of [[KEY,prev],[SANDBOX_KEY,prevSandbox]]){if(raw===null)localStorage.removeItem(key);else localStorage.setItem(key,raw)}}
  results.push({i:'save-load-compatibility',title:'구버전 전투 문구 중복 복구·손상 레코드·중첩 선택지·저장 슬롯 검증',ok:true})
 }catch(err){results.push({i:'save-load-compatibility',error:String(err.message)})}finally{debugSession={state:null};debugBuilding=false;running=false;job=null}
 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();
  const mock=(quality,legacy)=>({getItem:key=>key===GRAPHICS_QUALITY_KEY?quality:legacy});
  for(const [quality,legacy,expected] of [['high','1','high'],['simple','0','simple'],['low','0','simple'],['low','1','simple'],[null,'1','simple'],[null,null,'high'],['invalid','0','high']]){
   if(readGraphicsQuality(mock(quality,legacy))!==expected)throw Error('graphics preference migration '+quality+' '+legacy)
  }
  if(readGraphicsQuality({getItem(){throw Error('blocked')}})!=='high'||normalizeGraphicsQuality('invalid')!==null)throw Error('graphics fallback');
  // Labels are emitted in a separate final SVG layer, not in registration order.
  const parts=[{id:'P-001'},{id:'P-001',labelHalf:20},{id:'P-002'},{id:'P-002',labelHalf:20},{id:'M-001'},{id:'C-001',comet:true}];
  const tail={},nodes=parts.map((_,i)=>({getAttribute:()=>String(i),querySelector:()=>tail}));
  const scene={parts},focus={};
  if(!bindSkyMotionNodes(scene,[nodes[0],nodes[2],nodes[4],nodes[5],nodes[1],nodes[3]],focus)||!scene.ready||parts.some((p,i)=>p.node!==nodes[i])||parts[5].tail!==tail)throw Error('SVG labels and bodies mismatched');
  if(bindSkyMotionNodes(scene,[nodes[0],nodes[0],nodes[2],nodes[3],nodes[4],nodes[5]],focus)||scene.ready)throw Error('duplicate motion id accepted');
  const prevPlan={world:s,ready:true,baseTime:1,sceneMarkup:'same',parts:[{node:{}}],focusNode:{},focusMarkup:''};
  const nextPlan={world:s,baseTime:1,parts:[{}]};
  if(!reuseSkyScene(nextPlan,prevPlan,'same')||nextPlan.parts!==prevPlan.parts||!nextPlan.ready)throw Error('unchanged scene not retained');
  if(reuseSkyScene({world:s,baseTime:1,parts:[{}]},prevPlan,'different')||reuseSkyScene({world:{},baseTime:1,parts:[{}]},prevPlan,'same')||reuseSkyScene({world:s,baseTime:1,parts:[{}]},{...prevPlan,transient:true},'same'))throw Error('changed scene incorrectly reused');
  const savedQuality=graphicsQuality;
  try{
   for(const quality of ['high','simple']){
    graphicsQuality=quality;skyOrbitTime=.25;renderSky();const plan=skyMotionPlan,raw=JSON.stringify(s);
    if(!plan.movers.length||!plan.parts.length)throw Error('missing scene motion plan');
    for(const time of [1.75,7.5,24.125]){
     const animated=skyMotionPositions(plan,time);skyOrbitTime=time;renderSky();
     if(animated.size!==skyLastPositions.size)throw Error('body count changed');
     for(const [id,actual] of animated){const full=skyLastPositions.get(id);for(const k of ['x','y','cx','cy','r'])if(actual[k]!==full?.[k]&&Math.abs(actual[k]-full?.[k])>1e-9)throw Error('orbit differs '+quality+' '+id+' '+k)}
    }
    if(JSON.stringify(s)!==raw)throw Error('motion changed simulation');
   }
  }finally{graphicsQuality=savedQuality}
  const label=skyMotionLabelPoint(900,-5,30);if(label.x!==530||label.y!==10)throw Error('label bounds');
  results.push({i:'retained-sky-motion',title:'관측도 재사용 프레임과 전체 렌더의 궤도 동일성',ok:true})
 }catch(err){results.push({i:'retained-sky-motion',error:String(err.message)})}finally{debugSession={state:null};debugBuilding=false;running=false;job=null;skyMotionPlan=null}
 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();s.theme='색상';
  const colors=colorKeywordRows();
  for(const [ko,en] of colors){
   const roots=groundedNamingRoots(ko,'색상');
   if(roots.some(x=>x.reading.includes('산호')))throw Error('translated root leaked '+ko);
   if(/\\bcoral\\b/i.test(en)&&!roots.some(x=>x.stem.toLowerCase()==='coral'&&x.reading==='코랄'))throw Error('missing Coral pronunciation '+ko)
  }
  for(const concept of ['산호 핑크','딥 산호 핑크','코럴 핑크','코랄 핑크','Coral Pink','산호']){
   const roots=groundedNamingRoots(concept,'색상');
   if(!roots.some(x=>x.stem.toLowerCase()==='coral'&&x.reading==='코랄'))throw Error('missing root '+concept);
   for(let i=0;i<12;i++){
    const body={id:'P-CORAL-'+i,name:'P-CORAL-'+i,concept,theme:'색상',color:'#f88379'},name=westernPlanetName(body,new Set(),concept);
    if(!name||name.includes('산호'))throw Error('bad generated name '+concept+' '+name)
   }
  }
  const row={name:'산호 핑크',language:'English',word:'Coral Pink',stem:'Coral',reading:'산호',basis:'산호 핑크의 색상명'};
  if(normalizeNamingRoots([row],[row.name])[0]?.reading!=='코랄')throw Error('AI translation not corrected');
  if(normalizeNamingRoots([{...row,word:'Pink',stem:'Pink'}],[row.name]).length)throw Error('unrelated translated root accepted');
  const p=s.planets[0];s.warriors=[];p.name='산호리아';p.concept='산호 핑크';p.color='#f88379';p.namedAt=s.age;
  s.bodyNameOrigins[p.name]={concept:p.concept,en:'Coralria',motifRoot:{language:'English',word:'Coral Pink',stem:'Coral',reading:'산호',basis:'산호 핑크의 색상명'}};
  s.sandbox=false;s.debugEllisFixture=false;s.solarEasterEgg=false;migrateGroundedBodyNames();
  if(p.name.includes('산호')||!s.bodyNameOrigins[p.name]?.motifRoot)throw Error('legacy translated name not corrected '+p.name);
  for(const [concept,stem,reading] of [['쑥','Mugwort','머그워트'],['아욱','Malva','말바'],['우엉','Arctium','아르크티움'],['석류','Pomegranate','포머그래닛'],['대나무','Bamboo','뱀부']]){
   const root=groundedNamingRoots(concept,'허브').find(x=>x.stem===stem);
   if(!root||root.reading!==reading)throw Error('foreign reading '+concept);
  }
  for(const [ko,en] of colorKeywordRows())for(const root of groundedNamingRoots(ko,'색상'))if(root.basis.endsWith('의 색상명')&&root.reading!==foreignPaletteReading(root.stem))throw Error('native color reading '+ko);
  const badHerb={name:'아욱',language:'Latin',word:'Arctium',stem:'Arctium',reading:'아크티움',basis:'아욱의 학명'};
  if(normalizeNamingRoots([badHerb],['아욱']).length)throw Error('incorrect herb genus accepted');
  s.theme='허브';s.aiNamingRoots=[badHerb];p.concept='쑥';p.name='쑥아르';p.color='#85c445';s.bodyNameOrigins[p.name]={concept:'쑥',en:'Mugwortar',motifRoot:{language:'English',word:'Mugwort',stem:'Mugwort',reading:'쑥',basis:'쑥의 색상명'}};
  migrateGroundedBodyNames();
  if(p.name.includes('쑥')||!['Mugwort','Artemisia'].includes(s.bodyNameOrigins[p.name]?.motifRoot?.stem))throw Error('legacy mugwort name not corrected '+p.name);
  p.concept='아욱';p.name='아크우스';s.bodyNameOrigins[p.name]={concept:'아욱',en:'Arcus',motifRoot:{language:'Latin',word:'Arctium',stem:'Arc',reading:'아크',basis:'아욱의 학명 Arctium lappa'}};
  migrateGroundedBodyNames();
  if(p.name==='아크우스'||!['Mallow','Malva'].includes(s.bodyNameOrigins[p.name]?.motifRoot?.stem))throw Error('legacy mallow etymology not corrected');
  results.push({i:'color-root-pronunciation',title:'색상표 독음·AI 산호 번역 차단·기존 미각성 천체명 보정',ok:true})
 }catch(err){results.push({i:'color-root-pronunciation',error:String(err.message)})}finally{debugSession={state:null};debugBuilding=false;running=false;job=null}
 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();s.solarEasterEgg=false;
  const [a,b]=s.planets,[wa,wb]=s.warriors;
  a.name=b.name;wa.body=wb.body=b.name;a.kind=b.kind='생명 후보';a.lifeOutcome=b.lifeOutcome='civilization';
  const bodies=[a,b],nations=bodies.map(body=>({id:body.id,body}));
  if(royalDomain(wb,bodies)!==b||localWarriorHome(wb,nations)?.body!==b)throw Error('same-name wrong royal or local domain');
  if(royalDomain({...wb,bodyId:'missing'},bodies)!==null||localWarriorHome({...wb,bodyId:'missing'},nations)!==null)throw Error('missing ID fell back to name');
  const star=s.stars[0];star.name=b.name;
  if(crystalGuardianPriority(wb)!==2)throw Error('planet guardian got star priority');
  if(crystalGuardianPriority({...wb,bodyId:star.id})!==3)throw Error('star guardian priority lost');
  star.name='고유 항성';const legacy={...wb,bodyId:undefined,body:star.name};
  if(crystalGuardianPriority(legacy)!==3)throw Error('legacy name-only lookup failed');
  const status=w=>JSON.stringify([w.alive,w.seedIntact,w.seedStolenBy,w.supplyLost,w.detached,w.exiled,w.guardianBodyDestroyed,w.bodyId,w.hp]);
  const before=status(wb);affectGuardians(a,'eject');
  if(!wa.detached||!wa.exiled||status(wb)!==before)throw Error('ejection touched different guardian '+JSON.stringify({wa:wa.detached,before,after:status(wb)}));
  delete wa.detached;delete wa.exiled;
  affectGuardians(a,'impact');
  if(wa.alive||!wa.guardianBodyDestroyed||!wb.alive||wb.guardianBodyDestroyed||wb.seedIntact===false)throw Error('destruction touched different guardian');
  if(sharedSeedBody(wb)!==b)throw Error('surviving guardian lost identity');
  results.push({i:'guardian-identity-contract',title:'동명이천체·왕국·지역 소속·크리스탈 우선순위·이탈과 파괴 분리',ok:true})
 }catch(err){results.push({i:'guardian-identity-contract',error:String(err.message)})}finally{debugSession={state:null};debugBuilding=false;running=false;job=null}

 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();s.solarEasterEgg=false;
  const star=s.stars[0],planet=s.planets[0],base=s.warriors[0],name='동명이천체';
  star.name=planet.name=name;star.concept='시간';planet.concept='장미';
  const locals=[{...base,id:'guardian-audit-a',name:'세일러 검사',body:name,bodyId:planet.id,artificial:false,foreign:false,nonSailor:false,concept:'',alive:true}];
  const warrior=locals[0];s.warriors=locals;
  if(stellarGuarded(star)||!stellarGuarded(planet))throw Error('major-body identity mismatch');
  for(const type of ['largeMoon','smallMoon','dwarf','asteroid','comet']){
   const body={id:'audit-'+type,name,smallType:type};
   if(hasSmallGuardian(body))throw Error('unrelated guardian blocks '+type);
   warrior.bodyId=body.id;if(!hasSmallGuardian(body))throw Error('same ID not recognized '+type);
   warrior.bodyId=planet.id;
  }
  const registered=crystalIdentity(warrior);if(registered.concept!=='장미')throw Error('crystal ignored valid guardian ID');
  warrior.bodyId='missing-audit-body';const missing=crystalIdentity(warrior);if(missing.concept==='시간'||missing.concept==='장미')throw Error('crystal used unrelated same-name body');
  if(stellarGuarded(star)||hasSmallGuardian(planet))throw Error('missing ID used name fallback');
  delete warrior.bodyId;if(!stellarGuarded(star)||!hasSmallGuardian(planet)||crystalIdentity(warrior).concept!=='시간')throw Error('legacy name-only guardian not recognized');
  warrior.bodyId=star.id;warrior.alive=false;if(!stellarGuarded(star))throw Error('historical guardian reservation lost');
  for(const flag of ['artificial','foreign','nonSailor']){warrior[flag]=true;if(stellarGuarded(star)||hasSmallGuardian(star))throw Error('nonregular guardian reserved body '+flag);warrior[flag]=false}
  results.push({i:'guardian-birth-crystal-identity',title:'항성·소천체 각성 중복 방지 및 크리스탈 유래 ID 우선',ok:true})
 }catch(err){results.push({i:'guardian-birth-crystal-identity',error:String(err.message)})}finally{debugSession={state:null};debugBuilding=false;running=false;job=null}

 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();s.solarEasterEgg=false;
  const w=s.warriors[0],b=sharedSeedBody(w);w.alive=false;w.hp=0;setSharedWarriorSeed(w,false);delete w.extinguishedSeed;delete w.seedExtinguishedAt;w.diedAt=s.age;
  if(!planExtinguishedSeed(w)||w.extinguishedSeed.at!==s.age+100000)throw Error('standard restoration schedule changed');
  const reserved=JSON.stringify(w.extinguishedSeed);
  if(planExtinguishedSeed(w)||JSON.stringify(w.extinguishedSeed)!==reserved)throw Error('waiting schedule rerolled');
  s.age=w.extinguishedSeed.at;
  const n={kind:'lost',key:'audit-seed',age:s.age};
  if(seedCreationAction(n,w)!=='restore')throw Error('eligible lost seed cannot restore');
  const checkBlocked=label=>{const before=JSON.stringify(w),world=JSON.stringify(s);if(extinguishedSeedAge(w)!==Infinity||extinguishedSeedTick(w,true)||seedCreationAction(n,w)!==null||JSON.stringify(w)!==before||JSON.stringify(s)!==world)throw Error('blocked seed changed '+label)};
  for(const flag of ['detached','exiled','foreign','artificial','nonSailor','alive','guardianBodyDestroyed']){w[flag]=true;checkBlocked(flag);w[flag]=false}
  w.seedStolenBy='audit';checkBlocked('stolen');delete w.seedStolenBy;
  for(const flag of ['dead','starLost']){s[flag]=true;checkBlocked(flag);s[flag]=false}
  w.extinguishedSeed.at=null;
  if(extinguishedSeedAge(w)!==s.age||JSON.stringify(w.extinguishedSeed)!==reserved)throw Error('invalid deadline not recovered from original loss');
  w.extinguishedSeed={status:'waiting',at:null,lostAt:null};delete w.seedExtinguishedAt;
  if(extinguishedSeedAge(w)!==s.age+100000||!Number.isFinite(nextSailorLifeAge()))throw Error('legacy missing dates not repaired');
  s.age=w.extinguishedSeed.at;
  if(!extinguishedSeedTick(w,false)||w.extinguishedSeed.status!=='failed'||extinguishedSeedAge(w)!==Infinity||planExtinguishedSeed(w))throw Error('failed one-time roll repeated');
  delete w.extinguishedSeed;delete w.seedExtinguishedAt;planExtinguishedSeed(w);s.age=w.extinguishedSeed.at;
  if(!extinguishedSeedTick(w,true)||!w.seedIntact||w.extinguishedSeed.status!=='restored'||!w.coldronFreshBirthPending||!Number.isFinite(w.naturalRebirthAt)||w.alive||extinguishedSeedAge(w)!==Infinity)throw Error('valid seed restoration or rebirth schedule changed');
  results.push({i:'seed-restoration-eligibility-contract',title:'콜드론 재생 예약·소멸 시각 복구·이탈/탈취/종료 차단·창생 복구 자격',ok:true})
 }catch(err){results.push({i:'seed-restoration-eligibility-contract',error:String(err.message)})}finally{debugSession={state:null};debugBuilding=false;running=false;job=null}

 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();s.solarEasterEgg=false;
  const w=s.warriors[0],other=s.warriors[1];w.alive=true;w.hp=100;w.seedIntact=true;delete w.awakenAt;delete w.supplyLost;delete w.coldronFreshBirthPending;
  s.crystals=1;s.crystalIdentities={'generic-0':{...crystalIdentity(w),bloomedAt:s.age,bloomMethod:'miracle',resonancePending:{warriorId:w.id,score:0}}};
  const c=s.crystalIdentities['generic-0'],p=c.resonancePending;const energy=s.crystalEnergy;
  if(crystalAssignments()[0].holderId||nextCrystalInheritanceAge()!==s.age+500)throw Error('pending crystal active or deadline wrong');
  p.score=null;if(nextCrystalInheritanceAge()!==s.age+500||p.score!==0||finishColdronCrystalInheritance()||s.crystalEnergy!==energy)throw Error('invalid score restored incorrectly');
  p.score=NaN;if(finishColdronCrystalInheritance()||p.score!==0)throw Error('NaN score activated');
  p.warriorId=other.id;p.score=100;
  if(nextCrystalInheritanceAge()!==Infinity||finishColdronCrystalInheritance()||trainColdronCrystalResonance(other)||s.crystalEnergy!==energy)throw Error('wrong owner obtained resonance');
  p.warriorId=w.id;p.score=90;
  for(const flag of ['supplyLost','coldronFreshBirthPending','guardianBodyDestroyed','detached','exiled','saturnInfant']){
   w[flag]=true;accumulateColdronCrystalResonance(s.age+50);
   if(nextCrystalInheritanceAge()!==Infinity||trainColdronCrystalResonance(w)||p.score!==90||crystalLivingOwner(w)||royalEligible(w))throw Error('ineligible owner '+flag);
   delete w[flag]
  }
  accumulateColdronCrystalResonance(s.age+25);if(p.score!==95||trainColdronCrystalResonance(w)!==5||c.resonancePending||c.resonance!==100||s.crystalEnergy!==energy+500||crystalAssignments()[0].holderId!==w.id||finishColdronCrystalInheritance())throw Error('normal completion failed or duplicate reward');
  w.supplyLost=true;if(crystalAssignments()[0].holderId)throw Error('inactive crystal holder');delete w.supplyLost;
  debugFixture(false);debugClearQueues();debugQueenSuccession();
  results.push({i:'crystal-ownership-resonance-contract',title:'크리스탈 실제 소지·공명 소유자·손상 점수·1회 보상·왕위 계승',ok:true})
 }catch(err){results.push({i:'crystal-ownership-resonance-contract',error:String(err.message)})}finally{debugSession={state:null};debugBuilding=false;running=false;job=null}

 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();s.solarEasterEgg=false;
  const parent=s.warriors[0];s.crystals=0;s.crystalIdentities={};s.crystalHolders=[];
  if(nextDynastyMarriageAge()!==Infinity||processDynastyMarriages())throw Error('marriage without crystal');
  debugEnsureCrystal(parent);const orig=warriorPersonalCrystal(parent),at=nextDynastyMarriageAge();
  if(!Number.isFinite(at)||at<s.age+20||processDynastyMarriages())throw Error('marriage schedule');
  s.age=at;parent.supplyLost=true;if(processDynastyMarriages())throw Error('inactive crystal marriage');delete parent.supplyLost;
  if(!processDynastyMarriages()||processDynastyMarriages()||dynastyFamilies().length!==1)throw Error('duplicate or missing marriage');
  const f=dynastyFamilies()[0],domain=royalDomain(parent),star=s.stars.find(a=>namedGuardian(a)&&!celestialGuardians(a).length&&royalDomain({bodyId:a.id,body:a.name})?.id===domain.id);
  if(!star)throw Error('fixture guardian body missing');s.age+=1;
  const child=makeWarrior(star);if(!child||f.childId!==child.id||child.bodyId===parent.bodyId||!awakeningPending(child))throw Error('child not independent guardian');
  if(registerDynastyChild(child,star))throw Error('duplicate child');
  const saved=JSON.parse(JSON.stringify(s));if(!valid(saved)||saved.dynastyFamilies[0].childId!==child.id)throw Error('family save invalid');
  parent.alive=false;parent.hp=0;updateRoyalCivilizations();
  if(warriorPersonalCrystal(child))throw Error('unawakened heir inherited');
  s.age=child.awakenAt;child.awakenedAt=s.age;delete child.awakenAt;updateRoyalCivilizations();
  const inherited=warriorPersonalCrystal(child);if(!inherited||inherited.id!==orig.id||inherited.originHolderId!==parent.id||inherited.currentOwnerId!==child.id)throw Error('blood succession failed');
  for(const i of [219,220]){debugStartEvent(DEBUG_EVENTS[i]);if(!s.pending?.title)throw Error('missing dynasty debug '+i)}
  results.push({i:'dynasty-marriage-succession',title:'크리스탈 소지 제한·혼인·독립 후계자 탄생·각성 후 혈연 계승·디버그',ok:true})
 }catch(err){results.push({i:'dynasty-marriage-succession',error:String(err.message)})}finally{debugSession={state:null};debugBuilding=false;running=false;job=null}

 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();s.solarEasterEgg=false;
  const queen=s.warriors[0],p=sharedSeedBody(queen),bodies=royalCivilizationBodies();
  delete s.royalDomains[p.id];debugEnsureCrystal(queen);const faith=guardianFaithRecord(queen,bodies);faith.score=1000;faith.highest=100;updateRoyalCivilizations();
  const d=s.royalDomains[p.id],k=d.kingdom,orig=warriorPersonalCrystal(queen);if(!k||queen.royalRank!=='퀸')throw Error('queen setup');
  s.age=nextDynastyMarriageAge();if(!processDynastyMarriages())throw Error('marriage setup');
  s.age+=1;const star=s.stars.find(a=>namedGuardian(a)&&!celestialGuardians(a).length&&royalDomain({bodyId:a.id,body:a.name})?.id===p.id),child=star&&makeWarrior(star);
  if(!child||!dynastyFamilies().some(f=>f.childId===child.id))throw Error('blood heir setup');
  const other=s.warriors[1];p.moon=true;p.moonBodyId='M-AUDIT-RIVAL';p.moonName='회귀 검사 위성';p.moonConcept='조화';p.moonSeedIntact=true;p.moonNamedAt=s.age-100;p.moonCivilization=null;
  other.bodyId=p.moonBodyId;other.body=p.moonName;other.royalBodyId=p.id;debugEnsureCrystal(other);const rival=warriorPersonalCrystal(other);
  const otherFaith=guardianFaithRecord(other,royalCivilizationBodies());otherFaith.score=1000;otherFaith.highest=100;
  queen.alive=false;queen.hp=0;queen.diedAt=s.age;debugClearQueues();updateRoyalCivilizations();
  if(k.status!=='섭정'||k.crystalId!==orig.id||k.heirId!==child.id||!k.heirWaiting||other.royalRank==='퀸'||warriorPersonalCrystal(child))throw Error('waiting blood line displaced');
  updateRoyalCivilizations();if(k.status!=='섭정'||k.crystalId!==orig.id)throw Error('repeat update bypassed regency');
  s.age=child.awakenAt;child.awakenedAt=s.age;delete child.awakenAt;updateRoyalCivilizations();
  if(k.status!=='존속'||k.rulerId!==child.id||k.crystalId!==orig.id||k.heirWaiting||warriorPersonalCrystal(child)?.id!==orig.id||warriorPersonalCrystal(other)?.id!==rival.id)throw Error('blood throne transfer failed');
  const founding=k.foundedAt,founder=k.founderId,name=k.name;
  p.lost=true;p.moonCivilization='왕국';
  if(royalCivilizationBodies().some(b=>b.id===p.id||b.parent===p)||kingdomCivilizationExists(p.id)||kingdomCivilizationExists(p.moonBodyId))throw Error('lost domain counted');
  updateRoyalCivilizations();
  if(k.status!=='멸망'||k.rulerId||k.rulerName||k.heirId||k.heirName||k.heirWaiting)throw Error('fallen kingdom retained live officials');
  const fallen=k.fallenAt;s.age+=1;updateRoyalCivilizations();if(k.fallenAt!==fallen)throw Error('fall date overwritten');
  delete p.lost;p.lifeOutcome='civilization';p.moonCivilization=null;
  child.royalRank='퀸';child.royalBodyId=p.id;updateRoyalCivilizations();
  const rebuilt=s.royalDomains[p.id].kingdom;
  if(rebuilt.status!=='존속'||rebuilt.name!==name||rebuilt.foundedAt!==founding||rebuilt.founderId!==founder||rebuilt.rebuiltAt!==s.age)throw Error('kingdom reconstruction history lost');
  debugFixture(false);debugClearQueues();debugQueenSuccession();
  results.push({i:'kingdom-regency-lifecycle',title:'혈연 후계 섭정 보호·왕위 계승·멸망 상태 정리·재건 역사 보존',ok:true})
 }catch(err){results.push({i:'kingdom-regency-lifecycle',error:String(err.message)})}finally{debugSession={state:null};debugBuilding=false;running=false;job=null}

 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();s.solarEasterEgg=false;
  const w=s.warriors[0],body=s.stars[0];s.stability=100;s.damage=0;s.corruption=0;
  const minimum=cultureMinimum(body);if(minimum[1]!==200)throw Error('symbolism gate');
  s.cultureAccumulation[body.id]={unconscious:1000,symbolism:0,worshipProgress:200,at:s.age};
  if(seedMaturity(body)!==100)throw Error('maturity gate failed');
  const f=guardianFaithRecord(w,royalCivilizationBodies());if(!f)throw Error('worship domain missing');
  f.score=0;f.highest=0;if(guardianSymbolismStacks(w)!==0||guardianFaithCombatMultiplier(w)!==1)throw Error('initial symbolism');
  f.score=500;if(guardianSymbolismStacks(w)!==5||guardianFaithCombatMultiplier(w)!==1||guardianFaithMarkup(w).split('symbolism-light lit').length!==6)throw Error('five lights or power');
  f.score=1000;if(guardianSymbolismStacks(w)!==10||guardianFaithCombatMultiplier(w)!==1||guardianFaithMarkup(w).split('symbolism-light lit').length!==11)throw Error('max or legacy compatibility');
  f.score=90;guardianFaithVictory([w]);if(guardianSymbolismStacks(w)!==1)throw Error('victory worship stack');
  {const home=sharedSeedBody(w);if(!home)throw Error('missing guardian seed body');
   const stage=f.civStage??s.stage,expected=cultureWorshipRate(home,cultureRates(home),stage);
   if(Math.abs(guardianNaturalWorshipRate(w,f,1,1)-expected)>1e-12)throw Error('awakening worship discontinuity');
   if(Math.abs(guardianNaturalWorshipRate(w,f,.5,.1)-expected*.05)>1e-12)throw Error('quality or factor lost');
   f.score=0;f.lastAt=s.age;s.age+=10;guardianFaithTick();
   if(Math.abs(f.score-Math.min(1000,expected*10))>1e-7)throw Error('guardian worship tick rate');
  }
  const score=f.score;w.alive=false;s.age+=100;guardianFaithTick();if(f.score!==score||guardianFaithCombatMultiplier(w)!==1)throw Error('historical score or inactive power');
  w.alive=true;w.seedStolenBy='test';guardianFaithVictory([w]);if(f.score!==score||guardianFaithCombatMultiplier(w)!==1)throw Error('stolen seed worship');
  if(culturalGuardianBonuses(w).combat!==0||culturalGuardianBonuses(w).resonance!==0)throw Error('double culture bonus');
  results.push({i:'symbolism-stack-contract',title:'집단무의식 및 상징도 각성·상징도 10스택·점등 및 효율',ok:true})
 }catch(err){results.push({i:'symbolism-stack-contract',error:String(err.message)})}finally{debugSession={state:null};debugBuilding=false;running=false;job=null}

 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();s.solarEasterEgg=false;
  const w=s.warriors[0],p=s.planets[0],a=s.stars[0];w.faith={score:500};s.stage=3;s.civ=0;delete s.intelligentLifeAppeared;
  for(const b of s.planets){b.lifeOutcome='life';delete b.intelligenceDevelopment;delete b.civilizationFoundedAt}
  if(intelligentCultureVisible()||guardianFaithMarkup(w)||culturalGuardianBonusMarkup(w))throw Error('premature culture display');
  if(!beginIntelligenceDevelopment(p)||s.civ||!intelligentCultureVisible()||!culturalScoreMarkup(a).includes('상징도')||!guardianFaithMarkup(w).includes('상징도 5/10'))throw Error('display did not unlock at intelligent life birth');
  const before=JSON.stringify(s.cultureAccumulation);culturalScoreText(a);guardianFaithMarkup(w);if(before!==JSON.stringify(s.cultureAccumulation))throw Error('display changed accumulated values');
  delete p.intelligenceDevelopment;p.lifeOutcome='extinct';if(!intelligentCultureVisible())throw Error('historical unlock lost');
  delete s.intelligentLifeAppeared;s.stage=4;s.civ=1;if(!intelligentCultureVisible())throw Error('legacy civilization hidden');
  results.push({i:'intelligent-culture-display',title:'지적 생명체 탄생 전 문화 지표 숨김 및 탄생 직후 표시',ok:true})
 }catch(err){results.push({i:'intelligent-culture-display',error:String(err.message)})}finally{debugSession={state:null};debugBuilding=false;running=false;job=null}

 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();s.solarEasterEgg=false;
  const a=s.stars[0],p=s.planets[0];s.warriors=[];s.stage=3;s.civ=0;delete s.intelligentLifeAppeared;
  for(const b of s.planets){b.lifeOutcome='life';delete b.intelligenceDevelopment;delete b.civilizationFoundedAt}
  s.cultureAccumulation[a.id]={unconscious:0,symbolism:123,at:s.age};
  accumulateCulture(s.age+100);if(Math.abs(s.cultureAccumulation[a.id].unconscious-100*maturityRate(0,a))>1e-8||!celestialSymbolismMarkup(a).includes('상징도 0/10'))throw Error('pre-intelligence culture');
  s.age+=100;beginIntelligenceDevelopment(p);
  const v=s.cultureAccumulation[a.id],rates=cultureRates(a),rate=rates.unconscious;
  if(cultureAccumulationFactor()!==.1||!Number.isFinite(rate)||rate<=0)throw Error('early rate unavailable');
  accumulateCulture(s.age+1000);s.age+=1000;
  if(Math.abs(v.unconscious-rate*1100)>1e-7||Math.abs(v.worshipProgress-rates.worshipAutoBase*100*celestialSymbolProfile(a)*symbolismCivilizationFactor())>1e-7||v.symbolism!==123)throw Error('slow accumulation or legacy value');
  if(!culturalScoreMarkup(a).includes('상징도 0/10')||!planetCultureMarkup(p).includes('symbolism-light'))throw Error('celestial indicators absent');
  const before=v.unconscious,previous=v.worshipProgress;accumulateCulture(s.age);if(v.unconscious!==before||v.worshipProgress!==previous)throw Error('double accumulation');
  s.civ=1;s.stage=4;p.lifeOutcome='civilization';
  const expectedProgress=maturityAdvance(before,v.worshipProgress,cultureWorshipRate(a,cultureRates(a)),1000,1000,a).progress;accumulateCulture(s.age+1000);s.age+=1000;
  if(Math.abs(v.unconscious-expectedProgress)>1e-7)throw Error('civilization rate');
  s.stage=5;s.civ=2;v.worshipProgress=350;const w=makeWarrior(a);
  if(!w||guardianSymbolismStacks(w)!==3||!culturalScoreMarkup(a).includes('상징도 3/10'))throw Error('birth transfer or shared display');
  const old=v.worshipProgress;accumulateCulture(s.age+1000);if(v.worshipProgress!==old)throw Error('duplicate celestial worship after birth');
  s.age+=1000;s.civ=0;p.lifeOutcome='extinct';delete p.intelligenceDevelopment;const prior=v.unconscious;accumulateCulture(s.age+1000);if(v.unconscious!==prior)throw Error('guarded seed maturity continued');
  results.push({i:'early-culture-and-celestial-symbolism',title:'문명 이전 10% 축적·천체 표시등·출생 시 상징도 이전·중복 방지',ok:true})
 }catch(err){results.push({i:'early-culture-and-celestial-symbolism',error:String(err.message)})}finally{debugSession={state:null};debugBuilding=false;running=false;job=null}

 try{
  for(let n=0;n<=10;n++){
   const html=symbolismLightsMarkup(n),visible=html.replace(/<[^>]*>/g,'');
   if(visible!=='상징도'||!html.includes('aria-label="상징도 '+n+'/10"')||(html.match(/class="symbolism-light(?: lit)?"/g)||[]).length!==10||(html.match(/class="symbolism-light lit"/g)||[]).length!==n)throw Error('symbolism display '+n)
  }
  results.push({i:'symbolism-lights-only',title:'상징도 0~10 표시등만 표시 및 접근성 유지',ok:true})
  if(visualFrameDelay(0,0,true)<83||visualFrameDelay(0,150,false)<150||visualFrameDelay(40,0,false)<240||visualFrameDelay(0,0,false)!==33)throw Error('adaptive visual pacing');
  const savedPerf=perfSession;try{perfSession={metrics:{},lastFrame:null,frames:0,frameMs:0,worstFrame:0,slow:0,stalls:0};if(perfTimed('diagnostic-test',()=>42)!==42||perfSession.metrics['diagnostic-test'].count!==1)throw Error('diagnostic wrapper');}finally{perfSession=savedPerf}
  const oldScroll=visualScrollUntil;try{visualScrollUntil=250;if(!progressRenderShouldDefer({pending:null,dead:false},100)||progressRenderShouldDefer({pending:null,dead:false},250)||progressRenderShouldDefer({pending:{},dead:false},100)||progressRenderShouldDefer({dead:true},100)||progressRenderShouldDefer({},100,true))throw Error('scroll render priority')}finally{visualScrollUntil=oldScroll}
  let writes=0;const fake={set innerHTML(x){writes++}};
  const tooltipA='<button aria-describedby="memory-help-5">긍지</button><span id="memory-help-5">설명</span>',tooltipB=tooltipA.replaceAll('memory-help-5','memory-help-6');
  if(!updateSectionMarkup(fake,tooltipA)||updateSectionMarkup(fake,tooltipB)||!updateSectionMarkup(fake,tooltipB.replace('설명','변경'))||writes!==2)throw Error('tooltip DOM retention');
  results.push({i:'scroll-render-priority',title:'스크롤 중 일반 렌더 지연·중요 알림 즉시·툴팁 ID만 바뀐 DOM 유지',ok:true})
 }catch(err){results.push({i:'symbolism-lights-only',error:String(err.message)})}

 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();s.solarEasterEgg=false;
  const b=royalCivilizationBodies()[0],w=s.warriors[0];if(!b||!w)throw Error('missing fixture');
  const b2={...b,id:'test-second-civilization',name:'제2 문명',lifeOutcome:'civilization'};s.planets.push(b2);
  s.royalDomains=s.royalDomains||{};s.royalDomains[b.id]={prosperity:90,rulerId:w.id,rank:'퀸'};s.royalDomains[b2.id]={prosperity:42};
  if(civilizationStageIcons(3,'test-body'))throw Error('pre-civilization icon');
  for(let stage=4;stage<=11;stage++){
   const html=civilizationStageIcons(stage,'test-body'),i=stage-4;
   if((html.match(/class="memory-help civ-stage-icon lit"/g)||[]).length!==1||!html.includes('role="group" aria-label="'+STAGES[stage][0]+'"')||(html.match(/role="tooltip"/g)||[]).length!==1)throw Error('civilization stage '+stage);
   if(!html.includes('aria-describedby="civ-help-test-body-'+i+'"')||!html.includes('id="civ-help-test-body-'+i+'"')||!html.includes(CIV_STAGE_ICON_HELP[i][1])||!html.includes('>'+CIV_STAGE_ICON_HELP[i][0]+'</button>'))throw Error('tooltip '+i);
   if(html!==civilizationStageIcons(stage,'test-body'))throw Error('unstable markup')
  }
  const first=planetCultureMarkup(b),second=planetCultureMarkup(b2);
  if(!first.includes('상징도')||!first.includes('symbolism-light')||!first.includes('문명 단계')||!first.includes('퀸')||first.includes('문명 번영도')||!first.includes('</small><div class="muted royal-domain">'))throw Error('first civilization layout');
  if(!second.includes('문명 단계')||second.includes('문명 번영도')||!second.includes('</small><div class="muted royal-domain">')||second.includes('id="civ-help-'+encodeURIComponent(b.id)+'-0"'))throw Error('second civilization layout');
  if(royalDomainMarkup(s.stars[0]))throw Error('icons on non-civilized body');
  const high=civilizationProsperityMultiplier();s.royalDomains[b.id].prosperity=0;if(!(civilizationProsperityMultiplier()<high))throw Error('prosperity effect lost');
  results.push({i:'civilization-stage-tooltip',title:'현재 문명 단계 단일 아이콘 및 툴팁, 복수 문명 표시',ok:true})
 }catch(err){results.push({i:'civilization-stage-tooltip',error:String(err.message)})}finally{debugSession={state:null};debugBuilding=false;running=false;job=null}

 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();s.solarEasterEgg=false;
  for(let n=0;n<=10;n++){if(symbolismStack(n*100)!==n||n>0&&symbolismStack(n*100-1)!==n-1)throw Error('stack boundary '+n)}
  if(symbolismStack(2000)!==10||symbolismStack(-1)!==0)throw Error('cap');
  const legacy={warriors:[{faith:{score:95,highest:95}},{faith:{score:23}}],cultureAccumulation:{a:{worshipProgress:19}},checkpoints:[{state:{warriors:[{faith:{score:50}}]}}]};
  migrateSymbolismScale(legacy);migrateSymbolismScale(legacy);
  if(legacy.warriors[0].faith.score!==1000||legacy.warriors[1].faith.score!==230||legacy.cultureAccumulation.a.worshipProgress!==190||legacy.checkpoints[0].state.warriors[0].faith.score!==500)throw Error('save migration');
  const a=s.stars[0],v=s.cultureAccumulation[a.id]={unconscious:999,symbolism:1000,worshipProgress:199,at:s.age};
  if(seedMaturity(a)>=100)throw Error('premature maturity');
  v.unconscious=1000;if(seedMaturity(a)!==100)throw Error('100% maturity');
  const w=s.warriors[0],p=s.planets[0];s.stage=4;s.civ=1;s.stability=100;s.damage=0;s.corruption=0;
  delete w.queenLife;delete w.royalRank;delete w.royalSince;delete s.royalDomains[p.id];debugEnsureCrystal(w);
  const f=guardianFaithRecord(w,royalCivilizationBodies());if(!f)throw Error('primitive royal domain');
  f.score=1000;f.highest=100;updateRoyalCivilizations();
  if(w.royalRank!=='퀸'||s.royalDomains[p.id]?.kingdom?.status!=='존속')throw Error('primitive kingdom');
  s.civ=0;updateRoyalCivilizations();if(s.royalDomains[p.id]?.kingdom?.status!=='멸망')throw Error('no civilization kingdom');
  results.push({i:'symbolism-1000-early-kingdom',title:'상징도 100점 단위·200점 각성·구세이브 환산·원시 문명 건국',ok:true})
 }catch(err){results.push({i:'symbolism-1000-early-kingdom',error:String(err.message)})}finally{debugSession={state:null};debugBuilding=false;running=false;job=null}

 const savedWorship={...SC_EDITOR_PREFS.values};
 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();s.solarEasterEgg=false;s.warriors=[];
  const body=s.stars.find(b=>b.formed&&!b.lost&&bodyObserved(b)),prefix='culture'+cultureType(body);
  delete SC_EDITOR_PREFS.values[prefix+'WorshipMin'];delete SC_EDITOR_PREFS.values[prefix+'WorshipBaseRate'];
  SC_EDITOR_PREFS.values[prefix+'SymbolismMin']=999;SC_EDITOR_PREFS.values[prefix+'SymbolismBaseRate']=999;
  if(cultureMinimum(body)[1]!==200)throw Error('legacy minimum leaked');
  const rate=cultureRates(body);if(Math.abs(cultureWorshipRate(body,rate)-rate.worshipAutoBase*celestialSymbolProfile(body)*symbolismCivilizationFactor())>1e-12)throw Error('default worship rate');
  SC_EDITOR_PREFS.values[prefix+'WorshipMin']=350;
  if(cultureMinimum(body)[1]!==350)throw Error('custom worship threshold');
  s.cultureAccumulation[body.id]={unconscious:999,symbolism:0,worshipProgress:349,at:s.age};
  if(majorCultureEligible(body))throw Error('below maturity');
  s.cultureAccumulation[body.id].unconscious=1000;
  if(!majorCultureEligible(body))throw Error('obsolete threshold blocked maturity');
  SC_EDITOR_PREFS.values[prefix+'WorshipBaseRate']=40;SC_EDITOR_PREFS.values[prefix+'WorshipBaseYears']=100;
  const direct=cultureRates(body);if(Math.abs(cultureWorshipRate(body,direct)-direct.worshipBase*.4*symbolismCivilizationFactor())>1e-12)throw Error('custom worship speed');
  SC_EDITOR_PREFS.values[prefix+'UnconsciousBaseRate']=900;
  if(Math.abs(cultureWorshipRate(body,cultureRates(body))-cultureWorshipRate(body,direct))>1e-12)throw Error('custom worship speed not independent');
  results.push({i:'editor-worship-sync',title:'상징도 편집기 기준·속도·이전 값 호환',ok:true})
 }catch(err){results.push({i:'editor-worship-sync',error:String(err.message)})}finally{SC_EDITOR_PREFS.values=savedWorship;debugSession={state:null};debugBuilding=false;running=false;job=null}

 const savedEarly={...SC_EDITOR_PREFS.values};
 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();s.solarEasterEgg=false;s.warriors=[];s.everWarrior=false;s.smallAwakenUnlocked=true;s.stage=3;s.civ=0;
  for(const p of s.planets){p.lifeOutcome='life';delete p.intelligenceDevelopment;delete p.civilizationFoundedAt;p.guarded=false}
  for(const b of s.stars)b.guarded=false;
  const body=s.stars[0],p=s.planets[0],prefix='culture'+cultureType(body);
  if(earlyCultureAwakeningEnabled())throw Error('no intelligence awakening');
  beginIntelligenceDevelopment(p);debugClearQueues();
  if(!earlyCultureAwakeningEnabled()||!namedGuardian(body))throw Error('early gate');
  SC_EDITOR_PREFS.values[prefix+'WorshipBaseRate']=100;SC_EDITOR_PREFS.values[prefix+'WorshipBaseYears']=100;
  SC_EDITOR_PREFS.values[prefix+'WorshipMin']=200;
  const rate=cultureRates(body),v=s.cultureAccumulation[body.id]={unconscious:950,symbolism:0,worshipProgress:150,at:s.age};
  const years=maturityYearsRemaining(body,v);
  if(!Number.isFinite(nextEarlyCultureReviewAge()))throw Error('custom rate schedule');
  if(majorCultureEligible(body))throw Error('before threshold');
  accumulateCulture(s.age+Math.ceil(years));s.age+=Math.ceil(years);
  if(!majorCultureEligible(body))throw Error('natural progress');
  if(!celestialSymbolismMarkup(body).includes('data-symbolism-tip'))throw Error('missing points tooltip');
  debugClearQueues();s.constellationBirthChecked=true;v.unconscious=1000;
  if(!earlyCulturalAwakening()||!s.warriors.some(w=>!w.artificial)||s.civ!==0)throw Error('no early birth');
  results.push({i:'intelligent-life-awakening',title:'문명 이전 실제 축적·사용자 속도 예약·자연 각성·상징도 툴팁',ok:true})
 }catch(err){results.push({i:'intelligent-life-awakening',error:String(err.message)})}finally{SC_EDITOR_PREFS.values=savedEarly;debugSession={state:null};debugBuilding=false;running=false;job=null}

 const savedEarlyWeights={...SC_LOCAL_PROB_VALUES};
 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();
  const star={id:'early-star'},planet={id:'early-planet'},moon={id:'early-moon'};
  SC_LOCAL_PROB_VALUES.L4993C848=0;SC_LOCAL_PROB_VALUES.L4993C851=100;SC_LOCAL_PROB_VALUES.L4993C855=0;
  if(earlyFirstBirthCandidate(star,planet,moon)!==planet||earlyFirstBirthCandidate(null,planet,moon)!==planet)throw Error('editor first birth weights');
  SC_LOCAL_PROB_VALUES.L4993C851=0;SC_LOCAL_PROB_VALUES.L4993C855=100;
  if(earlyFirstBirthCandidate(star,planet,moon)!==moon)throw Error('editor moon weight');
  results.push({i:'early-birth-editor-weights',title:'문명 이전 최초 탄생 대상 편집기 가중치 연동',ok:true})
 }catch(err){results.push({i:'early-birth-editor-weights',error:String(err.message)})}finally{for(const k of Object.keys(SC_LOCAL_PROB_VALUES))delete SC_LOCAL_PROB_VALUES[k];Object.assign(SC_LOCAL_PROB_VALUES,savedEarlyWeights);debugSession={state:null};debugBuilding=false;running=false;job=null}

 const savedTechDefaults={...SC_EDITOR_PREFS.values};
 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();s.solarEasterEgg=false;
  const expected=[.1,.25,.5,1,1.5,2,2.5,3],scopes=['Global','Star','LivingPlanet','Planet','HomeLargeMoon','HomeSmallMoon','LargeMoon','SmallMoon','Dwarf','Asteroid','Comet'];
  for(const scope of scopes)for(let i=0;i<expected.length;i++){
   const id='culture'+scope+'TechnologyStage'+(i+4);
   delete SC_EDITOR_PREFS.values[id];
   if(cultureTechnologyStageRate(scope,i+4)!==expected[i]||SC_EDITOR_SPEC.find(row=>row[0]===id)?.[2]!==expected[i])throw Error('tech default mismatch '+id);
  }
  SC_EDITOR_PREFS.values.cultureGlobalTechnologyStage11=2.75;
  if(cultureTechnologyStageRate('Global',11)!==2.75)throw Error('explicit tech override ignored');
  const legacy=scValidateEditorPrefs({format:'sc-editor-preferences-v1',values:{cultureTechnologyGlobal:2}});
  if(legacy.values.cultureGlobalTechnologyStage11!==16)throw Error('legacy tech preference changed');
  results.push({i:'technology-defaults-v0729',title:'문명 기술 88개 기본값·실제 배율·기존 사용자 설정 검증',ok:true})
 }catch(err){results.push({i:'technology-defaults-v0729',error:String(err.message)})}finally{SC_EDITOR_PREFS.values=savedTechDefaults;debugSession={state:null};debugBuilding=false;running=false;job=null}

 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();
  s.solarEasterEgg=false;s.warriors=[];s.everWarrior=false;s.smallAwakenUnlocked=false;s.stage=3;s.civ=0;s.theme='색상';s.aiConcepts=null;s.celestialDiscoveries={};s.awakeningRevelations={};delete s.namedAt;
  const star=s.stars[0],planet=s.planets[0];
  for(const b of [star,planet]){b.formed=true;b.lost=false;b.seedIntact=true;b.guarded=false;delete b.namedAt;delete b.seedStolenBy;b.concept='';b.name=b.id;s.cultureAccumulation[b.id]={unconscious:999,worshipProgress:0,at:s.age}}
  planet.lifeOutcome='life';
  const moon={id:'M-test-pre',smallType:'largeMoon',formed:true,seedIntact:true,parent:planet,moonSlot:{},color:UNOBSERVED_BODY_COLOR};
  const remote={...planet,id:'P-no-life',lifeOutcome:'noLife'};
  if(!preObservationAwakeningEligible(star)||!preObservationAwakeningEligible(planet)||!preObservationAwakeningEligible(moon)||!preObservationAwakeningEligible({...moon,smallType:'smallMoon'}))throw Error('allowed celestial types');
  for(const b of [{...moon,parent:remote},{...moon,smallType:'dwarf'},{...moon,smallType:'asteroid'},{...moon,smallType:'comet'},{...moon,seedIntact:false}])if(preObservationAwakeningEligible(b))throw Error('excluded celestial type or seed');
  if(cultureNaturalReady(star))throw Error('premature awakening');
  s.cultureAccumulation[star.id].unconscious=1000;
  if(nextNaturalCultureReviewAge()!==s.age||!cultureNaturalReady(star))throw Error('unobserved maturity scheduling');
  if(!cultureNaturalAttempt(star,new Set()))throw Error('unobserved awakening failed');
  const w=s.warriors.find(w=>w.bodyId===star.id);
  if(!w||!awakeningPending(w)||w.awakenAt<w.born+14||w.awakenAt>w.born+18||w.birthOrigin!=='preObservation'||!star.concept||star.name===star.id||s.celestialDiscoveries[star.id]||s.awakeningRevelations[star.id]!==s.age||cultureNaturalAttempt(star,new Set()))throw Error('revelation identity or duplicate');
  const queued=(s.birthQueue||[]).slice();if(queued.filter(id=>id===w.id).length!==1)throw Error('first birth notice not queued exactly once');
  const blocking={type:'planetEvent',title:'기존 알림',text:'',options:[['ok','확인']]};s.pending=blocking;
  if(showNextBirth()||showQueuedNotice()||s.pending!==blocking||!s.birthQueue.includes(w.id))throw Error('birth notice overwrote pending event');
  s.pending=null;
  if(!showQueuedNotice()||s.pending?.type!=='warriorBirth'||s.pending.extra?.warriorId!==w.id||s.pending.title!=='축하합니다! 세일러 전사 탄생'||guardianEventKind(s.pending,w)!=='birth'||!s.pending.text.includes('상태: 미각성')||s.birthQueue.includes(w.id))throw Error('first birth notification missing');
  s.pending=null;if(showNextBirth())throw Error('duplicate birth notice');
  const awakeningAt=w.awakenAt;s.age=awakeningAt-1;
  if(completeAdolescentAwakening(w)||active().includes(w)||showNextBirth())throw Error('premature awakening');
  s.age=awakeningAt;if(!completeAdolescentAwakening(w)||awakeningPending(w)||!showNextBirth()||s.pending.title!=='세일러 전사 최초 각성'||guardianEventKind(s.pending,w)!=='awakening'||w.awakenedAt-w.born<14||w.awakenedAt-w.born>18)throw Error('separate awakening notice missing');
  s.pending=null;if(showNextBirth())throw Error('duplicate awakening notice');
  s.solarEasterEgg=true;if(preObservationAwakeningEligible(planet))throw Error('solar exception');
  results.push({i:'pre-observation-natural-awakening',title:'미관측 항성·행성·생명권 위성 자연 각성·테마 명명·중복 및 제외 검증',ok:true});
 }catch(err){results.push({i:'pre-observation-natural-awakening',error:String(err.message)})}finally{debugSession={state:null};debugBuilding=false;running=false;job=null}
 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();
  s.solarEasterEgg=false;s.sandbox=false;
  if(WARRIOR_COLORS.length!==1000||new Set(WARRIOR_COLORS.map(r=>r[2])).size!==1000||new Set(WARRIOR_COLORS.map(r=>r[0])).size!==1000||new Set(WARRIOR_COLORS.map(r=>r[1].toLowerCase())).size!==1000)throw Error('palette count or duplicates');
  if(LEGACY_COLOR_NAMES.length!==834||new Set(WARRIOR_COLORS.map(r=>minorConceptKey(r[0]))).size!==1000||new Set(WARRIOR_COLORS.map(r=>minorConceptKey(r[1]))).size!==1000)throw Error('distinct color naming');
  for(const [ko,en,hex] of LEGACY_COLOR_NAMES){if(paletteColorRow(ko)?.[2]!==hex||paletteColorRow(en)?.[2]!==hex||colorConceptRow(ko)?.[2]!==hex||colorConceptRow(en)?.[2]!==hex)throw Error('legacy color alias '+ko)}
  for(const [ko,en,hex] of WARRIOR_COLORS){if(colorInfo(hex).ko!==ko||paletteColorRow(ko)?.[2]!==hex||paletteColorRow(en)?.[2]!==hex)throw Error('new palette color '+ko)}
  const slowRows=[...BASIC_KEYWORD_COLORS,...WARRIOR_COLORS].map(([ko,en,hex])=>[colorKeywordLabel(ko),en,hex]).filter((r,i,a)=>a.findIndex(x=>x[0]===r[0])===i);
  for(const v of [...WARRIOR_COLORS,...LEGACY_COLOR_NAMES].flatMap(r=>[r[0],r[1]]).concat(['허브','존재하지 않는 색상','red','검은빛'])){const k=minorConceptKey(colorKeywordLabel(v)),legacy=legacyPaletteColorRow(v),expected=slowRows.find(r=>minorConceptKey(r[0])===k||minorConceptKey(r[1])===k)||slowRows.find(r=>r[2]===legacy?.[2])||null;if(JSON.stringify(colorConceptRow(v))!==JSON.stringify(expected))throw Error('indexed lookup differs '+v)}
  for(const hex of ['#123456','#012345','#ffeedd','#abcdef','#123abc','#000001']){const expected=WARRIOR_COLORS.reduce((p,q)=>planetColorDistance(hex,q[2])<planetColorDistance(hex,p[2])?q:p);for(let i=0;i<2;i++)if(colorInfo(hex).ko!==expected[0])throw Error('nearest color differs '+hex)}

  if(WARRIOR_COLORS.slice(166).some(r=>/^(소프트|새틴|브릴리언트|미스트|리치|비비드|더스티|페일|딥) /.test(r[0])))throw Error('repetitive shade prefixes');
  const oldSeed=s.seed,oldRng=s.rng,colors=new Set();
  for(let i=0;i<2000;i++){s.seed='stellar-color-test-'+i;const c=chooseStellarThemeColor('S-001',new Set());colors.add(c);if(c!==chooseStellarThemeColor('S-001',new Set()))throw Error('non-deterministic color')}
  if(colors.size<800||s.rng!==oldRng)throw Error('color concentration or RNG consumption');
  s.seed=oldSeed;s.stars=[];
  for(let i=0;i<4;i++)s.stars.push(createStar(i,'M',STAR_LIFETIMES.M,true));
  if(new Set(s.stars.map(a=>a.color)).size!==4||s.stars.some(a=>a.type!=='M'||a.life!==STAR_LIFETIMES.M||!a.colorAssigned))throw Error('spectral type or uniqueness');
  const planets=[{id:'P-test-1'},{id:'P-test-2'}];assignUniquePlanetColors(planets,true);
  if(new Set([...s.stars,...planets].map(a=>a.color)).size!==6)throw Error('star planet duplicate');
  s.solarEasterEgg=true;if(createStar(0,'G',STAR_LIFETIMES.G,true).color!==STAR_COLORS.G)throw Error('solar fixed color');
  results.push({i:'stellar-theme-palette-1000',title:'1000색 팔레트·항성 색상 분산·분광형 유지·천체 중복 방지',ok:true});
 }catch(err){results.push({i:'stellar-theme-palette-1000',error:String(err.message)})}finally{debugSession={state:null};debugBuilding=false;running=false;job=null}
 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();s.solarEasterEgg=false;
  const home={formed:true,lifeOutcome:'life'},other={formed:true,lifeOutcome:'noLife'};
  const large={id:'M-test-large',smallType:'largeMoon',parent:home},small={id:'M-test-small',smallType:'smallMoon',parent:home};
  for(const b of [large,small])if(minorNoticeBodyClass(b)!=='homeMoon')throw Error('living moon classification');
  if(minorNoticeBodyClass({...large,parent:other})!=='largeMoon'||minorNoticeBodyClass({...small,parent:other})!=='smallMoon')throw Error('ordinary moon classification');
  const n=queueMinorEvent('위성 형성','test',large),m=queueMinorEvent('위성 형성','test',small);
  if(n.minorType!=='homeMoon'||m.minorType!=='homeMoon'||minorNoticeType(n,large)!=='homeMoon')throw Error('event snapshot');
  if(minorNoticeType({minorType:'largeMoon'},large)!=='homeMoon')throw Error('legacy classification');
  home.lifeOutcome='extinct';if(minorNoticeType(n,large)!=='homeMoon'||minorNoticeBodyClass(large)!=='largeMoon')throw Error('classification at event age');
  const saved={...minorNoticeSettings},oldDebug=debugSession;
  try{debugSession=null;minorNoticeSettings={...saved,homeMoon:false,largeMoon:true,smallMoon:true};s.namingNotices=[n,m,queueMinorEvent('위성 형성','ordinary',large)];reconcileMinorNotices();if(s.namingNotices.length!==1||s.namingNotices[0].minorType!=='largeMoon')throw Error('independent switches')}finally{minorNoticeSettings=saved;debugSession=oldDebug}
  results.push({i:'home-moon-notice-category',title:'생명권 대소형 위성 단일 카테고리·기존 알림 이관·독립 필터',ok:true});
 }catch(err){results.push({i:'home-moon-notice-category',error:String(err.message)})}finally{debugSession={state:null};debugBuilding=false;running=false;job=null}
 const savedNaturalCurve={...SC_EDITOR_PREFS.values};
 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();s.solarEasterEgg=false;s.warriors=[];s.everWarrior=false;s.smallAwakenUnlocked=false;s.stage=3;s.civ=0;
  for(const p of s.planets){p.lifeOutcome='life';delete p.intelligenceDevelopment;delete p.civilizationFoundedAt;p.guarded=false}
  for(const b of s.stars)b.guarded=false;
  const body=s.stars[0],planet=s.planets[0],prefix='culture'+cultureType(body);
  beginIntelligenceDevelopment(planet);debugClearQueues();s.constellationBirthChecked=true;
  SC_EDITOR_PREFS.values[prefix+'UnconsciousMin']=100;SC_EDITOR_PREFS.values[prefix+'WorshipMin']=200;
  const v=s.cultureAccumulation[body.id]={unconscious:999,symbolism:0,worshipProgress:0,at:s.age};
  if(cultureNaturalReady(body)||seedMaturity(body)!==99.9||!culturalScoreMarkup(body).includes('seed-maturity-track'))throw Error('maturity gauge before awakening');
  v.unconscious=1000;
  if(!cultureNaturalReady(body)||!Number.isFinite(nextNaturalCultureReviewAge()))throw Error('guaranteed review missing');
  if(symbolBirthPromotion(1000,0)!==1||symbolBirthPromotion(1000,.05)!==2||symbolBirthPromotion(1000,.99)!==5||symbolBirthPromotion(0,.99)!==0||symbolBirthGrade(7,1000,.99)!==8)throw Error('birth grade probability or cap');
  if(!cultureNaturalAttempt(body,new Set()))throw Error('guaranteed awakening blocked');
  const w=s.warriors.find(w=>w.bodyId===body.id);if(!w||!awakeningPending(w)||celestialMaturity(body)!==null||seedMaturity(body)!==0||culturalScoreMarkup(body).includes('seed-maturity-track')||!culturalScoreMarkup(body).includes('상징도'))throw Error('birth maturity reset or visibility');s.birthQueue=[];s.age=w.awakenAt;if(!completeAdolescentAwakening(w)||awakeningPending(w)||culturalScoreMarkup(body).includes('seed-maturity-track')||!culturalScoreMarkup(body).includes('상징도'))throw Error('gauge not hidden after awakening');
  w.alive=false;w.diedAt=s.age;w.naturalRebirthAt=s.age+100;w.rebirthTimingVersion=2;s.age+=50;
  if(celestialMaturity(body)!==50||!culturalScoreMarkup(body).includes('seed-maturity-track'))throw Error('death gauge');
  const reservedStart=w.diedAt;delete w.naturalRebirthAt;delete w.rebirthTimingVersion;w.faith={score:0};if(!planSailorRebirth(w,reservedStart))throw Error('rebirth schedule failed');const independentEnd=w.naturalRebirthAt,independentAge=warriorAwakeningAge(w);for(const score of [200,1000]){w.faith.score=score;delete w.naturalRebirthAt;delete w.rebirthTimingVersion;if(!planSailorRebirth(w,reservedStart)||w.naturalRebirthAt!==independentEnd||warriorAwakeningAge(w)!==independentAge)throw Error('symbolism affected rebirth or awakening')}w.rebirthTimingVersion=2;w.naturalRebirthAt=reservedStart+100;w.rebirthMaturityStart=reservedStart;if(!planSailorRebirth(w)||w.naturalRebirthAt!==independentEnd||w.rebirthTimingVersion!==3)throw Error('old rebirth timing migration');const g=w.birthGrade;w.g=Math.min(17,g+3);w.faith={score:1000};inheritRebirthMemory(w);if(w.g!==g||w.birthGrade!==g)throw Error('rebirth grade rerolled');
  results.push({i:'culture-cumulative-awakening',title:'숙성도 100% 확정 각성·한 줄 표시·사망 후 게이지·등급 고정',ok:true})
 }catch(err){results.push({i:'culture-cumulative-awakening',error:String(err.message)})}finally{SC_EDITOR_PREFS.values=savedNaturalCurve;debugSession={state:null};debugBuilding=false;running=false;job=null}
 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();s.solarEasterEgg=false;
  const expected=[.55,.75,.6,.5,.6,.5,.5,.6,.75];
  for(let i=3;i<=11;i++)if(symbolismCivilizationFactor(i)!==expected[i-3])throw Error('secularization stage '+i);
  const body=s.stars[0];s.stage=6;const rate={unconscious:10,worshipAutoBase:10,worshipBase:1};const before=cultureWorshipRate(body,rate);s.stage=7;
  if(Math.abs(cultureWorshipRate(body,rate)-before*1.2)>1e-10)throw Error('modern natural symbolism multiplier');
  const saved=SC_EDITOR_PREFS.values,oldCiv=s.civ,oldStage=s.stage;try{const custom=scValidateEditorPrefs({format:'sc-editor-preferences-v1',values:{cultureSecularStage3:130,cultureSecularStage5:150,cultureSecularStage4:201}});if(custom.values.cultureSecularStage3!==130||custom.values.cultureSecularStage5!==150||Object.hasOwn(custom.values,'cultureSecularStage4'))throw Error('secular rate editor range');SC_EDITOR_PREFS.values=custom.values;if(symbolismCivilizationFactor(5)!==1.5)throw Error('above 100% rate ignored');s.civ=0;s.stage=4;if(symbolismCivilizationFactor()!==1.3)throw Error('pre-civilization independent rate');s.civ=1;if(symbolismCivilizationFactor()!==.75)throw Error('primitive independent rate')}finally{SC_EDITOR_PREFS.values=saved;s.civ=oldCiv;s.stage=oldStage}
  s.solarEasterEgg=true;if(symbolismCivilizationFactor(11)!==1)throw Error('solar exception');
  results.push({i:'symbolism-secularization',title:'문명별 상징도 축적 배율 및 태양계 예외',ok:true})
 }catch(err){results.push({i:'symbolism-secularization',error:String(err.message)})}finally{debugSession={state:null};debugBuilding=false;running=false;job=null}
 try{
 const saved=SC_EDITOR_PREFS.values;
 try{
 const p=scValidateEditorPrefs({format:'sc-editor-preferences-v1',values:{culturePromotion10Grade1:0,culturePromotion10Grade2:0,culturePromotion10Grade3:0,culturePromotion10Grade4:0,culturePromotion10Grade5:100,cultureSecularStage7:25,cultureStarUnconsciousBaseRate:25,cultureStarWorshipMin:333}});
 SC_EDITOR_PREFS.values=p.values;if(symbolBirthPromotion(1000,0)!==5||symbolBirthPromotion(1000,.999)!==5||p.values.cultureStarWorshipMin!==333||p.values.cultureStarUnconsciousBaseRate!==25)throw Error('custom promotion or legacy preservation');
 const bad=scValidateEditorPrefs({format:'sc-editor-preferences-v1',values:{culturePromotion10Grade5:99,cultureSecularStage7:24}});if(Object.hasOwn(bad.values,'culturePromotion10Grade5')||bad.values.cultureSecularStage7!==24)throw Error('invalid row not isolated');
 debugSession={state:null};debugBuilding=true;debugFixture(false);s.solarEasterEgg=false;SC_EDITOR_PREFS.values=p.values;if(symbolismCivilizationFactor(7)!==.25||symbolismCivilizationFactor(6)!==.5)throw Error('custom secular rate ignored');s.solarEasterEgg=true;if(symbolismCivilizationFactor(7)!==1)throw Error('solar override');
 }finally{SC_EDITOR_PREFS.values=saved}
 results.push({i:'culture-editor-custom',title:'스택별 확률·문명별 상징도 설정 및 기존 값 보존',ok:true})
 }catch(err){results.push({i:'culture-editor-custom',error:String(err.message)})}finally{debugSession={state:null};debugBuilding=false;running=false;job=null}
 try{
 const original='천체와 연결된 특별한 생명이 태어났습니다. 이 아이는 세일러 전사로 각성할 잠재력을 지니고 있습니다.'+String.fromCharCode(10);
 const saved=scValidateEditorPrefs({format:'sc-editor-preferences-v1',popupRules:[{scope:'modal',match:'축하합니다! 세일러 전사 탄생',title:'',body:'',parts:[{target:'title',from:'세일러 전사',to:'수호자의'},{target:'body',from:'세일러 엘리스가 새로운 생명으로 태어났습니다',to:original}]}]});
 const rule=saved.popupRules[0];const corrected=original.replace('세일러 전사로','수호 전사로');if(rule.intro!==corrected||rule.parts.length!==1||rule.parts[0].target!=='title')throw Error('legacy introduction migration');
 for(const name of ['세일러 루나','세일러 아르테미스','세일러 머큐리'])if(scBirthIntroText(rule.intro,{name})!==corrected)throw Error('intro depends on preview name');
 const explicit=scValidateEditorPrefs({format:'sc-editor-preferences-v1',popupRules:[{...rule,intro:'{전사명}{조사} 태어났습니다'}]}).popupRules[0];
 if(!scBirthIntroText(explicit.intro,{name:'세일러 루나'}).includes('세일러 루나가'))throw Error('dynamic name substitution');
 results.push({i:'popup-birth-intro-migration',title:'구버전 탄생 첫 문장 실명 치환 및 사용자 문구 보존',ok:true})
 }catch(err){results.push({i:'popup-birth-intro-migration',error:String(err.message)})}
 try{
 const a=scPopupEventKey('modal','evolutionMilestone','신전 건립 — 세일러 엘리스'),b=scPopupEventKey('modal','evolutionMilestone','신전 건립 — 세일러 루나');if(a!==b||a===scPopupEventKey('modal','evolutionMilestone','종교 성립 — 세일러 루나'))throw Error('event identity');
 const sample=scPopupMakeTemplate('세일러 엘리스가 120세에 사망했습니다',['세일러 엘리스']);const rule={scope:'modal',match:'신전 건립 — 세일러 엘리스',eventKey:a,title:'',body:'',parts:[],templates:[{target:'body',from:sample.text,to:'{이름1} {수치2}세에 생을 마쳤습니다'}]};
 const cleaned=scValidateEditorPrefs({format:'sc-editor-preferences-v1',popupRules:[rule]}).popupRules[0];if(!cleaned||scPopupFindRule([cleaned],'modal','신전 건립 — 세일러 루나',b)!==cleaned)throw Error('rule identity saved');
 if(scPopupEditText('세일러 루나가 87세에 사망했습니다',cleaned,'body')!=='세일러 루나가 87세에 생을 마쳤습니다')throw Error('dynamic values');
 if(scPopupEditText('세일러 루나가 87세에 각성했습니다',cleaned,'body')!=='세일러 루나가 87세에 각성했습니다')throw Error('unrelated text altered');
 if(scPopupTemplates([{target:'body',from:'{이름1} 사망',to:'{수치9}'}]).length)throw Error('unknown placeholder accepted');
 results.push({i:'popup-semantic-template',title:'팝업 사건 식별 및 실제 이름·수치 치환',ok:true})
 }catch(err){results.push({i:'popup-semantic-template',error:String(err.message)})}
 try{
 const sample=scPopupMakeTemplate('세일러 엘리스 1세',['세일러 엘리스']);
 if(scPopupDisplayTemplate('세일러 엘리스 1세','세일러 엘리스 1세',sample)!=='{이름1} {수치2}세'||scPopupDisplayTemplate('세일러 엘리스 1세','세일러 엘리스 1세입니다',sample)!=='{이름1} {수치2}세입니다')throw Error('display placeholder collision');
 results.push({i:'popup-template-display',title:'숫자와 이름 변수 중복 치환 방지',ok:true})
 }catch(err){results.push({i:'popup-template-display',error:String(err.message)})}
 try{
  const saved=SC_EDITOR_PREFS.values;
  try{
   debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();s.solarEasterEgg=false;s.stage=6;SC_EDITOR_PREFS.values={};
   const counts=[0,0,0,0,0],N=10000;
   for(let i=0;i<N;i++){const rate=symbolProfileRate((i+.5)/N,.5),st=Math.min(10,Math.floor(rate*10)),group=st<=2?0:st<=4?1:st<=6?2:st<=8?3:4;counts[group]++}
   if(counts.join(',')!=='3500,3000,2000,1000,500')throw Error('profile probabilities '+counts);
   const body=s.stars[0],rate=celestialSymbolProfile(body);
   if(rate!==celestialSymbolProfile(body)||rate<.03||rate>=1.1)throw Error('stable profile');
   const actual=[0,0,0,0,0];for(let i=0;i<N;i++){const bb={id:'profile-test-'+i},x=celestialSymbolProfile(bb),st=Math.min(10,Math.floor(x*10)),g=st<=2?0:st<=4?1:st<=6?2:st<=8?3:4;actual[g]++}
   if(actual.some((x,i)=>Math.abs(x/N*100-SYMBOL_PROFILE_WEIGHTS[i])>2))throw Error('hash profile distribution '+actual);
   const custom=scValidateEditorPrefs({format:'sc-editor-preferences-v1',values:{cultureProfile0:0,cultureProfile1:0,cultureProfile2:0,cultureProfile3:0,cultureProfile4:100}});
   SC_EDITOR_PREFS.values=custom.values;if(celestialSymbolProfile(body)<.9)throw Error('profile preference ignored');
   const bad=scValidateEditorPrefs({format:'sc-editor-preferences-v1',values:{cultureProfile0:58,cultureSecularStage7:24}});
   if(Object.hasOwn(bad.values,'cultureProfile0')||bad.values.cultureSecularStage7!==24)throw Error('invalid profile settings not isolated');
   results.push({i:'symbolism-profile-distribution',title:'자동 축적 유형 35:30:20:10:5 및 유효성 검증',ok:true,counts:actual})
  }finally{SC_EDITOR_PREFS.values=saved;debugSession={state:null};debugBuilding=false;running=false;job=null}
 }catch(err){results.push({i:'symbolism-profile-distribution',error:String(err.message)})}
 try{
 const saved=SC_EDITOR_PREFS.values;
 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();s.solarEasterEgg=false;s.civ=1;s.stage=4;
  const body=s.stars[0],prefix='culture'+cultureType(body);
  SC_EDITOR_PREFS.values={cultureTechnologyMode:1};for(let i=4;i<=11;i++)SC_EDITOR_PREFS.values['cultureGlobalTechnologyStage'+i]=.1;
  const low=cultureRates(body),auto=cultureWorshipRate(body,low);
  if(!(auto>0)||Math.abs(auto-low.worshipAutoBase*celestialSymbolProfile(body)*.75)>1e-12)throw Error('auto base or primitive factor');
  SC_EDITOR_PREFS.values[prefix+'WorshipBaseRate']=40;SC_EDITOR_PREFS.values[prefix+'WorshipBaseYears']=100;
  const manual=cultureWorshipRate(body,low);
  SC_EDITOR_PREFS.values.cultureWorshipAutoRate=10;if(Math.abs(cultureWorshipRate(body,low)-manual)>1e-12)throw Error('manual rate affected by auto multiplier');delete SC_EDITOR_PREFS.values[prefix+'WorshipBaseRate'];if(Math.abs(cultureWorshipRate(body,low)-auto/10)>1e-12)throw Error('legacy auto rate override');delete SC_EDITOR_PREFS.values.cultureWorshipAutoRate;SC_EDITOR_PREFS.values[prefix+'WorshipBaseRate']=40;
  if(Math.abs(manual-low.worshipBase*.4*.75)>1e-12)throw Error('manual base incorrectly reduced');
  for(let i=4;i<=11;i++)SC_EDITOR_PREFS.values['cultureGlobalTechnologyStage'+i]=3;
  const high=cultureRates(body);
  if(Math.abs(high.unconscious/low.unconscious-1)>1e-9)throw Error('maturity depends on technology');
  if(Math.abs(cultureWorshipRate(body,high)-manual)>1e-12)throw Error('manual symbolism still technology-dependent');
  delete SC_EDITOR_PREFS.values[prefix+'WorshipBaseRate'];
  if(Math.abs(cultureWorshipRate(body,high)-auto)>1e-12)throw Error('automatic symbolism still technology-dependent');
  if(Math.abs(high.worshipAutoBase-low.worshipAutoBase)>1e-12||Math.abs(high.worshipBase-low.worshipBase)>1e-12)throw Error('base not independent');
  const expected=[.55,.75,.6,.5,.6,.5,.5,.6,.75];
  for(let i=3;i<=11;i++){s.civ=i===3?0:1;s.stage=i;if(Math.abs(cultureWorshipRate(body,high)-high.worshipAutoBase*celestialSymbolProfile(body)*expected[i-3])>1e-12)throw Error('symbolism stage '+i)}
  results.push({i:'symbolism-independent-technology',title:'숙성도 관측 기술 유지·상징도 자동 및 직접 축적 분리',ok:true})
  for(let n=0;n<=10;n++){if(maturityRate(n*100)!==maturityRate(0)||maturityAdvance(0,n*100,1,1000).progress!==maturityAdvance(0,0,0,1000).progress)throw Error('symbolism timing dependency '+n)}
  {const originalPlanets=s.planets,originalStage=s.stage,originalSolar=s.solarEasterEgg,originalValues=SC_EDITOR_PREFS.values;try{
   s.solarEasterEgg=false;s.stage=4;SC_EDITOR_PREFS.values={};
   const home={id:'P-home-test',kind:'생명 후보',formed:true,lifeOutcome:'life'},remote={id:'P-remote-test',kind:'암석',formed:true,lifeOutcome:'noLife'};s.planets=[home,remote];
   const local={smallType:'largeMoon',parent:home},far={smallType:'smallMoon',parent:remote},dwarf={smallType:'dwarf'};
   for(const b of [far,dwarf,{smallType:'largeMoon',parent:remote}]){for(let n=0;n<=10;n++)if(Math.abs(maturityRate(n*100,b)-maturityRate(n*100)/2)>1e-12)throw Error('remote minor rate');if(maturityAdvance(0,0,0,Infinity,1000,b).years!==160000)throw Error('remote minor ETA')}
   for(const [b,m] of [[local,1.1],[{smallType:'smallMoon',parent:home},1.1],[{type:'G'},1.2],[home,1],[remote,.9],[{smallType:'asteroid'},.5],[{smallType:'comet'},.5]])for(let n=0;n<=10;n++)if(Math.abs(maturityRate(n*100,b)/maturityRate(0)-m)>1e-12)throw Error('category rate '+m);
   if(Math.abs(maturityAdvance(0,99,1,2,1000,far).progress-maturityAdvance(0,99,1,2,1000).progress/2)>1e-12)throw Error('remote stack crossing');
   home.lifeOutcome='extinct';if(maturityMinorRateFactor(local)!==.5)throw Error('extinct home rate');home.lifeOutcome='civilization';if(maturityMinorRateFactor(local)!==1.1)throw Error('inhabited home rate');
   s.stage=3;if(maturityAdvance(0,0,0,Infinity,1000,dwarf).years!==20000000000)throw Error('remote prehistory ETA');
   SC_EDITOR_PREFS.values.cultureFirstBirthStarRate=150;if(maturityMinorRateFactor({type:'G'})!==1.5)throw Error('editor rate');delete SC_EDITOR_PREFS.values.cultureFirstBirthStarRate;SC_EDITOR_PREFS.values.cultureFirstBirthVariance=20;const sample={id:'P-var-test',formed:true,lifeOutcome:'life'},rate=maturityRate(0,sample);if(rate!==maturityRate(1000,sample)||rate<maturityRate(0)/1.2||rate>maturityRate(0)/.8)throw Error('variance');delete SC_EDITOR_PREFS.values.cultureFirstBirthVariance;s.solarEasterEgg=true;if(maturityMinorRateFactor(dwarf)!==1)throw Error('solar exception');
  }finally{s.planets=originalPlanets;s.stage=originalStage;s.solarEasterEgg=originalSolar;SC_EDITOR_PREFS.values=originalValues}}
  const cross=maturityAdvance(0,99,1,2);if(Math.abs(cross.progress-maturityRate(0)*2)>1e-12)throw Error('stack crossing');
  const remaining=maturityAdvance(990,99,1,Infinity,1000);if(remaining.progress!==1000||!(remaining.years>0))throw Error('maturity estimate');
  s.warriors=[];s.civ=0;s.stage=1;s.celestialDiscoveries={};
  const star=s.stars[0],planet=s.planets[0];
  for(const b of [star,planet]){b.formed=true;b.lost=false;b.seedIntact=true;delete b.namedAt;delete b.seedStolenBy;s.cultureAccumulation[b.id]={unconscious:0,namingProgress:0,worshipProgress:0,at:s.age}}
  const start=s.age;accumulateCulture(start+1000);s.age+=1000;
  const sv=s.cultureAccumulation[star.id],pv=s.cultureAccumulation[planet.id];
  if(Math.abs(sv.unconscious-1000*maturityRate(0,star))>1e-9||Math.abs(pv.unconscious-1000*maturityRate(0,planet))>1e-9||sv.worshipProgress||pv.worshipProgress)throw Error('unobserved category rates');
  const savedYears=SC_EDITOR_PREFS.values.cultureMaturityPrehistoryYears;
  delete SC_EDITOR_PREFS.values.cultureMaturityPrehistoryYears;
  try{
   sv.unconscious=0;pv.unconscious=0;delete sv.firstMaturityFloor;delete pv.firstMaturityFloor;delete s.firstMaturityArchive?.[star.id];delete s.firstMaturityArchive?.[planet.id];sv.at=pv.at=s.age;planet.formed=false;planet.seedIntact=false;
   s.planets=[planet];s.lostBodies=[];delete s.firstPlanetMaturityAt;
   if(maturityYearsRemaining(star,sv)!==Infinity)throw Error('stellar maturity scheduled before planet');
   accumulateCulture(s.age+1e7);s.age+=1e7;
   if(sv.unconscious!==0||pv.unconscious!==0)throw Error('stellar maturation before first planet');
   planet.formed=true;planet.seedIntact=true;planet.seedBorn=s.age;planet.formedAt=s.age;
   if(firstPlanetMaturityAge()!==s.age)throw Error('first planet maturity start');
   accumulateCulture(s.age+1e7);s.age+=1e7;
   const planetProgress=maturityMinorRateFactor(planet);if(Math.abs(sv.unconscious-1.2)>1e-8||Math.abs(pv.unconscious-planetProgress)>1e-8)throw Error('category post-formation slopes');
   planet.formed=false;planet.seedIntact=false;accumulateCulture(s.age+1e7);s.age+=1e7;
   if(Math.abs(sv.unconscious-2.4)>1e-8||Math.abs(pv.unconscious-planetProgress)>1e-8)throw Error('stellar maturation stopped after planet loss');
   planet.formed=true;planet.seedIntact=true;
   if(Math.abs(maturityAdvance(0,1000,0,1e7,1000).progress-1)>1e-8)throw Error('maximum stack acceleration');
  }finally{if(savedYears!==undefined)SC_EDITOR_PREFS.values.cultureMaturityPrehistoryYears=savedYears}
  const oldStage=s.stage,oldValues=SC_EDITOR_PREFS.values;try{SC_EDITOR_PREFS.values={};s.stage=3;const ancient=maturityAdvance(0,0,0,4e9,1000).progress;if(Math.abs(ancient-400)>1e-8)throw Error('prehistory prematurely full');s.stage=4;if(Math.abs(maturityAdvance(ancient,0,0,48000,1000).progress-1000)>1e-8)throw Error('post formation maturity');if(Math.abs(maturityAdvance(400,0,0,1000,1000).progress-412.5)>1e-8||Math.abs(maturityAdvance(400,1000,0,1000,1000).progress-412.5)>1e-8)throw Error('post civilization 1000-year maturity');s.stage=11;if(Math.abs(maturityRate(0)-.0125)>1e-12)throw Error('technology stage changed maturity')}finally{s.stage=oldStage;SC_EDITOR_PREFS.values=oldValues}
  results.push({i:'maturity-early-formation-balance',title:'첫 행성 형성 전 숙성 금지·유형별 기울기·소실 후 유지·상징도 독립',ok:true});
  planet.seedIntact=false;const old=pv.unconscious;accumulateCulture(s.age+1000);s.age+=1000;if(pv.unconscious!==old)throw Error('unpreserved seed accumulation');
    results.push({i:'formation-maturity-priority',title:'공통 숙성 속도·상징도 독립·천체 유형별 배율',ok:true});
 }finally{SC_EDITOR_PREFS.values=saved;debugSession={state:null};debugBuilding=false;running=false;job=null}
 }catch(err){results.push({i:'symbolism-independent-technology',error:String(err.message)})}
 try{
 debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();s.solarEasterEgg=false;
 const body=s.stars[0];s.warriors=[];s.cultureAccumulation[body.id]={unconscious:0,worshipProgress:0,at:s.age};
 const empty=culturalScoreMarkup(body);if(!empty.includes('seed-maturity-track')||empty.includes('seed-maturity-value')||!empty.includes('aria-valuenow="0.00"'))throw Error('empty gauge or numeric label');
 s.cultureAccumulation[body.id].unconscious=375;const progress=culturalScoreMarkup(body);if(!progress.includes('width="15.0000"')||progress.includes('seed-maturity-value')||!progress.includes('title="숙성도 37.5%"')||!progress.includes('viewBox="0 0 42 7"')||!progress.includes('class="seed-maturity-exact">37.5%'))throw Error('gauge progress or tooltip');
 for(const natural of [true,false]){const msg=returnedSeedNarrative('세일러 루나',natural);if(!msg.includes('수호성으로 돌아갔습니다')||msg.includes('콜드론'))throw Error('ordinary death narrative')}
 const events=DEBUG_EVENTS.filter(e=>['return','life-debug-battle-return','life-debug-crystal-battle-return','life-debug-accident','life-debug-illness','life-debug-child'].includes(e.fx));if(events.length!==6||events.some(e=>/콜드론/.test(e.title+' '+e.body)))throw Error('ordinary death debug titles');
 if(!DEBUG_EVENTS.some(e=>e.fx==='life-debug-coldron-success'&&e.title.includes('콜드론')))throw Error('extinguished seed regeneration label');
 results.push({i:'maturity-gauge-and-guardian-return',title:'숙성도 숫자 숨김·일반 사망 수호성 귀환·소멸 콜드론 재생 구분',ok:true})
 }catch(err){results.push({i:'maturity-gauge-and-guardian-return',error:String(err.message)})}finally{debugSession={state:null};debugBuilding=false;running=false;job=null}
 try{
  // Quantized display clocks must not halve a 30 fps animation due to minor jitter.
  const sample=(hz,delay)=>{let deadline=delay,frames=0;for(let i=1;i<=hz*10;i++){const now=i*1000/hz+Math.sin(i*1.7)*.8;if(skyFrameDue(now,deadline)){frames++;deadline=nextSkyFrameDeadline(now,deadline,delay)}}return frames};
  for(const hz of [30,60,90,120]){const count=sample(hz,33);if(count<290||count>305)throw Error('frame cadence '+hz+'Hz '+count)}
  for(const hz of [30,60,120]){const count=sample(hz,66);if(count<145||count>154)throw Error('adaptive cadence '+hz+'Hz '+count)}
  if(nextSkyFrameDeadline(500,100,33)!==533||nextSkyFrameDeadline(500,500,66,33)!==566)throw Error('late frame or delay change recovery');
  if(!skyFrameDue(31.9,33)||skyFrameDue(30,33))throw Error('frame tolerance');
  results.push({i:'sky-frame-pacing',title:'행성계 프레임 간격 안정화 및 지연 복구',ok:true})
 }catch(err){results.push({i:'sky-frame-pacing',error:String(err.message)})}
 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();
  const w=s.warriors[0];const energy=s.energy,power=w.power,stability=s.stability;
  const retired={type:'training',title:'old',text:'old',options:[['combat','old']]};
  if(discardTrainingDirection(retired)!==null)throw Error('old direction remains');
  const birth={type:'warriorBirth',title:'birth',text:'birth',options:[['ok','ok']],extra:{training:true,warriorId:w.id}};
  const wrapper={type:'eventResourceNotice',extra:{nextPending:retired}};
  if(discardTrainingDirection(wrapper)!==wrapper||wrapper.extra.nextPending!==null)throw Error('nested direction remains');
  if(discardTrainingDirection(birth)!==birth||Object.hasOwn(birth.extra,'training'))throw Error('birth migration failed');
  s.pending=null;s.birthQueue=[w.id];if(!showNextBirth()||s.pending.type!=='warriorBirth')throw Error('birth notice missing');
  if(Object.hasOwn(s.pending.extra,'training'))throw Error('birth retains direction flag');
  s.birthQueue=[];resolve('ok');
  if(s.pending?.type==='training'||w.power!==power||s.energy!==energy||s.stability!==stability)throw Error('old reward or direction remains');
  if(!DEBUG_EVENTS[78].disabled||!trainingUnlocked())throw Error('debug tombstone or manual training');
  results.push({i:'retired-training-direction',title:'자동 육성 방향 폐지·기존 선택 이관·개별 훈련 유지',ok:true});
 }catch(err){results.push({i:'retired-training-direction',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}
 try{
 debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();
 const w=s.warriors[0],f=guardianFaithRecord(w,royalCivilizationBodies());if(!f)throw Error('domain missing');f.score=500;f.highest=45;
 const power=w.power,gradeBefore=w.g,energy=s.energy,stability=s.stability;
 guardianDefenseResponse([w],false,'패배');if(f.score!==500||f.defenseLossStreak!==1)throw Error('first defeat');
 guardianDefenseResponse([w],false,'교착');if(f.defenseLossStreak!==1)throw Error('draw');
 guardianDefenseResponse([w,w],false,'대패');if(f.score!==470||f.defenseLossStreak!==0||s.evolutionNotices.length!==1)throw Error('second defeat');
 guardianDefenseResponse([w],false,'패배');guardianDefenseResponse([w],true,'승리');if(f.defenseLossStreak!==0)throw Error('win reset');
 w.reincarnations=1;const before=f.score;if(!guardianReturnResponse(w)||f.score!==before+20||guardianReturnResponse(w))throw Error('return once');
 f.score=995;w.reincarnations=2;if(!guardianReturnResponse(w)||f.score!==1000)throw Error('return cap');
 f.score=5;guardianDefenseResponse([w],false,'패배');guardianDefenseResponse([w],false,'패배');if(f.score!==0)throw Error('defeat floor');
 if(w.power!==power||w.g!==gradeBefore||s.energy!==energy||s.stability!==stability)throw Error('unrelated state changed');
 s.solarEasterEgg=true;const saved=f.score;guardianDefenseResponse([w],false,'패배');guardianDefenseResponse([w],false,'패배');w.reincarnations=3;if(guardianReturnResponse(w)||f.score!==saved)throw Error('solar exception');
 results.push({i:'guardian-civilization-response',title:'연속 방어 패배·환생 귀환·중복 방지·상징도 경계·등급 보존',ok:true});
 }catch(err){results.push({i:'guardian-civilization-response',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}
 try{
 debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();
 const rng=s.rng,w=s.warriors[0],before=[w.g,w.power,w.role,w.attack],id=ensurePersonality(w);
 if(!personalityValid(id)||ensurePersonality(w)!==id||s.rng!==rng)throw Error('assignment');
 if(PERSONALITY_TRAITS.length!==16||new Set(PERSONALITY_TRAITS.map(r=>r[0])).size!==16)throw Error('roster');
 for(const a of PERSONALITY_TRAITS)for(const b of PERSONALITY_TRAITS)if(personalityAffinity(a[0],b[0])!==personalityAffinity(b[0],a[0]))throw Error('symmetry');
 for(const [id] of PERSONALITY_TRAITS){const counts={friendly:0,strained:0,neutral:0};for(const [other] of PERSONALITY_TRAITS)counts[personalityAffinity(id,other)]++;if(counts.friendly!==4||counts.strained!==2||counts.neutral!==10||personalityAffinity(id,id)!=='neutral')throw Error('unbalanced affinity '+id);}
 for(const [v,theme,id] of [['카나메 마도카','마마마','mercy'],['Madoka Kaname','마마마','mercy'],['슈퍼맨','DC','justice'],['Clark Kent','DC','justice'],['사랑','감정','mercy'],['지혜','개념','intellect']])if(personalityMotif(v,theme)!==id)throw Error('motif '+v);
 const a={...w,id:'personality-a',personality:'mercy',alive:true},b={...w,id:'personality-b',personality:'devotion',alive:true};
 for(const x of [a,b]){delete x.awakenAt;delete x.saturnInfant;delete x.missionReturnAt;delete x.seedStolenBy;x.foreign=false;x.artificial=false;x.nonSailor=false;x.exiled=false;x.detached=false;x.supplyLost=false;x.seedIntact=true}
 a.personalitySub='gentle';b.personalitySub='duty';s.warriors.push(a,b);s.guardianBonds={};
 const close=(x,y)=>Math.abs(x-y)<1e-8;
 bondGrow([a,b],4);if(!close(bondValue(a,b),24.91))throw Error('friendly weighted '+bondValue(a,b));
 b.personality='resolve';s.guardianBonds={};bondGrow([a,b],4);if(!close(bondValue(a,b),23.72))throw Error('mixed weighted '+bondValue(a,b));
 b.personality='freedom';s.guardianBonds={};bondGrow([a,b],4);if(!close(bondValue(a,b),24.21))throw Error('neutral weighted '+bondValue(a,b));
 if(!close(personalityBondRate(a,b),personalityBondRate(b,a)))throw Error('weighted symmetry');
 bondGrow([a,b],1000);if(bondValue(a,b)!==100)throw Error('cap');
 if(JSON.stringify(before)!==JSON.stringify([w.g,w.power,w.role,w.attack]))throw Error('unrelated profile altered');
 s.solarEasterEgg=true;for(const row of SOLAR_GUARDIANS){const x={name:row[0],body:row[1],id:row[0]};if(ensurePersonality(x)!==SOLAR_PERSONALITIES[row[0]])throw Error('solar '+row[0])}
 if(personalityBondRate(a,b)!==1)throw Error('solar rule');
 results.push({i:'guardian-personality',title:'성격 16종·상성 256조합·원전·유대력·등급 보존',ok:true});
 }catch(err){results.push({i:'guardian-personality',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}
 try{
 debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();
 for(const [id,label] of PERSONALITY_TRAITS){
  const html=personalityHelpMarkup(id),text=personalityHelpText(label);
  if(!text.includes('호환:')||!text.includes('갈등:')||!html.includes('memory-help-trigger')||!html.includes('role="tooltip"')||!html.includes(label)||!html.includes(PERSONALITY_HELP[id]))throw Error('tooltip '+id);
  if(text.split(String.fromCharCode(10)).length!==3||html.includes('나머지 성격')||html.includes('personality-neutral')||!html.includes('personality-friendly')||!html.includes('personality-strained')||!html.includes('personality-summary'))throw Error('colored separate lines '+id);
  if(!personalityHelpMarkup(label).includes(PERSONALITY_HELP[id]))throw Error('label lookup '+label)
 }
 const w=s.warriors[0];w.personality='mercy';
 if(!birthNoticeMarkup(w).includes(PERSONALITY_HELP.mercy)||!warriorTraitsMarkup(w).includes(PERSONALITY_HELP.mercy))throw Error('warrior profile tooltip');
 if(!historyBirthMarkup(birthNoticeText(w,true)).includes(PERSONALITY_HELP.mercy))throw Error('history tooltip');
 if(!gradeNoticeLineMarkup('• 전사 · 성격: 자애 · 공격 속성: 光').includes(PERSONALITY_HELP.mercy))throw Error('external tooltip');
 if(personalityHelpMarkup('<script>')!=='&lt;script&gt;')throw Error('escape');
 results.push({i:'personality-help',title:'성격 16종 툴팁 및 각성·전사·외부·연대기 표시',ok:true})
 }catch(err){results.push({i:'personality-help',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}
 try{
 debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();const w=s.warriors[0],beforeGrade=w.g,beforePower=w.power;
 w.concept='카나메 마도카';delete w.personality;delete w.personalitySub;ensurePersonality(w);if(w.personality!=='mercy'||w.personalitySub!=='devotion')throw Error('motif pair');
 const rng=s.rng;
 for(const kind of ['full','partial','forgotten']){const x={...w,personality:'mercy',personalitySub:'devotion',personalityMemory:null};inheritRebirthPersonality(x,kind,2,100);const snapshot=JSON.stringify(x);if(!personalityValid(x.personality)||!personalityValid(x.personalitySub)||x.personality===x.personalitySub)throw Error('duplicate '+kind);if(kind!=='forgotten'&&x.personality!=='mercy'||kind==='full'&&x.personalitySub!=='devotion')throw Error('retention '+kind);inheritRebirthPersonality(x,kind,2,100);if(JSON.stringify(x)!==snapshot)throw Error('reroll '+kind);ensurePersonality(x);if(JSON.stringify(x)!==snapshot)throw Error('migration reroll')}
 let changed=0;for(let n=0;n<100;n++){const x={...w,id:'memory-'+n,personalityMemory:null};inheritRebirthPersonality(x,'forgotten',2,100);if(x.personality!=='mercy')changed++;if(x.personality===x.personalitySub)throw Error('random duplicate')}if(!changed)throw Error('motif overrides forgotten');
 const old={...w,personality:'resolve',personalitySub:'resolve'};ensurePersonality(old);if(old.personality!=='resolve'||old.personality===old.personalitySub)throw Error('legacy pair');
 if(w.g!==beforeGrade||w.power!==beforePower||s.rng!==rng)throw Error('unrelated state');
 if(!birthNoticeMarkup(w).includes('>성격</dt>')||!birthNoticeMarkup(w).includes(PERSONALITY_HELP.mercy)||!warriorTraitsMarkup(w).includes(PERSONALITY_HELP.devotion))throw Error('dual tooltip');
 for(const kind of ['full','partial','forgotten']){const x={...w,id:'memory-hook-'+kind,reincarnations:0,rebirthMemory:null,personalityMemory:null,personality:'mercy',personalitySub:'devotion'};let age=100;while(rebirthMemoryChoice(smallHash(x.id+'|1|'+age,'rebirth-memory-v1')).id!==kind&&age<100000)age++;if(age===100000)throw Error('memory fixture');s.age=age;inheritRebirthMemory(x);if(x.personalityMemory?.kind!==kind||x.personality===x.personalitySub)throw Error('actual memory hook '+kind);const saved=JSON.stringify(x);inheritRebirthMemory(x);if(JSON.stringify(x)!==saved)throw Error('duplicate memory hook')}
 results.push({i:'dual-personality-memory',title:'주·보조 성격·환생 기억 3분기·원전·중복 방지·툴팁',ok:true});
 }catch(err){results.push({i:'dual-personality-memory',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}
 try{
 debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();const w=s.warriors[0];ensurePersonality(w);
 const profile=birthNoticeMarkup(w),tags=warriorTraitsMarkup(w);
 if(!profile.includes('>성격</dt>')||!tags.includes('성격: ')||[profile,tags].some(x=>/주요 성격|보조 성격/.test(x))||!tags.includes('personality-pair'))throw Error('new label');
 const oldText='수호 전사\\n수호성: 달\\n주성격: 자애\\n보조 성격: 헌신';
 const replay=historyBirthMarkup(oldText),inline=gradeNoticeLineMarkup('전사 · 주성격: 자애 · 보조 성격: 헌신');
 if(!replay.includes('>성격</dt>')||!inline.includes('성격: ')||[replay,inline].some(x=>/주요 성격|보조 성격/.test(x)||!x.includes(PERSONALITY_HELP.mercy)||!x.includes(PERSONALITY_HELP.devotion)))throw Error('legacy replay label or tooltip');
 results.push({i:'personality-label-compatibility',title:'성격 통합 표시·기존 연대기 호환·개별 툴팁',ok:true});
 }catch(err){results.push({i:'personality-label-compatibility',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}

 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();
  s.civ=0;s.stage=11;s.formerCiv=8;s.habitable=false;s.hasLife=false;s.recoveryAt=0;s.civAttemptAt=null;s.warriors=[];s.rep=null;s.planets=[];s.planetPlan=[];s.minorBodies=[];s.minorFormationPlan=[];s.crystalIdentities={};s.civilizationCatastrophe=null;s.natureNext=s.age+100000000;s.starLife=s.age+1000000000;
  for(const b of s.stars){b.seedIntact=false;b.guarded=true;b.life=s.starLife}
  const start=s.age,events=s.events,research=s.artResearch,history=s.history.length,energy=s.energy;
  if(civilizationlessGuardianEventsAvailable())throw Error('ghost guardian actions');
  peacefulGrowth();if(s.history.length!==history)throw Error('ghost peaceful growth');
  schedule();if(s.next!==s.natureNext)throw Error('synthetic civil event scheduled '+(s.next-start));
  s.next=start+1000000;nextEventCore();
  if(s.events!==events||s.artResearch!==research||s.energy!==energy||s.history.slice(history).some(h=>/문명 및 성계 에너지 성장|스타 시드 및 크리스탈 연구/.test(h.text)))throw Error('ghost civil tick');
  if(s.next!==s.natureNext||s.age!==start+1000000)throw Error('stale event not repaired');
  const due=s.next;nextEventCore();if(s.age!==due||s.events!==events||s.artResearch!==research)throw Error('real natural event not reached');
  results.push({i:'civilizationless-real-events',title:'문명 소멸 후 가짜 성장·연구 차단 및 실제 천체 일정 이동',ok:true})
 }catch(err){results.push({i:'civilizationless-real-events',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}

 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();
  const p=s.planets[0];s.civ=0;s.stage=11;s.formerCiv=3;s.habitable=true;s.hasLife=true;s.warriors=[];s.rep=null;s.planets=[p];s.planetPlan=[];s.minorBodies=[];s.minorFormationPlan=[];s.crystalIdentities={};s.civilizationCatastrophe=null;s.natureNext=s.age+100000000;s.recoveryAt=s.age+2000000;
  Object.assign(p,{kind:'생명 후보',formed:true,seedIntact:true,guarded:true,lifeOutcome:'life',orbitalClimateBlocked:false});delete p.intelligenceDevelopment;delete p.lifeRebirthAt;delete p.moonPlan;delete p.extraMoonPlans;
  for(const b of s.stars)b.guarded=true;
  if(!civilizationRecoveryViable())throw Error('recovery fixture');
  const due=s.recoveryAt;
  schedule();if(s.next!==due)throw Error('recovery schedule '+(s.next-s.age));
  nextEventCore();if(s.age!==due||!s.civ||s.recoveryAt!==0)throw Error('recovery not executed');
  results.push({i:'civilizationless-recovery-schedule',title:'문명 소멸 뒤 실제 재건 일정과 문명 성장 재개',ok:true})
 }catch(err){results.push({i:'civilizationless-recovery-schedule',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}

 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();const w=s.warriors[0];w.reincarnations=0;w.born=s.age;w.awakenAt=s.age+16;delete w.awakenedAt;
  const phrase='천체와 연결된 특별한 생명이 태어났습니다. 이 아이는 수호 전사로 각성할 잠재력을 지니고 있습니다.';
  const text=birthNoticeText(w);if(text.split(String.fromCharCode(10))[0]!==phrase||!text.includes('이름: '+w.name)||!text.includes('상태: 미각성')||!birthNoticeMarkup(w).includes(phrase))throw Error('birth intro or details');
  w.reincarnations=1;if(!birthNoticeText(w).includes('새로운 생으로 환생했습니다.')||birthNoticeText(w).includes(phrase))throw Error('rebirth wording changed');
  delete w.awakenAt;w.awakenedAt=s.age;w.reincarnations=0;if(birthNoticeText(w).includes(phrase))throw Error('awakening wording changed');
  results.push({i:'first-birth-intro',title:'최초 탄생 문구·전사명 보존·환생 및 각성 분리',ok:true})
 }catch(err){results.push({i:'first-birth-intro',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}

 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();s.solarEasterEgg=false;
  const w=s.warriors.find(x=>sharedSeedWarrior(x)&&sharedSeedBody(x)),b=sharedSeedBody(w);if(!w||!b)throw Error('fixture');
  w.alive=true;w.born=s.age;w.awakenAt=s.age+16;delete w.awakenedAt;
  const v=s.cultureAccumulation[b.id]={unconscious:1000,namingProgress:51,worshipProgress:200,symbolism:30,at:s.age};
  delete s.birthMaturityResetVersion;migrateBirthMaturityReset();
  if(v.unconscious!==0||v.namingProgress!==51||v.worshipProgress!==200||v.symbolism!==30||celestialMaturity(b)!==null||culturalScoreMarkup(b).includes('seed-maturity-track'))throw Error('legacy reset');
  accumulateCulture(s.age+5);s.age+=5;
  if(v.unconscious!==0||celestialMaturity(b)!==null||culturalScoreMarkup(b).includes('seed-maturity-track'))throw Error('childhood accumulation');
  w.alive=false;w.diedAt=s.age;w.rebirthMaturityStart=s.age;w.naturalRebirthAt=s.age+100;w.seedIntact=true;setSharedWarriorSeed(w,true);
  s.age+=50;if(celestialMaturity(b)!==50||!culturalScoreMarkup(b).includes('seed-maturity-track'))throw Error('death maturity');
  s.age=w.naturalRebirthAt;v.unconscious=1000;
  completeSailorRebirth(w);
  if(!w.alive||!awakeningPending(w)||v.unconscious!==0||celestialMaturity(b)!==null||culturalScoreMarkup(b).includes('seed-maturity-track'))throw Error('rebirth maturity reset');
  accumulateCulture(s.age+5);s.age+=5;if(v.unconscious!==0||celestialMaturity(b)!==null)throw Error('rebirth childhood accumulation');
  s.age=w.awakenAt;if(!completeAdolescentAwakening(w)||celestialMaturity(b)!==null||v.unconscious!==0)throw Error('awakening maturity');
  results.push({i:'maturity-stop-on-birth',title:'탄생·환생 즉시 숙성 초기화 및 생존 중 숨김·누적 중단',ok:true})
 }catch(err){results.push({i:'maturity-stop-on-birth',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}


 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();s.solarEasterEgg=false;s.theme='색상';s.debugEllisFixture=false;
  for(const [ko,en,hex] of WARRIOR_COLORS){
   const b={color:hex,concept:ko},w={color:hex,concept:ko},expected=englishColorHangul(en);
   if(en.split(' ').some(word=>!Object.hasOwn(COLOR_ENGLISH_READINGS,word.toLowerCase()))||!/^[가-힣 ]+$/.test(expected)||celestialColorLabel(b)!==expected||themeColorLabel(hex,w)!==expected)throw Error('Hangul color label '+en+' '+expected);
  }
  for(const [en,ko] of [['Coral Pink','코랄 핑크'],['Pomegranate','포머그래닛'],['Mugwort','머그워트'],['Sakura Milk','사쿠라 밀크'],['Daffodil','대퍼딜']])if(englishColorHangul(en)!==ko)throw Error('semantic translation '+en);
  const b={color:'#f88379',concept:'산호 핑크'};if(celestialColorKeyword(b)!==colorConceptRow(b.concept)[0]||celestialColorLabel(b)!=='코랄 핑크')throw Error('internal naming keyword changed');
  s.theme='허브';if(celestialColorLabel(b)!=='코랄 핑크'||themeColorLabel(b.color,{concept:'쑥'})!=='코랄 핑크')throw Error('ordinary theme color label');
  if(Object.values(SOLAR_THEME_LABELS).some(v=>!/^[가-힣 ]+$/.test(englishColorHangul(v))))throw Error('solar color labels');
  results.push({i:'english-color-labels-hangul',title:'1000색 영어 원어 한글 음역 및 내부 명명 키워드 유지',ok:true})
 }catch(err){results.push({i:'english-color-labels-hangul',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}

 try{
  debugSession={state:null};debugBuilding=true;debugFixture(false);debugClearQueues();s.solarEasterEgg=false;s.civ=3;s.stage=6;
  const w=s.warriors.find(x=>sharedSeedWarrior(x)&&sharedSeedBody(x)),b=sharedSeedBody(w);w.faith={...(w.faith||{}),score:500};
  if(guardianSymbolismStacks(w)!==5||!celestialSymbolismMarkup(b).includes('상징도 5/10')||render.toString().includes('guardianFaithMarkup(w)')||birthNoticeMarkup(w).includes('symbolism-stat'))throw Error('symbolism display scope');
  results.push({i:'hide-warrior-symbolism',title:'전사 소개 상징도 미표시·천체 표시 및 수치 유지',ok:true})
 }catch(err){results.push({i:'hide-warrior-symbolism',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}

 try{
  const old='천체와 연결된 특별한 생명이 태어났습니다. 이 아이는 세일러 전사로 각성할 잠재력을 지니고 있습니다.',expected=old.replace('세일러 전사로','수호 전사로'),match='축하합니다! 세일러 전사 탄생',title='축하합니다! 수호자의 탄생';
  const base={scope:'modal',match,title,body:'',parts:[]};
  const saved=scValidateEditorPrefs({format:'sc-editor-preferences-v1',popupRules:[{...base,intro:old}]});
  const rule=saved.popupRules[0];
  if(rule.intro!==expected||rule.title!==title||scBirthIntroText(old,{name:'세일러 라벤더리스'})!==expected)throw Error('stored intro override');
  const other=scValidateEditorPrefs({format:'sc-editor-preferences-v1',popupRules:[{...base,intro:'{전사명}{조사} 태어났습니다',body:old,parts:[{target:'body',from:'원문',to:old}]}],textRules:[{from:expected,to:old}]} );
  if(other.popupRules[0].intro!=='{전사명}{조사} 태어났습니다'||other.popupRules[0].body!==expected||other.popupRules[0].parts[0].to!==expected||other.textRules[0].to!==expected)throw Error('customization migration');
  const titleNode={textContent:match},introNode={textContent:expected},bodyNode={querySelector:q=>q==='.birth-intro'?introNode:null};
  const prev=SC_EDITOR_PREFS.popupRules;
  try{SC_EDITOR_PREFS.popupRules=[rule];scApplyPopup('modal',titleNode,bodyNode,true,{name:'세일러 라벤더리스'},'warriorBirth');if(titleNode.textContent!==title||introNode.textContent!==expected)throw Error('popup rendering');}finally{SC_EDITOR_PREFS.popupRules=prev}
  results.push({i:'birth-popup-saved-wording',title:'저장된 이전 탄생 문구 교정 및 제목 보존',ok:true})
 }catch(err){results.push({i:'birth-popup-saved-wording',error:String(err.message)})}

 try{
  const cases=[['마늘','Garlic','마늘은 Allium sativum 의 한국명'],['라벤더','Lavender','라벤더의 색상명'],['스피어민트','Spearmint','스피어민트의 영어 명칭'],['아욱','Malva','아욱의 학명 Malva verticillata']];
  for(const [concept,word,basis] of cases){
   const root={stem:word,word,basis,language:word==='Malva'?'Latin':'English'},origin=groundedNameOrigin(concept,root),row={concept,en:word+'ia',origin,motifRoot:root},expected=concept+'에서 유래',original=JSON.stringify(row);
   if(!origin.includes(basis)||nameOriginSentence([origin],row)!==expected||nameOriginSentence([origin])!==expected)throw Error('origin display '+concept);
   const lore='창작 표기: '+row.en+'\\n작명 유래: '+origin+'\\n문화적 해석: 상징';
   if(conciseNameLore(lore,row)!=='창작 표기: '+row.en+'\\n작명 유래: '+expected+'\\n문화적 해석: 상징'||JSON.stringify(row)!==original)throw Error('lore or evidence changed '+concept);
   if(!nameOriginSentence([origin],{...row,en:'Other'}).includes('미확정'))throw Error('unverified root displayed as verified');
  }
  const legacy='창작 표기: Garlicia\\n작명 유래: 마늘에서 유래\\n  창작 표기：Old\\n핵심 능력: 보호';
  if(hideCreativeSpelling(legacy)!=='작명 유래: 마늘에서 유래\\n핵심 능력: 보호'||hideCreativeSpelling('창작 표기: Only')!==''||hideCreativeSpelling('원어 표기: Latin')!=='원어 표기: Latin')throw Error('creative spelling visibility');
  results.push({i:'concise-motif-origin',title:'작명 유래 간결화 및 기존 어원 데이터 보존',ok:true})
 }catch(err){results.push({i:'concise-motif-origin',error:String(err.message)})}

 debugSession={state:null};debugBuilding=true;
 try{
  debugFixture(false);debugClearQueues();
  const saved={...SC_EDITOR_PREFS.values};const parent=s.planets[0],dwarf={id:'D-ACADEMY-1',smallType:'dwarf',name:'아카데미',concept:'바람',color:'#99aabb',formed:true,seedIntact:true,namedAt:s.age-1},asteroid={...dwarf,id:'A-ACADEMY-1',smallType:'asteroid',name:'아카데미스',concept:'물'},comet={...dwarf,id:'C-ACADEMY-1',smallType:'comet',name:'코메티스',concept:'얼음'};
  s.minorBodies=[dwarf,asteroid,comet];Object.assign(parent,{moon:true,moonBodyId:'M-ACADEMY-1',moonName:'셀레스티아',moonConcept:'화염',moonNamedAt:s.age-1,moonSize:'smallMoon',moonSeedIntact:true,moonBorn:s.age-1000,moonColor:'#99aabb'});
  const moon=smallBodies().find(b=>b.id==='M-ACADEMY-1');if(!moon)throw Error('academy moon fixture');
  const guardian=celestialGuardians(parent)[0];
  try{
   s.stage=8;s.civ=5;if(academyUnlocked()||academyCapacity()!==0)throw Error('early unlock');s.stage=9;s.civ=6;if(!academyUnlocked()||academyCapacity()!==2||academyCapacity(10)!==5||academyCapacity(11)!==8)throw Error('capacity');
   SC_EDITOR_PREFS.values.academyCandidateChance=50;if(academyRecruitCount(8,()=>.99)!==0||academyRecruitCount(8,()=>.01)!==8)throw Error('random candidate bounds');
   if(naturalGuardianBirthAllowed(dwarf)||naturalGuardianBirthAllowed(asteroid)||!naturalGuardianBirthAllowed(comet)||!naturalGuardianBirthAllowed(moon)||makeWarrior(dwarf)||!guardianDevelopmentLocked(dwarf))throw Error('natural lock');
   parent.lifeOutcome='noLife';delete parent.settlement;if(naturalGuardianBirthAllowed(moon)||!guardianDevelopmentLocked(moon)||!culturalScoreMarkup(moon).includes('숙성도')||!culturalScoreMarkup(moon).includes('상징도'))throw Error('remote moon lock');
   const record=s.cultureAccumulation[dwarf.id]={unconscious:20,worshipProgress:40,namingProgress:1,symbolism:0,at:s.age};accumulateCulture(s.age+100);if(record.unconscious!==20||record.worshipProgress!==40)throw Error('locked accumulation');
   SC_EDITOR_PREFS.values.academyMoonChance=65;SC_EDITOR_PREFS.values.academyMotherBonus=20;SC_EDITOR_PREFS.values.academyDwarfChance=10;SC_EDITOR_PREFS.values.academyAsteroidChance=5;
   if(academyChance(moon)!==.85||academyChance(dwarf)!==.1||academyChance(asteroid)!==.05)throw Error('success defaults');guardian.alive=false;if(academyChance(moon)!==.65)throw Error('mother bonus');guardian.alive=true;
   SC_EDITOR_PREFS.values.academyCandidateChance=100;SC_EDITOR_PREFS.values.academyCost=1000;SC_EDITOR_PREFS.values.academyMoonChance=100;SC_EDITOR_PREFS.values.academyDwarfChance=0;
   const energy=s.energy;requestAcademy();if(s.pending?.type!=='academyRecruit'||!s.pending.text.includes(String.fromCharCode(10))||s.pending.text.includes(String.fromCharCode(92)+'n'))throw Error('recruit menu and line breaks');resolve('recruit');if(s.pending?.type!=='academyFounded'||s.academyIntake?.count!==2||s.energy!==energy-1000||academyAvailable())throw Error('recruit count or cost');const due=s.academyIntake.selectionAt;if(due-s.age<4||due-s.age>8||academyTrainingYears(()=>0)!==4||academyTrainingYears(()=>.999)!==8)throw Error('training time');resolve('ok');if(nextAcademyAge()!==due||nextProgressAge()>due||academyTick())throw Error('early assignment');s.age=due;if(!academyTick()||s.pending?.type!=='academyAssign'||s.pending.extra.count!==2)throw Error('scheduled assignment');
   resolve('body:'+moon.id);if(s.pending?.type!=='academyAssign'||s.pending.options.some(o=>o[0]==='body:'+moon.id))throw Error('duplicate guardian target');const w=celestialGuardians(moon)[0];if(!w||!w.academyTrained||w.artificial||awakeningPending(w)||warriorAttackLabel(w)!==warriorAttackLabel(guardian)||guardianSymbolName(w)!==guardianSymbolName(guardian)||w.attackElement!==attackElementFor(guardian))throw Error('moon inheritance or awakening');
   resolve('body:'+dwarf.id);if(s.pending?.type!=='academyResult'||!s.pending.text.includes('각성 성공: 1명')||!s.pending.text.includes('각성 실패: 1명')||celestialGuardians(dwarf).length)throw Error('result count');
   resolve('ok');if(s.pending?.type!=='warriorBirth')throw Error('awakening notice');debugClearQueues();if(academyCooldownReady())throw Error('cooldown');const completed=s.age;s.age=completed+999;if(academyCooldownReady())throw Error('early cooldown');s.age=completed+1000;if(!academyCooldownReady())throw Error('1000 years');s.age=completed;s.stage=10;s.civ=7;if(!academyCooldownReady())throw Error('next era bypass');SC_EDITOR_PREFS.values.academyCandidateChance=0;requestAcademy();resolve('recruit');resolve('ok');s.age=s.academyIntake.selectionAt;academyTick();if(s.pending?.type!=='academyResult'||!s.pending.text.includes('발탁 후보생: 0명')||!s.pending.text.includes('각성 성공: 0명'))throw Error('zero candidates result');
  }finally{SC_EDITOR_PREFS.values=saved}
  debugClearQueues();s.stage=8;s.civ=5;guardian.g=9;guardian.maxGrade=9;
  if(academyUnlocked()||!dependentArtAvailable()||artResearchPlans().some(m=>m.powerSource!=='device'))throw Error('independent dependent route');
  const pool=artAccessoryPool();if(pool.length!==4||new Set(pool).size!==4||!['bracelet','ring','tiara'].every(k=>pool.includes(k))||pool.join()!==artAccessoryPool().join())throw Error('accessory pool');
  requestDependentArt();if(s.pending?.type!=='art'||s.pending.extra.powerSource!=='device')throw Error('dependent menu');
  const prev=s.warriors.length;s.pending.extra.debugGuaranteed=true;resolve('research');const dependent=s.warriors.at(-1);if(s.warriors.length!==prev+1||!dependent.artificial||dependent.artType!=='종속형'||!dependent.masterId||dependent.artGuardianBodyId||!pool.includes(dependent.artAccessory))throw Error('dependent ownership');
  results.push({i:'academy-guardian-recruitment',title:'학원 모집·정원·수호성 지정·잠금·위성 상속·성공 실패 결과',ok:true})
 }catch(err){results.push({i:'academy-guardian-recruitment',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}

 debugSession={state:null};debugBuilding=true;
 try{
  debugFixture(false);debugClearQueues();const oldValues=SC_EDITOR_PREFS.values,oldStars=s.stars,oldSolar=s.solarEasterEgg,oldStage=s.stage;
  try{
   SC_EDITOR_PREFS.values={};s.solarEasterEgg=false;s.stage=4;
   const star={id:'S-MULTI-1',formed:true,lost:false,type:'G'},planet={id:'P-MULTI-1',formed:true,seedIntact:true,lifeOutcome:'life'},body={id:'C-MULTI-1',smallType:'comet',formed:true,seedIntact:true};
   s.stars=[star];const base=maturityRate(0,planet),stellar=maturityRate(0,star),comet=maturityRate(0,body);
   for(let n=1;n<=4;n++){
    s.stars=Array.from({length:n},(_,i)=>({...star,id:'S-MULTI-'+i}));
    const divisor=1+(n-1)*.25;
    if(Math.abs(maturityStarCountFactor()-1/divisor)>1e-12||Math.abs(maturityRate(0,planet)-base/divisor)>1e-12||Math.abs(maturityRate(0,star)-stellar/divisor)>1e-12||Math.abs(maturityRate(0,body)-comet/divisor)>1e-12)throw Error('star count rate '+n);
    if(Math.abs(maturityAdvance(400,0,0,Infinity,1000,planet).years-48000*divisor)>1e-6)throw Error('star count ETA '+n);
    if(Math.abs(maturityAdvance(400,0,0,1000,1000,planet).progress-(400+1000*base/divisor))>1e-8)throw Error('preserve maturity '+n)
   }
   s.stars=[star,{...star,id:'S-LOST',lost:true},{...star,id:'S-UNFORMED',formed:false}];if(maturityStarCountFactor()!==1)throw Error('exclude absent stars');
   s.stars=[star,{...star,id:'S-SECOND'}];SC_EDITOR_PREFS.values.cultureFirstBirthExtraStarPenalty=50;if(Math.abs(maturityStarCountFactor()-2/3)>1e-12)throw Error('custom penalty');SC_EDITOR_PREFS.values.cultureFirstBirthExtraStarPenalty=0;if(maturityStarCountFactor()!==1)throw Error('disabled penalty');
   SC_EDITOR_PREFS.values.cultureFirstBirthExtraStarPenalty=25;s.stage=3;if(Math.abs(maturityRate(0,planet)-1000/1e10/1.25)>1e-15)throw Error('prehistory multi');s.solarEasterEgg=true;if(maturityStarCountFactor()!==1)throw Error('solar exception');
  }finally{SC_EDITOR_PREFS.values=oldValues;s.stars=oldStars;s.solarEasterEgg=oldSolar;s.stage=oldStage}
  results.push({i:'multi-star-maturity-rate',title:'다중성계 최초 숙성 배율·예상 기간·기존 누적값 보존',ok:true})
 }catch(err){results.push({i:'multi-star-maturity-rate',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}

 debugSession={state:null};debugBuilding=true;
 try{
  debugFixture(false);debugClearQueues();const oldValues=SC_EDITOR_PREFS.values;SC_EDITOR_PREFS.values={};
  try{
   const [w,a,b]=s.warriors;for(const v of s.warriors)v.rare='없음';w.rare='시공';
   if(!dimensionGuardian(w)||battleSlotEligible(w)||battleCombatants().includes(w)||revoltDefenders('not-found').includes(w)||!dimensionGuardians().includes(w))throw Error('time duty exclusion');
   SC_EDITOR_PREFS.values.rareTimeDefenseChance=100;const damage=s.damage;if(!temporalInvasion('past',()=>0)||s.pending?.title!=='시간선 침입 차단'||s.damage!==damage)throw Error('time defense');
   debugClearQueues();SC_EDITOR_PREFS.values.rareTimeDefenseChance=0;if(!temporalInvasion('future',()=>0)||s.pending?.type!=='battle'||s.pending.extra.special!=='temporalInvasion'||battleCombatants().includes(w))throw Error('time breach');
   debugClearQueues();w.rare='파멸';a.personality='resolve';a.personalitySub='prudence';b.personality='valor';b.personalitySub='passion';s.guardianBonds={[bondKey(w,a)]:40,[bondKey(w,b)]:80};const domain=royalDomain(w);if(!domain)throw Error('domain fixture');const before=royalBaseProsperity(domain);
   if(!showDestructionSealChoice()||s.pending?.type!=='destructionSeal')throw Error('seal menu');resolve('unsealed');
   if(!destructionUnsealed(w)||destructionPowerSealed(w)||bondValue(w,a)!==30||bondValue(w,b)!==70||destructionFearPenalty(domain)!==15||royalBaseProsperity(domain)!==Math.max(0,before-15))throw Error('unsealed effects');
   bondGrow([w,a,b],10);if(bondValue(w,a)!==25||bondValue(w,b)!==65)throw Error('ongoing concern');if(showDestructionSealChoice())throw Error('repeated decision');
   delete w.destructionSealLife;debugClearQueues();showDestructionSealChoice();resolve('seal');if(!destructionPowerSealed(w)||destructionUnsealed(w)||destructionFearPenalty(domain)!==0||rare('파멸')||battleSlotEligible(w)||active().includes(w)||normal().includes(w)||bondAvailable(w)||guardianMortality(w)||!destructionSealPlanet(w)||destructionCaster({faction:'test',kind:'카오스'}))throw Error('sealed authority');const prev=bondValue(w,a);bondGrow([w,a],10);if(bondValue(w,a)!==prev)throw Error('seal stops deterioration');const attack={faction:'test',kind:'카오스'},ctx={noLocalWarriors:false};s.damage=0;if(planetarySealCrisis(attack,'패배',ctx)||sealedDestructionCaster(attack)!==w)throw Error('ordinary defeat must not awaken sealed warrior');s.damage=50;if(!planetarySealCrisis(attack,'대패',ctx)||planetarySealCrisis(attack,'교착',ctx))throw Error('world crisis threshold');
  }finally{SC_EDITOR_PREFS.values=oldValues}
  results.push({i:'rare-duty-seal-dimension',title:'차원 방어·전투 제한·파멸 봉인·유대 악화·건국 불이익',ok:true})
 }catch(err){results.push({i:'rare-duty-seal-dimension',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}
 debugSession={state:null};debugBuilding=true;
 try{
  debugFixture(false);debugClearQueues();s.warriors=[];s.checkpoints=[];const b=s.stars[0];b.guarded=false;b.formed=true;b.lost=false;b.seedIntact=true;delete b.seedStolenBy;s.cultureAccumulation={};const v=s.cultureAccumulation[b.id]={unconscious:640,at:s.age};preserveFirstMaturity(b,v);v.unconscious=0;if(seedMaturity(b)!==64)throw Error('stored maturity floor');preserveFirstMaturity(b,v);if(v.unconscious!==640)throw Error('repair floor');checkpoint();s.age+=1;delete s.cultureAccumulation[b.id];if(repairFirstMaturityProgress()!==1||seedMaturity(b)!==64)throw Error('recover checkpoint');delete s.cultureAccumulation[b.id];b.rebuiltAt=s.age;if(repairFirstMaturityProgress()!==0||seedMaturity(b)!==0)throw Error('do not inherit former seed');
  results.push({i:'first-maturity-loss-protection',title:'미탄생 숙성도 감소 방지·체크포인트 복구·재건 시 새 시드 분리',ok:true})
 }catch(err){results.push({i:'first-maturity-loss-protection',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}
 debugSession={state:null};debugBuilding=true;
 try{
  debugFixture(false);debugClearQueues();s.solarEasterEgg=false;s.warriors=[];s.everWarrior=false;s.checkpoints=[];s.cultureAccumulation={};s.firstMaturityArchive={};s.birthQueue=[];
  const bodies=[s.stars[0],...s.planets.slice(0,2)],first=bodies[0];for(const [i,b] of bodies.entries()){b.formed=true;b.lost=false;b.seedIntact=true;b.guarded=false;delete b.seedStolenBy;const v=s.cultureAccumulation[b.id]={unconscious:[1000,640,370][i],namingProgress:0,worshipProgress:300,at:s.age};preserveFirstMaturity(b,v)}
  const w=makeWarrior(first);if(!w||!awakeningPending(w)||seedMaturity(first)!==0||s.firstMaturityArchive[first.id]||seedMaturity(bodies[1])!==64||seedMaturity(bodies[2])!==37)throw Error('first birth changed unrelated seed');
  checkpoint();s.age=w.awakenAt;delete s.cultureAccumulation[bodies[1].id];delete s.cultureAccumulation[bodies[2].id];if(!completeAdolescentAwakening(w)||seedMaturity(bodies[1])!==64||seedMaturity(bodies[2])!==37||s.cultureAccumulation[bodies[1].id].unconscious!==640||s.cultureAccumulation[bodies[2].id].unconscious!==370)throw Error('first awakening changed unrelated seed');
  if(celestialMaturity(first)!==null||!culturalScoreMarkup(bodies[1]).includes('aria-valuenow="64.00"')||!culturalScoreMarkup(bodies[2]).includes('aria-valuenow="37.00"'))throw Error('first awakening display');
  w.constellation=true;const full=bodies[2];s.cultureAccumulation[full.id].unconscious=1000;preserveFirstMaturity(full,s.cultureAccumulation[full.id]);if(!constellationLocked()||cultureNaturalAvailable()||seedMaturity(full)!==100||culturalScoreMarkup(full).includes('숙성 완료')||!culturalScoreMarkup(full).includes('성좌 전사 수호권으로 추가 탄생 불가')||!culturalScoreMarkup(full).includes('aria-valuenow="100.00"'))throw Error('constellation lock must retain full maturity and explain birth restriction');
  const other=bodies[1];resetGuardianMaturity(w,other);if(seedMaturity(other)!==64)throw Error('mismatched guardian reset');delete s.cultureAccumulation[other.id];s.checkpoints=[];if(repairFirstMaturityProgress()!==1||seedMaturity(other)!==64)throw Error('independent maturity archive repair');
  results.push({i:'first-awakening-unrelated-maturity',title:'최초 전사 탄생·각성 시 다른 천체 숙성값 및 화면 표시 유지',ok:true})
 }catch(err){results.push({i:'first-awakening-unrelated-maturity',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}
 debugSession={state:null};debugBuilding=true;
 try{
  const e=DEBUG_EVENTS.find(e=>e.title==='성좌 전사 각성');debugStartEvent(e);const p=s.pending,w=s.warriors.find(v=>v.id===p.extra?.warriorId),rng=s.rng;if(!constellationAwakeningPreludeEligible(p,w))throw Error('constellation awakening gate');const seeds=constellationPreludeSeeds(w),markup=constellationPreludeMarkup(w);if(seeds.length!==2||seeds.some(v=>v.scale!==54/46)||!markup.includes('constellation-core-glow')||!markup.includes('x2="160" y2="105"')||(markup.match(/class="constellation-beam"/g)||[]).length!==seeds.length||s.rng!==rng)throw Error('constellation visual geometry or RNG');if(seeds.some(v=>v.y!==105||Math.abs(v.x-160)!==66)||seeds.filter(v=>v.x<160).length!==1||seeds.filter(v=>v.x>160).length!==1||seeds[0].x+seeds[1].x!==320)throw Error('constellation seeds must appear on left and right only');if(!birthNoticeText(w,true).includes('수호 성좌: ')||birthNoticeText(w,true).includes('수호성: ')||!birthNoticeMarkup(w,'glyph').includes('수호 성좌')||!markup.includes('constellation-center')||!markup.includes('constellation-solid')||!markup.includes('viewBox="44 53 232 104"'))throw Error('constellation label or center animation markup');if(new Set([warriorHex(w.color),...seeds.map(v=>v.color)]).size!==seeds.length+1)throw Error('constellation seed color collision');for(const [j,c] of [warriorHex(w.color),...seeds.map(v=>v.color)].entries())for(const d of [warriorHex(w.color),...seeds.map(v=>v.color)].slice(j+1))if(planetColorDistance(c,d)<10000)throw Error('constellation seed colors too similar');if(constellationAwakeningPreludeEligible({...p,extra:{...p.extra,guardianEvent:'birth'}},w))throw Error('birth should not animate constellation');delete w.constellation;w.g=10;for(const other of s.warriors)delete other.constellation;if(constellationLocked()||constellationAwakeningPreludeEligible(p,w))throw Error('constellation grade is not constellation type');
  results.push({i:'constellation-awakening-prelude',title:'성좌 유형 전용 공명 연출·일반 성좌급 분리·난수 보존',ok:true})
 }catch(err){results.push({i:'constellation-awakening-prelude',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}
 try{
  const counts=Array(16).fill(0),a={counts};
  if(GUARDIAN_ACTIVITY_TYPES.length!==16||new Set(GUARDIAN_ACTIVITY_TYPES.map(x=>x[0])).size!==16||new Set(GUARDIAN_ACTIVITY_TYPES.map(x=>x[1])).size!==16||GUARDIAN_ACTIVITY_TYPES.some(x=>!/^[가-힣]{2}형$/.test(x[1]))||guardianActivityType(a)!==null)throw Error('initial activity type');
  for(let j=0;j<16;j++){counts.fill(0);counts[j]=2;if(guardianActivityType(a)!==null)throw Error('type before third activity');counts[(j+1)%16]=1;if(guardianActivityType(a)?.[0]!==GUARDIAN_ACTIVITY_TYPES[j][0])throw Error('wrong experienced type');counts[(j+1)%16]=2;if(guardianActivityType(a)!==null)throw Error('tie type');counts[(j+1)%16]=3;if(guardianActivityType(a)?.[0]!==GUARDIAN_ACTIVITY_TYPES[(j+1)%16][0])throw Error('type cannot change')}
  results.push({i:'guardian-life-activity-types',ok:true})
 }catch(err){results.push({i:'guardian-life-activity-types',error:String(err.message)})}
 try{const used=new Set();for(let n=0;n<150;n++){const [ko,en]=distinctNamePair('하이드레인저','Hydrangea',(k,v)=>used.has(k)||used.has(v));if(/[0-9]/.test(ko+en)||used.has(ko)||used.has(en))throw Error('numeric or duplicate proper name');used.add(ko);used.add(en)}results.push({i:'no-numeric-name-fallback',ok:true})}catch(err){results.push({i:'no-numeric-name-fallback',error:String(err.message)})}
 debugSession={state:null};debugBuilding=true;try{debugFixture(false);s.solarEasterEgg=false;const b=s.planets[0],w=s.warriors.find(v=>v.bodyId===b.id),old='하이드레인저 2',before=b.id,rng=s.rng,color=b.color;const previous=b.name;b.name=old;s.bodyNameOrigins[old]={concept:b.concept,en:'Hydrangea 2',semanticSource:'grounded',celestialName:true};if(w){w.body=old;w.name='세일러 '+old}delete s.numericCelestialNameVersion;migrateNumericCelestialNames();if(/[0-9]/.test(b.name+s.bodyNameOrigins[b.name]?.en)||b.id!==before||b.color!==color||s.rng!==rng||w&&w.body!==b.name)throw Error('numeric name migration');const name=b.name;migrateNumericCelestialNames();if(b.name!==name)throw Error('repeat migration');results.push({i:'numeric-celestial-name-migration',ok:true})}catch(err){results.push({i:'numeric-celestial-name-migration',error:String(err.message)})}finally{debugBuilding=false;running=false;job=null}
 return results;`)(doc,win,storage,()=>0,()=>{},()=>0,()=>{},()=>0,()=>{},{now:()=>0},()=>({top:"0",bottom:"0"}),{getRandomValues:a=>{a.fill(123);return a}});
 return {total:out.length,pass:out.filter(x=>x.ok).length,fail:out.filter(x=>!x.ok),catalog:catalog.entries.length,settings:spec(html).length,...(stress?{scenarios:out}: {})};
}
module.exports={runCore};
if(require.main===module){
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),editor=fs.readFileSync(path.join(root,'probability-editor.html'),'utf8');
const cat=JSON.parse(editor.match(/<script id="catalog" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const bytes=Buffer.from(html,'utf8'),sha=crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');if(cat.sourceSha!==sha)throw Error('Editor source SHA differs');
const stress=process.argv[2]==='--stress'?{diff:Number(process.argv[3]||0),limit:Number(process.argv[4]||160)}:null;if(stress&&(!Number.isInteger(stress.diff)||stress.diff<0||stress.diff>3||!Number.isInteger(stress.limit)||stress.limit<1||stress.limit>2000))throw Error('Invalid stress arguments');
const report=runCore(html,editor,stress);console.log(JSON.stringify(report,null,2));if(report.fail.length)process.exitCode=1;
}
