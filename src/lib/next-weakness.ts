import type { Attempt } from './store'
export type ObjectiveExercise<C extends string>={id:string;category:C;kind:'choice'|'activity'}
export type WeaknessPlan<C extends string = import('../data/questions').CategoryId> = {
  category:C;kind:ObjectiveExercise<C>['kind'];ids:string[];reason:'wrong'|'due'
}
type DueSource=ReadonlyMap<string,{due:number}>|((id:string)=>number|undefined)

/** Return exact question IDs; lack of coverage is not evidence of a weakness. */
export function chooseWeakness<C extends string>(attempts:readonly Attempt[], items:readonly ObjectiveExercise<C>[],due:DueSource,now=Date.now()):WeaknessPlan<C>|null {
  const catalog=new Map(items.map(item=>[item.id,item]))
  const latest=new Map<string,Attempt>()
  for(const a of attempts) {
    if(!catalog.has(a.questionId)||a.selfScore||typeof a.correct!=='boolean'||!Number.isFinite(a.answeredAt)||a.answeredAt>now)continue
    if((latest.get(a.questionId)?.answeredAt??-Infinity)<=a.answeredAt)latest.set(a.questionId,a)
  }
  const categories=new Map<C,{answered:number;wrong:number}>()
  type Candidate={item:ObjectiveExercise<C>;at:number;due:number}
  const wrong:Candidate[]=[];const dueSoon:Candidate[]=[]
  for(const [id,a] of latest){
    const item=catalog.get(id)!
    const counts=categories.get(item.category)??{answered:0,wrong:0}
    counts.answered++
    if(!a.correct){counts.wrong++;wrong.push({item,at:a.answeredAt,due:a.answeredAt})}
    else{
      const n=typeof due==='function'?due(id):due.get(id)?.due
      if(n!==undefined&&Number.isFinite(n)&&n>0&&n<=now)dueSoon.push({item,at:a.answeredAt,due:n})
    }
    categories.set(item.category,counts)
  }
  const risk=(category:C)=>{const {wrong,answered}=categories.get(category)!;return (wrong+1)/(answered+2)}
  const candidates=wrong.length?wrong.sort((a,b)=>risk(b.item.category)-risk(a.item.category)||b.at-a.at||a.item.id.localeCompare(b.item.id)):dueSoon.sort((a,b)=>a.due-b.due||a.at-b.at||a.item.id.localeCompare(b.item.id))
  const first=candidates[0]?.item
  return first?{category:first.category,kind:first.kind,ids:candidates.filter(x=>x.item.category===first.category&&x.item.kind===first.kind).map(x=>x.item.id),reason:wrong.length?'wrong':'due'}:null
}
