import type { Attempt } from './store'
export type Mastery={level:0|1|2|3;due:number;lastCorrect:boolean|null}
const DAY=86400000
/** 1日に最大1段階、正答の後に1・3・7日の復習間隔。誤答でリセット。自己評価は対象外。 */
export function masteryFor(attempts:Attempt[],id:string):Mastery{
 return summarize(attempts.filter(a=>a.questionId===id&&!a.selfScore&&Number.isFinite(a.answeredAt)))
}

function summarize(history:Attempt[]):Mastery{
 let level:0|1|2|3=0,due=0,lastCorrect:boolean|null=null,lastAdvance=-Infinity
 history.sort((a,b)=>a.answeredAt-b.answeredAt)
 for(const a of history){lastCorrect=a.correct;if(!a.correct){level=0;due=a.answeredAt;continue}if(level===0||a.answeredAt-lastAdvance>=DAY){level=Math.min(3,level+1) as 1|2|3;lastAdvance=a.answeredAt;due=a.answeredAt+[0,1,3,7][level]*DAY}}
 return {level,due,lastCorrect}
}
export function masteryIndex(attempts:readonly Attempt[]):Map<string,Mastery>{
 const byQuestion=new Map<string,Attempt[]>()
 for(const a of attempts){
  if(a.selfScore||!Number.isFinite(a.answeredAt))continue
  const group=byQuestion.get(a.questionId)
  if(group)group.push(a)
  else byQuestion.set(a.questionId,[a])
 }
 return new Map([...byQuestion].map(([id,history])=>[id,summarize(history)]))
}

export function normalizeBlank(s:string){return s.normalize('NFKC').trim().replace(/[\s、。,.]+$/g,'').replace(/^\s+/g,'')}
