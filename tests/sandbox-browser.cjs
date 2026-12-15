// Real browser smoke test: exercise actual HTML select values, UI clicks and persisted sandbox data.
const {chromium}=require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const root=path.resolve(__dirname,'..');
 const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost');const name=url.pathname==='/'?'index.html':url.pathname.slice(1);const file=path.resolve(root,name);if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return}if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return}res.setHeader('Content-Type',name.endsWith('.html')?'text/html; charset=utf-8':name.endsWith('.js')?'text/javascript; charset=utf-8':name.endsWith('.json')?'application/json':'application/octet-stream');fs.createReadStream(file).pipe(res)});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const alerts=[];page.on('dialog',async d=>{alerts.push(d.message());await d.accept()});
 await page.route('https://**/*',route=>route.abort());
 await page.addInitScript(()=>{if(localStorage.getItem('sc-graphics-quality-v1')===null){localStorage.setItem('sc-graphics-quality-v1','low');localStorage.setItem('sc-light-graphics-v1','1')}});
 // The production script is closure-scoped. Expose its real gauge renderer only in this test response.
 await page.route('http://127.0.0.1:'+server.address().port+'/',async route=>{const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),marker='function maturityGaugeMarkup(value){';assert.equal(html.split(marker).length,2);await route.fulfill({contentType:'text/html; charset=utf-8',body:html.replace(marker,'window.__testMaturityGaugeMarkup=maturityGaugeMarkup;'+marker)})});
 await page.goto('http://127.0.0.1:'+server.address().port+'/');
 await page.waitForFunction(()=>typeof document.getElementById('sandboxNew')?.onclick==='function'&&!document.querySelector('main').inert);
 assert.deepEqual(await page.locator('#graphicsQuality option').evaluateAll(options=>options.map(o=>o.value)),['high','simple']);
 assert.equal(await page.locator('#graphicsQuality').inputValue(),'simple');
 assert.equal(await page.evaluate(()=>localStorage.getItem('sc-graphics-quality-v1')),'simple');
 const click=id=>page.evaluate(id=>document.getElementById(id).click(),id);
 const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('stellar-chronicles-v01-sandbox')||'null'));
 const select=async(id,value)=>{const actual=await page.selectOption('#'+id,value);assert.deepEqual(actual,[value],id+' rejected '+value)};
 assert.equal(await page.evaluate(()=>{const msg=document.getElementById('message'),setup=document.getElementById('setup');return msg.previousElementSibling===setup&&msg.closest('section').getAttribute('aria-labelledby')==='normalSetupTitle'&&document.querySelectorAll('#message').length===1}),true,'generation message must be directly under the normal setup buttons');
 const sandboxSettings=page.locator('#sandboxSettings');
 assert.equal(await sandboxSettings.evaluate(d=>d.open),false,'sandbox setup must start closed');
 assert.equal(await page.locator('#sandboxNew').isVisible(),false);
 assert.equal(await page.locator('#bgmSettings').evaluate(d=>d.open),false);
 await sandboxSettings.locator('summary').click();
 assert.equal(await sandboxSettings.evaluate(d=>d.open),true);
 assert.equal(await page.locator('#sandboxNew').isVisible(),true);
 await sandboxSettings.locator('summary').click();
 assert.equal(await page.locator('#sandboxNew').isVisible(),false);
 await sandboxSettings.locator('summary').click();
 await click('sandboxNew');await page.waitForFunction(()=>!document.getElementById('sandboxPanel').hidden);
 // Measure actual layout only after the previously hidden game panel becomes visible.
 assert.equal(await page.locator('#game').isVisible(),true,'game panel must be visible for layout measurements');
 const symbolismStyle=await page.evaluate(()=>{const entry=document.createElement('div');entry.className='entry';entry.innerHTML='<small class="celestial-culture"><span class="seed-maturity">숙성도 32%</span> · <span class="symbolism-stat" aria-label="상징도 10/10"><span>상징도</span><span class="symbolism-lights"><i class="symbolism-light lit"></i><i class="symbolism-light lit"></i><i class="symbolism-light"></i></span></span></small>';document.getElementById('stars').append(entry);try{const base=getComputedStyle(entry.firstElementChild),label=getComputedStyle(entry.querySelector('.symbolism-stat span')),light=getComputedStyle(entry.querySelector('.symbolism-light'));return {same:['fontFamily','fontSize','fontWeight','letterSpacing','color'].every(k=>base[k]===label[k]),width:light.width,height:light.height,overlap:light.marginLeft,emptyFill:getComputedStyle(entry.querySelector('.symbolism-light:not(.lit)')).backgroundColor,litFill:light.backgroundColor,litAbove:Number(light.zIndex)>Number(getComputedStyle(entry.querySelector('.symbolism-light:not(.lit)')).zIndex),chargedRightAboveLeft:Number(getComputedStyle(entry.querySelectorAll('.symbolism-light')[1]).zIndex)>Number(light.zIndex),chargedUnmasked:getComputedStyle(entry.querySelectorAll('.symbolism-light')[1]).maskImage==='none',overlapMasked:getComputedStyle(entry.querySelector('.symbolism-light:not(.lit)')).maskImage.includes('radial-gradient'),step:entry.querySelectorAll('.symbolism-light')[1].getBoundingClientRect().left-entry.querySelector('.symbolism-light').getBoundingClientRect().left}}finally{entry.remove()}});
 assert.deepEqual(symbolismStyle,{same:true,width:'12px',height:'12px',overlap:'-5px',emptyFill:'rgba(0, 0, 0, 0)',litFill:'rgb(233, 191, 98)',litAbove:true,chargedRightAboveLeft:true,chargedUnmasked:true,overlapMasked:true,step:7});
 const gaugeGeometry=await page.evaluate(async()=>{const entry=document.createElement('div');entry.className='entry';entry.style.width='160px';entry.innerHTML='<small class="celestial-culture">'+window.__testMaturityGaugeMarkup(64)+' · <span class="symbolism-stat"><span>상징도</span><span class="symbolism-lights">'+Array.from({length:10},()=>'<i class="symbolism-light lit"></i>').join('')+'</span></span></small>';document.getElementById('stars').append(entry);const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));try{const track=entry.querySelector('.seed-maturity-track'),fill=entry.querySelector('.seed-maturity-fill'),gauge=entry.querySelector('.seed-maturity'),exact=entry.querySelector('.seed-maturity-exact');const measure=()=>({track:track.getBoundingClientRect().width,fill:fill.getBoundingClientRect().width,color:getComputedStyle(fill).fill,value:track.getAttribute('aria-valuenow'),hidden:getComputedStyle(exact).display});entry.scrollIntoView();await frame();const out=measure();for(let n=0;n<3;n++){window.scrollTo(0,document.documentElement.scrollHeight);await frame();window.scrollTo(0,0);await frame();entry.scrollIntoView();await frame();const a=measure();if(a.track!==out.track||Math.abs(a.fill-out.fill)>.01||a.color!==out.color||a.value!==out.value)throw Error('maturity gauge lost after scroll '+n)}gauge.click();out.revealed=getComputedStyle(exact).display;return out}finally{entry.remove()}});
 assert.equal(gaugeGeometry.track,42);assert.ok(Math.abs(gaugeGeometry.fill-25.6)<.15);assert.equal(gaugeGeometry.color,'rgb(181, 163, 255)');assert.equal(gaugeGeometry.value,'64.00');assert.equal(gaugeGeometry.hidden,'none');assert.notEqual(gaugeGeometry.revealed,'none');
 console.log('Real browser: narrow mobile maturity bar, repeated scroll and tap percentage');
 console.log('Real browser: symbolism icon geometry verified',JSON.stringify(symbolismStyle));
 await page.evaluate(()=>{const root=document.createElement('span');root.className='symbolism-lights';document.getElementById('stars').append(root);try{for(let n=0;n<=10;n++){root.innerHTML=Array.from({length:10},(_,i)=>'<i class="symbolism-light'+(i<n?' lit':'')+'"></i>').join('');const styles=[...root.children].map(el=>getComputedStyle(el));for(let i=0;i<10;i++){const z=Number(styles[i].zIndex);if(i<n){if(styles[i].maskImage!=='none'||i>0&&z<=Number(styles[i-1].zIndex))throw Error('charged layering '+n+' '+i);if(n<10&&z<=Number(styles[n].zIndex))throw Error('charged overlap priority '+n)}else{if(i>0&&!styles[i].maskImage.includes('radial-gradient'))throw Error('empty mask '+n+' '+i);if(i>n&&z>=Number(styles[i-1].zIndex))throw Error('empty layering '+n+' '+i);if(styles[i].backgroundColor!=='rgba(0, 0, 0, 0)')throw Error('empty fill '+n+' '+i)}}}}finally{root.remove()}});
 console.log('Real browser: symbolism stacking verified for all 11 charge levels');
 const roles=await page.locator('#sbRole option').evaluateAll(a=>a.map(o=>[o.value,o.textContent]));assert.equal(roles.length,10);
 for(const [id,label] of roles)assert.equal(label,'TYPE-'+id[0]);
 await select('sbKind','star');await select('sbStarType','G');await click('sbCreateBody');
 assert.equal((await state()).stars.length,1);
 for(const [idx,[role]] of roles.entries()){
  if(idx>0){await select('sbKind','planet');await page.locator('#sbOrbit').fill(String(1+idx*5));await click('sbCreateBody')}
  const s=await state();const body=idx===0?s.stars[0]:s.planets.at(-1);assert.ok(body);
  await select('sbGuardianBody',body.id);await select('sbGrade','7');await select('sbRole',role);await select('sbRare','없음');await select('sbAttribute','코스모스');await select('sbAttack','火');await select('sbAwake','yes');await select('sbCrystal','no');
  await click('sbCreateWarrior');
  const saved=await state();assert.notEqual(saved.pending?.type,'training','retired automatic training direction');const warrior=saved.warriors.find(w=>w.bodyId===body.id);assert.ok(warrior,role+' '+await page.locator('#sbStatus').innerText()+' '+alerts.join(' | '));assert.equal(warrior.role,role);
  for(let n=0;n<20;n++){const pending=(await state()).pending;if(!pending)break;assert.notEqual(pending.type,'training','retired automatic training direction');const open=await page.locator('#planetDialog').evaluate(d=>d.open);if(!open)break;await click('planetConfirm')}
  assert.equal((await state()).pending,null,'unresolved notice');
 }
 assert.equal(alerts.length,0,alerts.join(' | '));console.log('Real browser: all ten combat types created and saved');
 // Real SVG nodes must survive an animated frame (both high and simplified quality).
 for(const quality of ['high','simple']){
  await page.evaluate(q=>{const select=document.getElementById('graphicsQuality');select.value=q;select.dispatchEvent(new Event('change',{bubbles:true}))},quality);
  await page.locator('#sky').scrollIntoViewIfNeeded();
  const retained=await page.evaluate(()=>{const sky=document.getElementById('sky'),before=sky.querySelector('[data-sky-motion]');document.getElementById('play').click();const after=sky.querySelector('[data-sky-motion]');document.getElementById('pause').click();return !!before&&before===after&&before===sky.querySelector('[data-sky-motion]')});
  assert.equal(retained,true,'unchanged scene rebuilt on playback controls: '+quality);
  const moved=page.evaluate(()=>new Promise(resolve=>{
   const sky=document.getElementById('sky');let frames=0,checked=0;
   const finish=result=>{clearTimeout(timer);observer.disconnect();resolve(result)};
   const timer=setTimeout(()=>finish({ok:false,error:'animation timeout',frames,checked}),4500);
   const point=(node,x,y)=>new DOMPoint(x,y).matrixTransform(sky.getScreenCTM().inverse().multiply(node.getScreenCTM()));
   const observer=new MutationObserver(records=>{
    if(!records.some(r=>r.type==='attributes'&&r.attributeName==='transform'&&r.target.hasAttribute('data-sky-motion')&&sky.contains(r.target)))return;
    try{
     const labels=[...sky.querySelectorAll('[data-sky-label]')],bodies=[...sky.querySelectorAll('[data-sky-motion]:not([data-sky-label])')];
     if(labels.length<2)return;
     for(const label of labels){
      const id=label.getAttribute('data-sky-body'),body=bodies.find(n=>n.getAttribute('data-sky-body')===id),text=label.querySelector('text'),shape=body?.firstElementChild;
      if(!shape||!text)throw Error('missing body or name '+id);
      const center=point(shape,Number(shape.getAttribute('cx')||0),Number(shape.getAttribute('cy')||0));
      const name=point(text,Number(text.getAttribute('x')),Number(text.getAttribute('y')));
      const half=Math.min(270,Math.max(14,[...text.textContent].reduce((n,ch)=>n+(/[\u0000-\u007f]/.test(ch)?2.8:4.8),0)+3));
      const radius=shape.tagName.toLowerCase()==='circle'?Number(shape.getAttribute('r')):Math.hypot(shape.transform.baseVal.consolidate().matrix.a,shape.transform.baseVal.consolidate().matrix.b);
      const x=Math.max(half,Math.min(560-half,center.x)),y=Math.max(10,Math.min(305,center.y+radius+10));
      if(Math.abs(name.x-x)>.05||Math.abs(name.y-y)>.05)throw Error('label detached '+id+' '+JSON.stringify({center,name,x,y}));
      checked++
     }
     if(++frames>=3)finish({ok:true,frames,checked})
    }catch(e){finish({ok:false,error:String(e),frames,checked})}
   });
   observer.observe(sky,{attributes:true,subtree:true,attributeFilter:['transform']});document.getElementById('play').click()
  }));
  const result=await moved;assert.equal(result.ok,true,quality+' '+JSON.stringify(result));
  await click('pause')
 }
 console.log('Real browser: high/simple sky animation updates existing SVG nodes');

 // Inject storage failures through real controls; never overwrite an existing slot.
 const normalKey='stellar-chronicles-v01',sandboxKey=normalKey+'-sandbox',modeKey=normalKey+'-mode';
 await page.locator('#theme').fill('색상');
 await click('generateSystem');
 await page.waitForFunction(k=>localStorage.getItem(k)==='normal',modeKey);
 await click('pause');
 const slots=()=>page.evaluate(([n,s,m])=>[localStorage.getItem(n),localStorage.getItem(s),localStorage.getItem(m)],[normalKey,sandboxKey,modeKey]);
 const baseline=await slots();
 await page.evaluate(k=>{const original=Storage.prototype.setItem;window.__restoreSaveWrite=()=>Storage.prototype.setItem=original;Storage.prototype.setItem=function(key,value){if(key===k)throw new DOMException('test quota','QuotaExceededError');return original.call(this,key,value)}},normalKey);
 await click('save');assert.match(await page.locator('#message').innerText(),/저장 실패/);
 await click('sandboxLoad');assert.equal(await page.locator('#sandboxModeLabel').innerText(),'일반 모드');
 await click('sandboxCopy');assert.equal(await page.locator('#sandboxModeLabel').innerText(),'일반 모드');
 assert.deepEqual(await slots(),baseline);
 await page.evaluate(()=>window.__restoreSaveWrite());
 await page.evaluate(k=>{const original=Storage.prototype.setItem;window.__restoreSaveWrite=()=>Storage.prototype.setItem=original;Storage.prototype.setItem=function(key,value){if(key===k)throw new DOMException('test quota','QuotaExceededError');return original.call(this,key,value)}},sandboxKey);
 await click('sandboxLoad');assert.equal(await page.locator('#sandboxModeLabel').innerText(),'일반 모드');assert.match(await page.locator('#message').innerText(),/성계 변경 실패/);
 const after=await slots();assert.deepEqual(after.slice(1),baseline.slice(1));
 await page.evaluate(()=>window.__restoreSaveWrite());
 await click('sandboxLoad');assert.equal(await page.locator('#sandboxModeLabel').innerText(),'샌드박스 모드');
 console.log('Real browser: current and destination save failures preserve slots and mode');
 // Intercept delayed generation without using a real API or paid provider.
 await click('normalLoad');await click('pause');await click('save');
 const beforeAI=await slots();let requested=0,releaseAI,requestArrived;const delayed=new Promise(r=>{releaseAI=r}),arrived=new Promise(r=>{requestArrived=r});
 await page.route('https://sailor-chronicle.onrender.com/api/concepts',async route=>{
  if(route.request().method()!=='POST')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'content-type'}});
  const payload=route.request().postDataJSON();if(payload?.existingConcepts)return route.abort();
  requested++;requestArrived();await delayed;
  try{await route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({concepts:['빛','열','생명']})})}catch{}
 });
 try{
  await page.locator('#theme').fill('테스트용 가상 보석 공예');
  await click('generateSystem');
  await page.waitForFunction(()=>!document.getElementById('aiCancel').hidden);
  await Promise.race([arrived,new Promise((_,reject)=>setTimeout(()=>reject(Error('AI mock request missing')),5000))]);
  await click('generateSystem');await click('sandboxNew');
  assert.equal(await page.locator('#sandboxNew').isDisabled(),true);
  await click('aiCancel');assert.equal(await page.locator('#aiCancel').isHidden(),true);
  assert.equal(await page.locator('#generateSystem').isEnabled(),true);
  releaseAI();await page.waitForTimeout(100);
  assert.deepEqual(await slots(),beforeAI);
  assert.equal(await page.locator('#sandboxModeLabel').innerText(),'일반 모드');
  assert.match(await page.locator('#message').innerText(),/취소/);
  assert.equal(requested,1,'duplicate AI requests');
  console.log('Real browser: AI cancellation preserves existing saves and restores controls');
 }finally{releaseAI()}
 // Reload both modes from real storage; the non-active slot must not be rewritten.
 const savedBeforeReload=await slots();
 await page.reload();await page.waitForFunction(()=>typeof document.getElementById('sandboxNew')?.onclick==='function'&&!document.querySelector('main').inert&&document.getElementById('sandboxModeLabel').textContent==='일반 모드');
 await click('pause');
 const normalReloaded=await slots();assert.equal(JSON.parse(normalReloaded[0]).seed,JSON.parse(savedBeforeReload[0]).seed);assert.equal(normalReloaded[1],savedBeforeReload[1]);
 await click('sandboxLoad');assert.equal(await page.locator('#sandboxModeLabel').innerText(),'샌드박스 모드');
 const sandboxBeforeReload=await slots();
 await page.reload();await page.waitForFunction(()=>typeof document.getElementById('sandboxNew')?.onclick==='function'&&!document.querySelector('main').inert&&document.getElementById('sandboxModeLabel').textContent==='샌드박스 모드');
 const sandboxReloaded=await slots();assert.equal(JSON.parse(sandboxReloaded[1]).seed,JSON.parse(sandboxBeforeReload[1]).seed);assert.equal(sandboxReloaded[0],sandboxBeforeReload[0]);
 console.log('Real browser: both save slots reload independently');
 // A fresh isolated editor context cannot publish real settings. Verify the previous release draft migrates.
 const editorPage=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 try{
  await editorPage.route('https://**/*',route=>route.abort());
  await editorPage.addInitScript(({sha,id})=>{localStorage.setItem('sc-probability-editor:'+sha,JSON.stringify({[id]:8}))},{sha:'fd69b478cd0e91d15c3ff3267ff019acf69b8ab6',id:'L338C257'});
  await editorPage.goto('http://127.0.0.1:'+server.address().port+'/probability-editor.html');
  await editorPage.waitForFunction(()=>document.getElementById('syncStatus')?.textContent.includes('게임과 편집기 동기화 확인 완료'));
  await editorPage.evaluate(()=>{const input=document.getElementById('search');input.value='전투 타입 출현 가중치';input.dispatchEvent(new Event('input',{bubbles:true}))});
  const draft=editorPage.locator('#items input[aria-label="전투 타입 출현 가중치 · TYPE-F"]');assert.equal(await draft.inputValue(),'8');
  await editorPage.evaluate(()=>document.getElementById('applyGame').click());
  await editorPage.waitForFunction(()=>JSON.parse(localStorage.getItem('sc-probability-runtime-v1')||'{}').values?.L281C51===8);
  assert.match(await editorPage.locator('#scPublishStatus').innerText(),/기기에만 적용됨/);
  console.log('Real browser: editor source check, previous draft and local override verified');
 }finally{await editorPage.close()}

 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});