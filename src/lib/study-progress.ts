export type StudyAttempt = {questionId: string; answeredAt: number}

export type StudyDay = {
  /** Calendar date in the device's current time zone, not a UTC date. */
  date: string
  label: string
  count: number
}

export type StudyProgress = {
  /** Seven days in chronological order, including today. */
  days: StudyDay[]
  today: number
  /** Problems attempted for the first time today. */
  firstToday: number
  /** All additional attempts today, including a second attempt on a new problem. */
  repeatToday: number
  activeDays: number
  weeklyTotal: number
}

export const STUDY_SHARE_URL = 'https://c-a-p-engineer.github.io/bunshouken-trainer/'

function localDateKey(d: Date): string {
  return [String(d.getFullYear()).padStart(4, '0'), String(d.getMonth()+1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
}

export function summarizeStudyProgress(attempts: readonly StudyAttempt[], now: Date = new Date()): StudyProgress {
  // Calendar arithmetic keeps the seven labels consecutive across DST and month/year boundaries.
  const days = Array.from({length: 7}, (_, i) => {
    const d = new Date(now)
    d.setDate(d.getDate() - 6 + i)
    return {date: localDateKey(d), label: (d.getMonth()+1) + '/' + d.getDate(), count: 0}
  })
  const buckets = new Map(days.map(d => [d.date, d]))
  const first = new Map<string, number>()
  const todayKey = days[6].date
  const earliest = days[0].date
  const end = now.getTime()

  for (const a of attempts) {
    // Ignore invalid imported dates and future events; they are not completed practice.
    if (!Number.isFinite(a.answeredAt) || a.answeredAt > end) continue
    const date = new Date(a.answeredAt)
    if (!Number.isFinite(date.getTime())) continue
    const seen = first.get(a.questionId)
    if (seen === undefined || a.answeredAt < seen) first.set(a.questionId, a.answeredAt)
    const day = localDateKey(date)
    if (day >= earliest) {
      const bucket = buckets.get(day)
      if (bucket) bucket.count++
    }
  }

  let firstToday = 0
  for (const at of first.values()) if (localDateKey(new Date(at)) === todayKey) firstToday++
  const today = days[6].count
  return {
    days, today, firstToday, repeatToday: today - firstToday,
    activeDays: days.filter(d => d.count > 0).length,
    weeklyTotal: days.reduce((sum, d) => sum + d.count, 0),
  }
}

export function buildStudyShareText(progress: Pick<StudyProgress, 'today' | 'activeDays'>, includeStats = true): string {
  // No stored strings, item IDs, answers, raw history, or current browser location enter this text.
  const today = Number.isSafeInteger(progress.today) && progress.today > 0 ? progress.today : 0
  const days = Number.isSafeInteger(progress.activeDays) && progress.activeDays > 0 && progress.activeDays <= 7 ? progress.activeDays : 0
  const summary = [today > 0 ? '今日は' + today + '回挑戦' : '', days > 0 ? '直近7日で' + days + '日学習' : ''].filter(Boolean).join('、')
  return [
    '文章検トレーナーで、ことばの練習。',
    ...(includeStats && summary ? [summary + '。'] : []),
    '#文章検トレーナー',
    STUDY_SHARE_URL,
  ].join('\n')
}
