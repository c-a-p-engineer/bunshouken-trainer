export interface FeedbackOptions {auto:boolean;sound:boolean;haptic:boolean}
const key='bunshouken-trainer:feedback:v1'
const defaults:FeedbackOptions={auto:true,sound:true,haptic:true}
export function loadFeedback():FeedbackOptions {
  try {const x=JSON.parse(localStorage.getItem(key)??'{}') as Partial<FeedbackOptions>;return {auto:typeof x.auto==='boolean'?x.auto:defaults.auto,sound:typeof x.sound==='boolean'?x.sound:defaults.sound,haptic:typeof x.haptic==='boolean'?x.haptic:defaults.haptic}}catch{return {...defaults}}
}
export function saveFeedback(options:FeedbackOptions):void {try{localStorage.setItem(key,JSON.stringify(options))}catch{/* works for this session */}}
let context:AudioContext|undefined
export function playFeedback(correct:boolean,options:FeedbackOptions):void {
  if(options.haptic){try{if(typeof navigator.vibrate==='function')navigator.vibrate(correct?35:[35,45,35])}catch{/* device may not support vibration */}}
  if(!options.sound)return
  try{
    if(!context){const Audio=window.AudioContext??(window as Window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;if(!Audio)return;context=new Audio()}
    const ctx=context
    const play=()=>{
      const notes=correct?[660,880,1100]:[350,230]
      notes.forEach((freq,i)=>{const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+i*.075;osc.type=correct?'sine':'triangle';osc.frequency.setValueAtTime(freq,t);gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(.055,t+.008);gain.gain.exponentialRampToValueAtTime(.001,t+.11);osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+.12);osc.onended=()=>{osc.disconnect();gain.disconnect()}})
    }
    if(ctx.state==='running')play();else void ctx.resume().then(play).catch(()=>{})
  }catch{/* visual feedback remains available */}
}
