import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
const src=readFileSync(new URL('../src/lib/next-weakness.ts',import.meta.url),'utf8')
const js=ts.transpileModule(src,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext}}).outputText
const {chooseWeakness}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
const bank=[['r1','reading','choice'],['r2','reading','choice'],['r3','reading','choice'],['v1','vocab','activity'],['v2','vocab','choice']].map(([id,category,kind])=>({id,category,kind}))
const row=(questionId,correct,answeredAt=100)=>({questionId,correct,answeredAt})
const pick=(h,due=new Map())=>chooseWeakness(h,bank,due,1000)
test('no invented weakness for absent, self-rated, invalid or future records',()=>{
  assert.equal(pick([]),null)
  assert.equal(pick([{...row('r1',false),selfScore:{checked:0,total:2}},row('card',false),row('r2',false,1001),row('r3',false,NaN)]),null)
})
test('successful retry clears the miss and duplicates are not counted',()=>{
  assert.equal(pick([row('r1',true,120),row('r1',false,100)]),null)
  assert.deepEqual(pick([row('r1',false,100),row('r1',false,120),row('r2',false,160)])?.ids,['r2','r1'])
})
test('risk compares distinct questions; exact IDs stay in the selected mode',()=>{
  assert.deepEqual(pick([row('r1',false,700),row('r2',true),row('r3',true),row('v1',false,400),row('v2',false,300)]),{category:'vocab',kind:'activity',ids:['v1'],reason:'wrong'})
})
test('a missed answer takes precedence over due correct answers',()=>{
  assert.deepEqual(pick([row('r1',true),row('v2',false)],()=>500)?.ids,['v2'])
})
test('only attempted, elapsed review times are eligible for due review',()=>{
  const due=new Map([['r1',{due:901}],['r2',{due:200}],['r3',{due:1001}],['v1',{due:120}],['v2',{due:0}]])
  assert.deepEqual(pick([row('r1',true),row('r2',true),row('r3',true),row('v2',true)],due),{category:'reading',kind:'choice',ids:['r2','r1'],reason:'due'})
})
