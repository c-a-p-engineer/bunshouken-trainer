export type Difficulty = 1 | 2 | 3
type EvidenceQuestion = { id: string; category: string; difficulty: number }
type EvidenceAttempt = { questionId: string; answeredAt: number; correct: boolean; selfScore?: unknown }

function dateKey(t: number) {
  const d=new Date(t)
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

export type StudyLoad = { level: Difficulty; stretch: boolean }

export const STARTING_LOAD: StudyLoad = { level: 1, stretch: false }

/**
 * Conservative practice heuristic, not a cognitive-load measurement or an exam score.
 * Evaluate the first attempt on each local day; immediate corrections do not inflate the estimate.
 */
export function estimateStudyLoad(questions: readonly EvidenceQuestion[], attempts: readonly EvidenceAttempt[], now=Date.now()): Map<string,StudyLoad> {
  const bank=new Map(questions.map(q=>[q.id,q]))
  const firstOfDay=new Set<string>()
  const byCategory=new Map<string,{id:string;difficulty:number;correct:boolean}[]>()
  const ordered=attempts.filter(a=>!a.selfScore&&Number.isFinite(a.answeredAt)&&a.answeredAt<=now).sort((a,b)=>a.answeredAt-b.answeredAt)
  for(const a of ordered){
    const q=bank.get(a.questionId)
    if(!q) continue
    const key=q.id+'@'+dateKey(a.answeredAt)
    if(firstOfDay.has(key)) continue
    firstOfDay.add(key)
    const list=byCategory.get(q.category)??[]
    const old=list.findIndex(x=>x.id===q.id)
    if(old!==-1) list.splice(old,1)
    list.push({id:q.id,difficulty:q.difficulty,correct:a.correct})
    if(list.length>8) list.shift()
    byCategory.set(q.category,list)
  }
  return new Map([...byCategory].map(([category,history]):[string,StudyLoad]=>{
    const warranted=(at:Difficulty)=>{
      const sample=history.filter(q=>q.difficulty>=at).slice(-4)
      return sample.length===4&&sample.filter(q=>q.correct).length>=3&&sample[sample.length-1]?.correct===true
    }
    const recentHigh=history.filter(q=>q.difficulty>=2).slice(-2)
    const needsLower=recentHigh.length===2&&recentHigh.every(q=>!q.correct)
    const level=needsLower?1:warranted(2)?3:warranted(1)?2:1
    const last=history.slice(-2)
    const stretch=!needsLower&&level<3&&last.length===2&&last.every(q=>q.correct&&q.difficulty>=level)
    return [category,{level,stretch}]
  }))
}
