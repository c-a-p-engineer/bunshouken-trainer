// 問題データの検証スクリプト
// src/data/questions.ts を読み込み、以下を確認する：
// - 問題数がちょうど306問
// - id が q001〜q306 で重複なし
// - 選択式は選択肢が4つで、正解インデックスが 0〜3 の範囲内
// - 自由記述は参考解答・自己採点基準・ChatGPTプロンプトを持つ
// - カテゴリ別件数が仕様通り
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const src = readFileSync(path.join(__dirname, '..', 'src', 'data', 'questions.ts'), 'utf8')

const failures = []
const check = (cond, msg) => {
  if (!cond) failures.push(msg)
}

// kind / id / category / difficulty を簡易パースする
const blocks = src.split(/kind: '(choice|free)', id: '(q\d{3})'/).slice(1)
const questions = []
for (let i = 0; i + 2 < blocks.length; i += 3) {
  const kind = blocks[i]
  const id = blocks[i + 1]
  const body = blocks[i + 2] ?? ''
  if (!kind || !id) break
  const cat = body.match(/category: '(\w+)'/)?.[1]
  const diff = Number(body.match(/difficulty: (\d)/)?.[1])
  const options = [...body.matchAll(/options: \[([\s\S]*?)\],\n    answer:/g)]
  const answer = Number(body.match(/answer: (\d)/)?.[1])
  const hasRef = body.includes('referenceAnswer:')
  const hasRubric = body.includes('rubric:')
  const hasPrompt = body.includes('chatgptPrompt:')
  questions.push({ kind, id, cat, diff, options: options.length, answer, hasRef, hasRubric, hasPrompt, body })
}

check(questions.length === 306, `問題数が306問ではありません: ${questions.length}問`)

const ids = questions.map((q) => q.id)
check(new Set(ids).size === ids.length, 'id に重複があります')
check(
  ids.every((id, i) => id === `q${String(i + 1).padStart(3, '0')}`),
  'id が q001〜q306 の連番になっていません',
)

const expected = {"vocab":46,"grammar":50,"reading":69,"data":38,"summary":35,"letter":40,"essay":28}
for (const [cat, n] of Object.entries(expected)) {
  const count = questions.filter((q) => q.cat === cat).length
  check(count === n, `カテゴリ ${cat} の問題数が ${n} 問ではありません: ${count}問`)
}

