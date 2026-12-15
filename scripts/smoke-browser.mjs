import {spawn,spawnSync} from 'node:child_process'
import {createServer} from 'node:http'
import {readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
const browser=process.env.CHROME_BIN||['google-chrome','chromium','chromium-browser'].find(b=>spawnSync(b,['--version'],{stdio:'ignore'}).status===0)
if(!browser){console.log('Browser smoke skipped: Chromium/Chrome not found');process.exit(0)}
const base='/bunshouken-trainer/',root=path.resolve('dist')
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json'}
const server=createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost')
 if(!url.pathname.startsWith(base)){res.writeHead(404).end();return}
 const target=path.resolve(root,decodeURIComponent(url.pathname.slice(base.length)||'index.html'))
 if(!target.startsWith(root+path.sep)){res.writeHead(403).end();return}
 try{res.writeHead(200,{'Content-Type':mime[path.extname(target)]||'application/octet-stream'});res.end(readFileSync(target))}catch{res.writeHead(404).end()}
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
async function width(label){const dimensions=await evaluate('({scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth})');if(dimensions.scroll>dimensions.client+1)throw Error(label+' horizontal overflow '+JSON.stringify(dimensions))}
try{
 const {targetId}=await cdp('Target.createTarget',{url:'about:blank'},false)
 sessionId=(await cdp('Target.attachToTarget',{targetId,flatten:true},false)).sessionId
 await cdp('Runtime.enable');await cdp('Page.enable')
 await cdp('Emulation.setDeviceMetricsOverride',{width:360,height:800,deviceScaleFactor:2,mobile:true})
 await cdp('Emulation.setTouchEmulationEnabled',{enabled:true})
 await cdp('Page.navigate',{url});await wait('!!document.querySelector(".play-launch")','home');await width('home 360px')
 await wait('document.querySelectorAll(".week-stamps li").length===7','7 local days')
 await evaluate('(()=>{Object.defineProperty(navigator,"share",{configurable:true,value:async data=>{window._shareText=data.text;throw new DOMException("cancel","AbortError")}});Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async text=>{window._copied=text}}});return true})()')
 await click('.study-share summary');await width('share 360px')
 await wait('document.querySelector(".study-share textarea").value.includes("https://c-a-p-engineer.github.io/bunshouken-trainer/")&&!document.querySelector(".study-share textarea").value.includes("今日は")','default preview excludes progress')
 await clickText('.study-share button','コピー');await wait('window._copied?.includes("#文章検トレーナー")','copy share preview')
 await click('.study-share summary')
 await cdp('Emulation.setDeviceMetricsOverride',{width:430,height:844,deviceScaleFactor:2,mobile:true});await width('home 430px')
 await cdp('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});await width('home desktop')
 await wait('document.querySelector(".study-route-main").getBoundingClientRect().right < document.querySelector(".study-pulse").getBoundingClientRect().left','desktop two columns')
 await cdp('Emulation.setDeviceMetricsOverride',{width:360,height:800,deviceScaleFactor:2,mobile:true})
 await click('.study-route-settings summary');await clickText('.study-route-settings button','5問')
 await click('.study-route-settings summary')
 await click('.study-share summary');await clickText('.study-share button','共有する')
 await wait('window._shareText===document.querySelector(".study-share textarea").value&&!document.querySelector(".study-share [role=status]")','share payload and cancellation')
 await click('.study-share summary')
 await clickText('.play-launch button','ことばペア');await wait('!!document.querySelector(".match-board")','matching');await width('matching 360px')
 await click('.match-column:first-child button:not(:disabled)');await wait('!!document.querySelector(".match-column:nth-child(2) button:not(:disabled)")','match selection')
 await click('.match-column:nth-child(2) button:not(:disabled)');await wait('document.querySelector(".match-status")?.textContent.includes("ペア完成")||document.querySelector(".match-status")?.textContent.includes("別のカード")','match feedback')
 await click('.mobile-back');await wait('!!document.querySelector(".play-launch")','back home')
 await click('.hero-cta');await wait('!!document.querySelector(".question-card .option")','quiz');await width('quiz 360px');await click('.question-card .option');await wait('!!document.querySelector(".answer-actions")||!!document.querySelector(".answered-right,.answered-wrong")','quiz result')
 await click('.mobile-back');await wait('!!document.querySelector(".home-resume")','home after quiz')
 await wait('Number(document.querySelector(".pulse-total strong").textContent)>0','saved attempt on progress')
 await click('.study-share summary')
 await click('.study-share input[type=checkbox]')
 await wait('document.querySelector(".study-share textarea").value.includes("今日は")','opt-in counts')
 await click('.study-share summary');await click('.home-resume button');await wait('!!document.querySelector(".free-text")','writing');await width('writing 360px')
 await evaluate('(()=>{const t=document.querySelector(".free-text");const setter=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,"value").set;setter.call(t,"試験用の下書き。");t.dispatchEvent(new Event("input",{bubbles:true}));return true})()')
 await wait('[...Array(localStorage.length)].some((_,i)=>localStorage.getItem(localStorage.key(i))==="試験用の下書き。")','draft persistence')
 await clickText('.mobile-dock button','ホーム');await wait('!!document.querySelector(".pass-prep")','home from writing');await clickText('.pass-prep button','90分通し模試');await wait('document.querySelectorAll(".exam-set").length===3','exam list');await clickText('.exam-set','通し模試 C');await wait('!!document.querySelector(".exam-section-list")','exam intro');await clickText('.full-exam button','90分の模試を開始');await wait('!!document.querySelector(".exam-clock")','exam started');await width('exam 360px')
 await click('.exam-task .option');await wait('!!document.querySelector(".exam-task .mock-selected")','exam answer')
 await click('.mobile-back');await wait('!!document.querySelector(".play-launch")','exam exit');await clickText('.pass-prep button','90分通し模試');await wait('document.querySelectorAll(".exam-set").length===3','exam list again');await clickText('.exam-set','通し模試 C');await wait('!!document.querySelector(".exam-task .mock-selected")','exam answer resume')
 await click('.mobile-back');await wait('!!document.querySelector(".offline-status")','offline status')
 await wait('!!navigator.serviceWorker.controller&&document.querySelector(".offline-status")?.textContent.includes("準備完了")','service worker activated')
 await cdp('Network.enable');await cdp('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
 await cdp('Page.reload');await wait('!!document.querySelector(".play-launch")','offline reload')
 await cdp('Emulation.setDeviceMetricsOverride',{width:320,height:720,deviceScaleFactor:2,mobile:true});await width('home 320px')
 if(errors.length)throw Error('Runtime errors: '+errors.join('\n'))
 console.log('Browser smoke OK: mobile 320/360/430, desktop 1280, progress and sharing, pair game, quiz, saved writing, full exam resume, offline reload')
}finally{
 try{await cdp('Browser.close',{},false)}catch{}
 chrome.kill();await sleep(300);server.close();rmSync(profile,{recursive:true,force:true})
}
