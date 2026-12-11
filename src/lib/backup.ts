import type {Attempt} from './store'
export type Backup={version:2;exportedAt:string;attempts:Attempt[];local:Record<string,string>}
export function backupKey(key:string){return /^bunshouken-trainer:draft:q\d{3}(:outline)?$/.test(key)||/^bunshouken-trainer:full-mock:v1(:[BC])?$/.test(key)}
export function validateAttempts(value:unknown):Attempt[]{
 if(!Array.isArray(value)||value.length>200000)throw Error('履歴の形式が不正です')
 return value.map(x=>{if(!x||typeof x!=='object'||!(/^[qa]\d{3}$/.test(x.questionId))||typeof x.correct!=='boolean'||!Number.isFinite(x.answeredAt)||x.answeredAt<0)throw Error('履歴の項目が不正です')
 const self=x.selfScore
 if(self!==undefined&&(!self||!Number.isInteger(self.total)||self.total<1||!Number.isInteger(self.checked)||self.checked<0||self.checked>self.total))throw Error('自己採点の形式が不正です')
 return {questionId:x.questionId,correct:x.correct,answeredAt:x.answeredAt,...(self?{selfScore:{checked:self.checked,total:self.total}}:{})}
 })
}
export function mergeAttempts(current:Attempt[],incoming:Attempt[]){const key=(a:Attempt)=>JSON.stringify([a.questionId,a.answeredAt,a.correct,a.selfScore?.checked??null,a.selfScore?.total??null]);const known=new Set(current.map(key));return [...current,...incoming.filter(a=>{const k=key(a);if(known.has(k))return false;known.add(k);return true})].sort((a,b)=>a.answeredAt-b.answeredAt)}
export function collectLocal(storage:Storage){const local:Record<string,string>={};for(let i=0;i<storage.length;i++){const k=storage.key(i);if(k&&backupKey(k)){const v=storage.getItem(k);if(v!==null)local[k]=v}}return local}
export function parseBackup(value:unknown){if(!value||typeof value!=='object')throw Error('ファイルの形式が不正です');const x=value as {version?:number;attempts?:unknown;local?:unknown};const attempts=validateAttempts(x.attempts);const local:Record<string,string>={};if(x.version===2){if(!x.local||typeof x.local!=='object'||Array.isArray(x.local))throw Error('答案の形式が不正です');for(const [k,v] of Object.entries(x.local)){if(!backupKey(k)||typeof v!=='string'||v.length>500000)throw Error('答案の項目が不正です');if(k.endsWith(':outline')){const lines=JSON.parse(v);if(!Array.isArray(lines)||lines.length>10||lines.some(l=>typeof l!=='string'))throw Error('構成メモの形式が不正です')}if(k.includes(':full-mock:')){const m=JSON.parse(v);if(!m||!Number.isFinite(m.deadline)||!Number.isInteger(m.section)||m.section<0||m.section>3||typeof m.done!=='boolean'||!m.choices||!m.writing||!m.ratings||!m.paper||Object.values(m.writing).some(t=>typeof t!=='string')||Object.values(m.choices).some(t=>!Array.isArray(t)||t.some(n=>!Number.isInteger(n)||n<0||n>5))||Object.values(m.ratings).some(n=>typeof n!=='number'||!Number.isFinite(n)||n<0||n>80))throw Error('模試答案の形式が不正です')}local[k]=v}}return {attempts,local}}