for (const q of questions) {
  if (q.kind === 'choice') {
    // 選択肢は4つの文字列リテラル要素を持つこと
    const optBlock = q.body.match(/options: \[([\s\S]*?)\],\n    answer:/)
    const count = optBlock ? (optBlock[1].match(/'[^']*'/g) ?? []).length : 0
    check(count === 4, `${q.id}: 選択肢が4つではありません (${count}個)`)
    check(Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3, `${q.id}: 正解インデックスが不正です (${q.answer})`)
    check(q.body.includes('explanation:'), `${q.id}: 解説がありません`)
  } else {
    check(q.hasRef, `${q.id}: 参考解答がありません`)
    check(q.hasRubric, `${q.id}: 自己採点基準がありません`)
    check(q.hasPrompt, `${q.id}: ChatGPTプロンプトがありません`)
  }
  check([1, 2, 3].includes(q.diff), `${q.id}: 難易度が1〜3の範囲外です`)
  check(q.cat !== undefined, `${q.id}: カテゴリがありません`)
}

const byCat = {}
for (const q of questions) byCat[q.cat] = (byCat[q.cat] ?? 0) + 1
console.log('問題数:', questions.length)
console.log('カテゴリ別:', JSON.stringify(byCat))
console.log('選択式:', questions.filter((q) => q.kind === 'choice').length, '問 / 自由記述:', questions.filter((q) => q.kind === 'free').length, '問')

if (failures.length > 0) {
  console.error('検証失敗:')
  for (const f of failures) console.error(' -', f)
  process.exit(1)
}
console.log('検証OK: 問題データは仕様通りです。')

// 読解補助の分割を検証。TypeScript の開発依存を使って実装そのものを読み込む。
const { default: ts } = await import('typescript')
const readingSource = readFileSync(path.join(__dirname, '..', 'src', 'lib', 'reading.ts'), 'utf8')
const compiled = ts.transpileModule(readingSource, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText
const { splitReadingLines } = await import('data:text/javascript;base64,' + Buffer.from(compiled).toString('base64'))
const readingCases = [["これは一文です。次の文です。",[["これは一文です。","次の文です。"]]],["　段落です。\n\n次の段落です。",[["　段落です。"],[""],["次の段落です。"]]],["「本当？」と聞いた。彼は答えた。",[["「本当？」と聞いた。","彼は答えた。"]]],["資料（A：3.5%）を確認する。次へ。",[["資料（A：3.5%）を確認する。","次へ。"]]],["A：200人／8人\nB：300人／9人",[["A：200人／8人"],["B：300人／9人"]]],["驚いた！？しかし事実だ。",[["驚いた！？","しかし事実だ。"]]],["一文。 二文。",[["一文。"," 二文。"]]],["",[[""]]]]
for (const [input, expected] of readingCases) {
  const actual = splitReadingLines(input)
  if (JSON.stringify(actual) !== JSON.stringify(expected) || actual.map(p => p.join('')).join('\n') !== input) throw new Error('読解補助の分割に失敗: ' + input)
}
console.log('読解補助: ' + readingCases.length + ' ケース検証OK')

// 新規問題の同一設問・本文ペアの重複と選択肢の重複を確認。
const bankModule = ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText
const { QUESTIONS } = await import('data:text/javascript;base64,'+Buffer.from(bankModule).toString('base64'))
const seenContent=new Set()
for(const q of QUESTIONS){const signature=q.question+'\n'+(q.passage??'');if(Number(q.id.slice(1))>200){if(seenContent.has(signature))throw new Error('問題の重複: '+q.id);if(q.kind==='choice'&&new Set(q.options).size!==4)throw new Error('選択肢の重複: '+q.id)}seenContent.add(signature)}
console.log('追加問題の重複検査OK')

const activitySrc=readFileSync(path.join(__dirname,'..','src','data','activities.ts'),'utf8')
const activityCode=ts.transpileModule(activitySrc,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText
const {ACTIVITIES}=await import('data:text/javascript;base64,'+Buffer.from(activityCode).toString('base64'))
if(ACTIVITIES.length!==90||new Set(ACTIVITIES.map(x=>x.id)).size!==90)throw new Error('ミニ練習の件数・ID異常')
for(const q of ACTIVITIES){if(q.mode==='order'&&(q.lines.length<3||new Set(q.lines).size!==q.lines.length))throw new Error(q.id);if(q.mode==='error'&&(!q.lines[q.bad]||!q.correction))throw new Error(q.id);if(q.mode==='blank'&&(!q.template.includes('【　】')||!q.accepted.length))throw new Error(q.id);if(q.mode==='card'&&(!q.meaning||!q.example))throw new Error(q.id)}
const msrc=readFileSync(path.join(__dirname,'..','src','lib','mastery.ts'),'utf8')
const mcode=ts.transpileModule(msrc,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText
const {masteryFor,normalizeBlank}=await import('data:text/javascript;base64,'+Buffer.from(mcode).toString('base64'))
const d=86400000,id='q001',at=(t,correct=true)=>({questionId:id,correct,answeredAt:t})
if(masteryFor([at(0),at(1000),at(d),at(2*d)],id).level!==3||masteryFor([at(0),at(1000)],id).level!==1||masteryFor([at(0),at(d),at(2*d,false)],id).level!==0||masteryFor([{...at(0),selfScore:{checked:1,total:1}}],id).level!==0||normalizeBlank(' １７。 ')!=='17')throw new Error('習熟度・穴埋め検証失敗')
console.log('ミニ練習・習熟度の検証OK')

for(const q of ACTIVITIES.filter(x=>x.mode==='match')){if(q.pairs.length!==3||new Set(q.pairs.map(p=>p.left)).size!==3||new Set(q.pairs.map(p=>p.right)).size!==3||q.pairs.some(p=>!p.left||!p.right))throw new Error('ペア問題異常: '+q.id)}
console.log('ことばペア検証OK')

const examSource=readFileSync(path.join(__dirname,'..','src','data','fullMock.ts'),'utf8')
const examCode=ts.transpileModule(examSource,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText
const {FULL_EXAM, FULL_EXAM_B, FULL_EXAM_C}=await import('data:text/javascript;base64,'+Buffer.from(examCode).toString('base64'))
const examUtilSource=readFileSync(path.join(__dirname,'..','src','lib','exam.ts'),'utf8')
const examUtilCode=ts.transpileModule(examUtilSource,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText
const {estimateRows,exactSelection}=await import('data:text/javascript;base64,'+Buffer.from(examUtilCode).toString('base64'))
const examTasks=FULL_EXAM.flatMap(s=>s.tasks)
if(examTasks.reduce((n,q)=>n+q.points,0)!==200||FULL_EXAM.reduce((n,s)=>n+s.minutes,0)!==90||new Set(examTasks.map(q=>q.id)).size!==examTasks.length)throw Error('通し模試構成異常')
for(const q of examTasks){if(q.kind==='writing'&&(estimateRows(q.reference)<q.min||estimateRows(q.reference)>q.max))throw Error('参考答案行数: '+q.id);if(q.kind==='choice'&&(!q.answer.length||new Set(q.answer).size!==q.answer.length||q.answer.some(i=>!q.options[i])))throw Error('選択肢: '+q.id)}
if(!exactSelection([3,1],[1,3])||exactSelection([1],[1,3])||exactSelection([1,1],[1,3])||estimateRows('')!==0||estimateRows('あ'.repeat(23))!==2)throw Error('模試採点・行数異常')
console.log('通し模試検証OK')

for(const exam of [FULL_EXAM,FULL_EXAM_B,FULL_EXAM_C]){const qs=exam.flatMap(s=>s.tasks);if(qs.reduce((n,q)=>n+q.points,0)!==200||exam.reduce((n,s)=>n+s.minutes,0)!==90||qs.length!==8||new Set(qs.map(q=>q.id)).size!==8)throw Error('模試セット異常');for(const q of qs){if(q.kind==='writing'&&(estimateRows(q.reference)<q.min||estimateRows(q.reference)>q.max))throw Error(q.id);if(q.kind==='choice'&&(new Set(q.answer).size!==q.answer.length||q.answer.some(i=>!q.options[i])))throw Error(q.id)}}
console.log('A/B/C模試検証OK')

for(const q of QUESTIONS.filter(q=>q.kind==='free'&&q.rowLimit)){const r=estimateRows(q.referenceAnswer);if(r<q.rowLimit.min||r>q.rowLimit.max)throw Error('記述練習の行数 '+q.id)}

for(const exam of [FULL_EXAM,FULL_EXAM_B,FULL_EXAM_C]){for(const s of exam){const d=s.data;if(!d)continue;if(d.kind==='bar'&&d.rows.some(x=>!x.label||x.value<0||x.value>100))throw Error('グラフ資料異常');if(d.kind==='table'&&d.rows.some(x=>x.length!==d.headers.length))throw Error('表資料異常')}}

const {writingChecks,rubricEstimate}=await import('data:text/javascript;base64,'+Buffer.from(examUtilCode).toString('base64'))
const good=writingChecks('　あ\n　い\n　う\n　え',4,4,true)
if(!good.range||!good.structure||!good.indent||writingChecks('あ',4,4,true).range||rubricEstimate([2,1,0],60)!==30||rubricEstimate([2,-1],50)!==null)throw Error('記述形式・参考評価異常')

const backupCode=ts.transpileModule(readFileSync(path.join(__dirname,'..','src','lib','backup.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText
const {mergeAttempts,parseBackup,backupKey}=await import('data:text/javascript;base64,'+Buffer.from(backupCode).toString('base64'))
if(mergeAttempts([at(0)],[at(0),at(1)]).length!==2||parseBackup({version:1,attempts:[at(0)]}).attempts.length!==1||!backupKey('bunshouken-trainer:draft:q304:outline')||backupKey('other-site:token'))throw Error('バックアップの回帰検査異常')
let rejected=false;try{parseBackup({version:2,attempts:[],local:{'other-site:token':'x'}})}catch{rejected=true}if(!rejected)throw Error('不正キーを受理')
