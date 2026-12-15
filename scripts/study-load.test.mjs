import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const ts=(await import('typescript')).default
const source=readFileSync(new URL('../src/lib/study-load.ts',import.meta.url),'utf8')
const js=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext}}).outputText
const {estimateStudyLoad,STARTING_LOAD}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))

const now=new Date(2026,11,15,20).getTime()
const at=(id,correct=true,day=15,hour=10)=>({questionId:id,correct,answeredAt:new Date(2026,11,day,hour).getTime()})
const bank=[
  ...Array.from({length:6},(_,i)=>({id:'a'+i,category:'vocab',difficulty:1})),
  ...Array.from({length:6},(_,i)=>({id:'b'+i,category:'vocab',difficulty:2})),
  {id:'data',category:'data',difficulty:2},
]
const estimate=(xs,category='vocab')=>estimateStudyLoad(bank,xs,now).get(category)??STARTING_LOAD

test('cold start and one correct response do not raise load',()=>{
  assert.deepEqual(estimate([]),STARTING_LOAD)
  assert.deepEqual(estimate([at('a0')]),STARTING_LOAD)
})
test('two successes permit at most a probe; four can raise the starting level',()=>{
  assert.deepEqual(estimate([at('a0'),at('a1')]),{level:1,stretch:true})
  assert.deepEqual(estimate([at('a0'),at('a1',false),at('a2'),at('a3')]),{level:2,stretch:false})
  assert.equal(estimate([at('a0'),at('a1'),at('a2'),at('a3',false)]).level,1)
})
test('two recent errors on more demanding questions reduce load',()=>{
  const practice=[at('b0'),at('b1'),at('b2'),at('b3')]
  assert.deepEqual(estimate(practice),{level:3,stretch:false})
  assert.deepEqual(estimate([...practice,at('b4',false,15,15),at('b5',false,15,16)]),STARTING_LOAD)
})
test('same-day retries do not erase the first error; next-day first answer can update it',()=>{
  const xs=[at('a0',false,14,11),at('a0',true,14,12),at('a1',true,14,13)]
  assert.deepEqual(estimate(xs),STARTING_LOAD)
  assert.deepEqual(estimate([...xs,at('a0',true,15,11)]),{level:1,stretch:true})
})
test('attempts for another category, free-writing self-assessment and future rows do not inflate levels',()=>{
  const attempts=[{...at('a0'),selfScore:{checked:5,total:5}},at('a1',true,17),at('unknown'),at('data')]
  assert.deepEqual(estimate(attempts),STARTING_LOAD)
  assert.deepEqual(estimate(attempts,'data'),STARTING_LOAD)
})

test('mastery index preserves per-item review behavior without rescanning full history',async()=>{
  const source=readFileSync(new URL('../src/lib/mastery.ts',import.meta.url),'utf8')
  const js=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext}}).outputText
  const {masteryFor,masteryIndex}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
  const data=[at('a0',true,14),at('a1',true,14),at('a0',false,13),at('a0',true,15),
    {...at('self'),selfScore:{checked:1,total:1}},{...at('invalid'),answeredAt:NaN}]
  const index=masteryIndex(data)
  assert.deepEqual(index.get('a0'),masteryFor(data,'a0'))
  assert.deepEqual(index.get('a1'),masteryFor(data,'a1'))
  assert.equal(index.has('self'),false)
  assert.equal(index.has('invalid'),false)
})
