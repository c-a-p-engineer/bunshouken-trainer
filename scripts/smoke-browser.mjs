import {spawn,spawnSync} from 'node:child_process'
import {createServer} from 'node:http'
import {readFileSync,mkdtempSync,rmSync,writeFileSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import ts from 'typescript'
const questionSource = readFileSync(new URL('../src/data/questions.ts', import.meta.url), 'utf8')
const questionJs = ts.transpileModule(questionSource,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext}}).outputText
const {QUESTIONS}=await import('data:text/javascript;base64,'+Buffer.from(questionJs).toString('base64'))
const choices=QUESTIONS.filter(q=>q.kind==='choice')
const browser=process.env.CHROME_BIN||['google-chrome','chromium','chromium-browser'].find(b=>spawnSync(b,['--version'],{stdio:'ignore'}).status===0)
if(!browser){console.log('Browser smoke skipped: Chromium/Chrome not found');process.exit(0)}
const base='/bunshouken-trainer/',root=path.resolve('dist')
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json'}
let indexMode='legacy',legacyWorker=true
const fileList=JSON.parse(readFileSync(path.join(root,'sw.js'),'utf8').match(/const FILES=(\[[^\n;]+\]);/)[1])
const legacySource=`const ROOT=self.registration.scope,CACHE='bunshouken-trainer-offline-legacy';
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(${JSON.stringify(fileList)}))));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.mode==='navigate')e.respondWith(caches.open(CACHE).then(c=>c.match(new URL('index.html',ROOT))).then(r=>r||fetch(e.request)));});`
const server=createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost')
 if(!url.pathname.startsWith(base)){res.writeHead(404).end();return}
 const target=path.resolve(root,decodeURIComponent(url.pathname.slice(base.length)||'index.html'))
 if(!target.startsWith(root+path.sep)){res.writeHead(403).end();return}
 try{
  const isIndex=target===path.join(root,'index.html')
  if(isIndex&&indexMode==='unavailable'){res.writeHead(503).end();return}
  res.writeHead(200,{'Content-Type':mime[path.extname(target)]||'application/octet-stream'})
  if(legacyWorker&&target===path.join(root,'sw.js')){res.end(legacySource);return}
  const content=readFileSync(target)
  const revision=indexMode==='updated'?'new':indexMode==='legacy'?'old':null
  res.end(isIndex&&revision?content.toString('utf8').replace('</head>','<meta name="test-deployed-revision" content="'+revision+'"></head>'):content)
 }catch{res.writeHead(404).end()}
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const url='http://127.0.0.1:'+server.address().port+base
const profile=mkdtempSync(path.join(tmpdir(),'bunshouken-browser-'))
const chrome=spawn(browser,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--remote-debugging-pipe','--no-first-run','--no-default-browser-check','--user-data-dir='+profile],{stdio:['ignore','ignore','ignore','pipe','pipe']})
let seq=0,buffer='',sessionId
const pending=new Map(),errors=[]
chrome.stdio[4].setEncoding('utf8')
chrome.stdio[4].on('data',chunk=>{
 buffer+=chunk;let pos
 while((pos=buffer.indexOf('\0'))>=0){const raw=buffer.slice(0,pos);buffer=buffer.slice(pos+1);if(!raw)continue;const m=JSON.parse(raw);if(m.id){const cb=pending.get(m.id);if(cb){pending.delete(m.id);clearTimeout(cb.timer);m.error?cb.reject(Error(JSON.stringify(m.error))):cb.resolve(m.result)}}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text+' '+(m.params.exceptionDetails.exception?.description||''))}
})
chrome.on('error',err=>{for(const p of pending.values())p.reject(err)})
function cdp(method,params={},session=true){return new Promise((resolve,reject)=>{const id=++seq;const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method))},12000);pending.set(id,{resolve,reject,timer});chrome.stdio[3].write(JSON.stringify({id,method,params,...(session&&sessionId?{sessionId}:{})})+'\0')})}
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
async function evaluate(expression){const v=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(v.exceptionDetails)throw Error(v.exceptionDetails.exception?.description||v.exceptionDetails.text);return v.result.value}
async function wait(expression,label){for(let i=0;i<80;i++){try{if(await evaluate(expression))return}catch{}await sleep(150)}throw Error('UI timeout: '+label)}
async function click(selector){await evaluate('(()=>{const e=document.querySelector('+JSON.stringify(selector)+');if(!e||e.disabled)throw Error("missing or disabled");e.click();return true})()')}
async function clickText(selector,fragment){await evaluate('(()=>{const e=[...document.querySelectorAll('+JSON.stringify(selector)+')].find(x=>x.textContent.includes('+JSON.stringify(fragment)+')&&!x.disabled);if(!e)throw Error("missing button");e.click();return true})()')}
async function chooseOption(text){await evaluate('(()=>{const e=[...document.querySelectorAll(".question-card button.option")].find(b=>b.getAttribute("aria-label")==='+JSON.stringify(text)+'&&!b.disabled);if(!e)throw Error("missing exact answer option");e.click();return true})()')}
async function capture(name){
 const dir=process.env.SCREENSHOTS_DIR
 if(!dir)return
 const {data}=await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:false})
 mkdirSync(dir,{recursive:true});writeFileSync(path.join(dir,name+'.png'),Buffer.from(data,'base64'))
}
async function width(label){const dimensions=await evaluate('({scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth})');if(dimensions.scroll>dimensions.client+1)throw Error(label+' horizontal overflow '+JSON.stringify(dimensions))}
try{
 const {targetId}=await cdp('Target.createTarget',{url:'about:blank'},false)
 sessionId=(await cdp('Target.attachToTarget',{targetId,flatten:true},false)).sessionId
 await cdp('Runtime.enable');await cdp('Page.enable')
 await cdp('Emulation.setDeviceMetricsOverride',{width:360,height:800,deviceScaleFactor:2,mobile:true})
 await cdp('Emulation.setTouchEmulationEnabled',{enabled:true})
 await cdp('Page.navigate',{url});await wait('!!document.querySelector(".play-launch")','home');await width('home 360px')
 // Seed the legacy cache, see the old HTML despite a new server version, and verify
 // activation without closing the open controlled tab, user intervention or data clearing.
 await wait('!!navigator.serviceWorker.controller','legacy worker controls the initial tab')
 const hasRevision=(rev)=>`document.querySelector('meta[name="test-deployed-revision"]')?.content===${JSON.stringify(rev)}`
 indexMode='updated'
 await cdp('Page.reload')
 await wait(hasRevision('old'),'normal reload reproduces the cached old HTML')
 await evaluate('localStorage.setItem("test-preserved-draft","答案");window.__updateWithoutReload=true')
 legacyWorker=false
 await evaluate('navigator.serviceWorker.getRegistration().then(r=>r.update()).then(()=>true)')
 await wait('caches.keys().then(keys=>keys.filter(k=>k.startsWith("bunshouken-trainer-offline-")).length===1&&!keys.includes("bunshouken-trainer-offline-legacy"))','new worker activates while old tab stays open')
 await wait('window.__updateWithoutReload===true&&('+hasRevision('old')+')','activation does not reload a live answer')
 await cdp('Page.reload')
 await wait(hasRevision('new')+'&&localStorage.getItem("test-preserved-draft")==="答案"','ordinary F5 loads the new HTML and retains local storage')
 indexMode='original'
 await wait('document.querySelectorAll(".week-stamps li").length===7','7 local days')
 await wait('!document.querySelector(".week-stamps-bar, .week-trend, progress") && document.querySelectorAll(".week-stamps li[data-active=false]").length===7 && document.querySelector(".week-stamps .study-sr").textContent.includes("未学習")','empty calendar shows no fabricated activity')
 await clickText('.mobile-dock button','記録');await wait('document.querySelectorAll(".history-pulse .week-stamps li").length===7','weekly chart on history page')
 await wait('!document.querySelector(".weakness-accuracy progress, .weakness-coverage progress, .history-pulse .week-trend")','unanswered categories have no fabricated percentage bar')
 await evaluate('(()=>{Object.defineProperty(navigator,"share",{configurable:true,value:async data=>{window._shareText=data.text;throw new DOMException("cancel","AbortError")}});Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async text=>{window._copied=text}}});return true})()')
 await click('.study-share summary');await width('share 360px')
 await wait('document.querySelector(".study-share textarea").value.includes("https://c-a-p-engineer.github.io/bunshouken-trainer/")&&!document.querySelector(".study-share textarea").value.includes("今日は")','default preview excludes progress')
 await clickText('.study-share button','コピー');await wait('window._copied?.includes("#文章検トレーナー")','copy share preview')
 await clickText('.study-share button','共有する')
 await wait('window._shareText===document.querySelector(".study-share textarea").value&&!document.querySelector(".study-share [role=status]")','share payload and cancellation')
 await click('.study-share summary')
 await clickText('.mobile-dock button','ホーム');await wait('!!document.querySelector(".play-launch")','back to study after viewing charts')
 await cdp('Emulation.setDeviceMetricsOverride',{width:430,height:844,deviceScaleFactor:2,mobile:true});await width('home 430px')
 await cdp('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});await width('home desktop');await capture('home-desktop')
 await wait('document.querySelector(".study-route-main").getBoundingClientRect().right < document.querySelector(".study-pulse").getBoundingClientRect().left','desktop two columns')
 await cdp('Emulation.setDeviceMetricsOverride',{width:360,height:800,deviceScaleFactor:2,mobile:true})
 await click('.study-route-settings summary');await clickText('.study-route-settings button','5問')
 await click('.study-route-settings summary')
 await click('.home-extras summary')
 await clickText('.play-launch button','ことばペア');await wait('!!document.querySelector(".match-board")','matching');await width('matching 360px')
 await click('.match-column:first-child button:not(:disabled)');await wait('!!document.querySelector(".match-column:nth-child(2) button:not(:disabled)")','match selection')
 await click('.match-column:nth-child(2) button:not(:disabled)');await wait('document.querySelector(".match-status")?.textContent.includes("ペア完成")||document.querySelector(".match-status")?.textContent.includes("別のカード")','match feedback')
 await click('.mobile-back');await wait('!!document.querySelector(".play-launch")','back home')
 await click('.hero-cta');await wait('!!document.querySelector(".question-card .option")','quiz');await width('quiz 360px')
 const shown=await evaluate('document.querySelector(".question-card .question-text").textContent')
 const presented=await evaluate('[...document.querySelectorAll(".question-card button.option")].map(b=>b.getAttribute("aria-label"))')
 const fixture=choices.find(q=>q.question===shown&&q.options.every(o=>presented.includes(o)))
 if(fixture?.difficulty!==1||Array.from((fixture.passage??'')+fixture.question+fixture.options.join('')).length>180)throw Error('expected a short level-one warm-up with no previous record')
 await click('.quiz-example summary')
 await wait('document.querySelector(".quiz-example[open] strong")?.textContent==="例："','example available on demand')
 await click('.quiz-example summary')
 await chooseOption(fixture.options[(fixture.answer+1)%4]);await wait('!!document.querySelector(".answered-wrong .answer-actions .primary:not(:disabled)")','wrong answer saved before retry')
 await click('.quiz-actions button');await wait('!!document.querySelector(".recall-next button")','retry action')
 await width('quiz result 360px')
 await click('.recall-next button')
 await wait('document.querySelector(".session-count")?.textContent==="1 / 1"&&document.querySelector(".question-card .question-text")?.textContent==='+JSON.stringify(shown),'only the missed question is retried')
 await wait('!document.querySelector(".quiz-example")','recall is not interrupted by example')
 await wait('document.activeElement===document.querySelector(".session-head h2")','keyboard focus follows the changed question')
 await chooseOption(fixture.options[fixture.answer])
 await wait('document.querySelector(".finish-panel h2")?.textContent==="解き直し完了！"','correct answer still auto-advances')
 await wait('!document.querySelector(".recall-next")','correct retry clears the missed-only action')
 await click('.mobile-back');await wait('!!document.querySelector(".home-resume")','home after quiz')
 await click('.study-route-settings summary');await click('.study-light-entry')
 await wait('document.querySelector(".session-head h2")?.textContent==="短い基礎問題"&&document.querySelector(".session-count")?.textContent==="1 / 1"','opt-in light question')
 await click('.mobile-back');await wait('!!document.querySelector(".home-resume")','home after light question')
 await wait('Number(document.querySelector(".pulse-total strong").textContent)>0','saved attempt on progress')
 await wait('Number(document.querySelector(".week-stamps li[data-today=true] strong")?.textContent)>0','answer updates today’s calendar')
 await clickText('.mobile-dock button','記録')
 await wait('!!document.querySelector(".weakness-accuracy progress, .weakness-coverage progress, .history-pulse .week-trend")','answered category has labeled accuracy and a line trend')
 await width('history chart 360px')
 await click('.study-share summary')
 await click('.study-share input[type=checkbox]')
 await wait('document.querySelector(".study-share textarea").value.includes("今日は")','opt-in counts')
 await click('.study-share summary');await clickText('.mobile-dock button','ホーム');await wait('!!document.querySelector(".home-resume button")','saved practice available');await click('.home-resume button');await wait('!!document.querySelector(".free-text")','writing');await width('writing 360px')
 await evaluate('(()=>{const t=document.querySelector(".free-text");const setter=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,"value").set;setter.call(t,"試験用の下書き。");t.dispatchEvent(new Event("input",{bubbles:true}));return true})()')
 await wait('[...Array(localStorage.length)].some((_,i)=>localStorage.getItem(localStorage.key(i))==="試験用の下書き。")','draft persistence')
 await clickText('.mobile-dock button','ホーム');await wait('!!document.querySelector(".pass-prep")','home from writing');await clickText('.pass-prep button','90分通し模試');await wait('document.querySelectorAll(".exam-set").length===3','exam list');await clickText('.exam-set','通し模試 C');await wait('!!document.querySelector(".exam-section-list")','exam intro');await clickText('.full-exam button','90分の模試を開始');await wait('!!document.querySelector(".exam-clock")','exam started');await width('exam 360px')
 await click('.exam-task .option');await wait('!!document.querySelector(".exam-task .mock-selected")','exam answer')
 await click('.mobile-back');await wait('!!document.querySelector(".play-launch")','exam exit');await clickText('.pass-prep button','90分通し模試');await wait('document.querySelectorAll(".exam-set").length===3','exam list again');await clickText('.exam-set','通し模試 C');await wait('!!document.querySelector(".exam-task .mock-selected")','exam answer resume')
 const dialog=()=>cdp('Page.handleJavaScriptDialog',{accept:true})
 await Promise.all([clickText('.full-exam button','提出する'),sleep(350).then(dialog)])
 await wait('document.querySelector(".exam-writing-next")?.textContent.match(/未回答・0点/g)?.length===3&&[...document.querySelectorAll(".exam-grade input")].every(e=>e.disabled&&e.value==="0")','blank essays earn 0 and cannot be graded')
 await click('.exam-writing-next button');await wait('document.activeElement?.classList.contains("exam-review")','writing next step focuses exact answer')
 await click('.mobile-back');await wait('!!document.querySelector(".offline-status")','offline status')
 await wait('!!navigator.serviceWorker.controller&&document.querySelector(".offline-status")?.textContent.includes("準備完了")','service worker activated')
 await cdp('Network.enable');await cdp('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
 await cdp('Page.reload');await wait('!!document.querySelector(".play-launch")','offline reload')
 await cdp('Emulation.setDeviceMetricsOverride',{width:320,height:720,deviceScaleFactor:2,mobile:true});await width('home 320px')
 await click('.study-route-settings summary');await width('open study settings 320px')
 await wait('[...document.querySelectorAll(".study-segment button,.study-light-entry")].every(x=>x.getBoundingClientRect().height>=44)','minimum tap targets in open study settings')
 await click('.study-route-settings summary')
 // The browser profile is isolated. Replace only this test's synthetic history.
 const seeds=choices.filter(q=>q.category==='vocab'&&q.difficulty===1).slice(0,4)
 const errorsAt2=choices.filter(q=>q.category==='vocab'&&q.difficulty===2).slice(0,2)
 const now=Date.now()
 const warm=seeds.map((q,i)=>({questionId:q.id,correct:true,answeredAt:now-20000+i*100}))
 const yesterday=new Date(now);yesterday.setDate(yesterday.getDate()-1);yesterday.setHours(12,0,0,0)
 const chartData=[...warm.map(a=>({...a,answeredAt:now})),{questionId:seeds[0].id,correct:false,answeredAt:yesterday.getTime()},{questionId:errorsAt2[0].id,correct:false,answeredAt:yesterday.getTime()+10}]
 async function seedStudyHistory(records){
  await evaluate('new Promise((resolve,reject)=>{const req=indexedDB.open("bunshouken-trainer",1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,tx=db.transaction("attempts","readwrite"),store=tx.objectStore("attempts");store.clear();for(const a of '+JSON.stringify(records)+')store.add(a);tx.oncomplete=()=>{db.close();resolve(true)};tx.onerror=()=>{db.close();reject(tx.error)}}})')
 }
 await seedStudyHistory(chartData)
 await cdp('Page.reload');await wait('document.querySelector(".pulse-total strong")?.textContent==="4"','today has four attempts')
 await wait('(()=>{const b=[...document.querySelectorAll(".week-stamps li strong")].map(e=>Number(e.textContent)||0);return b.length===7&&b[5]>0&&b[6]>b[5]&&b.slice(0,5).every(n=>n===0)})()','calendar counts distinguish yesterday and today')
 await cdp('Emulation.setDeviceMetricsOverride',{width:320,height:568,deviceScaleFactor:2,mobile:true})
 await evaluate('scrollTo(0,0)')
 const firstFold='[...document.querySelectorAll(".weak-start,.hero-cta,.study-chart-link")].length===3&&[...document.querySelectorAll(".weak-start,.hero-cta,.study-chart-link")].every(e=>{const r=e.getBoundingClientRect(),dock=document.querySelector(".mobile-dock").getBoundingClientRect();return r.height>=44&&r.top>=0&&r.bottom<=dock.top&&e.contains(document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2))})'
 await wait(firstFold,'all three primary actions visible and hittable at 320×568');await capture('home-320')
 if(process.env.BUN_SCREENSHOT_DIR){
  mkdirSync(process.env.BUN_SCREENSHOT_DIR,{recursive:true})
  const img=await cdp('Page.captureScreenshot',{format:'png'});writeFileSync(path.join(process.env.BUN_SCREENSHOT_DIR,'study-home-320.png'),Buffer.from(img.data,'base64'))
  await cdp('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false})
  const desk=await cdp('Page.captureScreenshot',{format:'png'});writeFileSync(path.join(process.env.BUN_SCREENSHOT_DIR,'study-home-1280.png'),Buffer.from(desk.data,'base64'))
  await cdp('Emulation.setDeviceMetricsOverride',{width:320,height:568,deviceScaleFactor:2,mobile:true})
 }
 await click('.weak-start')
 await wait('document.querySelector(".session-head h2")?.textContent==="弱点・復習"&&document.querySelector(".question-text")?.textContent==='+JSON.stringify(errorsAt2[0].question),'one tap starts exact wrong question')
 await clickText('.mobile-dock button','記録')
 await wait('!!document.querySelector(".weakness-accuracy progress, .weakness-coverage progress, .history-pulse .week-trend")','history uses objective latest attempts')
 await width('history chart 320px');await capture('history-320')
 if(process.env.BUN_SCREENSHOT_DIR){
  await evaluate('document.querySelector(".history-pulse").scrollIntoView({block:"start"})')
  const img=await cdp('Page.captureScreenshot',{format:'png'});writeFileSync(path.join(process.env.BUN_SCREENSHOT_DIR,'study-history-320.png'),Buffer.from(img.data,'base64'))
 }
 async function assertAdapted(records,difficulty){
  await seedStudyHistory(records)
  await cdp('Page.reload');await wait('!!document.querySelector(".study-route")','history loaded after injected trial')
  await click('.desktop-menu-btn');await wait('document.querySelectorAll(".grouped-menu section").length===3','grouped desktop menu');await clickText('.grouped-menu button','カテゴリ演習');await wait('!!document.querySelector(".category-grid .category-btn")','category study')
  await clickText('.category-grid .category-btn','語彙');await wait('!!document.querySelector(".question-card .option")','adaptive question')
  const question=await evaluate('document.querySelector(".question-card .question-text").textContent')
  const opts=await evaluate('[...document.querySelectorAll(".question-card button.option")].map(b=>b.getAttribute("aria-label"))')
  const item=choices.find(q=>q.category==='vocab'&&q.question===question&&q.options.every(o=>opts.includes(o)))
  if(item?.difficulty!==difficulty)throw Error('adaptive difficulty expected '+difficulty+' but saw '+item?.difficulty)
 }
 await cdp('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false})
 await assertAdapted(warm,2)
 await assertAdapted([...warm,...errorsAt2.map((q,i)=>({questionId:q.id,correct:false,answeredAt:now-10000+i*100}))],1)
 // Reproduce the mobile diagnostic path with a viewport shorter than the reported one.
 await cdp('Emulation.setDeviceMetricsOverride',{width:395,height:520,deviceScaleFactor:2,mobile:true})
 await cdp('Page.reload');await wait('!!document.querySelector(".study-route")','home before mobile diagnostic')
 await click('.desktop-menu-btn');await clickText('.grouped-menu button','カテゴリ演習')
 await wait('!!document.querySelector(".category-tile[data-category]")','categorized skill tiles')
 const allCategoryColors=await evaluate('[...document.querySelectorAll(".category-tile[data-category]")].map(e=>[getComputedStyle(e).getPropertyValue("--cat-ink").trim(),e.querySelector("strong")?.textContent])')
 if(allCategoryColors.length!==7||new Set(allCategoryColors.map(c=>c[0])).size!==7||allCategoryColors.some(([color,label])=>!color||!label))throw Error('missing distinct labeled subject colors')
 await clickText('.primary-nav button','ホーム');await wait('!!document.querySelector(".mobile-menu-btn")','home menu after category check')
 await click('.mobile-menu-btn');await clickText('.mobile-menu-panel button','実力診断')
 await wait('!!document.querySelector(".diagnostic-strip .category-badge")&&!!document.querySelector(".question-card button.option")','diagnostic subject badge with question')
 const initialDiagnosticText=await evaluate('document.querySelector(".question-text").textContent')
 const initialOptions=await evaluate('[...document.querySelectorAll(".question-card button.option")].map(b=>b.getAttribute("aria-label"))')
 const sample=choices.find(q=>q.question===initialDiagnosticText&&q.options.every(o=>initialOptions.includes(o)))
 if(!sample)throw Error('diagnostic fixture did not match')
 await chooseOption(sample.options[(sample.answer+1)%4])
 await wait('!!document.querySelector(".answered-wrong .answer-actions .primary:not(:disabled)")','diagnostic wrong feedback and next')
 await width('diagnostic result 395px')
 await wait('(()=>{const a=document.querySelector(".answer-actions"),e=a.querySelector(".primary"),r=e.getBoundingClientRect();return getComputedStyle(a).position!=="fixed"&&r.top>=0&&r.bottom<=innerHeight&&r.height>=44&&e.contains(document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2))})()','next remains visible and tappable after the wrong answer')
 const baselineScroll=await evaluate('scrollY')
 await cdp('Input.dispatchMouseEvent',{type:'mouseWheel',x:177,y:271,deltaX:0,deltaY:-340})
 await wait('scrollY<'+baselineScroll,'natural scrolling is not trapped after feedback')
 await evaluate('document.querySelector(".answer-actions .primary").scrollIntoView({block:"center"});true')
 const tap=await evaluate('(()=>{const r=document.querySelector(".answer-actions .primary").getBoundingClientRect();return {x:(r.left+r.right)/2,y:(r.top+r.bottom)/2}})()')
 await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[tap]})
 await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 await wait('document.querySelector(".diagnostic-strip .session-count")?.textContent==="2 / 10"','tap advances to second diagnostic question')
 // The installed worker must not pin the old HTML after an online deployment.
 await cdp('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1})
 indexMode='updated'
 await cdp('Page.navigate',{url:url+'?deployment=updated'})
 await wait(`!!navigator.serviceWorker.controller&&document.querySelector('meta[name="test-deployed-revision"]')?.content==="new"`,'active service worker serves new HTML online')
 await wait('Number(document.querySelector(".pulse-total strong")?.textContent)>0','saved attempts remain after new HTML arrives')
 indexMode='unavailable'
 await cdp('Page.navigate',{url:url+'?deployment=unavailable'})
 await wait(`!!document.querySelector(".study-route")&&document.querySelector('meta[name="test-deployed-revision"]')?.content==="new"`,'origin 503 falls back to the complete cached shell')
 if(errors.length)throw Error('Runtime errors: '+errors.join('\n'))
 console.log('Browser smoke OK: mobile 320/360/430, desktop 1280, diagnostic scroll and category colors, progress and sharing, pair game, low-load quiz, adaptive difficulty, targeted retry, saved writing, full exam resume, new HTML online and cached fallback')
}finally{
 try{await cdp('Browser.close',{},false)}catch{}
 chrome.kill();await sleep(300);server.close();rmSync(profile,{recursive:true,force:true})
}
