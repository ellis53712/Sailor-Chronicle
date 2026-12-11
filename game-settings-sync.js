(()=>{
'use strict';
const privateMode=new URLSearchParams(location.search).get('admin')==='1'&&window.parent===window;
if(!privateMode)return;
window.scPrivateSettingsMode=true;
document.getElementById('scGameCloud').hidden=false;
document.getElementById('scGlossaryEditorLink').hidden=false;
const CLIENT='127752009029-l0ls75cqljhckker921oltdiiih0evfh.apps.googleusercontent.com',PROJECT='127752009029',SCOPE='https://www.googleapis.com/auth/drive.file',API='https://www.googleapis.com/drive/v3',UPLOAD='https://www.googleapis.com/upload/drive/v3/files',MARK='sc-settings-sync-v1',BASE='sc-drive-sync-baseline-v1',BACKUP='sc-drive-sync-backup-v1',PICKERKEY='sc-drive-picker-key-v1';
const keys=['sc-probability-runtime-v1','sc-editor-preferences-v1','sc-birth-grade-v1','sc-world-glossary-v1'],formats=['sc-runtime-v1','sc-editor-preferences-v1','sc-birth-grade-v1','sc-world-glossary-v1'];
const el=id=>document.getElementById(id),status=m=>el('scCloudStatus').textContent=m;
const canonical=v=>v===null||typeof v!=='object'?JSON.stringify(v):Array.isArray(v)?'['+v.map(canonical).join(',')+']':'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
const same=(a,b)=>canonical(a)===canonical(b);
function validate(data){if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).length!==keys.length||Object.keys(data).some(k=>!keys.includes(k)))throw Error('지원하지 않는 동기화 데이터입니다.');for(let i=0;i<keys.length;i++){const v=data[keys[i]];if(v===null)continue;if(!v||typeof v!=='object'||Array.isArray(v)||v.format!==formats[i])throw Error('설정 형식 오류: '+keys[i]);if(i<2&&(!v.values||typeof v.values!=='object'||Array.isArray(v.values)))throw Error('개인 설정 오류');if(i===2&&(!v.rows||typeof v.rows!=='object'||Array.isArray(v.rows)))throw Error('등급 데이터 오류');if(i===3&&(!Array.isArray(v.order)||!Array.isArray(v.hidden)||!Array.isArray(v.edits)))throw Error('용어 사전 오류')}if(canonical(data).length>1500000)throw Error('설정 파일이 너무 큽니다.');return data}
function snapshot(){return validate(Object.fromEntries(keys.map(k=>[k,JSON.parse(localStorage.getItem(k)||'null')])))}
function readBase(){try{return JSON.parse(localStorage.getItem(BASE)||'null')}catch{return null}}
function saveBase(id,data,folder){localStorage.setItem(BASE,JSON.stringify({id,data,folder}))}
function restore(data){validate(data);const old=snapshot();localStorage.setItem(BACKUP,JSON.stringify({at:new Date().toISOString(),data:old}));try{for(const k of keys){if(data[k]===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(data[k]))}}catch(e){for(const k of keys){try{if(old[k]===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(old[k]))}catch{}}throw e}}
function heads(files){const used=new Set(files.flatMap(f=>Object.entries(f.appProperties||{}).filter(([k])=>/^p\d+$/.test(k)).map(([,v])=>v)));return files.filter(f=>!used.has(f.id))}
function latestHead(files){return heads(files).slice().sort((a,b)=>String(b.modifiedTime||'').localeCompare(String(a.modifiedTime||''))||String(b.id).localeCompare(String(a.id)))[0]||null}
const SESSION='sc-drive-session-v1';
function loadSession(){try{const p=JSON.parse(sessionStorage.getItem(SESSION)||'null');return p&&typeof p.token==='string'&&Number.isFinite(p.expires)&&p.expires>Date.now()?p:null}catch{return null}}
function saveSession(token,expires,folder){try{sessionStorage.setItem(SESSION,JSON.stringify({token,expires,folder}))}catch{}}
function clearSession(){try{sessionStorage.removeItem(SESSION)}catch{}}
const RESUME='sc-cloud-game-resume-v1';
let auth=loadSession(),folder=auth?.folder||'',busy=false,started=false,settled=false,waiting=null,offline=false,loaded;
try{loaded=snapshot()}catch{loaded=null}
let ready;window.scGameSettingsReady=new Promise(resolve=>ready=resolve);
const main=document.querySelector('main');const remembered=!!readBase();
function unlock(){if(!settled){settled=true;main.inert=false;ready(true)}}
function stopAuth(){auth=null;folder='';clearSession();el('scCloudCheck').disabled=true}
function controls(){el('scCloudConnect').disabled=busy;el('scCloudCheck').disabled=busy||!auth;el('scCloudOffline').disabled=busy}
function validAuth(){return auth&&auth.expires>Date.now()}
async function req(url){if(!validAuth())throw Error('Google Drive 인증 만료 · 다시 연결하세요.');const res=await fetch(url,{headers:{Authorization:'Bearer '+auth.token},cache:'no-store'});if(res.status===401){stopAuth();throw Error('Google Drive 인증 만료 · 다시 연결하세요.')}if(!res.ok)throw Error('Drive 조회 실패 '+res.status);return res}
async function list(){const files=[];let page='';do{const q=new URLSearchParams({q:"trashed = false and appProperties has { key='scSync' and value='"+MARK+"' }",fields:'nextPageToken,files(id,name,parents,modifiedTime,appProperties,size)',pageSize:'1000',spaces:'drive'});if(page)q.set('pageToken',page);const result=await(await req(API+'/files?'+q)).json();files.push(...(result.files||[]));page=result.nextPageToken||'';if(files.length>20000)throw Error('동기화 기록이 너무 많습니다.')}while(page);return files}
async function read(file){if(Number(file.size)>2000000)throw Error('클라우드 파일이 너무 큽니다.');const p=await(await req(API+'/files/'+encodeURIComponent(file.id)+'?alt=media')).json();if(p.format!==MARK)throw Error('잘못된 클라우드 설정 형식');return validate(p.data)}

