(()=>{'use strict';
const KEYS=["sc-probability-runtime-v1","sc-editor-preferences-v1","sc-birth-grade-v1","sc-world-glossary-v1"],FORMATS=['sc-runtime-v1','sc-editor-preferences-v1','sc-birth-grade-v1','sc-world-glossary-v1'],FORMAT='sc-public-settings-v1';
const EMPTY={"format":"sc-public-settings-v1","revision":0,"updatedAt":null,"data":{"sc-probability-runtime-v1":null,"sc-editor-preferences-v1":null,"sc-birth-grade-v1":null,"sc-world-glossary-v1":null}};
const canonical=v=>v===null||typeof v!=='object'?JSON.stringify(v):Array.isArray(v)?'['+v.map(canonical).join(',')+']':'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
const same=(a,b)=>canonical(a)===canonical(b);
function validate(p){if(!p||p.format!==FORMAT||!Number.isSafeInteger(p.revision)||p.revision<0||!p.data||typeof p.data!=='object'||Array.isArray(p.data)||Object.keys(p.data).length!==KEYS.length||Object.keys(p.data).some(k=>!KEYS.includes(k)))throw Error('공용 설정 형식 오류');for(let i=0;i<KEYS.length;i++){const v=p.data[KEYS[i]];if(v===null)continue;if(!v||v.format!==FORMATS[i]||typeof v!=='object'||Array.isArray(v))throw Error('공용 설정 항목 오류');if(i<2&&(!v.values||typeof v.values!=='object'||Array.isArray(v.values)))throw Error('공용 수치 형식 오류');if(i===2&&(!v.rows||typeof v.rows!=='object'||Array.isArray(v.rows)))throw Error('공용 등급 형식 오류');if(i===3&&(!Array.isArray(v.order)||!Array.isArray(v.hidden)||!Array.isArray(v.edits)))throw Error('공용 사전 형식 오류')}if(JSON.stringify(p).length>700000)throw Error('공용 설정 파일 크기 초과');return p}
function newest(a,b){return !a?b:!b?a:b.revision>=a.revision?b:a}
const CACHE='sc-public-settings-cache-v1',RESUME='sc-public-settings-resume-v1',RAW='https://raw.githubusercontent.com/ellis53712/Sailor-Chronicle/main/public-settings.json';
const preview=new URLSearchParams(location.search).get('popupEditorPreview')==='1'&&window.parent!==window;
let loaded=EMPTY,busy=false,waiting=null,started=false;
function cacheRead(){try{return validate(JSON.parse(localStorage.getItem(CACHE)||'null'))}catch{return null}}
function cacheWrite(p){try{localStorage.setItem(CACHE,JSON.stringify(p))}catch{}}
async function read(url){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);try{const res=await fetch(url,{cache:'no-store',signal:controller.signal,credentials:'omit'});if(!res.ok)throw Error('공용 설정 HTTP '+res.status);return validate(await res.json())}finally{clearTimeout(timer)}}
async function latest(){let p=null;try{p=await read(RAW+'?sc='+Date.now())}catch{try{p=await read('public-settings.json?sc='+Date.now())}catch{}}return newest(cacheRead(),p)}
window.scPublicSettingsRead=k=>loaded.data[k]??null;
window.scPublicSettingsReady=(async()=>{if(!preview)document.querySelector('main').inert=true;try{loaded=await latest()||EMPTY;if(!preview)cacheWrite(loaded)}finally{if(!preview)document.querySelector('main').inert=false}})();
window.scGameSettingsResume=()=>{try{const p=JSON.parse(sessionStorage.getItem(RESUME)||'null');sessionStorage.removeItem(RESUME);return p}catch{return null}};
window.scGameSettingsStarted=()=>{started=true};
function applyWaiting(){if(!waiting||!started||busy)return;const playback=window.scGameSettingsBeforeReload?.();if(!playback)return;try{sessionStorage.setItem(RESUME,JSON.stringify(playback))}catch{}cacheWrite(waiting);waiting=null;document.querySelector('main').inert=true;location.reload()}
async function poll(){if(busy||!started)return;busy=true;try{const p=await latest();if(p&&p.revision>loaded.revision){if(same(p.data,loaded.data)){loaded=p;waiting=null;cacheWrite(p)}else waiting=p}}catch{}finally{busy=false;applyWaiting()}}
if(!preview){setInterval(()=>void poll(),60000);setInterval(applyWaiting,1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)void poll()})}
})();