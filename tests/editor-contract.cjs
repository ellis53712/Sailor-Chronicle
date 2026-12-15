// Exercise actual editor serialization and runtime readers; no network or user data.
function runEditorContract(html,editor,publicProfile=null){
 const check=(ok,message)=>{if(!ok)throw Error(message)};
 const extract=(h,start,end)=>{const i=h.indexOf(start),j=h.indexOf(end,i+start.length);check(i>=0&&j>i,'Missing source boundary: '+start);return h.slice(i,j)};
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const cat=JSON.parse(editor.match(/<script id="catalog" type="application\/json">([\s\S]*?)<\/script>/)[1]);
 const schema=JSON.parse(html.match(/(?:const |,)SC_LOCAL_PROB_SCHEMA=(\{[^\n]+\});/)[1]),keys=Object.keys(schema);
 check(equal(cat.runtimeSchema,schema),'Editor/game runtime schemas differ');
 const entries=cat.entries.filter(x=>x.runtimeKey);
 check(entries.length===keys.length&&new Set(entries.map(x=>x.runtimeKey)).size===keys.length,'Runtime mappings missing or duplicated');
 const calls=[...html.matchAll(/scLocalProb\('([^']+)',([^)\n]+)\)/g)];
 check(new Set(calls.map(x=>x[1])).size===keys.length&&keys.every(k=>calls.some(x=>x[1]===k)),'Runtime call mapping differs'); // Shared birth weights may be read at multiple call sites; validate each fallback below.
 const numeric=text=>{check(/^\s*[\d.eE+-]+(?:\/[\d.eE+-]+)?\s*$/.test(text),'Unsupported literal '+text);const [a,b]=text.split('/').map(Number);return b===undefined?a:a/b};
 for(const [_,key,raw] of calls)check(Object.hasOwn(schema,key)&&numeric(raw)===schema[key][0],'Game fallback differs: '+key);
 const current=extract(editor,'function current(e){','\nfunction fmt('),literal=extract(editor,'function probabilityLiteral(n){','\nfunction editorNumericInputMode('),builder=extract(editor,'function buildRuntimeProfile(){','\n$(\'applyGame\').onclick');
 const read=extract(html,'function scReadLocalProb(raw){','\nconst SC_LOCAL_PROB_VALUES'),lookup=extract(html,'function scLocalProb(id,fallback){','\nconst SC_EDITOR_KEY');
 const build=new Function('E','schema','changes',current+'\n'+literal+'\n'+builder+'\nreturn buildRuntimeProfile()');
 const apply=new Function('SC_LOCAL_PROB_SCHEMA','raw','id','fallback',read+'\nconst SC_LOCAL_PROB_VALUES=scReadLocalProb(raw);\n'+lookup+'\nreturn {values:SC_LOCAL_PROB_VALUES,actual:scLocalProb(id,fallback)}');
 check(Object.keys(build(cat.entries,schema,{}).values).length===0,'Default editor emits overrides');
 let checked=0;
 for(const e of entries){
  const key=e.runtimeKey,m=schema[key];check(m&&numeric(e.old)===m[0]&&e.runtimeMax===m[1],'Catalog mapping differs: '+key);
  let success=false;
  for(const raw of [m[0]/2,(m[0]+m[1])/2,0,m[1],m[0]*1.01]){
   const v=e.kind==='percent'?raw*100:raw;if(v===e.value)continue;
   let profile;try{profile=build(cat.entries,schema,{[e.id]:v})}catch{continue}
   if(!Object.hasOwn(profile.values,key))continue;
   const result=apply(schema,profile,key,m[0]);
   check(result.actual===profile.values[key]&&Object.hasOwn(result.values,key),'Edited value lost: '+key);
   check(Math.abs(result.actual-raw)<=Math.max(1e-14,Math.abs(raw)*1e-13),'Percent or weight conversion differs: '+key);
   success=true;break
  }
  check(success,'No valid edited case: '+key);checked++;
  for(const invalid of [-1,m[1]+1,NaN,Infinity,'1']){
   const result=apply(schema,{format:'sc-runtime-v1',values:{[key]:invalid}},key,m[0]);
   check(result.actual===m[0]&&!Object.hasOwn(result.values,key),'Invalid value applied: '+key)
  }
 }
 const rejected=[
  Object.fromEntries(keys.filter(k=>schema[k][2]==='COMBAT_TYPE_WEIGHTS').slice(0,8).map(k=>[k,0])),
  Object.fromEntries(keys.filter(k=>schema[k][2]==='EXTERNAL_CONTACT').slice(1,3).map(k=>[k,1])),
  {[keys.filter(k=>schema[k][2]==='CRISIS_FIRST_BIRTH')[0]]:1}
 ];
 for(const values of rejected)check(Object.keys(apply(schema,{format:'sc-runtime-v1',values},'',0).values).length===0,'Invalid grouped probabilities survived');
 const prefsBlock=h=>extract(h,"\nconst SC_EDITOR_KEY='sc-editor-preferences-v1'",'\nfunction scReadEditorPrefs(');
 const gamePrefs=prefsBlock(html),editorPrefs=prefsBlock(editor);check(gamePrefs===editorPrefs,'Preference validation definitions differ');
 const prefGame=new Function('input','id','base',gamePrefs+'\nconst SC_EDITOR_PREFS=scValidateEditorPrefs(input);\n'+extract(html,'function scEditorValue(id,base){','\nfunction scEditorLifeRules(')+'\nreturn {clean:SC_EDITOR_PREFS,actual:scEditorValue(id,base)}');
 const prefEdit=new Function('input',editorPrefs+'\nreturn scValidateEditorPrefs(input)');
 const settings=JSON.parse(html.match(/SC_EDITOR_SPEC=(\[[^\n]+\]);/)[1]);let accepted=0;
 for(const [id,,base,,min,max] of settings){
  let changed=false;
  for(const v of [min,max,base+1,base-1]){
   if(v<min||v>max||v===base)continue;
   const input={format:'sc-editor-preferences-v1',values:{[id]:v}},g=prefGame(input,id,base),p=prefEdit(input);
   check(equal(g.clean,p)&&g.actual===(p.values[id]??base),'Preference differs: '+id);
   if(g.actual!==base)changed=true
  }
  if(changed)accepted++;
  for(const v of [min-1,max+1,NaN,Infinity,'1']){
   const input={format:'sc-editor-preferences-v1',values:{[id]:v}},g=prefGame(input,id,base);
   check(g.actual===base&&!Object.hasOwn(g.clean.values,id),'Invalid preference accepted: '+id)
  }
 }
 const maturitySrc=extract(editor,'function prefMaturityRate(','\nfunction cultureSpeedSummary(');
 const maturity=new Function('decimalValue',maturitySrc+'\nreturn {prefNumberDisplay,prefNumberRead}') (raw=>raw===''?null:Number(raw));
 check(maturity.prefNumberDisplay('cultureStarUnconsciousBaseRate',25)===2.5&&maturity.prefNumberRead('cultureStarUnconsciousBaseRate','2.5')===25&&maturity.prefNumberRead('cultureStarWorshipBaseRate','2.5')===2.5,'Maturity percent conversion differs');
 for(let i=0;i<=10;i++){
  const values=Object.fromEntries(Array.from({length:6},(_,j)=>['culturePromotion'+i+'Grade'+j,j===5?100:0]));
  const input={format:'sc-editor-preferences-v1',values};
  for(const [id,v] of Object.entries(values)){const base=settings.find(r=>r[0]===id)[2];check(prefGame(input,id,base).actual===v,'Promotion row setting rejected: '+id)}
 }
 const legacyIntro='천체와 연결된 특별한 생명이 태어났습니다. 이 아이는 세일러 전사로 각성할 잠재력을 지니고 있습니다.';
 const legacyPopup={format:'sc-editor-preferences-v1',popupRules:[{scope:'modal',match:'축하합니다! 세일러 전사 탄생',title:'',body:'',parts:[{target:'title',from:'세일러 전사',to:'수호자의'},{target:'body',from:'세일러 엘리스가 새로운 생명으로 태어났습니다',to:legacyIntro}]}]};
 const correctedIntro=legacyIntro.replace('세일러 전사로','수호 전사로');
 const migrated=prefEdit(legacyPopup).popupRules[0];check(migrated.intro===correctedIntro&&migrated.parts.length===1&&migrated.parts[0].target==='title'&&migrated.parts[0].to==='수호자의','Legacy birth intro not migrated');
 check(equal(prefGame(legacyPopup,'',0).clean,prefEdit(legacyPopup)),'Game/editor birth intro migration differs');
 const birthBlock=h=>extract(h,'\nconst SC_BIRTH_GRADE_SPEC=','\nfunction scBirthGradeRead(');
 check(birthBlock(html)===birthBlock(editor),'Birth-grade schemas differ');
 const grades=JSON.parse(html.match(/SC_BIRTH_GRADE_SPEC=(\[[^\n]+\]);/)[1]),draw=extract(html,'function scBirthGradeDraw(','\n\nconst SC_BIRTH_GRADE_PREFS');
 const gradeGame=new Function('input','id','random',birthBlock(html)+'\n'+draw+'\nconst clean=scBirthGradeValidate(input);return {clean,grade:scBirthGradeDraw(id,clean.rows,()=>random)}');
 let gradeCases=0;
 for(const [id,,lo,hi] of grades)for(let target=lo;target<=hi;target++){
  const row=Array.from({length:hi-lo+1},(_,i)=>lo+i===target?100:0),input={format:'sc-birth-grade-v1',rows:{[id]:row}};
  for(const random of [0,.5,.999999])check(gradeGame(input,id,random).grade===target,'Grade draw differs: '+id+' '+target);
  gradeCases++
 }
 // Use the same source check as the real editor before its apply action.
 const sourceCheck=extract(editor,'function editorSourceIssues(src){','\nasync function verifyEditorSource(');
 const jsonConst=(h,n)=>JSON.parse(h.match(new RegExp('(?:const |,)'+n+'=(\\[[^\\n]+\\]);'))[1]);
 const checkSource=new Function('D','E','SC_EDITOR_SPEC','SC_EDITOR_ALIGN_SPEC','WORLD_GLOSSARY','SC_BIRTH_GRADE_SPEC','src',sourceCheck+'\nreturn editorSourceIssues(src)');
 const sourceArgs=[cat,cat.entries,...['SC_EDITOR_SPEC','SC_EDITOR_ALIGN_SPEC','WORLD_GLOSSARY','SC_BIRTH_GRADE_SPEC'].map(n=>jsonConst(editor,n))];
 check(checkSource(...sourceArgs,html).length===0,'Editor refuses current game: '+checkSource(...sourceArgs,html).join(', '));
 check(checkSource(...sourceArgs,html.replace('규칙 기반 시뮬레이션 '+cat.version,'규칙 기반 시뮬레이션 v0.0.0')).length>0,'Stale game source accepted');
 let publicCounts=null;
 if(publicProfile){
  const p=publicProfile,d=p.data;
  check(p.format==='sc-public-settings-v1'&&Number.isSafeInteger(p.revision)&&p.revision>=0&&d&&Object.keys(d).length===4,'Public profile malformed');
  const prob=d['sc-probability-runtime-v1'],pref=d['sc-editor-preferences-v1'],birth=d['sc-birth-grade-v1'],gloss=d['sc-world-glossary-v1'];
  check(['sc-probability-runtime-v1','sc-editor-preferences-v1','sc-birth-grade-v1','sc-world-glossary-v1'].every(k=>Object.hasOwn(d,k)),'Public profile keys differ');
  if(prob)for(const [k,v] of Object.entries(prob.values)){check(Object.hasOwn(schema,k)&&apply(schema,prob,k,schema[k][0]).actual===v,'Public probability silently changed: '+k)}
  if(pref)for(const [id,v] of Object.entries(pref.values)){const row=settings.find(r=>r[0]===id);check(row&&prefGame(pref,id,row[2]).actual===v,'Public preference silently changed: '+id)}
  if(birth){const clean=gradeGame(birth,grades[0][0],0).clean;for(const [id,row] of Object.entries(birth.rows))check(equal(row,clean.rows[id]),'Public grade row rejected: '+id);for(const [id,v] of Object.entries(birth.moonPromotion||{}))check(clean.moonPromotion[id]===v,'Public moon setting rejected: '+id)}
  if(gloss){const defs=jsonConst(html,'WORLD_GLOSSARY'),glossBlock=extract(html,'function scGlossaryId(row){','\nfunction scGlossaryRead('),validateRow=new Function('row',glossBlock+'\nreturn scGlossaryValidRow(row)');check(gloss.format==='sc-world-glossary-v1'&&Array.isArray(gloss.order)&&Array.isArray(gloss.hidden)&&Array.isArray(gloss.edits)&&gloss.edits.every(x=>typeof x.id==='string'&&validateRow(x.row))&&defs.length>0,'Public glossary malformed')}
  publicCounts={revision:p.revision,probabilities:Object.keys(prob?.values||{}).length,preferences:Object.keys(pref?.values||{}).length,gradeRows:Object.keys(birth?.rows||{}).length}
 }
 return {catalog:cat.entries.length,runtimeRoundTrips:checked,settingsChecked:settings.length,settingsWithSingleValidOverride:accepted,gradeTypes:grades.length,gradeCases,groupRejections:rejected.length,sourceGate:true,publicCounts}
}
if(typeof require==='function'&&require.main===module){
 const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..');
 console.log(JSON.stringify(runEditorContract(fs.readFileSync(path.join(root,'index.html'),'utf8'),fs.readFileSync(path.join(root,'probability-editor.html'),'utf8'),JSON.parse(fs.readFileSync(path.join(root,'public-settings.json'),'utf8'))),null,2))
}