function syncFolder(files,preferred){const folders=[...new Set(files.flatMap(f=>f.parents||[]))];return preferred&&folders.includes(preferred)?preferred:folders.length===1?folders[0]:null}
function changed(data){return !loaded||!same(loaded,data)}
function remember(f,data){saveBase(f.id,data,folder);saveSession(auth.token,auth.expires,folder)}
function applyWaiting(){if(!waiting||offline||busy)return;const {file,data}=waiting;
 if(started&&typeof window.scGameSettingsBeforeReload!=='function')return;
 try{const playback=started?window.scGameSettingsBeforeReload():{running:false};if(!playback){status('최신 설정 발견 · 현재 선택지·빨리 감기·디버그 종료 후 자동 적용됩니다.');return}
 if(!same(snapshot(),data))restore(data);remember(file,data);if(!same(snapshot(),data))throw Error('최신 설정 로컬 검증 실패');
 if(started)try{sessionStorage.setItem(RESUME,JSON.stringify(playback))}catch{}
 waiting=null;main.inert=true;status('최신 설정 적용 · 게임을 다시 불러옵니다.');location.reload()
 }catch(e){status('최신 설정 적용 실패: '+e.message);unlock()}
}
window.scGameSettingsResume=()=>{try{const p=JSON.parse(sessionStorage.getItem(RESUME)||'null');sessionStorage.removeItem(RESUME);return p}catch{return null}};
window.scGameSettingsStarted=()=>{started=true};
async function check(){if(busy||offline||!validAuth()){if(auth&&!validAuth()){stopAuth();status('인증 만료 · 최신 여부 미확인. 다시 연결하세요.')}return}
 busy=true;controls();try{const files=await list();const choice=syncFolder(files,folder);if(!choice)throw Error(files.length?'여러 폴더가 있습니다. 편집기에서 사용할 폴더를 선택한 뒤 게임으로 돌아오세요.':'클라우드 저장 기록 없음 · 편집기에서 먼저 설정을 저장하세요.');folder=choice;const f=latestHead(files.filter(x=>(x.parents||[]).includes(folder)));if(!f)throw Error('최신 클라우드 설정 없음');const data=await read(f);
 if(changed(data)||!same(snapshot(),data)){waiting={file:f,data};status('최신 클라우드 설정 발견 · 적용 준비 중')}else{waiting=null;remember(f,data);status('최신 클라우드 설정 사용 중 · '+new Date(f.modifiedTime).toLocaleString('ko-KR'));unlock()}
 }catch(e){status(e.message+' · 최신 확인 실패. 다시 연결하거나 이 기기 설정으로 계속하세요.')}finally{busy=false;controls();applyWaiting()}}
function loadGIS(){return new Promise((resolve,reject)=>{if(window.google?.accounts?.oauth2){resolve();return}const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.onload=resolve;script.onerror=()=>reject(Error('Google 인증 스크립트 로딩 실패'));document.head.append(script)})}
const gis=loadGIS().then(()=>true).catch(()=>false);
el('scCloudConnect').onclick=async()=>{if(!await gis){status('Google 인증 로딩 실패 · 새로고침하세요.');return}try{const client=google.accounts.oauth2.initTokenClient({client_id:CLIENT,scope:SCOPE,include_granted_scopes:false,callback:r=>{if(r.error){status('Google 연결 실패: '+r.error);return}if(!google.accounts.oauth2.hasGrantedAllScopes(r,SCOPE)){status('Drive 파일 접근을 허용하세요.');return}auth={token:r.access_token,expires:Date.now()+Math.max(0,(Number(r.expires_in)||3600)-60)*1000};folder='';offline=false;waiting=null;saveSession(auth.token,auth.expires,folder);void check()},error_callback:e=>status('Google 로그인 창 오류: '+e.type)});client.requestAccessToken({prompt:'select_account'})}catch(e){status(e.message)}};
el('scCloudCheck').onclick=()=>{offline=false;void check()};
el('scCloudOffline').onclick=()=>{offline=true;waiting=null;stopAuth();status('오프라인 · 이 기기 설정 사용 (최신 클라우드 확인 안 됨)');unlock();controls()};
if(auth){main.inert=true;void check()}else if(remembered){main.inert=true;status('클라우드 연결 필요 · 최신 설정 확인 전. 연결하거나 오프라인 사용을 선택하세요.')}else{status('클라우드 미연결 · 이 기기 설정 사용 중. 같은 Google 계정으로 연결하면 최신 편집 설정을 가져옵니다.');unlock()}
setInterval(()=>{if(!offline&&auth)void check()},15000);
setInterval(applyWaiting,1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!offline&&auth)void check()});controls();
})();