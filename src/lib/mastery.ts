import type { Attempt } from './store'
export type Mastery={level:0|1|2|3;due:number;lastCorrect:boolean|null}
const DAY=86400000
/** 1日に最大1段階、正答の後に1・3・7日の復習間隔。誤答でリセット。自己評価は対象外。 */
export function masteryFor(attempts:Attempt[],id:string):Mastery{
 let level:0|1|2|3=0,due=0,lastCorrect:boolean|null=null,lastAdvance=-Infinity
 const history=attempts.filter(a=>a.questionId===id&&!a.selfScore&&Number.isFinite(a.answeredAt)).sort((a,b)=>a.answeredAt-b.answeredAt)
 for(const a of history){lastCorrect=a.correct;if(!a.correct){level=0;due=a.answeredAt;continue}if(level===0||a.answeredAt-lastAdvance>=DAY){level=Math.min(3,level+1) as 1|2|3;lastAdvance=a.answeredAt;due=a.answeredAt+[0,1,3,7][level]*DAY}}
 return {level,due,lastCorrect}
}
export function normalizeBlank(s:string){return s.normalize('NFKC').trim().replace(/[\\s、。,.]+$/g,'').replace(/^\\s+/g,'')}
