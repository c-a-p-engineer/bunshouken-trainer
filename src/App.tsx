import { estimateStudyLoad, STARTING_LOAD } from './lib/study-load'
import { buildStudyShareText, summarizeStudyProgress } from './lib/study-progress'
import OfflineStatus from './OfflineStatus'
import {collectLocal,parseBackup,mergeAttempts} from './lib/backup'
import { createContext, useContext, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import FullMock, {GridPreview} from './FullMock'
import {estimateRows} from './lib/exam'
import { ACTIVITIES, type Activity, type ActivityMode } from './data/activities'
import { masteryFor, masteryIndex, normalizeBlank } from './lib/mastery'
import { splitReadingLines } from './lib/reading'
import { playFeedback, loadFeedback, saveFeedback, type FeedbackOptions } from './lib/feedback'
import {
  CATEGORIES,
  GRADES,
  QUESTIONS,
  categoryLabel,
  choiceQuestionsByCategory,
  diagnosticQuestions,
  freeQuestionsByCategory,
  questionsByCategory,
  type CategoryId,
  type ChoiceQuestion,
  type FreeQuestion,
} from './data/questions'
import {
  calcStreak,
  clearAttempts,
  loadAttempts,
  loadSettings,
  replaceAttempts,
  saveAttempt,
  saveSettings,
  type Attempt,
} from './lib/store'

const knownPracticeIds=new Set([...QUESTIONS,...ACTIVITIES].map(q=>q.id))

function CategoryBadge({id}:{id:CategoryId}) {
  return <span className="category-badge" data-category={id}>{categoryLabel(id)}</span>
}

type LabMode=ActivityMode|'mixed'|'due'
type Tab = 'home' | 'diagnostic' | 'quiz' | 'practice' | 'writing' | 'history' | 'settings' | 'lessons' | 'review' | 'mock' | 'lab' | 'fullmock'

const TABS: { id: Tab; label: string }[] = [
  { id: 'home', label: 'ホーム' },
  { id: 'diagnostic', label: '実力診断' },
  { id: 'mock', label: 'ミニ模試' },
  { id: 'fullmock', label: '90分通し模試' },
  { id: 'lessons', label: '攻略ノート' },
  { id: 'lab', label: 'ミニ練習' },
  { id: 'quiz', label: '一問一答' },
  { id: 'practice', label: 'カテゴリ演習' },
  { id: 'writing', label: '読解・記述' },
  { id: 'review', label: '定着・復習' },
  { id: 'history', label: '履歴・弱点' },
  { id: 'settings', label: '設定' },
]

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function latestAttempts(attempts: Attempt[]): Map<string, Attempt> {
  const latest = new Map<string, Attempt>()
  for (const a of attempts) if ((latest.get(a.questionId)?.answeredAt ?? -Infinity) <= a.answeredAt) latest.set(a.questionId, a)
  return latest
}
const MOBILE_TABS: {id: Tab; icon: string; label: string}[] = [
  {id:'home', icon:'⌂', label:'ホーム'}, {id:'quiz', icon:'▶', label:'演習'},
  {id:'lab', icon:'▦', label:'ミニ練習'}, {id:'writing', icon:'✎', label:'記述'},
  {id:'review', icon:'↺', label:'復習'}, {id:'history', icon:'▥', label:'記録'},
]
const MOBILE_ICONS: Partial<Record<Tab,string>>={
 home:'M3 10l9-7 9 7v10H15v-6H9v6H3z', quiz:'M8 5l12 7-12 7z',
 practice:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 writing:'M4 20l4-1 12-12-3-3L5 16z M14 7l3 3',
 review:'M4 10a8 8 0 1 1 2 8 M4 4v6h6',
 history:'M4 20V12h4v8z M10 20V8h4v12z M16 20V4h4v16z',
 settings:'M4 7h16 M4 12h16 M4 17h16 M8 5v4 M16 10v4 M10 15v4',
 mock:'M6 3h12v18H6z M9 8h6 M9 12h6 M9 16h4',
 diagnostic:'M4 5h16v14H4z M7 15l4-5 3 3 3-4',
 lessons:'M3 5h8l1 2 1-2h8v14h-8l-1 2-1-2H3z M12 7v12', lab:'M4 4h16v16H4z M8 12h8 M12 8v8'
}
function NavIcon({tab}:{tab:Tab}) {return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={MOBILE_ICONS[tab]??MOBILE_ICONS.home}/></svg>}
type StudySize=1|3|5|10
type StudyStyle='mixed'|'short'|'new'
type StudyPlan={size:StudySize;style:StudyStyle}
function loadStudyPlan():StudyPlan{try{const p=JSON.parse(localStorage.getItem('bunshouken-trainer:study-plan:v1')??'{}');return {size:[1,3,5,10].includes(p.size)?p.size:3,style:['mixed','short','new'].includes(p.style)?p.style:'mixed'}}catch{return {size:3,style:'mixed'}}}
function isShortQuestion(q:ChoiceQuestion){return Array.from((q.passage??'')+q.question+q.options.join('')).length<=180}
function createStudyPool(attempts:Attempt[],plan:StudyPlan,review=false,category?:CategoryId,light=false){
  const latest=latestAttempts(attempts)
  const now=Date.now()
  const choices=QUESTIONS.filter((q):q is ChoiceQuestion=>q.kind==='choice'&&(!category||q.category===category))
  const levels=estimateStudyLoad(choices,review?[]:attempts,now)
  const mastery=masteryIndex(attempts)
  const dueIds=new Set(choices.filter(q=>latest.has(q.id)&&(mastery.get(q.id)?.due??0)<=now).map(q=>q.id))
  const pool=choices.filter(q=>review?dueIds.has(q.id):(plan.style!=='new'||!latest.has(q.id))&&((plan.style!=='short'&&!light)||isShortQuestion(q))&&(!light||q.difficulty===1))
  const rank=(q:ChoiceQuestion)=>{
    if(review) return latest.get(q.id)?.correct===false?0:1
    const target=(levels.get(q.category)??STARTING_LOAD).level
    const load=q.difficulty>target?3+(q.difficulty-target):target-q.difficulty
    const recency=!latest.has(q.id)?0:dueIds.has(q.id)?1:2
    return load*3+recency
  }
  const ranks=new Map(pool.map(q=>[q.id,rank(q)]))
  const priority=(q:ChoiceQuestion)=>ranks.get(q.id)??0
  const remaining=shuffle(pool).sort((a,b)=>priority(a)-priority(b))
  const selected:ChoiceQuestion[]=[],usedPassages=new Set<string>(),usedCategories=new Set<CategoryId>()
  while(remaining.length&&selected.length<plan.size){
    const unique=(q:ChoiceQuestion)=>!q.passage||!usedPassages.has(q.passage)
    const first=remaining.find(unique)
    if(!first) break
    let i=remaining.findIndex(q=>priority(q)===priority(first)&&unique(q)&&!usedCategories.has(q.category))
    if(i<0)i=remaining.indexOf(first)
    const q=remaining.splice(i,1)[0];selected.push(q);usedCategories.add(q.category);if(q.passage)usedPassages.add(q.passage)
  }
  selected.push(...remaining.slice(0,plan.size-selected.length))
  if(!review&&!light&&plan.style==='mixed'&&selected.length>=3){
    const alreadyChallenging=selected.some(q=>q.difficulty>(levels.get(q.category)??STARTING_LOAD).level)
    for(let i=selected.length-1;i>=1&&!alreadyChallenging;i--){
      const base=selected[i]
      const target=levels.get(base.category)??STARTING_LOAD
      if(!target.stretch) continue
      const challenge=remaining.find(q=>q.category===base.category&&q.difficulty===target.level+1&&!latest.has(q.id)&&!selected.some(x=>x.id===q.id||q.passage&&q.passage===x.passage))
      if(challenge){selected[i]=challenge;break}
    }
  }
  if(!review){
    selected.sort((a,b)=>a.difficulty-b.difficulty)
    const first=selected[0]
    if(plan.style==='mixed'&&first&&!isShortQuestion(first)){
      // A low difficulty tag can still mean a long passage. Keep it in the
      // round when a short item at the same difficulty can go first.
      const prior=selected.findIndex(q=>q.difficulty===first.difficulty&&isShortQuestion(q))
      if(prior>0)[selected[0],selected[prior]]=[selected[prior],selected[0]]
      else{
        const warm=remaining.find(q=>q.difficulty===first.difficulty&&isShortQuestion(q)&&!selected.some(x=>x.id===q.id||q.passage&&q.passage===x.passage))
        if(warm)selected[0]=warm
      }
    }
  }
  return selected
}
function StudyPicker({plan,onChange,showStyle=true}:{plan:StudyPlan;onChange:(p:StudyPlan)=>void;showStyle?:boolean}){
  return <div className="study-picker"><div className="study-picker-label">今回の問題数</div><div className="study-segment" role="group" aria-label="問題数">{([1,3,5,10] as StudySize[]).map(n=><button key={n} aria-pressed={plan.size===n} onClick={()=>onChange({...plan,size:n})} className={plan.size===n?'selected':''}><strong>{n}問</strong><small>{n===1?'軽め':n===3?'短め':n===5?'標準':'じっくり'}</small></button>)}</div>{showStyle&&<><div className="study-picker-label">出題スタイル</div><div className="study-segment styles" role="group" aria-label="出題スタイル">{([{id:'mixed',label:'おまかせ'},{id:'short',label:'短文中心'},{id:'new',label:'未回答のみ'}] as {id:StudyStyle;label:string}[]).map(t=><button key={t.id} aria-pressed={plan.style===t.id} className={plan.style===t.id?'selected':''} onClick={()=>onChange({...plan,style:t.id})}>{t.label}</button>)}</div></>}</div>
}
function RoundProgress({answers,total}:{answers:boolean[];total:number}){return <div className="round-progress" aria-label={`回答 ${answers.length}/${total}問、正解 ${answers.filter(Boolean).length}問`}>{Array.from({length:total},(_,i)=><span key={i} className={i>=answers.length?'pending':answers[i]?'right':'wrong'} aria-hidden="true">{i>=answers.length?'·':answers[i]?'✓':'×'}</span>)}</div>}
function SessionSummary({questions,answers}:{questions:ChoiceQuestion[];answers:boolean[]}){
  const score=answers.filter(Boolean).length
  let best=0,run=0;for(const x of answers){run=x?run+1:0;best=Math.max(best,run)}
  return <div className={'round-summary '+(score===answers.length&&score>0?'perfect':'')}><span className="round-summary-label">{score===answers.length&&score>0?'全問正解！':'今回の学習結果'}</span><div className="round-score">{score}<small> / {answers.length} 問正解</small></div><RoundProgress answers={answers} total={answers.length}/><p>{best>=2&&<>最高 {best} 連続正解 · </>}{new Set(questions.slice(0,answers.length).map(q=>q.category)).size} 分野を練習</p></div>
}
function todayCount(attempts: Attempt[]): number {
  const today = new Date().toDateString()
  return attempts.filter((a) => new Date(a.answeredAt).toDateString() === today).length
}

const ReadingContext=createContext<{enabled:boolean;change:(value:boolean)=>void;exam:boolean}>({enabled:true,change:()=>{},exam:false})
const READING_KEY='bunshouken-trainer:reading-aid:v1'
function loadReadingAid(){try{return localStorage.getItem(READING_KEY)!=='off'}catch{return true}}
function ReadingToggle({compact=false}:{compact?:boolean}){
  const {enabled,change,exam}=useContext(ReadingContext)
  return <button type="button" className={'reading-toggle'+(compact?' compact':'')+(enabled?' active':'')} aria-pressed={enabled} aria-label={'一文表示 '+(enabled?'オン':'オフ')+(exam?'（模試のみ）':'')} onClick={()=>change(!enabled)}><span className="reading-toggle-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 6h16M4 12h12M4 18h16"/><path d="M19 10v4"/></svg></span><span>一文表示</span><strong>{enabled?'ON':'OFF'}</strong></button>
}
function ReadingPassage({text,onJump}:{text:string;onJump?:()=>void}){
  const {enabled,exam}=useContext(ReadingContext)
  const groups=useMemo(()=>splitReadingLines(text),[text])
  const panelRef=useRef<HTMLDivElement>(null)
  const [focus,setFocus]=useState<string|null>(null)
  useEffect(()=>setFocus(null),[text,enabled])
  return <div className="reading-block" ref={panelRef}>
    <div className="reading-toolbar"><span className="reading-label">本文・資料</span><ReadingToggle/>{onJump&&<button className="reading-jump" onClick={onJump}>設問へ ↓</button>}</div>
    {exam&&enabled&&<p className="reading-exam-note">読解補助ON（本番では使えません）</p>}
    {enabled?<div className="passage sentence-passage" aria-label="一文ずつ表示">{groups.map((group,p)=> <div key={p} className={'sentence-paragraph'+(group.length===1&&group[0]===''?' sentence-empty':'')}>{group.map((line,i)=>{const id=p+':'+i;return <span key={id} className={'sentence-line'+(focus===id?' sentence-focused':'')} {...(line.trim()?{role:'button',tabIndex:0,'aria-pressed':focus===id,onClick:()=>setFocus(v=>v===id?null:id),onKeyDown:(e:KeyboardEvent<HTMLSpanElement>)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setFocus(v=>v===id?null:id)}}}:{})}>{line}</span>})}</div>)}</div>:<div className="passage reading-passage" aria-label="原文表示">{text}</div>}
    {enabled&&<p className="reading-hint">一文をタップすると目印を付けられます。原文は変更しません。</p>}
  </div>
}
const FeedbackContext=createContext<{options:FeedbackOptions;change:(next:FeedbackOptions)=>void}>({options:{auto:true,sound:true,haptic:true},change:()=>{}})
function FeedbackControls({compact=false}:{compact?:boolean}) {
  const {options,change}=useContext(FeedbackContext)
  return <div className={compact?'feedback-controls compact':'feedback-controls'}>
    <label><input type="checkbox" checked={options.auto} onChange={e=>change({...options,auto:e.target.checked})}/>正解時に自動で次問</label>
    <label><input type="checkbox" checked={options.sound} onChange={e=>change({...options,sound:e.target.checked})}/>効果音</label>
    <label><input type="checkbox" checked={options.haptic} onChange={e=>change({...options,haptic:e.target.checked})}/>振動</label>
    {!compact&&<p className="skill-note">音は回答操作の直後に再生します。振動は対応機器のみ（iPhoneのSafariは非対応）。自動送りをオフにすれば、毎問の解説をゆっくり読めます。</p>}
  </div>
}
export default function App() {
  const [tab, setTab] = useState<Tab>('home')
  const [labMode,setLabMode]=useState<LabMode|null>(null)
  const [practiceCategory,setPracticeCategory]=useState<CategoryId|null>(null)
  const openPractice=(category:CategoryId)=>{setPracticeCategory(category);setMenuOpen(false);setEditing(false);setTab('practice');window.scrollTo(0,0)}
  const openLab=(mode:LabMode)=>{setLabMode(mode);setEditing(false);setMenuOpen(false);setTab('lab');window.scrollTo(0,0)}
  const [feedback,setFeedback]=useState(loadFeedback)
  const [studyPlan,setStudyPlan]=useState(loadStudyPlan)
  const [lightStart,setLightStart]=useState(false)
  const changeStudyPlan=(p:StudyPlan)=>{setStudyPlan(p);try{localStorage.setItem('bunshouken-trainer:study-plan:v1',JSON.stringify(p))}catch{/* session only */}}
  const [editing,setEditing]=useState(false)
  const [readingAid,setReadingAid]=useState(loadReadingAid)
  const [mockReadingAid,setMockReadingAid]=useState(false)
  const changeReadingAid=(value:boolean)=>{if(tab==='mock'){setMockReadingAid(value);return}setReadingAid(value);try{localStorage.setItem(READING_KEY,value?'on':'off')}catch{/* session only */}}
  const [menuOpen,setMenuOpen]=useState(false)
  const focusMode=['quiz','review','diagnostic','practice','mock','lab','fullmock'].includes(tab)
  const readingScreen=(focusMode&&tab!=='lab'&&tab!=='fullmock')||tab==='writing'
  const changeFeedback=(next:FeedbackOptions)=>{setFeedback(next);saveFeedback(next)}
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [historyReady, setHistoryReady] = useState(false)
  const [grade, setGrade] = useState<string>('2級')

  useEffect(() => {
    let current=true
    setGrade(loadSettings().grade)
    void loadAttempts().then(data=>{if(current)setAttempts(data)}).finally(()=>{if(current)setHistoryReady(true)})
    return ()=>{current=false}
  }, [])

  const recordAttempt = useCallback(async (attempt: Attempt) => {
    await saveAttempt(attempt)
    setAttempts((prev) => [...prev, attempt])
  }, [])

  const stats = useMemo(() => {
    const total = attempts.length
    const correct = attempts.filter((a) => a.correct).length
    const rate = total > 0 ? Math.round((correct / total) * 100) : 0
    return { total, correct, rate, streak: calcStreak(attempts), today: todayCount(attempts), covered: new Set(attempts.filter(a => knownPracticeIds.has(a.questionId)).map(a => a.questionId)).size }
  }, [attempts])

  const go = (next: Tab) => { if(next==='quiz')setLightStart(false);if(next==='lab')setLabMode(null);if(next==='practice')setPracticeCategory(null);setMenuOpen(false);setEditing(false);if(next==='mock'&&tab!=='mock')setMockReadingAid(false);setTab(next); window.scrollTo({top:0,behavior:'auto'}) }
  const changeGrade = (g: string) => {
    setGrade(g)
    saveSettings({ grade: g })
  }

  return (
    <ReadingContext.Provider value={{enabled:tab==='mock'?mockReadingAid:readingAid,change:changeReadingAid,exam:tab==='mock'}}>
    <FeedbackContext.Provider value={{options:feedback,change:changeFeedback}}>
    <div className={'app screen-'+tab+(focusMode?' focus-mode':'')+(editing?' keyboard-editing':'')}
      onFocusCapture={e=>{if(e.target instanceof HTMLTextAreaElement&&!e.target.readOnly||e.target instanceof HTMLInputElement&&e.target.type==='text'&&!e.target.readOnly)setEditing(true)}}
      onBlurCapture={e=>{if(e.target instanceof HTMLTextAreaElement&&!e.target.readOnly||e.target instanceof HTMLInputElement&&e.target.type==='text'&&!e.target.readOnly)setEditing(false)}}>
      <header className="mobile-top">
        {focusMode?<button className="mobile-back" onClick={()=>{if(tab!=='mock'||window.confirm('模試画面から離れますか？ 未提出の回答は保存されません。'))go('home')}} aria-label="ホームへ戻る">‹</button>:<span className="mobile-brand"><NavIcon tab="home"/></span>}
        <div className="mobile-top-title"><strong>{focusMode?TABS.find(t=>t.id===tab)?.label:'文章検トレーナー'}</strong><small>{focusMode?'文章検 2級 · 非公式':'文章検 2級対策 · 非公式'}</small></div>
        {readingScreen&&<ReadingToggle compact/>}
        {focusMode&&tab!=='mock'&&tab!=='fullmock'?<details className="quick-settings"><summary aria-label="演出設定"><NavIcon tab="settings"/></summary><div className="quick-settings-panel"><strong>演出設定</strong><FeedbackControls/></div></details>:!focusMode?<button className="mobile-menu-btn" aria-expanded={menuOpen} aria-controls="mobile-menu-panel" onClick={()=>setMenuOpen(v=>!v)}><NavIcon tab="settings"/>メニュー</button>:null}
      </header>
      {menuOpen&&!focusMode&&<div className="mobile-menu-panel" id="mobile-menu-panel">{TABS.filter(t=>!MOBILE_TABS.some(m=>m.id===t.id)).map(t=><button key={t.id} onClick={()=>go(t.id)} className="btn"><NavIcon tab={t.id}/>{t.label}</button>)}</div>}
      <header className="header">
        <h1>文章検トレーナー</h1>
        <p className="subtitle">文章読解・作成能力検定（文章検）2級対策・非公式学習アプリ</p>
        <p className="disclaimer">
          このアプリは非公式の学習用アプリです。公益財団法人日本漢字能力検定協会とは関係ありません。
          公式情報は{' '}
          <a href="https://www.kanken.or.jp/bunshouken/" target="_blank" rel="noreferrer">
            文章検 公式サイト
          </a>
          {' '}をご確認ください。
        </p>
      </header>

      <nav className="tabs" aria-label="メニュー">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={tab === t.id ? 'tab active' : 'tab'}
            aria-current={tab === t.id ? 'page' : undefined}
            onClick={() => go(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <nav className="mobile-dock" aria-label="スマートフォン用メニュー">
        {MOBILE_TABS.map(t => <button key={t.id} className={tab===t.id?'dock-item active':'dock-item'} aria-current={tab===t.id?'page':undefined} onClick={()=>go(t.id)}><NavIcon tab={t.id}/>{t.label}</button>)}
      </nav>
      <main className="main" id="main-content">
        {!historyReady&&<p role="status">この端末の学習履歴を読み込み中…</p>}
        {historyReady&&<>
        {tab === 'home' && (
          <HomeView stats={stats} attempts={attempts} go={go} plan={studyPlan} onPlan={changeStudyPlan} openLab={openLab} openLight={()=>{go('quiz');setLightStart(true)}}/>
        )}
        {tab === 'diagnostic' && <DiagnosticView onRecord={recordAttempt} />}
        {tab === 'mock' && <MockView go={go} onRecord={recordAttempt} />}
        {tab === 'fullmock' && <FullMock onExit={()=>go('home')}/>}
        {tab === 'quiz' && <QuizView key={lightStart?'quiz-light':'quiz'} initialLight={lightStart} attempts={attempts} onRecord={recordAttempt} go={go} plan={studyPlan}/>}
        {tab === 'review' && <QuizView key="review" review attempts={attempts} onRecord={recordAttempt} go={go} plan={studyPlan}/>}
        {tab === 'lessons' && <LessonsView go={go} />}
        {tab === 'practice' && <PracticeView onRecord={recordAttempt} attempts={attempts} plan={studyPlan} onPlan={changeStudyPlan} initialCategory={practiceCategory}/>}
        {tab === 'writing' && <WritingView onRecord={recordAttempt} openLab={openLab}/>}
        {tab === 'lab' && <ActivityView attempts={attempts} onRecord={recordAttempt} initialMode={labMode} go={go} size={studyPlan.size}/>}
        {tab === 'history' && (
          <HistoryView
            attempts={attempts}
            go={go}
            openPractice={openPractice}
            onClear={async () => {
              await clearAttempts()
              setAttempts([])
            }}
            onImport={async (list) => {
              await replaceAttempts(list)
              setAttempts(list)
            }}
          />
        )}
        {tab === 'settings' && (
          <SettingsView grade={grade} onGradeChange={changeGrade} />
        )}
        </>}
      </main>

      <footer className="footer">
        <p>
          文章読解・作成能力検定（文章検）は公益財団法人日本漢字能力検定協会が実施する検定です。
          問題はすべてオリジナルです。公式の過去問・問題例の転載はしていません。
        </p>
        <p>学習履歴は端末内に保存されます。共有では、ご自身が選んだ集計と公開ページのリンクだけを渡せます。</p>
        <a href="https://www.kanken.or.jp/bunshouken/" target="_blank" rel="noreferrer">文章検公式サイト</a>
      </footer>
    </div>
    </FeedbackContext.Provider>
    </ReadingContext.Provider>
  )
}

// ================= ホーム =================

function PassPrep({attempts,go}:{attempts:Attempt[];go:(tab:Tab)=>void}){
 const latest=latestAttempts(attempts)
 const writingCats:CategoryId[]=['summary','letter','essay']
 const rows=writingCats.map(category=>({category,completed:QUESTIONS.filter(q=>q.kind==='free'&&q.category===category&&latest.get(q.id)?.selfScore).length,format:QUESTIONS.some(q=>q.kind==='free'&&q.category===category&&q.rowLimit&&latest.get(q.id)?.selfScore&&latest.get(q.id)?.correct)}))
 const known=QUESTIONS.filter(q=>q.kind==='choice'&&latest.has(q.id))
 const due=known.filter(q=>masteryFor(attempts,q.id).due<=Date.now()).length
 const next=rows.some(x=>!x.format)?{tab:'writing' as const,label:'本番行数の記述を練習',why:'要約・通信文・論説文の指定行数を確認する'}:due?{tab:'review' as const,label:'復習対象 '+due+'問に取り組む',why:'忘れかけた内容を確認する'}:{tab:'fullmock' as const,label:'通し模試で実力を確認',why:'90分で初見の問題を解き、得点と時間配分を確認する'}
 const [checks,setChecks]=useState<boolean[]>(()=>{try{const x=JSON.parse(localStorage.getItem('bunshouken-trainer:paper-check:v1')??'[]');return [0,1,2].map(i=>x[i]===true)}catch{return [false,false,false]}})
 const labels=['22字詰めの用紙で要約を練習した','手紙を指定行数・形式で書いた','四段落の論説文を指定行数内で書いた']
 const change=(i:number,checked:boolean)=>{const next=checks.map((x,j)=>j===i?checked:x);setChecks(next);try{localStorage.setItem('bunshouken-trainer:paper-check:v1',JSON.stringify(next))}catch{/* session only */}}
 return <section className="pass-prep"><div className="session-head"><h3>合格に向けた実践練習</h3></div><p>遊びで基礎を鍛え、書く力と時間配分を通し模試で確認する。</p><div className="prep-writing">{rows.map(x=><div key={x.category}><strong>{categoryLabel(x.category)}</strong><span>{x.completed}問 自己採点済み</span><span>{x.format?'本番行数練習済み':'本番行数は要練習'}</span></div>)}</div><div className="prep-next"><small>次のおすすめ</small><button className="btn primary" onClick={()=>go(next.tab)}>{next.label} →</button><small>{next.why}</small></div><button className="btn" onClick={()=>go('fullmock')}>90分通し模試・3セット</button><details><summary>紙での本番準備チェック</summary>{labels.map((x,i)=><label className="prep-check" key={x}><input type="checkbox" checked={checks[i]} onChange={e=>change(i,e.target.checked)}/>{x}</label>)}<p className="skill-note">自己記録です。公式得点・合格率の予測ではありません。</p><a href="https://www.kanken.or.jp/bunshouken/materials/example.html" target="_blank" rel="noreferrer">公式問題例・標準解答</a></details></section>
}

function StudyShare({progress}:{progress:ReturnType<typeof summarizeStudyProgress>}) {
  const [includeStats,setIncludeStats]=useState(false)
  const [status,setStatus]=useState('')
  const preview=buildStudyShareText(progress,includeStats)
  const copy=async()=>{
    try {
      if(!navigator.clipboard) throw new Error('clipboard unavailable')
      await navigator.clipboard.writeText(preview)
      setStatus('共有文をコピーしました。')
    }catch{setStatus('コピーできませんでした。共有文を選択してコピーしてください。')}
  }
  const share=async()=>{
    setStatus('')
    try{await navigator.share({text:preview})}
    catch(e){if(!(e instanceof DOMException && e.name==='AbortError'))setStatus('共有を開けませんでした。「コピー」をお試しください。')}
  }
  return <details className="study-share"><summary>共有内容を確認</summary>
    <p>自動投稿はしません。答えや点数は共有文に含めません。</p>
    {progress.weeklyTotal>0&&<label><input type="checkbox" checked={includeStats} onChange={e=>{setIncludeStats(e.target.checked);setStatus('')}}/> 学習回数を含める</label>}
    <textarea readOnly rows={3} aria-label="共有文のプレビュー" value={preview}/>
    <div className="route-actions">{typeof navigator.share==='function'&&<button className="btn primary" onClick={()=>{void share()}}>共有する</button>}<button className="btn" onClick={()=>{void copy()}}>コピー</button></div>
    {status&&<p role="status">{status}</p>}
  </details>
}

function WeekChart({days}:{days:ReturnType<typeof summarizeStudyProgress>['days']}) {
  const maxCount=Math.max(1,...days.map(day=>day.count))
  return <ol className="week-stamps" aria-label="直近7日間、日ごとの学習回数">
    {days.map((day,i)=><li key={day.date} data-active={String(day.count>0)} data-today={String(i===6)} aria-current={i===6?'date':undefined}>
      <strong title={day.count+'回'}>{day.count<1000?day.count:Math.floor(day.count/100)/10+'k'}<span className="study-sr">{day.count>=1000?'（'+day.count+'回）、':'回、'}</span></strong>
      <span className="week-stamps-track" aria-hidden="true"><span className="week-stamps-bar" style={{height:(day.count/maxCount*100)+'%'}}/></span>
      <small>{i===6?'今日':day.label}</small>
    </li>)}
  </ol>
}

function StudyRoute({attempts,plan,onPlan,go,openLab,openLight}:{attempts:Attempt[];plan:StudyPlan;onPlan:(p:StudyPlan)=>void;go:(t:Tab)=>void;openLab:(mode:LabMode)=>void;openLight:()=>void}) {
  const now=new Date()
  const progress=summarizeStudyProgress(attempts,now)
  const latest=latestAttempts(attempts)
  const mastery=useMemo(()=>masteryIndex(attempts),[attempts])
  const isDue=(id:string)=>latest.has(id)&&(mastery.get(id)?.due??0)<=now.getTime()
  const choiceDue=QUESTIONS.filter(q=>q.kind==='choice'&&isDue(q.id)).length
  const labDue=ACTIVITIES.filter(q=>q.mode==='card'?latest.get(q.id)?.correct===false:isDue(q.id)).length
  const canDraw=QUESTIONS.some(q=>q.kind==='choice'&&(plan.style!=='new'||!latest.has(q.id))&&(plan.style!=='short'||isShortQuestion(q)))
  return <>
    <section className="study-route" aria-labelledby="study-route-title">
      <div className="study-route-main">
        <span className="eyebrow">今日の学習ルート</span>
        <h2 id="study-route-title">{choiceDue+labDue?'思い出して、定着。':'まずは、小さな1セット。'}</h2>
        <p>{choiceDue+labDue?'復習の時期が来た問題から。余裕があれば次のセットへ。':'初めは基礎から。慣れた分野は、少しずつ難しい問題へ。'}</p>
        <div className="route-actions">
          {choiceDue>0&&<button className="btn primary" onClick={()=>go('review')}>選択式を復習 · {Math.min(plan.size,choiceDue)}問 →</button>}
          {labDue>0&&<button className={'btn '+(choiceDue?'':'primary')} onClick={()=>openLab('due')}>ミニ練習を復習 · {Math.min(plan.size,labDue)}問・枚 →</button>}
          <button className={'btn hero-cta '+(choiceDue+labDue?'':'primary')} onClick={()=>go('quiz')} disabled={!canDraw}>{plan.size}問チャレンジ →</button>
          {!canDraw&&<p>条件に合う問題がありません。下の出題設定で条件を変更できます。</p>}
        </div>
        <details className="study-route-settings"><summary>出題設定 · {plan.size}問 · {plan.style==='new'?'未回答のみ':plan.style==='short'?'短文中心':'おまかせ'}</summary><StudyPicker plan={plan} onChange={onPlan}/><button className="btn study-light-entry" onClick={openLight}>今日は短い基礎問題を1問だけ</button></details>
      </div>
      <div className="study-pulse">
        <h3>今日の足あと</h3>
        <div className="pulse-total"><strong>{progress.today}</strong><span>回取り組んだ</span></div>
        <p>初めて {progress.firstToday}回 ・ 2回目以降 {progress.repeatToday}回</p>
        <p>直近7日で {progress.activeDays}日 ・ 計{progress.weeklyTotal}回</p>
        <WeekChart days={progress.days}/>
        {progress.weeklyTotal===0&&<p className="chart-empty">問題に取り組むと、ここに棒が伸びていきます。</p>}
        <button type="button" className="btn study-chart-link" onClick={()=>go('history')}>分野別のグラフを見る →</button>
        <StudyShare progress={progress}/>
      </div>
    </section>
    <ol className="study-flow" aria-label="おすすめの学習の流れ">
      <li><strong>解く</strong><small>短いセットから</small></li>
      <li><strong>振り返る</strong><small>答えの根拠を読む</small></li>
      <li><strong>思い出す</strong><small>復習時期にもう一度</small></li>
    </ol>
  </>
}

function HomeView({
  stats,
  attempts,
  go,plan,onPlan,openLab,openLight,
}: {
  openLight:()=>void
  openLab:(mode:LabMode)=>void
  plan:StudyPlan
  onPlan:(p:StudyPlan)=>void
  stats: { total: number; correct: number; rate: number; streak: number; today: number; covered: number }
  attempts: Attempt[]
  go: (tab: Tab) => void
}) {
  return (
    <section>
      <StudyRoute attempts={attempts} plan={plan} onPlan={onPlan} go={go} openLab={openLab} openLight={openLight}/>
      <div className="play-launch"><div><span className="eyebrow">PLAY & LEARN</span><h2>ことばで遊ぼう</h2><p>タップ・パズル・カードで文章力を鍛える。</p></div><button className="btn primary" onClick={()=>openLab('mixed')}>ミニゲームを始める <span aria-hidden="true">→</span></button><button className="btn" onClick={()=>openLab('match')}>ことばペアで遊ぶ</button></div>
      <PassPrep attempts={attempts} go={go}/><OfflineStatus/><div className="home-resume"><button className="btn" onClick={()=>go('writing')}>✎ 記述の続き・問題を選ぶ <span aria-hidden="true">›</span></button></div>
      <div className="quick-launch">
        {([{id:'lab',title:'ミニ練習',desc:'並べ替え・カード・穴埋め'},{id:'review',title:'定着・復習',desc:'復習時期の問題を解く'},{id:'practice',title:'分野別演習',desc:'得意・苦手を選ぶ'},{id:'writing',title:'記述練習',desc:'下書きから気軽に'},{id:'fullmock',title:'90分通し模試',desc:'記述を含む本番対策'},{id:'mock',title:'ミニ模試',desc:'選択式12問'},{id:'lessons',title:'攻略ノート',desc:'7分野の解き方'},{id:'diagnostic',title:'実力診断',desc:'10問で現在地を確認'}] as {id:Tab;title:string;desc:string}[]).map(t=><button key={t.id} className="launch-card" onClick={()=>go(t.id)}><span className="launch-icon"><NavIcon tab={t.id}/></span><span><strong>{t.title}</strong><small>{t.desc}</small></span><span className="launch-arrow" aria-hidden="true">›</span></button>)}
      </div>
      <div className="stat-cards">
        <div className="stat-card">
          <span className="stat-num">{stats.today}</span>
          <span className="stat-label">今日の回答数</span>
        </div>
        <div className="stat-card">
          <span className="stat-num">{stats.total}</span>
          <span className="stat-label">累計回答数</span>
        </div>
        <div className="stat-card">
          <span className="stat-num">{stats.rate}%</span>
          <span className="stat-label">全演習の達成率</span>
        </div>
        <div className="stat-card">
          <span className="stat-num">{stats.streak}日</span>
          <span className="stat-label">連続学習日数</span>
        </div>
      </div>

      <SkillMap attempts={attempts} go={go} openLab={openLab} />
      <div className="coverage"><strong>問題バンクの学習範囲</strong><span>{stats.covered} / {QUESTIONS.length+ACTIVITIES.length}問・枚に回答</span><progress max={QUESTIONS.length+ACTIVITIES.length} value={stats.covered} aria-label="回答済みの問題数" /></div><details className="bank-details"><summary>収録問題（{QUESTIONS.length}問＋ミニ練習{ACTIVITIES.length}問・枚）</summary>
      <ul className="category-list">
        {CATEGORIES.map((c) => (
          <li key={c.id}>
            <strong>{c.label}</strong>：{questionsByCategory(c.id).length}問 — {c.description}
          </li>
        ))}
      </ul></details>
      <details className="exam-facts">
        <summary>試験の概要（2級）</summary>
        <ul>
          <li>実施団体：公益財団法人日本漢字能力検定協会</li>
          <li>級：2級は最上位級</li>
          <li>試験時間：90分</li>
          <li>配点：200点満点</li>
          <li>合格の目安：約70%</li>
          <li>出題領域：基礎力（語彙・文法）／読解力（意味内容・資料分析・文章構成）／作成力（構成・表現・論説文・通信文）</li>
        </ul>
        <p>
          詳しくは{' '}
          <a href="https://www.kanken.or.jp/bunshouken/" target="_blank" rel="noreferrer">
            文章検 公式サイト
          </a>
          {' '}をご確認ください。
        </p>
      </details>

    </section>
  )
}

function SkillMap({attempts,go,openLab}:{attempts:Attempt[];go:(tab:Tab)=>void;openLab:(mode:LabMode)=>void}) {
  const latest=latestAttempts(attempts)
  const mastery=useMemo(()=>masteryIndex(attempts),[attempts])
  const now=Date.now()
  const wrong=QUESTIONS.filter(q=>q.kind==='choice'&&latest.has(q.id)&&(mastery.get(q.id)?.due??0)<=now).length
  const objective=[...QUESTIONS.filter(q=>q.kind==='choice'),...ACTIVITIES.filter(q=>q.mode!=='card')]
  const recovered=objective.filter(q=>mastery.get(q.id)?.level===3).length
  const dueActivities=ACTIVITIES.filter(q=>q.mode==='card'?latest.get(q.id)?.correct===false:latest.has(q.id)&&(mastery.get(q.id)?.due??0)<=now).length
  return <section className="skill-map"><div className="session-head"><h3>スキルマップ</h3><span className="eyebrow">7 SKILLS</span></div>
    <div className="review-banner"><div><strong>{wrong+dueActivities}問</strong> 復習時期 <small>選択式 {wrong}問・ミニ練習 {dueActivities}問</small><small>定着レベル3：{recovered}問</small></div><div className="mastery-actions"><button className="btn primary" onClick={()=>go('review')}>選択式を復習</button><button className="btn" onClick={()=>dueActivities?openLab('due'):go('lab')}>{dueActivities?'ミニ練習を復習':'ミニ練習へ'}</button></div></div>
    <div className="skills-grid">{CATEGORIES.map(c=>{
      const questions=objective.filter(q=>q.category===c.id), completed=questions.filter(q=>latest.has(q.id)).length, correct=questions.filter(q=>mastery.get(q.id)?.level===3).length
      return <article key={c.id} className="skill-tile category-tile" data-category={c.id}><strong>{c.label}</strong><small>{completed===0?'未着手':correct===questions.length?'全問達成':`到達 ${correct} / ${questions.length}`}</small><progress max={questions.length} value={correct} aria-label={c.label+'の定着問題数'} /><small>演習済 {completed}問</small></article>
    })}</div><p className="skill-note">定着は24時間以上空けた正答を重ねてレベル3に到達した問題です。選択式・ミニ練習（単語カードを除く）が対象。1・3・7日を目安に復習します。公式合格判定とは別です。</p></section>
}

// ================= 選択式問題の共通コンポーネント =================

function ChoiceCard({q,onAnswer,onNext,nextLabel='次の問題へ →'}:{q:ChoiceQuestion;onAnswer:(correct:boolean)=>Promise<void>;onNext:()=>void;nextLabel?:string}) {
  const {options}=useContext(FeedbackContext)
  const [selected,setSelected]=useState<number|null>(null)
  const [order]=useState(()=>shuffle([0,1,2,3]))
  const [status,setStatus]=useState<'idle'|'saving'|'saved'|'error'>('idle')
  const [paused,setPaused]=useState(false)
  const lock=useRef(false)
  const advanced=useRef(false)
  const explanationRef=useRef<HTMLDivElement>(null)
  const responseRef=useRef<HTMLDivElement>(null)
  const questionRef=useRef<HTMLParagraphElement>(null)
  const passageRef=useRef<HTMLDivElement>(null)
  const nextRef=useRef(onNext)
  nextRef.current=onNext
  const answered=selected!==null
  const correct=selected===q.answer
  const advance=()=>{if(advanced.current)return;advanced.current=true;nextRef.current()}
  useEffect(()=>{
    if(!correct||!options.auto||paused||status!=='saved')return
    if(document.hidden){setPaused(true);return}
    const onHidden=()=>{if(document.hidden)setPaused(true)}
    document.addEventListener('visibilitychange',onHidden)
    const timer=window.setTimeout(()=>{if(!advanced.current&&!document.hidden){advanced.current=true;nextRef.current()}},650)
    return ()=>{window.clearTimeout(timer);document.removeEventListener('visibilitychange',onHidden)}
  },[correct,options.auto,paused,status])
  const choose=(i:number)=>{
    if(lock.current)return
    lock.current=true;setSelected(i);setStatus('saving')
    playFeedback(i===q.answer,options)
    void onAnswer(i===q.answer).then(()=>setStatus('saved')).catch(()=>setStatus('error'))
  }
  const auto=correct&&options.auto&&!paused&&status!=='error'
  const showExplanation=answered&&(!correct||!options.auto||paused||status==='error')
  useEffect(()=>{
    if(!showExplanation||!window.matchMedia('(max-width:700px)').matches)return
    const box=responseRef.current
    if(!box)return
    const r=box.getBoundingClientRect()
    const viewport=window.visualViewport
    if(r.bottom>(viewport?.offsetTop??0)+(viewport?.height??window.innerHeight)-12){
      // Reveal the feedback and next button as one in-flow block; no fixed footer.
      box.scrollIntoView({block:'start',behavior:'auto'})
    }
  },[showExplanation])
  return <article className={'question-card '+(answered?(correct?'answered-right':'answered-wrong'):'')} data-category={q.category}>
    {q.passage&&<div ref={passageRef} className="passage-anchor"><ReadingPassage text={q.passage} onJump={()=>questionRef.current?.scrollIntoView({block:'start',behavior:'auto'})}/></div>}
    <div className="question-heading">{q.passage&&<button className="reading-jump back-to-passage" onClick={()=>passageRef.current?.scrollIntoView({block:'start',behavior:'auto'})}>本文へ ↑</button>}<p ref={questionRef} className="question-text">{q.question}</p></div>
    <div className="options">{order.map((i,position)=>{
      const opt=q.options[i]
      const cls='option'+(answered?(i===q.answer?' correct':i===selected?' wrong':' dim'):'')
      return <button key={i} className={cls} onClick={()=>choose(i)} disabled={answered} aria-label={answered&&i===q.answer?'正解：'+opt:answered&&i===selected?'選んだ不正解：'+opt:opt}><span className="option-key">{answered&&i===q.answer?'✓':answered&&i===selected?'×':String.fromCharCode(65+position)}</span><span>{opt}</span></button>
    })}</div>
    {answered&&<>
      <div ref={responseRef} className="answer-response">
        <div role="status" className={correct?'result ok answer-feedback':'result ng answer-feedback'}>
          <span className="feedback-mark" aria-hidden="true">{correct?'✓':'×'}</span>
          <div><strong>{correct?'正解！':'不正解'}</strong><div>{correct?(auto?'次の問題へ進みます':'解説を確認できます'):'正解：'+q.options[q.answer]}</div></div>
        </div>
        {status==='error'&&<p className="result ng">履歴を保存できませんでした。必要なら後で再挑戦してください。</p>}
        <div className={'answer-actions '+(correct?'action-correct':'action-wrong')}>
          <div className="answer-action-buttons">
            {auto?<button className="btn" onClick={()=>setPaused(true)}>解説を読む</button>:showExplanation?<button className="btn" onClick={()=>explanationRef.current?.scrollIntoView({block:'start',behavior:'auto'})}>解説へ ↓</button>:null}
            <button className="btn primary" disabled={status==='saving'} onClick={advance}>{status==='saving'?'保存中…':nextLabel}</button>
          </div>
          {auto&&status==='saved'&&<span className="auto-progress" aria-hidden="true"/>}
        </div>
      </div>
      {showExplanation&&<div ref={explanationRef} className="explanation"><h4>解説</h4><p>{q.explanation}</p></div>}
    </>}
  </article>
}

function AnswerReview({questions,answers}:{questions:ChoiceQuestion[];answers:(boolean|null)[]}) {
  return <details className="answer-review"><summary>全問の解説を振り返る（{answers.length}問）</summary>{questions.slice(0,answers.length).map((q,i)=><article className="review-detail" key={q.id}><CategoryBadge id={q.category}/><strong>{answers[i]===null?'― 未回答':answers[i]?'✓ 正解':'× 不正解'}</strong>{q.passage&&<p className="passage">{q.passage}</p>}<p>{q.question}</p><p>正解：{q.options[q.answer]}</p><p>{q.explanation}</p></article>)}</details>
}

// ================= 実力診断 =================

function DiagnosticView({ onRecord }: { onRecord: (a: Attempt) => Promise<void> }) {
  const [questions] = useState<ChoiceQuestion[]>(() => diagnosticQuestions())
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<boolean[]>([])
  const [done, setDone] = useState(false)
  const finished = done

  const handleAnswer = async (correct: boolean) => {
    const q = questions[index]
    setAnswers((prev) => [...prev, correct])
    await onRecord({ questionId: q.id, correct, answeredAt: Date.now() })
  }

  const next = () => {
    if (index + 1 < questions.length) setIndex(index + 1)
    else setDone(true)
    window.scrollTo({top:0,behavior:'auto'})
  }

  if (finished) {
    const score = answers.filter(Boolean).length
    const rate = Math.round((score / questions.length) * 100)
    const passed = rate >= 70
    const perCategory = (['vocab', 'grammar', 'reading', 'data', 'letter'] as CategoryId[]).map(
      (cat) => {
        const idxs = questions
          .map((q, i) => ({ q, i }))
          .filter(({ q }) => q.category === cat)
        const correctCount = idxs.filter(({ i }) => answers[i]).length
        return { cat, total: idxs.length, correct: correctCount }
      },
    )
    return (
      <section>
        <h2>実力診断の結果</h2>
        <p className="big-score">
          {score} / {questions.length}問正解（{rate}%）
        </p>
        <p className={passed ? 'result ok' : 'result ng'}>
          {passed
            ? '練習の目安（70%）をクリアしました！ 本番の合否を示すものではありません。'
            : '練習の目安（70%）には届きませんでした。弱点を復習しましょう。'}
        </p>
        <AnswerReview questions={questions} answers={answers}/>
        <h3>カテゴリ別結果</h3>
        <ul className="category-list">
          {perCategory.map(({ cat, total, correct }) => (
            <li key={cat}>
              <strong>{categoryLabel(cat)}</strong>：{correct} / {total}問正解
            </li>
          ))}
        </ul>
        <button
          className="btn primary"
          onClick={() => {
            setIndex(0)
            setAnswers([])
            setDone(false)
          }}
        >
          もう一度診断する
        </button>
      </section>
    )
  }

  const q = questions[index]
  return (
    <section>
      <div className="session-strip diagnostic-strip"><div className="session-head"><h2>実力診断（全10問）</h2><span className="session-count">{index+1} / {questions.length}</span></div><CategoryBadge id={q.category}/></div>
      <FeedbackControls compact/>
      <ChoiceCard key={q.id} q={q} onAnswer={handleAnswer} onNext={next} nextLabel={index+1<questions.length?'次の問題へ →':'結果を見る'}/>
    </section>
  )
}

// ================= 一問一答 =================

function QuizView({onRecord,go,attempts,review=false,plan,initialLight=false}:{onRecord:(a:Attempt)=>Promise<void>;go:(tab:Tab)=>void;attempts:Attempt[];review?:boolean;plan:StudyPlan;initialLight?:boolean}){
  const fresh=()=>createStudyPool(attempts,plan,review)
  const lightPlan:StudyPlan={size:1,style:'short'}
  const [pool,setPool]=useState(()=>initialLight?createStudyPool(attempts,lightPlan,false,undefined,true):fresh())
  const [index,setIndex]=useState(0)
  const [answers,setAnswers]=useState<boolean[]>([])
  const [ended,setEnded]=useState(false)
  const [retry,setRetry]=useState(false)
  const [light,setLight]=useState(initialLight)
  const [saving,setSaving]=useState(false)
  const focusRef=useRef<HTMLHeadingElement>(null)
  const moveFocus=useRef(false)
  const current=pool[index]
  const finished=!current||ended
  const missed = pool.filter((_,i)=>answers[i]===false)
  const score=answers.filter(Boolean).length
  let combo=0;for(let i=answers.length-1;i>=0&&answers[i];i--)combo++
  const title=retry?'間違えた問題の解き直し':light?'短い基礎問題':review?'定着・復習':plan.style==='short'?'短文チャレンジ':plan.style==='new'?'新しい問題':`${pool.length}問チャレンジ`
  const canContinue=finished&&fresh().length>0
  const lightPool=finished&&!light&&!review&&missed.length>0?createStudyPool(attempts,lightPlan,false,undefined,true):[]
  useEffect(()=>{if(moveFocus.current){focusRef.current?.focus({preventScroll:true});moveFocus.current=false}},[pool,index,finished])
  const top=()=>{moveFocus.current=true;window.scrollTo({top:0,behavior:'auto'})}
  const restart=(next:ChoiceQuestion[],isRetry:boolean,isLight=false)=>{top();setPool(next);setIndex(0);setAnswers([]);setEnded(false);setRetry(isRetry);setLight(isLight)}
  if(finished)return <section className="finish-panel">
    <span className="eyebrow">今回の学習</span>
    <h2 ref={focusRef} tabIndex={-1}>{pool.length===0?(review?'復習対象はありません':'条件に合う問題がありません'):ended?'ここまでお疲れさま':retry?'解き直し完了！':'チャレンジ完了！'}</h2>
    {answers.length>0&&<SessionSummary questions={pool} answers={answers}/>}
    {missed.length>0&&<aside className="recall-next">
      <strong>答えの根拠を思い出してみよう</strong>
      <p>今回間違えた問題だけ、答えを見ずにもう一度。</p>
      <button className="btn primary" onClick={()=>restart(missed,true)}>間違えた{missed.length}問を解き直す</button>
    </aside>}
    <p>{pool.length===0?(review?'復習の時期が来るまで、新しい問題に挑戦できます。':'ホームで出題設定を変更できます。'):'続けても、今日はここで終えても大丈夫です。'}</p>
    <div className="quiz-finish-actions">
      <button className={'btn '+(missed.length===0?'primary':'')} onClick={()=>go('home')}>ホームへ戻る</button>
      {lightPool.length>0&&<button className="btn" onClick={()=>restart(lightPool,false,true)}>次は短い基礎問題を1問</button>}
      {canContinue&&<button className="btn" onClick={()=>restart(fresh(),false)}>{review?'残りを復習':'次のセットへ'}</button>}
      {review&&!canContinue&&<button className="btn" onClick={()=>go('quiz')}>通常の演習へ</button>}
    </div>
    {answers.length>0&&<><AnswerReview questions={pool} answers={answers}/><StudyShare progress={summarizeStudyProgress(attempts)}/></>}
  </section>
  return <section>
    <div className="session-strip"><div className="session-head"><h2 ref={focusRef} tabIndex={-1} aria-label={`${title} 第${index+1}問、全${pool.length}問`}>{title}</h2><span className="session-count">{index+1} / {pool.length}</span></div><RoundProgress answers={answers} total={pool.length}/><div className="quiz-meta"><span className="category-meta"><CategoryBadge id={current.category}/><span aria-label={'難易度 ' + current.difficulty}>{'★'.repeat(current.difficulty)}</span></span><span>正解 {score}問</span>{combo>=2&&<strong className="combo" role="status">{combo}連続正解！</strong>}</div></div>
    <details className="quiz-desktop-settings"><summary>演出設定</summary><FeedbackControls compact/></details>
    {!review&&!retry&&<QuizExample key={'example:'+current.id} category={current.category}/>}
    <ChoiceCard key={current.id} q={current} onAnswer={async correct=>{
      setSaving(true)
      setAnswers(prev=>[...prev,correct])
      try{await onRecord({questionId:current.id,correct,answeredAt:Date.now()})}finally{setSaving(false)}
    }} onNext={()=>{top();setIndex(i=>i+1)}} nextLabel={index+1===pool.length?'結果を見る':'次の問題へ →'}/>
    <div className="quiz-actions"><button className="btn" disabled={saving} onClick={()=>{top();setEnded(true)}}>ここで終える・結果を見る</button></div>
  </section>
}

const LESSONS = [
  ['語彙','選択肢を入れる前に、空欄の役割を決める。意味だけでなく、活用や助詞のつながりも確認。','齟齬＝食い違い。合意とは反対の意味。'],
  ['文法・敬語','主語と述語、接続関係、敬語の対象を順に確認する。','社外へ自社の部長の訪問を伝えるなら「部長が伺います」。'],
  ['読解','段落ごとに役割を付ける。主張・理由・具体例・反論を区別し、本文の根拠で選ぶ。','例にだけ合う選択肢を文章全体の要旨にしない。'],
  ['資料分析','単位・母数・期間を先に確認。割合と実数、事実と推測を区別する。','40人中36人の修了率は90%。修了者数が最大とは限らない。'],
  ['要約','筆者の主張と必要な理由を残し、重複・具体例・自分の意見を削る。','「便利だが課題がある。だから対策が必要」という因果を残す。'],
  ['通信文','受信者が行動できる情報を漏らさない。目的・依頼内容・期限・条件・結び。','「なるべく早く」より「12月15日までに可否をご回答ください」。'],
  ['論説文','事実の報告→意見→意見の論証→異なる意見と反論の四段落。指定条件を守る。','反対意見を認めた上で、なぜ自分の案が妥当かを具体的に示す。'],
]
const QUIZ_EXAMPLES:Record<CategoryId,{guide:string;example:string}>={
  vocab:{guide:'似た言葉が並んだら、空欄の前後から「何が起きたか」を一言で置き換えます。',example:'「説明を聞いて、疑問がすっかり消えた」→「疑いが晴れた」。まず意味が合うかを確かめます。'},
  grammar:{guide:'誰の動作か、誰に対して話すかを先に決めます。丁寧そうに聞こえることだけで選びません。',example:'「その資料を拝見しました」の動作主は話し手。「拝見」は自分が見ることをへりくだって表します。'},
  reading:{guide:'主張と、その主張を支える理由を分けて読みます。',example:'「便利だが、誤操作が増えた。確認画面を付けたい」なら、主張は最後の提案。誤操作の増加は理由です。'},
  data:{guide:'資料の単位と、割り算の分母を先に見ます。人数と割合は別の数字です。',example:'応募15件中、採用3件なら 3÷15＝20%。採用人数だけでは割合は分かりません。'},
  summary:{guide:'細かな例を外し、結論と欠かせない理由を残します。',example:'「地図を掲示したら受付での道案内が減った。掲示を続けたい」→「案内の負担を減らすため、地図掲示を継続する」。'},
  letter:{guide:'誰が、何を、いつまでにするか。相手が次の行動を取れる書き方を確認します。',example:'「資料をご確認ください」だけでなく、「木曜の正午までに、修正箇所を返信してください」。'},
  essay:{guide:'事実・意見・根拠を分けます。反対の意見を扱うときは、理由を添えて応えます。',example:'「座席が足りない」は観察。「席を増やしたい」は意見。「空席になる時間が長い」には、混む時間だけ増やす案で応えます。'},
}

function QuizExample({category}:{category:CategoryId}) {
  const {guide,example}=QUIZ_EXAMPLES[category]
  return <details className="quiz-example"><summary>迷ったら、別の例で解き方を見る</summary>
    <p>{guide}</p><p><strong>例：</strong>{example}</p>
  </details>
}

function LessonsView({ go }: { go: (tab: Tab) => void }) {
  return <section><span className="eyebrow">STRATEGY GUIDE</span><h2>7つの攻略ノート</h2><p>解き方を確認してから練習へ。必要な分野だけ読み返せます。</p><div className="lesson-grid">{LESSONS.map(([name, strategy, example], i) => <article className="lesson-card" key={name}><span className="eyebrow">SKILL {String(i+1).padStart(2,'0')}</span><h3>{name}</h3><p>{strategy}</p><div className="lesson-example"><strong>例：</strong>{example}</div><button className="btn" onClick={() => go(i >= 4 ? 'writing' : 'practice')}>演習へ →</button></article>)}</div><p><a href="https://www.kanken.or.jp/bunshouken/materials/degree.html" target="_blank" rel="noreferrer">公式の審査基準</a>を参考にした非公式の学習ガイドです。</p></section>
}

// Short, untimed optional mock. This is not the official test or official scoring.
function MockView({go,onRecord}:{go:(tab:Tab)=>void;onRecord:(a:Attempt)=>Promise<void>}) {
  const {change:changeReading}=useContext(ReadingContext)
  const mockPassageRef=useRef<HTMLDivElement>(null)
  const mockQuestionRef=useRef<HTMLDivElement>(null)
  const [pool,setPool]=useState<ChoiceQuestion[]>([])
  const [answers,setAnswers]=useState<Record<string,number>>({})
  const [index,setIndex]=useState(0)
  const [done,setDone]=useState(false)
  const [saving,setSaving]=useState(false)
  const [saveError,setSaveError]=useState(false)
  const [timed,setTimed]=useState(false)
  const [deadline,setDeadline]=useState(0)
  const [remaining,setRemaining]=useState(900)
  const submitLock=useRef(false)
  const submit=async()=>{
    if(submitLock.current)return
    submitLock.current=true;setSaving(true);setDone(true)
    for(const q of pool){if(answers[q.id]===undefined)continue;try{await onRecord({questionId:q.id,correct:answers[q.id]===q.answer,answeredAt:Date.now()})}catch{setSaveError(true)}}
    setSaving(false);window.scrollTo({top:0,behavior:'auto'})
  }
  const submitRef=useRef(submit);submitRef.current=submit
  useEffect(()=>{
    if(!timed||!deadline||done)return
    const tick=()=>{const n=Math.max(0,Math.ceil((deadline-Date.now())/1000));setRemaining(n);if(n===0)void submitRef.current()}
    tick();const t=window.setInterval(tick,250);return()=>window.clearInterval(t)
  },[timed,deadline,done])
  const start=()=>{
    changeReading(false)
    const cats:CategoryId[]=['vocab','grammar','reading','data','summary','letter']
    setPool(shuffle(cats.flatMap(cat=>shuffle(choiceQuestionsByCategory(cat)).slice(0,2))).map(q=>{const order=shuffle([0,1,2,3]);return {...q,options:order.map(i=>q.options[i]) as ChoiceQuestion['options'],answer:order.indexOf(q.answer)}}));setAnswers({});setIndex(0);setDone(false);setSaveError(false);submitLock.current=false;setRemaining(900);setDeadline(timed?Date.now()+900000:0)
  }
  if(!pool.length)return <section><h2>ミニ模擬試験</h2><p>6分野から各2問、合計12問。回答中は正解・解説・音・振動を表示せず、提出後に振り返ります。一文表示は開始時にOFFです。公式の模試・合格判定ではありません。記述は別メニューで練習できます。</p><label className="mock-timing"><input type="checkbox" checked={timed} onChange={e=>setTimed(e.target.checked)}/>15分の制限時間を使う（任意）</label><button className="btn primary" onClick={start}>ミニ模試を開始</button><button className="btn" onClick={()=>go('writing')}>記述練習へ</button><button className="btn" onClick={()=>go('fullmock')}>90分通し模試へ</button></section>
  if(done){const correct=pool.filter(q=>answers[q.id]===q.answer).length;return <section><h2>ミニ模試の結果</h2><p className="big-score">{correct} / {pool.length}問正解</p><p>未回答 {pool.filter(q=>answers[q.id]===undefined).length}問。公式得点には換算していません。</p>{saving&&<p>履歴を保存中</p>}{saveError&&<p className="result ng">一部の履歴を保存できませんでした。</p>}<AnswerReview questions={pool} answers={pool.map(q=>answers[q.id]===undefined?null:answers[q.id]===q.answer)}/><button className="btn primary" disabled={saving} onClick={()=>go('home')}>学習を終える</button><button className="btn" disabled={saving} onClick={()=>setPool([])}>もう一度模試へ</button></section>}
  const q=pool[index]
  return <section><div className="session-head"><h2>ミニ模擬試験</h2><span className="session-count">{index+1} / {pool.length}</span></div>{timed&&<p className="mock-time">残り {Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')}</p>}<progress max={pool.length} value={Object.keys(answers).length} aria-label="回答済み問題数"/><p><CategoryBadge id={q.category}/></p>{q.passage&&<div ref={mockPassageRef} className="passage-anchor"><ReadingPassage text={q.passage} onJump={()=>mockQuestionRef.current?.scrollIntoView({block:'start',behavior:'auto'})}/></div>}<div ref={mockQuestionRef} className="question-heading">{q.passage&&<button className="reading-jump back-to-passage" onClick={()=>mockPassageRef.current?.scrollIntoView({block:'start',behavior:'auto'})}>本文へ ↑</button>}<p className="question-text">{q.question}</p></div><div className="options">{q.options.map((opt,i)=><button key={i} className={'option'+(answers[q.id]===i?' mock-selected':'')} aria-pressed={answers[q.id]===i} onClick={()=>setAnswers(prev=>({...prev,[q.id]:i}))}><span className="option-key">{String.fromCharCode(65+i)}</span><span>{opt}</span></button>)}</div><div className="free-nav"><button className="btn" disabled={index===0} onClick={()=>{setIndex(i=>i-1);window.scrollTo(0,0)}}>前の問題</button><button className="btn primary" disabled={index===pool.length-1} onClick={()=>{setIndex(i=>i+1);window.scrollTo(0,0)}}>次の問題</button></div><div className="mock-jump">{pool.map((x,i)=><button key={x.id} className={'btn'+(answers[x.id]!==undefined?' mock-selected':'')} aria-current={i===index?'step':undefined} aria-label={`第${i+1}問 ${answers[x.id]===undefined?'未回答':'回答済み'}`} onClick={()=>{setIndex(i);window.scrollTo(0,0)}}>{i+1}</button>)}</div><button className="btn primary" onClick={()=>{if(window.confirm('回答を提出して結果を表示しますか？'))void submit()}}>提出して結果を見る</button><button className="btn" onClick={()=>{if(window.confirm('模試を終了しますか？ 今回の回答は保存されません。'))go('home')}}>中止</button></section>
}

// ================= カテゴリ演習 =================

function PracticeView({onRecord,attempts,plan,onPlan,initialCategory}:{onRecord:(a:Attempt)=>Promise<void>;attempts:Attempt[];plan:StudyPlan;onPlan:(p:StudyPlan)=>void;initialCategory:CategoryId|null}){
  const [category,setCategory]=useState<CategoryId|null>(initialCategory)
  const [pool,setPool]=useState<ChoiceQuestion[]>(()=>initialCategory?createStudyPool(attempts,{...plan,style:'mixed'},false,initialCategory):[])
  const [index,setIndex]=useState(0)
  const [answers,setAnswers]=useState<boolean[]>([])
  const [ended,setEnded]=useState(false)
  const pick=(cat:CategoryId)=>{setCategory(cat);setPool(createStudyPool(attempts,{...plan,style:'mixed'},false,cat));setIndex(0);setAnswers([]);setEnded(false);window.scrollTo({top:0,behavior:'auto'})}
  if(!category)return <section><h2>分野別演習</h2><p>好きな分野を選んで短いセットから。</p><StudyPicker plan={plan} onChange={onPlan} showStyle={false}/><div className="category-grid">{CATEGORIES.filter(c=>choiceQuestionsByCategory(c.id).length>0).map(c=>{const all=choiceQuestionsByCategory(c.id),latest=latestAttempts(attempts),done=all.filter(q=>latest.has(q.id)).length;return <button key={c.id} className="btn category-btn category-tile" data-category={c.id} onClick={()=>pick(c.id)}><strong>{c.label}</strong><span className="category-desc">未回答 {all.length-done} / 全{all.length}問</span><progress max={all.length} value={done} aria-label={c.label+'の回答済み数'}/></button>})}</div></section>
  const q=pool[index]
  if(!q||ended)return <section className="finish-panel"><h2>{categoryLabel(category)}の学習結果</h2>{answers.length>0&&<><SessionSummary questions={pool} answers={answers}/><AnswerReview questions={pool} answers={answers}/></>}<button className="btn primary" onClick={()=>setCategory(null)}>分野を選び直す</button><button className="btn" onClick={()=>pick(category)}>同じ分野でもう{plan.size}問</button></section>
  return <section><div className="session-strip"><div className="session-head"><h2>{categoryLabel(category)}</h2><span className="session-count">{index+1} / {pool.length}</span></div><RoundProgress answers={answers} total={pool.length}/><CategoryBadge id={q.category}/></div><FeedbackControls compact/><ChoiceCard key={q.id} q={q} onAnswer={async correct=>{setAnswers(prev=>[...prev,correct]);await onRecord({questionId:q.id,correct,answeredAt:Date.now()})}} onNext={()=>{setIndex(i=>i+1);window.scrollTo({top:0,behavior:'auto'})}} nextLabel={index+1<pool.length?'次の問題へ →':'結果を見る'}/><button className="btn" onClick={()=>{setEnded(true);window.scrollTo({top:0,behavior:'auto'})}}>ここで終える・結果を見る</button></section>
}

// ================= 読解・記述 =================

function FreeCard({
  q,
  onRecord,
}: {
  q: FreeQuestion
  onRecord: (a: Attempt) => Promise<void>
}) {
  const draftKey='bunshouken-trainer:draft:'+q.id
  const writingPassageRef=useRef<HTMLDivElement>(null)
  const writingQuestionRef=useRef<HTMLDivElement>(null)
  const [text, setText] = useState(()=>{try{return localStorage.getItem(draftKey)??''}catch{return ''}})
  const [draftSaved,setDraftSaved]=useState(true)
  const [checked, setChecked] = useState<boolean[]>(q.rubric.map(() => false))
  const [showAnswer, setShowAnswer] = useState(false)
  const [saved, setSaved] = useState(false)
  const [copied, setCopied] = useState(false)
  const [copyFallback,setCopyFallback]=useState('')
  const [saving,setSaving]=useState(false)
  const savingLock=useRef(false)
  const [saveError,setSaveError]=useState(false)
  const [outlineOpen,setOutlineOpen]=useState(false)
  const answerInputRef=useRef<HTMLTextAreaElement>(null)
  const answerPanelRef=useRef<HTMLDivElement>(null)
  const outlineLabels=q.category==='essay'?['事実・経験（第1段落）','自分の意見（第2段落）','理由・具体例（第3段落）','異なる意見と反論（第4段落）']:q.category==='letter'?['相手・目的','必要な事実・条件','依頼・結び']:['中心となる主張','理由・条件','省けない情報']
  const outlineKey=draftKey+':outline'
  const [outline,setOutline]=useState<string[]>(()=>{try{const raw=JSON.parse(localStorage.getItem(outlineKey)??'[]');return outlineLabels.map((_,i)=>typeof raw[i]==='string'?raw[i]:'')}catch{return outlineLabels.map(()=> '')}})
  const updateOutline=(i:number,value:string)=>{const next=outline.map((v,j)=>j===i?value:v);setOutline(next);try{localStorage.setItem(outlineKey,JSON.stringify(next));setDraftSaved(true)}catch{setDraftSaved(false)}}
  const writeDraft=(value:string)=>{setText(value);try{localStorage.setItem(draftKey,value);setDraftSaved(true)}catch{setDraftSaved(false)}}
  const limit=q.question.match(/(\d+)\s*[〜～~]\s*(\d+)\s*字/)
  const chars=Array.from(text.replace(/\r?\n/g,'')).length
  const rows=estimateRows(text)
  const rowOK=!q.rowLimit||(rows>=q.rowLimit.min&&rows<=q.rowLimit.max)

  const toggleCheck = (i: number) => {
    setChecked((prev) => prev.map((v, j) => (j === i ? !v : v)))
  }

  const saveSelfScore = async () => {
    if(savingLock.current)return
    savingLock.current=true;setSaving(true);setSaveError(false)
    const n = checked.filter(Boolean).length
    try{await onRecord({
      questionId: q.id,
      correct: rowOK && n >= Math.ceil(q.rubric.length * 0.7),
      selfScore: { checked: n, total: q.rubric.length },
      answeredAt: Date.now(),
    })
    setSaved(true)}catch{setSaveError(true)}finally{savingLock.current=false;setSaving(false)}
  }

  const copyPrompt = async () => {
    const prompt = q.chatgptPrompt + '\n' + text
    try {
      await navigator.clipboard.writeText(prompt)
      setCopied(true)
    } catch {
      // クリップボードが使えない場合はテキストエリアに表示する
      setCopyFallback(prompt)
    }
  }

  return (
    <article className="question-card">
      {q.passage&&<div ref={writingPassageRef} className="passage-anchor"><ReadingPassage text={q.passage} onJump={()=>writingQuestionRef.current?.scrollIntoView({block:'start',behavior:'auto'})}/></div>}
      <div ref={writingQuestionRef} className="question-heading">{q.passage&&<button className="reading-jump back-to-passage" onClick={()=>writingPassageRef.current?.scrollIntoView({block:'start',behavior:'auto'})}>本文へ ↑</button>}<p className="question-text">{q.question}</p></div>
      <div className="writing-stage"><button className="btn" aria-expanded={outlineOpen} onClick={()=>setOutlineOpen(v=>!v)}>{outlineOpen?'構成メモを閉じる':'まず構成だけ考える（任意）'}</button>{outlineOpen&&<div className="outline-fields">{outlineLabels.map((label,i)=><label key={label}>{label}<textarea rows={2} value={outline[i]} onChange={e=>updateOutline(i,e.target.value)} placeholder="箇条書きでもOK"/></label>)}<button className="btn" disabled={saved||!outline.some(v=>v.trim())} onClick={()=>{if(!text.trim()||window.confirm('現在の答案の末尾に構成メモを追加しますか？'))writeDraft([text,outline.filter(v=>v.trim()).join('\n')].filter(v=>v.trim()).join('\n'))}}>構成メモを答案へ追加</button><small>構成メモは端末内に保存されます。全文を書かなくてもここで終えられます。</small></div>}</div>
      <div className="writing-input-tools"><strong>答案</strong><button className="btn" onClick={()=>answerInputRef.current?.focus()}>入力する</button></div>
      <textarea
        ref={answerInputRef}
        className="free-text"
        value={text}
        readOnly={saved}
        onChange={e=>writeDraft(e.target.value)}
        rows={8}
        autoComplete="off"
        spellCheck={false}
        placeholder="ここにあなたの答案を書いてください。外部には送信されません。"
        aria-label="答案入力欄"
      />
      <p className={'char-count '+(limit&&chars>=Number(limit[1])&&chars<=Number(limit[2])?'within-limit':limit&&chars>Number(limit[2])?'over-limit':'')}>{chars}字{limit?' / 目安 '+limit[1]+'〜'+limit[2]+'字':''}（改行を除く）・{draftSaved?'端末内に下書き保存':'下書き保存不可'}</p>
      {q.rowLimit&&<div className="writing-row-check"><strong className={rowOK?'within-limit':'over-limit'}>簡易行数 {rows} / {q.rowLimit.min}〜{q.rowLimit.max} 行</strong><p className="skill-note">22字詰めの概算です。句読点の欄外処理・数字の扱いは実際の用紙で確認してください。</p><details><summary>原稿用紙で確認</summary><GridPreview value={text} max={q.rowLimit.max}/></details></div>}
      <div className="free-actions">
        {!saved&&text&&<button className="btn" onClick={()=>{if(window.confirm('この問題の下書きを削除しますか？')){setText('');try{localStorage.removeItem(draftKey)}catch{setDraftSaved(false)}}}}>下書きを削除</button>}
        <button className="btn" onClick={() => {setShowAnswer(v=>!v);if(!showAnswer)requestAnimationFrame(()=>answerPanelRef.current?.scrollIntoView({block:'start',behavior:'auto'}))}}>
          {showAnswer ? '参考解答を隠す' : '参考解答・自己採点基準を見る'}
        </button>
        <button className="btn" onClick={copyPrompt}>
          ChatGPT添削用プロンプトをコピー
        </button>
      </div>
      {copied && <p className="result ok">プロンプトをコピーしました。ChatGPTに貼り付けて添削を依頼できます（このアプリから外部へデータは送信されません）。</p>}
      {copyFallback&&<textarea
        id={'prompt-fallback-' + q.id}
        value={copyFallback}
        onFocus={e=>e.currentTarget.select()}
        className="prompt-fallback"
        readOnly
        aria-label="コピー用プロンプト"
        rows={3}
        placeholder="コピー用プロンプト"
      />}
      {showAnswer && (
        <div ref={answerPanelRef} className="explanation">
          <h4>参考解答（オリジナル）</h4>
          <p className="reference-answer">{q.referenceAnswer}</p>
          <h4>自己採点チェックリスト（公式採点ではありません）</h4>
          <ul className="rubric-list">
            {q.rubric.map((item, i) => (
              <li key={i}>
                <label>
                  <input
                    type="checkbox"
                    checked={checked[i]}
                    onChange={() => toggleCheck(i)} disabled={saved}
                  />
                  {item}
                </label>
              </li>
            ))}
          </ul>
          {saveError&&<p className="result ng">保存できませんでした。再試行してください。</p>}
          <button className="btn primary" onClick={saveSelfScore} disabled={saved || saving || !text.trim()}>
            {saved ? '自己採点を保存しました' : saving?'保存中…':'自己採点を保存する'}
          </button>
        </div>
      )}
    </article>
  )
}

const ACTIVITY_LABELS:Record<ActivityMode,{title:string;desc:string}>={
 order:{title:'文章組み立て',desc:'タップで文を並べる'},error:{title:'誤文発見',desc:'おかしい文を見抜く'},card:{title:'単語カード',desc:'思い出してから裏返す'},blank:{title:'穴埋め記述',desc:'短い答えを入力する'},match:{title:'ことばペア',desc:'対応するカードをつなぐ'}
}
function ActivityView({attempts,onRecord,initialMode,go,size}:{attempts:Attempt[];onRecord:(a:Attempt)=>Promise<void>;initialMode:LabMode|null;go:(t:Tab)=>void;size:number}){
 const [mode,setMode]=useState<LabMode|null>(initialMode)
 const [roundSize,setRoundSize]=useState(initialMode==='mixed'||initialMode==='match'?3:size)
 const titleOf=(m:LabMode)=>m==='mixed'?'ミックス練習':m==='due'?'ミニ練習の復習':ACTIVITY_LABELS[m].title
 const latest=latestAttempts(attempts)
 const due=(q:Activity)=>q.mode==='card'?latest.get(q.id)?.correct===false:latest.has(q.id)&&masteryFor(attempts,q.id).due<=Date.now()
 const makePool=(m:LabMode)=>{
   const priority=(q:Activity)=>due(q)?0:!latest.has(q.id)?1:2
   const remaining=shuffle(ACTIVITIES.filter(q=>m==='mixed'||m==='due'&&due(q)||q.mode===m)).sort((a,b)=>priority(a)-priority(b)||(latest.get(a.id)?.answeredAt??0)-(latest.get(b.id)?.answeredAt??0))
   const selected:Activity[]=[]
   while(remaining.length&&selected.length<roundSize){const p=priority(remaining[0]);let i=remaining.findIndex(q=>priority(q)===p&&q.mode!==selected[selected.length-1]?.mode);if(i<0)i=0;selected.push(remaining.splice(i,1)[0])}
   return selected
 }
 const [pool,setPool]=useState<Activity[]>(()=>initialMode?makePool(initialMode):[])
 const [index,setIndex]=useState(0)
 const [answers,setAnswers]=useState<boolean[]>([])
 const [ended,setEnded]=useState(false)
 const start=(m:LabMode)=>{setMode(m);setPool(makePool(m));setIndex(0);setAnswers([]);setEnded(false);window.scrollTo(0,0)}
 if(!mode)return <section><h2>ことばの遊び場</h2><p>好きなゲームを選ぼう。時間制限なし、途中で終えてもOK。</p><div className="lab-size" role="group" aria-label="今回のゲーム数">{[1,3,5,10].map(n=><button key={n} className="btn" aria-pressed={roundSize===n} onClick={()=>setRoundSize(n)}>{n}問</button>)}</div><div className="lab-feature"><button className="btn primary" onClick={()=>start('mixed')}>ミックス練習を始める（最大{roundSize}問） →</button><button className="btn" onClick={()=>start('due')} disabled={!ACTIVITIES.some(due)}>復習だけ（{ACTIVITIES.filter(due).length}問）</button></div><div className="activity-menu">{(Object.keys(ACTIVITY_LABELS) as ActivityMode[]).map(m=><button key={m} className="launch-card" onClick={()=>start(m)}><span className="activity-symbol" aria-hidden="true">{{order:'↕',error:'✓',card:'あ',blank:'＿',match:'⇄'}[m]}</span><span><strong>{ACTIVITY_LABELS[m].title}</strong><small>{ACTIVITY_LABELS[m].desc} · {ACTIVITIES.filter(q=>q.mode===m).length}{m==='card'?'枚':'問'}</small><small>{m==='card'?'自己評価で復習':ACTIVITIES.filter(q=>q.mode===m&&latest.has(q.id)&&masteryFor(attempts,q.id).due<=Date.now()).length+'問が復習時期'}</small></span></button>)}</div><button className="btn" onClick={()=>go('writing')}>全文の記述練習へ</button></section>
 const q=pool[index]
 if(!q||ended)return <section className="finish-panel"><h2>{titleOf(mode)} お疲れさま</h2><p className="big-score">{answers.filter(Boolean).length} / {answers.length} {mode==='card'?'枚思い出せた':mode==='mixed'||mode==='due'?'問・枚できた':'問正解'}</p><RoundProgress answers={answers} total={answers.length}/><details className="answer-review"><summary>今回の内容を振り返る</summary>{pool.slice(0,answers.length).map((x,i)=><article className="review-detail" key={x.id}><strong>{answers[i]?'✓':'×'} {x.question}</strong><p>{x.mode==='order'?x.lines.join(' → '):x.mode==='error'?x.correction:x.mode==='card'?x.meaning:x.mode==='match'?x.pairs.map(p=>p.left+'＝'+p.right).join('／'):x.accepted.join('／')}</p><p>{x.explanation}</p></article>)}</details><button className="btn primary" onClick={()=>setMode(null)}>練習を選ぶ</button><button className="btn" onClick={()=>start(mode)} disabled={mode==='due'&&!ACTIVITIES.some(due)}>もう一度</button><button className="btn" onClick={()=>go('home')}>ホームへ</button>{answers.length>0&&<StudyShare progress={summarizeStudyProgress(attempts)}/>}</section>
 return <section><div className="session-strip"><div className="session-head"><h2>{titleOf(mode)}</h2><span className="session-count">{index+1}/{pool.length}</span></div><RoundProgress answers={answers} total={pool.length}/></div><p className="lab-mode-label">{ACTIVITY_LABELS[q.mode].title}</p>{q.mode!=='card'&&<p className="skill-note">現在の定着レベル {masteryFor(attempts,q.id).level} / 3</p>}<ActivityCard key={q.id} q={q} onRecord={async correct=>{setAnswers(prev=>[...prev,correct]);await onRecord({questionId:q.id,correct,answeredAt:Date.now(),...(q.mode==='card'?{selfScore:{checked:correct?1:0,total:1}}:{})})}} onNext={()=>{setIndex(i=>i+1);window.scrollTo(0,0)}}/><button className="btn" onClick={()=>{setEnded(true);window.scrollTo(0,0)}}>ここで終える・結果を見る</button></section>
}
function ActivityCard({q,onRecord,onNext}:{q:Activity;onRecord:(c:boolean)=>Promise<void>;onNext:()=>void}){
 const {options}=useContext(FeedbackContext)
 const [order]=useState(()=>q.mode==='order'?(()=>{const x=shuffle(q.lines.map((_,i)=>i));return x.every((v,i)=>v===i)?[...x.slice(1),x[0]]:x})():[])
 const [chosen,setChosen]=useState<number[]>([])
 const [errorChoice,setErrorChoice]=useState<number|null>(null)
 const [errorOrder]=useState(()=>q.mode==='error'?shuffle(q.lines.map((_,i)=>i)):[])
 const [input,setInput]=useState('')
 const [flipped,setFlipped]=useState(false)
 const [matchLeftOrder]=useState(()=>q.mode==='match'?shuffle(q.pairs.map((_,i)=>i)):[])
 const [matchRightOrder]=useState(()=>q.mode==='match'?shuffle(q.pairs.map((_,i)=>i)):[])
 const [matchSelected,setMatchSelected]=useState<number|null>(null)
 const [matchDone,setMatchDone]=useState<number[]>([])
 const [matchMiss,setMatchMiss]=useState(0)
 const [matchMessage,setMatchMessage]=useState('左のカードを選ぼう。')
 const matchRef=useRef<{selected:number|null;done:number[];miss:number}>({selected:null,done:[],miss:0})
 const composing=useRef(false)
 const activityResultRef=useRef<HTMLDivElement>(null)
 const [result,setResult]=useState<boolean|null>(null)
 const [saving,setSaving]=useState(false)
 const [failed,setFailed]=useState(false)
 const [paused,setPaused]=useState(false)
 const lock=useRef(false),advanced=useRef(false),next=useRef(onNext);next.current=onNext
 const advance=()=>{if(!advanced.current){advanced.current=true;next.current()}}
 useEffect(()=>{if(result!==true||q.mode==='card'||saving||failed||paused||!options.auto||document.hidden)return;const t=window.setTimeout(()=>{if(!document.hidden&&!advanced.current){advanced.current=true;next.current()}},850);const hidden=()=>{if(document.hidden)setPaused(true)};document.addEventListener('visibilitychange',hidden);return()=>{window.clearTimeout(t);document.removeEventListener('visibilitychange',hidden)}},[result,saving,failed,paused,options.auto,q.mode])
 const submit=(correct:boolean)=>{if(lock.current)return;lock.current=true;setResult(correct);setSaving(true);if(q.mode!=='card')playFeedback(correct,options);void onRecord(correct).catch(()=>setFailed(true)).finally(()=>setSaving(false))}
 useEffect(()=>{if(result!==null&&(!result||q.mode==='card'||!options.auto)&&window.matchMedia('(max-width:700px)').matches)activityResultRef.current?.scrollIntoView({block:'nearest',behavior:'auto'})},[result,options.auto,q.mode])
 const chooseLeft=(i:number)=>{const m=matchRef.current;if(lock.current||m.done.includes(i))return;m.selected=m.selected===i?null:i;setMatchSelected(m.selected);setMatchMessage(m.selected===null?'左のカードを選ぼう。':'対応する右のカードを選ぼう。')}
 const chooseRight=(i:number)=>{const m=matchRef.current;if(q.mode!=='match'||lock.current||m.selected===null||m.done.includes(i))return;if(m.selected!==i){m.miss++;setMatchMiss(m.miss);setMatchMessage('別のカードを選んでみよう。');playFeedback(false,options);return}m.done=[...m.done,i];m.selected=null;setMatchDone(m.done);setMatchSelected(null);if(m.done.length===q.pairs.length){setMatchMessage('すべてのペアが完成！');submit(m.miss===0)}else{setMatchMessage('ペア完成！ 次のカードを選ぼう。');playFeedback(true,options)}}
 const answer=q.mode==='order'?q.lines.join('\n'):q.mode==='error'?q.correction:q.mode==='card'?q.meaning:q.mode==='match'?q.pairs.map(p=>p.left+'＝'+p.right).join('\n'):q.accepted.join('／')
 return <article className={'activity-card activity-'+q.mode+(result!==null?' activity-answered':'')}>{q.mode!=='card'&&<p className="question-text">{q.question}</p>}
 {q.mode==='order'&&<><div className="order-counter">選択済み {chosen.length} / {q.lines.length}</div><div className="order-target">{chosen.length===0?<p>下の文章を順番にタップしてください。</p>:chosen.map((i,n)=><button key={i} disabled={result!==null} onClick={()=>setChosen(prev=>prev.filter(x=>x!==i))}><span>{n+1}</span>{q.lines[i]}<span aria-hidden="true">×</span></button>)}</div><div className="activity-options">{order.filter(i=>!chosen.includes(i)).map(i=><button key={i} disabled={result!==null} onClick={()=>setChosen(v=>v.includes(i)?v:[...v,i])}>{q.lines[i]}</button>)}</div>{result===null&&<div className="activity-actions activity-dock"><button className="btn" disabled={!chosen.length} onClick={()=>setChosen([])}>やり直す</button><button className="btn primary" disabled={chosen.length!==q.lines.length} onClick={()=>submit(chosen.every((x,i)=>x===i))}>答え合わせ</button></div>}</>}
 {q.mode==='error'&&<div className="activity-options">{errorOrder.map(i=><button key={i} disabled={result!==null} className={result!==null&&i===q.bad?'activity-correct':result!==null&&i===errorChoice?'activity-wrong':''} onClick={()=>{setErrorChoice(i);submit(i===q.bad)}}>{q.lines[i]}</button>)}</div>}
 {q.mode==='card'&&<><button className="flip-card" aria-pressed={flipped} disabled={result!==null} onClick={()=>setFlipped(v=>!v)}>{flipped?<><strong>{q.meaning}</strong><small>{q.example}</small></>:<><strong>{q.question}</strong><small>タップして意味を見る</small></>}</button>{flipped&&result===null&&<div className="activity-actions activity-dock"><button className="btn" onClick={()=>submit(false)}>まだ覚えていない</button><button className="btn primary" onClick={()=>submit(true)}>思い出せた</button></div>}</>}
 {q.mode==='match'&&<><div className="match-progress"><strong>{matchDone.length} / {q.pairs.length} ペア完成</strong><small>間違い {matchMiss} 回</small></div><div className="match-status" role="status">{matchMessage}</div><div className="match-board"><div className="match-column">{matchLeftOrder.map(i=><button key={i} aria-pressed={matchSelected===i} disabled={matchDone.includes(i)||result!==null} className={matchDone.includes(i)?'matched':matchSelected===i?'selected':''} onClick={()=>chooseLeft(i)}>{matchDone.includes(i)&&'✓ '}{q.pairs[i].left}</button>)}</div><div className="match-column">{matchRightOrder.map(i=><button key={i} disabled={matchSelected===null||matchDone.includes(i)||result!==null} className={matchDone.includes(i)?'matched':''} onClick={()=>chooseRight(i)}>{matchDone.includes(i)&&'✓ '}{q.pairs[i].right}</button>)}</div></div><p className="skill-note">何度でも選び直せます。全ペアを最初から正しく結べば習熟度に正答として記録します。</p></>}
 {q.mode==='blank'&&<><div className="blank-template">{q.template}</div><form onSubmit={e=>{e.preventDefault();if(!composing.current&&input.trim())submit(q.accepted.some(x=>normalizeBlank(x)===normalizeBlank(input)))}}><label className="blank-label">空欄に入る語句<input type="text" value={input} disabled={result!==null} onChange={e=>setInput(e.target.value)} onCompositionStart={()=>{composing.current=true}} onCompositionEnd={()=>{composing.current=false}} onKeyDown={e=>{if(e.key==='Enter'&&(e.nativeEvent.isComposing||composing.current))e.preventDefault()}} enterKeyHint="done" autoComplete="off" spellCheck={false} placeholder="ここに入力"/></label>{result===null&&<button className="btn primary" disabled={!input.trim()}>答え合わせ</button>}</form><p className="skill-note">登録した表現との一致で判定します。別の自然な表現もあり得ます。</p></>}
 {result!==null&&<div ref={activityResultRef} className={'activity-result '+(result?'right':'wrong')} role="status"><strong>{q.mode==='card'?(result?'覚えていた':'復習しよう'):result?'正解！':q.mode==='blank'?'登録解答と一致しません':q.mode==='match'?'全ペア完成！ 間違えた組み合わせを復習':'不正解・解説を確認'}</strong><p className="activity-answer">{answer}</p><p>{q.explanation}</p>{failed&&<p>履歴を保存できませんでした。</p>}<div className="activity-actions activity-dock"><span className={'activity-verdict '+(result?'right':'wrong')}>{q.mode==='card'?(result?'思い出せた':'復習'):result?'✓ 正解！':q.mode==='match'?'全ペア完成・要復習':'解説を確認'}</span>{result&&q.mode!=='card'&&options.auto&&!paused&&!failed&&<button className="btn" onClick={()=>setPaused(true)}>解説を読む</button>}<button className="btn primary" disabled={saving} onClick={advance}>{saving?'保存中…':'次へ →'}</button></div></div>}
 </article>
}

function WritingView({ onRecord,openLab }: { onRecord: (a: Attempt) => Promise<void>;openLab:(m:ActivityMode)=>void }) {
  const [lastWriting]=useState(()=>{try{const id=localStorage.getItem('bunshouken-trainer:last-writing:v1');return QUESTIONS.find((q):q is FreeQuestion=>q.kind==='free'&&q.id===id)}catch{return undefined}})
  const [category, setCategory] = useState<CategoryId>(lastWriting?.category??'summary')
  const [formatOnly,setFormatOnly]=useState(!!lastWriting?.rowLimit)
  const getPool=(cat:CategoryId,format:boolean)=>freeQuestionsByCategory(cat).filter(q=>!format||q.rowLimit)
  const [index, setIndex] = useState(()=>lastWriting?Math.max(0,getPool(lastWriting.category,!!lastWriting.rowLimit).findIndex(q=>q.id===lastWriting.id)):0)
  const pool = getPool(category,formatOnly)
  const q = pool[index]
  useEffect(()=>{if(q)try{localStorage.setItem('bunshouken-trainer:last-writing:v1',q.id)}catch{/* session only */}},[q])
  const hasDraft=(id:string)=>{try{return Boolean(localStorage.getItem('bunshouken-trainer:draft:'+id)?.trim())||Boolean((JSON.parse(localStorage.getItem('bunshouken-trainer:draft:'+id+':outline')??'[]') as string[]).some(v=>v.trim()))}catch{return false}}
  const selectWriting=(id:string)=>{const target=QUESTIONS.find((x):x is FreeQuestion=>x.kind==='free'&&x.id===id);if(!target)return;setCategory(target.category);const format=!!target.rowLimit;setFormatOnly(format);setIndex(getPool(target.category,format).findIndex(x=>x.id===id));window.scrollTo(0,0)}

  return (
    <section>
      <h2>読解・記述演習</h2><div className="writing-format-switch"><button className="btn" aria-pressed={!formatOnly} onClick={()=>{setFormatOnly(false);setIndex(0)}}>短文・通常練習</button><button className="btn" aria-pressed={formatOnly} onClick={()=>{setFormatOnly(true);setIndex(0)}}>本番行数で練習</button></div>
      <details className="writing-picker"><summary>問題を選ぶ・下書きから再開</summary><div className="writing-question-list">{CATEGORIES.filter(c=>freeQuestionsByCategory(c.id).length>0).map(c=><details key={c.id} open={category===c.id}><summary>{c.label}（{freeQuestionsByCategory(c.id).length}問）</summary>{freeQuestionsByCategory(c.id).map((x,i)=><button key={x.id} className="writing-question-link" aria-current={x.id===q?.id?'true':undefined} onClick={()=>selectWriting(x.id)}><span>{i+1}. {x.question}</span>{hasDraft(x.id)&&<small>下書きあり</small>}</button>)}</details>)}</div></details>
      <div className="writing-ladder"><button className="btn" onClick={()=>openLab('blank')}>STEP 1　穴埋めで準備</button><button className="btn" onClick={()=>openLab('order')}>STEP 2　文章を組み立てる</button><div><strong>STEP 3　構成メモ → 全文を書く</strong><small>以下から記述問題を選んで練習できます。</small></div></div>
      <p className="skill-note">時間制限・自動送りなし。まずは一段落や箇条書きで構成を考え、余裕のあるときに全文を書きましょう。下書きは端末に保存されます。</p>
      <p>
        要約・通信文・論説文作成の記述問題です。参考解答と自己採点基準で振り返り、ChatGPTへの添削依頼用プロンプトをコピーできます。
        記述答案は外部に送信されません。
      </p>
      <div className="category-grid">
        <button
          className={'btn category-tile '+(category==='summary'?'selected-category':'')} data-category="summary" aria-pressed={category==='summary'}
          onClick={() => {
            setCategory('summary')
            setIndex(0)
          }}
        >
          要約（{getPool('summary',formatOnly).length}問）
        </button>
        <button className={'btn category-tile '+(category==='letter'?'selected-category':'')} data-category="letter" aria-pressed={category==='letter'} onClick={() => {setCategory('letter'); setIndex(0)}}>通信文（{getPool('letter',formatOnly).length}問）</button>
        <button
          className={'btn category-tile '+(category==='essay'?'selected-category':'')} data-category="essay" aria-pressed={category==='essay'}
          onClick={() => {
            setCategory('essay')
            setIndex(0)
          }}
        >
          論説文作成（{getPool('essay',formatOnly).length}問）
        </button>
      </div>
      {q && (
        <>
          <p>
            第{index + 1}問 / 全{pool.length}問 — {categoryLabel(category)}
          </p>
          <FreeCard key={q.id} q={q} onRecord={onRecord} />
          <div className="free-nav writing-nav">
            <button className="btn" disabled={index === 0} onClick={() => {setIndex(index - 1);window.scrollTo(0,0)}}>
              前の問題へ
            </button>
            <button
              className="btn"
              disabled={index + 1 >= pool.length}
              onClick={() => {setIndex(index + 1);window.scrollTo(0,0)}}
            >
              次の問題へ
            </button>
          </div>
        </>
      )}
    </section>
  )
}

// ================= 履歴・弱点 =================

function HistoryView({
  attempts,
  go,
  openPractice,
  onClear,
  onImport,
}: {
  attempts: Attempt[]
  go: (tab: Tab) => void
  openPractice: (category:CategoryId)=>void
  onClear: () => Promise<void>
  onImport: (list: Attempt[]) => Promise<void>
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')

  const progress=summarizeStudyProgress(attempts)
  const total = attempts.length
  const correct = attempts.filter((a) => a.correct).length
  const rate = total > 0 ? Math.round((correct / total) * 100) : 0

  const byCategory=useMemo(()=>{
    const objective=[...QUESTIONS.filter(q=>q.kind==='choice'),...ACTIVITIES.filter(q=>q.mode!=='card')]
    const latest=latestAttempts(attempts.filter(a=>!a.selfScore))
    return CATEGORIES.map(c=>{const pool=objective.filter(q=>q.category===c.id),answered=pool.filter(q=>latest.has(q.id)),correct=answered.filter(q=>latest.get(q.id)?.correct).length,due=answered.filter(q=>masteryFor(attempts,q.id).due<=Date.now()).length;return {cat:c.id,bank:pool.length,total:answered.length,correct,rate:answered.length?Math.round(correct/answered.length*100):null,due}})
      .sort((a,b)=>a.total<5&&b.total>=5?1:a.total>=5&&b.total<5?-1:(a.rate??101)-(b.rate??101))
  },[attempts])

  const wrong = useMemo(() => {
    const latest = new Map<string, Attempt>()
    for (const a of attempts) if (!latest.has(a.questionId) || latest.get(a.questionId)!.answeredAt <= a.answeredAt) latest.set(a.questionId, a)
    const wrongIds = new Set([...latest.values()].filter(a => masteryFor(attempts,a.questionId).due<=Date.now()).map(a => a.questionId))
    return QUESTIONS.filter(
      (q): q is ChoiceQuestion => q.kind === 'choice' && wrongIds.has(q.id),
    )
  }, [attempts])

  const [busy,setBusy]=useState(false)
  const exportJson = () => {
    try{
      const blob=new Blob([JSON.stringify({version:2,exportedAt:new Date().toISOString(),attempts,local:collectLocal(localStorage)},null,2)],{type:'application/json'})
      const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='bunshouken-trainer-backup.json';document.body.appendChild(link);link.click();link.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000)
      setMessage('履歴・下書き・模試答案のバックアップを作成しました。ファイルは安全な場所に保管してください。')
    }catch{setMessage('バックアップを作成できませんでした。')}
  }
  const importJson=async(file:File)=>{
    if(busy)return
    setBusy(true)
    try{
      if(file.size>10*1024*1024)throw Error('ファイルが大きすぎます')
      const data=parseBackup(JSON.parse(await file.text()))
      const merged=mergeAttempts(attempts,data.attempts)
      const entries=Object.entries(data.local)
      const conflicts=entries.filter(([k,v])=>localStorage.getItem(k)!==null&&localStorage.getItem(k)!==v)
      if(!window.confirm(`履歴 ${merged.length-attempts.length}件を追加し、未保存の答案・下書きを復元します。現在の答案 ${conflicts.length}件は上書きしません。よろしいですか？`))return
      await onImport(merged)
      let restored=0,failed=0
      for(const [key,value] of entries){try{if(localStorage.getItem(key)===null){localStorage.setItem(key,value);restored++}}catch{failed++}}
      setMessage(`履歴 ${merged.length-attempts.length}件を追加、答案等 ${restored}件を復元しました。既存との競合 ${conflicts.length}件は保持。`+(failed?` ${failed}件は保存できませんでした。`:''))
    }catch(e){setMessage('読み込みに失敗しました。'+(e instanceof Error?e.message:'形式を確認してください。'))}finally{setBusy(false)}
  }

  return (
    <section>
      <h2>履歴・弱点分析</h2>
      <div className="stat-cards">
        <div className="stat-card">
          <span className="stat-num">{total}</span>
          <span className="stat-label">累計回答数</span>
        </div>
        <div className="stat-card">
          <span className="stat-num">{rate}%</span>
          <span className="stat-label">全演習の達成率</span>
        </div>
        <div className="stat-card">
          <span className="stat-num">{calcStreak(attempts)}日</span>
          <span className="stat-label">連続学習日数</span>
        </div>
      </div>

      <section className="study-pulse history-pulse" aria-labelledby="history-pulse-title">
        <h3 id="history-pulse-title">学習量の推移</h3>
        <p>直近7日間で <strong>{progress.activeDays}日</strong> ・ 延べ <strong>{progress.weeklyTotal}回</strong></p>
        <WeekChart days={progress.days}/>
        {progress.weeklyTotal===0&&<p className="chart-empty">直近7日間の学習記録はありません。問題に取り組むと、ここに反映されます。</p>}
      </section>

      <h3>分野別の弱点・学習範囲</h3>
      <p className="skill-note">選択式と客観採点できるミニ練習の各問題の直近結果のみ。自己採点とカードの自己評価は除外。回答済み5問未満は判断材料不足です。</p>
      <div className="weakness-list">{byCategory.map(v=><article className="weakness-card" key={v.cat} data-category={v.cat}>
        <div className="weakness-heading"><CategoryBadge id={v.cat}/><small>復習時期 {v.due}問</small></div>
        <div className="weakness-metric weakness-accuracy">
          <div><small>正答率</small><strong>{v.rate===null?'未回答':v.total<5?'参考 '+v.rate+'%':v.rate+'%'}</strong></div>
          {v.rate!==null?<progress max={100} value={v.rate} aria-label={categoryLabel(v.cat)+'の正答率'}/>:<span className="weakness-metric-empty" aria-hidden="true"/>}
          <small>{v.total? v.correct+'/'+v.total+'問正解'+(v.total<5?' · 判断材料不足':'') : '回答データなし'}</small>
        </div>
        <div className="weakness-metric weakness-coverage">
          <div><small>学習範囲</small><strong>{v.total}/{v.bank}問</strong></div>
          <progress max={v.bank||1} value={v.total} aria-label={categoryLabel(v.cat)+'の学習範囲'}/>
        </div>
        {choiceQuestionsByCategory(v.cat).length>0&&<button className="btn" onClick={()=>openPractice(v.cat)}>この分野を練習 →</button>}
      </article>)}</div>

      <h3>定着・復習</h3>
      <button className="btn primary" onClick={()=>go('review')} disabled={wrong.length===0}>復習時期の{wrong.length}問から復習 →</button>
      {wrong.length === 0 ? (
        <p>今すぐ復習する選択式問題はありません。</p>
      ) : (
        <ul className="wrong-list">
          {wrong.map((q) => (
            <li key={q.id}>
              <strong>{q.id}</strong>（{categoryLabel(q.category)}）：{q.question}
              <br />
              <details><summary>正解・解説を確認</summary><p>{q.options[q.answer]}</p><p>{q.explanation}</p></details>
            </li>
          ))}
        </ul>
      )}

      <h3>履歴データの管理</h3>
      <p>学習履歴は端末内にのみ保存され、外部へ送信されることはありません。JSONで履歴・記述下書き・模試答案をバックアップできます。読み込みは追記方式で、既存の答案は上書きしません。</p>
      <div className="free-actions">
        <button className="btn" disabled={busy} onClick={exportJson}>
          学習データをバックアップ
        </button>
        <button className="btn" disabled={busy} onClick={() => fileRef.current?.click()}>
          バックアップを読み込む
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden-input"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void importJson(f)
            e.target.value = ''
          }}
        />
        <button
          className="btn danger" disabled={busy}
          onClick={async () => {
            if (window.confirm('学習履歴をすべて削除しますか？')) {
              await onClear()
              setMessage('履歴を削除しました。')
            }
          }}
        >
          履歴をすべて削除
        </button>
      </div>
      {message && <p className="result ok">{message}</p>}
    </section>
  )
}

// ================= 設定 =================

function SettingsView({
  grade,
  onGradeChange,
}: {
  grade: string
  onGradeChange: (g: string) => void
}) {
  return (
    <section>
      <h2>設定</h2>
      <h3>読解補助</h3>
      <ReadingToggle/><p className="skill-note">ONで本文を一文ごとに区切り、OFFで原文表示に戻します。練習の設定は端末に保存されます。ミニ模試は毎回OFFから始まります。</p>
      <h3>回答時の演出・テンポ</h3>
      <FeedbackControls/>
      <h3>受検級</h3>
      <p>現在、問題が収録されているのは2級のみです。他の級は準備中です。</p>
      <div className="grade-list">
        {GRADES.map((g) => (
          <label key={g.id} className="grade-item">
            <input
              type="radio"
              name="grade"
              value={g.id}
              checked={grade === g.id}
              disabled={!g.available}
              onChange={() => onGradeChange(g.id)}
            />
            <strong>{g.label}</strong> — {g.note}
          </label>
        ))}
      </div>
      <h3>データの保存について</h3>
      <p>
        学習履歴はお使いの端末内の IndexedDB（利用できない場合は localStorage）にのみ保存され、
        外部サーバーへ送信されることはありません。ブラウザのデータを削除すると履歴も消えます。
        大切な履歴・下書き・模試答案は「履歴・弱点」タブからJSONで書き出して保管してください。
      </p>
      <h3>公式情報</h3>
      <ul>
        <li>
          <a href="https://www.kanken.or.jp/bunshouken/" target="_blank" rel="noreferrer">
            文章検 公式サイト（公益財団法人日本漢字能力検定協会）
          </a>
        </li>
      </ul>
    </section>
  )
}
