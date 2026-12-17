import {useEffect,useState} from 'react'
export default function OfflineStatus(){
 const [status,setStatus]=useState<'loading'|'ready'|'unsupported'|'error'>('loading')
 const [online,setOnline]=useState(navigator.onLine)
 const [waiting,setWaiting]=useState<ServiceWorker|null>(null)
 useEffect(()=>{
 const on=()=>setOnline(navigator.onLine);window.addEventListener('online',on);window.addEventListener('offline',on)
 let active=true;let reg:ServiceWorkerRegistration|undefined;let watch:(()=>void)|undefined
 if(!import.meta.env.PROD||!('serviceWorker' in navigator)){setStatus('unsupported')}else{
 navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js',{updateViaCache:'none'}).then(r=>{if(!active)return;reg=r;watch=()=>{if(!active)return;if(r.waiting)setWaiting(r.waiting);if(r.active)setStatus('ready');const w=r.installing;if(w)w.addEventListener('statechange',()=>{if(!active)return;if(w.state==='installed'){if(navigator.serviceWorker.controller)setWaiting(w)}else if(w.state==='activated'){setWaiting(null);setStatus('ready')}else if(w.state==='redundant'&&!r.active)setStatus('error')})};r.addEventListener('updatefound',watch);watch();void navigator.serviceWorker.ready.then(()=>{if(active)setStatus('ready')})}).catch(()=>{if(active)setStatus('error')})
 }
 return()=>{active=false;window.removeEventListener('online',on);window.removeEventListener('offline',on);if(reg&&watch)reg.removeEventListener('updatefound',watch)}
 },[])
 const update=()=>{if(!waiting||!window.confirm('学習中の画面を終了し、最新版に切り替えますか？ 保存済みの履歴・下書きは残ります。'))return;navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});waiting.postMessage('SKIP_WAITING')}
 return <aside className="offline-status"><span>{status==='ready'?(online?'オフライン学習の準備完了':'オフラインで学習中'):status==='loading'?'オフライン準備中':status==='error'?'オフライン準備に失敗。オンラインで再読み込みしてください。':'この環境ではオフライン機能を利用できません。'}</span>{waiting&&<button className="btn" onClick={update}>最新版に更新</button>}<details><summary>ホーム画面に追加</summary><p>Android：ブラウザのメニューから「アプリをインストール」または「ホーム画面に追加」。iPhone：Safariの共有から「ホーム画面に追加」。初回は通信が必要です。外部サイト・ChatGPT添削はオフラインでは利用できません。</p></details></aside>
}
