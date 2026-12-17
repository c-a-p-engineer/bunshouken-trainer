import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {deflateSync} from 'node:zlib'
import path from 'node:path'
const root=path.resolve('dist')
function png(size){
 const chunks=[]
 function chunk(name,data){const type=Buffer.from(name);const bytes=Buffer.concat([type,data]);let crc=0xffffffff;for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}const out=Buffer.alloc(12+data.length);out.writeUInt32BE(data.length);bytes.copy(out,4);out.writeUInt32BE((crc^0xffffffff)>>>0,8+data.length);return out}
 const header=Buffer.alloc(13);header.writeUInt32BE(size);header.writeUInt32BE(size,4);header[8]=8;header[9]=2
 const raw=Buffer.alloc(size*(1+size*3))
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const u=x/size,v=y/size;let rgb=[38,60,138];if(u>=.23&&u<.77&&v>=.24&&v<.76)rgb=[247,249,255];if(u>=.48&&u<.52&&v>=.24&&v<.76)rgb=[128,151,211];if(((u>=.29&&u<.44)||(u>=.56&&u<.71))&&[.36,.46,.56,.66].some(l=>v>=l&&v<l+.025))rgb=[64,92,169];const i=y*(1+3*size)+1+3*x;raw.set(rgb,i)}
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])
}
for(const n of [192,512])writeFileSync(path.join(root,'icon-'+n+'.png'),png(n))
const walk=(dir)=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)])
const files=walk(root).map(p=>path.relative(root,p).split(path.sep).join('/')).filter(p=>p!=='sw.js').sort()
if(!files.includes('index.html')||!files.some(p=>p.startsWith('assets/')&&p.endsWith('.js')))throw Error('PWA build missing entry')
const digest=createHash('sha256').update(readFileSync(new URL(import.meta.url)));for(const p of files){digest.update(p);digest.update(readFileSync(path.join(root,p)))}
const version=digest.digest('hex').slice(0,16)
const sw=`const PREFIX='bunshouken-trainer-offline-';const CACHE=PREFIX+'${version}';const FILES=${JSON.stringify(files)};const ROOT=self.registration.scope;
// Activate only after a complete shell is cached. Do not reload open pages;
// an in-progress answer stays on screen while future navigations use this worker.
self.addEventListener('install',event=>{event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await cache.addAll(FILES.map(file=>new Request(new URL(file,ROOT),{cache:'reload'})));
 await self.skipWaiting();
})());});
self.addEventListener('activate',event=>{event.waitUntil(Promise.all([caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))),self.clients.claim()]));});
self.addEventListener('fetch',event=>{const req=event.request;const url=new URL(req.url);if(req.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(ROOT))return;
if(req.mode==='navigate'){event.respondWith((async()=>{
 let response,networkError;
 try{response=await fetch(req,{cache:'no-cache'});if(response.status<500)return response;}catch(error){networkError=error;}
 const cache=await caches.open(CACHE);
 const offlinePage=await cache.match(new URL('index.html',ROOT));
 if(offlinePage)return offlinePage;
 if(response)return response;
 throw networkError;
})());return;}
const relative=url.href.slice(ROOT.length);if(!FILES.includes(relative))return;event.respondWith(caches.open(CACHE).then(cache=>cache.match(req)).then(hit=>hit||fetch(req)));});
self.addEventListener('message',event=>{if(event.data==='SKIP_WAITING')self.skipWaiting();});
`
writeFileSync(path.join(root,'sw.js'),sw)
console.log('Offline build '+version+': '+files.length+' files')
