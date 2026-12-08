import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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

type Tab = 'home' | 'diagnostic' | 'quiz' | 'practice' | 'writing' | 'history' | 'settings'

const TABS: { id: Tab; label: string }[] = [
  { id: 'home', label: 'ホーム' },
  { id: 'diagnostic', label: '実力診断' },
  { id: 'quiz', label: '一問一答' },
  { id: 'practice', label: 'カテゴリ演習' },
  { id: 'writing', label: '読解・記述' },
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

function todayCount(attempts: Attempt[]): number {
  const today = new Date().toDateString()
  return attempts.filter((a) => new Date(a.answeredAt).toDateString() === today).length
}

export default function App() {
  const [tab, setTab] = useState<Tab>('home')
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [grade, setGrade] = useState<string>('2級')

  useEffect(() => {
    loadSettings()
    setGrade(loadSettings().grade)
    void loadAttempts().then(setAttempts)
  }, [])

  const recordAttempt = useCallback(async (attempt: Attempt) => {
    await saveAttempt(attempt)
    setAttempts((prev) => [...prev, attempt])
  }, [])

  const stats = useMemo(() => {
    const total = attempts.length
    const correct = attempts.filter((a) => a.correct).length
    const rate = total > 0 ? Math.round((correct / total) * 100) : 0
    return { total, correct, rate, streak: calcStreak(attempts), today: todayCount(attempts) }
  }, [attempts])

  const changeGrade = (g: string) => {
    setGrade(g)
    saveSettings({ grade: g })
  }

  return (
    <div className="app">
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
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <main className="main">
        {tab === 'home' && (
          <HomeView stats={stats} go={setTab} />
        )}
        {tab === 'diagnostic' && <DiagnosticView onRecord={recordAttempt} />}
        {tab === 'quiz' && <QuizView onRecord={recordAttempt} />}
        {tab === 'practice' && <PracticeView onRecord={recordAttempt} />}
        {tab === 'writing' && <WritingView onRecord={recordAttempt} />}
        {tab === 'history' && (
          <HistoryView
            attempts={attempts}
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
      </main>

      <footer className="footer">
        <p>
          文章読解・作成能力検定（文章検）は公益財団法人日本漢字能力検定協会が実施する検定です。
          問題はすべてオリジナルです。公式の過去問・問題例の転載はしていません。
        </p>
        <p>学習データはお使いの端末内にのみ保存され、外部へ送信されることはありません。</p>
      </footer>
    </div>
  )
}

// ================= ホーム =================

function HomeView({
  stats,
  go,
}: {
  stats: { total: number; correct: number; rate: number; streak: number; today: number }
  go: (tab: Tab) => void
}) {
  return (
    <section>
      <h2>文章検 2級対策をはじめましょう</h2>
      <div className="exam-facts">
        <h3>試験の概要（2級）</h3>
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
          <span className="stat-label">正答率</span>
        </div>
        <div className="stat-card">
          <span className="stat-num">{stats.streak}日</span>
          <span className="stat-label">連続学習日数</span>
        </div>
      </div>

      <div className="start-buttons">
        <button className="btn primary" onClick={() => go('diagnostic')}>実力診断をはじめる（10問）</button>
        <button className="btn" onClick={() => go('quiz')}>一問一答をはじめる</button>
        <button className="btn" onClick={() => go('practice')}>カテゴリ演習をはじめる</button>
        <button className="btn" onClick={() => go('writing')}>読解・記述演習をはじめる</button>
      </div>

      <h3>収録問題（全100問・すべてオリジナル）</h3>
      <ul className="category-list">
        {CATEGORIES.map((c) => (
          <li key={c.id}>
            <strong>{c.label}</strong>：{questionsByCategory(c.id).length}問 — {c.description}
          </li>
        ))}
      </ul>
    </section>
  )
}

// ================= 選択式問題の共通コンポーネント =================

function ChoiceCard({
  q,
  onAnswer,
}: {
  q: ChoiceQuestion
  onAnswer: (correct: boolean) => void
}) {
  const [selected, setSelected] = useState<number | null>(null)
  const answered = selected !== null

  const choose = (i: number) => {
    if (answered) return
    setSelected(i)
    onAnswer(i === q.answer)
  }

  return (
    <article className="question-card">
      {q.passage && <div className="passage">{q.passage}</div>}
      <p className="question-text">{q.question}</p>
      <div className="options">
        {q.options.map((opt, i) => {
          let cls = 'option'
          if (answered) {
            if (i === q.answer) cls += ' correct'
            else if (i === selected) cls += ' wrong'
            else cls += ' dim'
          }
          return (
            <button key={i} className={cls} onClick={() => choose(i)} disabled={answered}>
              {opt}
            </button>
          )
        })}
      </div>
      {answered && (
        <div className={selected === q.answer ? 'result ok' : 'result ng'}>
          {selected === q.answer ? '正解です！' : '不正解です。正解は「' + q.options[q.answer] + '」です。'}
        </div>
      )}
      {answered && (
        <div className="explanation">
          <h4>解説</h4>
          <p>{q.explanation}</p>
        </div>
      )}
    </article>
  )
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
    await onRecord({ questionId: q.id, correct, answeredAt: Date.now() })
    setAnswers((prev) => [...prev, correct])
  }

  const next = () => {
    if (index + 1 < questions.length) setIndex(index + 1)
    else setDone(true)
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
            ? '合格ライン（70%）をクリアしました！'
            : '合格ライン（70%）には届きませんでした。弱点カテゴリから復習しましょう。'}
        </p>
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
      <h2>実力診断（全10問）</h2>
      <p>
        第{index + 1}問 / 全{questions.length}問 — {categoryLabel(q.category)}
      </p>
      <ChoiceCard key={q.id} q={q} onAnswer={handleAnswer} />
      {answers.length > index && (
        <button className="btn primary" onClick={next}>
          {index + 1 < questions.length ? '次の問題へ' : '結果を見る'}
        </button>
      )}
    </section>
  )
}

// ================= 一問一答 =================

function QuizView({ onRecord }: { onRecord: (a: Attempt) => Promise<void> }) {
  const [current, setCurrent] = useState<ChoiceQuestion>(() =>
    shuffle(QUESTIONS.filter((q): q is ChoiceQuestion => q.kind === 'choice'))[0],
  )
  const [answered, setAnswered] = useState(false)

  const next = () => {
    const pool = QUESTIONS.filter((q): q is ChoiceQuestion => q.kind === 'choice')
    setCurrent(shuffle(pool)[0])
    setAnswered(false)
  }

  return (
    <section>
      <h2>一問一答</h2>
      <p>ランダムに出題される選択式問題に答えて、すぐに解説を確認できます。</p>
      <p>
        カテゴリ：{categoryLabel(current.category)} ／ 難易度：{'★'.repeat(current.difficulty)}
      </p>
      <ChoiceCard
        key={current.id}
        q={current}
        onAnswer={async (correct) => {
          if (!answered) {
            setAnswered(true)
            await onRecord({ questionId: current.id, correct, answeredAt: Date.now() })
          }
        }}
      />
      {answered && (
        <button className="btn primary" onClick={next}>
          次の問題へ
        </button>
      )}
    </section>
  )
}

// ================= カテゴリ演習 =================

function PracticeView({ onRecord }: { onRecord: (a: Attempt) => Promise<void> }) {
  const [category, setCategory] = useState<CategoryId | null>(null)
  const [index, setIndex] = useState(0)
  const [answered, setAnswered] = useState(false)
  const [sessionCorrect, setSessionCorrect] = useState(0)

  const pool = useMemo(
    () => (category ? choiceQuestionsByCategory(category) : []),
    [category],
  )

  const pick = (cat: CategoryId) => {
    setCategory(cat)
    setIndex(0)
    setAnswered(false)
    setSessionCorrect(0)
  }

  if (!category) {
    return (
      <section>
        <h2>カテゴリ演習</h2>
        <p>カテゴリを選んで、選択式問題を順番に解いていきます。</p>
        <div className="category-grid">
          {CATEGORIES.filter((c) => choiceQuestionsByCategory(c.id).length > 0).map((c) => (
            <button key={c.id} className="btn category-btn" onClick={() => pick(c.id)}>
              {c.label}（{choiceQuestionsByCategory(c.id).length}問）
              <span className="category-desc">{c.description}</span>
            </button>
          ))}
        </div>
      </section>
    )
  }

  const q = pool[index]
  const finished = index >= pool.length
  if (finished) {
    return (
      <section>
        <h2>{categoryLabel(category)}の演習が完了しました</h2>
        <p className="big-score">
          正解 {sessionCorrect} / {pool.length}問
        </p>
        <button className="btn primary" onClick={() => setCategory(null)}>
          カテゴリを選び直す
        </button>
      </section>
    )
  }

  return (
    <section>
      <h2>カテゴリ演習：{categoryLabel(category)}</h2>
      <p>
        第{index + 1}問 / 全{pool.length}問
      </p>
      <ChoiceCard
        key={q.id}
        q={q}
        onAnswer={async (correct) => {
          if (!answered) {
            setAnswered(true)
            if (correct) setSessionCorrect((n) => n + 1)
            await onRecord({ questionId: q.id, correct, answeredAt: Date.now() })
          }
        }}
      />
      {answered && (
        <button
          className="btn primary"
          onClick={() => {
            setIndex(index + 1)
            setAnswered(false)
          }}
        >
          {index + 1 < pool.length ? '次の問題へ' : '結果を見る'}
        </button>
      )}
      <button className="btn" onClick={() => setCategory(null)}>
        カテゴリを選び直す
      </button>
    </section>
  )
}

// ================= 読解・記述 =================

function FreeCard({
  q,
  onRecord,
}: {
  q: FreeQuestion
  onRecord: (a: Attempt) => Promise<void>
}) {
  const [text, setText] = useState('')
  const [checked, setChecked] = useState<boolean[]>(q.rubric.map(() => false))
  const [showAnswer, setShowAnswer] = useState(false)
  const [saved, setSaved] = useState(false)
  const [copied, setCopied] = useState(false)

  const toggleCheck = (i: number) => {
    setChecked((prev) => prev.map((v, j) => (j === i ? !v : v)))
  }

  const saveSelfScore = async () => {
    const n = checked.filter(Boolean).length
    await onRecord({
      questionId: q.id,
      correct: n >= Math.ceil(q.rubric.length / 2),
      selfScore: { checked: n, total: q.rubric.length },
      answeredAt: Date.now(),
    })
    setSaved(true)
  }

  const copyPrompt = async () => {
    const prompt = q.chatgptPrompt + '\n' + text
    try {
      await navigator.clipboard.writeText(prompt)
      setCopied(true)
    } catch {
      // クリップボードが使えない場合はテキストエリアに表示する
      const el = document.getElementById('prompt-fallback-' + q.id) as HTMLTextAreaElement | null
      if (el) {
        el.value = prompt
        el.select()
      }
    }
  }

  return (
    <article className="question-card">
      {q.passage && <div className="passage">{q.passage}</div>}
      <p className="question-text">{q.question}</p>
      <textarea
        className="free-text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={8}
        placeholder="ここにあなたの答案を書いてください。外部には送信されません。"
        aria-label="答案入力欄"
      />
      <p className="char-count">現在の文字数：{text.length}字</p>
      <div className="free-actions">
        <button className="btn" onClick={() => setShowAnswer((v) => !v)}>
          {showAnswer ? '参考解答を隠す' : '参考解答・自己採点基準を見る'}
        </button>
        <button className="btn" onClick={copyPrompt}>
          ChatGPT添削用プロンプトをコピー
        </button>
      </div>
      {copied && <p className="result ok">プロンプトをコピーしました。ChatGPTに貼り付けて添削を依頼できます（このアプリから外部へデータは送信されません）。</p>}
      <textarea
        id={'prompt-fallback-' + q.id}
        className="prompt-fallback"
        readOnly
        aria-label="コピー用プロンプト"
        rows={3}
        placeholder="コピーに失敗した場合はこちらにプロンプトが表示されます。"
      />
      {showAnswer && (
        <div className="explanation">
          <h4>参考解答（オリジナル）</h4>
          <p>{q.referenceAnswer}</p>
          <h4>自己採点チェックリスト</h4>
          <ul className="rubric-list">
            {q.rubric.map((item, i) => (
              <li key={i}>
                <label>
                  <input
                    type="checkbox"
                    checked={checked[i]}
                    onChange={() => toggleCheck(i)}
                  />
                  {item}
                </label>
              </li>
            ))}
          </ul>
          <button className="btn primary" onClick={saveSelfScore} disabled={saved}>
            {saved ? '自己採点を保存しました' : '自己採点を保存する'}
          </button>
        </div>
      )}
    </article>
  )
}

function WritingView({ onRecord }: { onRecord: (a: Attempt) => Promise<void> }) {
  const [category, setCategory] = useState<CategoryId>('summary')
  const [index, setIndex] = useState(0)
  const pool = useMemo(() => freeQuestionsByCategory(category), [category])
  const q = pool[index]

  return (
    <section>
      <h2>読解・記述演習</h2>
      <p>
        要約・論説文作成の記述問題です。参考解答と自己採点基準で振り返り、ChatGPTへの添削依頼用プロンプトをコピーできます。
        記述答案は外部に送信されません。
      </p>
      <div className="category-grid">
        <button
          className={category === 'summary' ? 'btn primary' : 'btn'}
          onClick={() => {
            setCategory('summary')
            setIndex(0)
          }}
        >
          要約（{freeQuestionsByCategory('summary').length}問）
        </button>
        <button
          className={category === 'essay' ? 'btn primary' : 'btn'}
          onClick={() => {
            setCategory('essay')
            setIndex(0)
          }}
        >
          論説文作成（{freeQuestionsByCategory('essay').length}問）
        </button>
      </div>
      {q && (
        <>
          <p>
            第{index + 1}問 / 全{pool.length}問 — {categoryLabel(category)}
          </p>
          <FreeCard key={q.id} q={q} onRecord={onRecord} />
          <div className="free-nav">
            <button className="btn" disabled={index === 0} onClick={() => setIndex(index - 1)}>
              前の問題へ
            </button>
            <button
              className="btn"
              disabled={index + 1 >= pool.length}
              onClick={() => setIndex(index + 1)}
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
  onClear,
  onImport,
}: {
  attempts: Attempt[]
  onClear: () => Promise<void>
  onImport: (list: Attempt[]) => Promise<void>
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')

  const total = attempts.length
  const correct = attempts.filter((a) => a.correct).length
  const rate = total > 0 ? Math.round((correct / total) * 100) : 0

  const byCategory = useMemo(() => {
    const map = new Map<CategoryId, { total: number; correct: number }>()
    for (const a of attempts) {
      const q = QUESTIONS.find((qq) => qq.id === a.questionId)
      if (!q) continue
      const cur = map.get(q.category) ?? { total: 0, correct: 0 }
      cur.total += 1
      if (a.correct) cur.correct += 1
      map.set(q.category, cur)
    }
    return [...map.entries()]
      .map(([cat, v]) => ({
        cat,
        ...v,
        rate: v.total > 0 ? Math.round((v.correct / v.total) * 100) : 0,
      }))
      .sort((a, b) => a.rate - b.rate)
  }, [attempts])

  const wrong = useMemo(() => {
    const wrongIds = new Set(
      attempts.filter((a) => !a.correct).map((a) => a.questionId),
    )
    return QUESTIONS.filter(
      (q): q is ChoiceQuestion => q.kind === 'choice' && wrongIds.has(q.id),
    )
  }, [attempts])

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), attempts }, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'bunshouken-trainer-history.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const importJson = async (file: File) => {
    try {
      const parsed: unknown = JSON.parse(await file.text())
      const list = (parsed as { attempts?: unknown }).attempts
      if (!Array.isArray(list)) throw new Error('形式が正しくありません')
      const valid = list.filter(
        (a): a is Attempt =>
          a !== null &&
          typeof a === 'object' &&
          typeof (a as Attempt).questionId === 'string' &&
          typeof (a as Attempt).correct === 'boolean' &&
          typeof (a as Attempt).answeredAt === 'number',
      )
      await onImport(valid)
      setMessage(valid.length + '件の履歴を読み込みました。')
    } catch {
      setMessage('読み込みに失敗しました。JSONファイルの形式をご確認ください。')
    }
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
          <span className="stat-label">正答率</span>
        </div>
        <div className="stat-card">
          <span className="stat-num">{calcStreak(attempts)}日</span>
          <span className="stat-label">連続学習日数</span>
        </div>
      </div>

      <h3>カテゴリ別正答率（低い順＝弱点）</h3>
      {byCategory.length === 0 ? (
        <p>まだ回答履歴がありません。問題を解くと、ここに弱点分析が表示されます。</p>
      ) : (
        <ul className="category-list">
          {byCategory.map(({ cat, total: t, correct: c, rate: r }) => (
            <li key={cat}>
              <strong>{categoryLabel(cat)}</strong>：{c} / {t}問正解（{r}%）
            </li>
          ))}
        </ul>
      )}

      <h3>誤答復習</h3>
      {wrong.length === 0 ? (
        <p>誤答はありません。間違えた問題はここに一覧表示されます。</p>
      ) : (
        <ul className="wrong-list">
          {wrong.map((q) => (
            <li key={q.id}>
              <strong>{q.id}</strong>（{categoryLabel(q.category)}）：{q.question}
              <br />
              正解：{q.options[q.answer]}
            </li>
          ))}
        </ul>
      )}

      <h3>履歴データの管理</h3>
      <p>学習履歴は端末内にのみ保存され、外部へ送信されることはありません。JSONファイルとして書き出し・読み込みができます。</p>
      <div className="free-actions">
        <button className="btn" onClick={exportJson}>
          履歴をJSONで書き出す
        </button>
        <button className="btn" onClick={() => fileRef.current?.click()}>
          履歴をJSONから読み込む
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
          className="btn danger"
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
        大切な履歴は「履歴・弱点」タブからJSONで書き出して保管してください。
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
