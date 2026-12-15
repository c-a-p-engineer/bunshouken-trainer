import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// GitHub Pages builds on Node 20; use the existing TypeScript dependency there.
async function loadStudyProgress() {
  if (process.features.typescript) return import('../src/lib/study-progress.ts')
  const ts = (await import('typescript')).default
  const source = readFileSync(new URL('../src/lib/study-progress.ts', import.meta.url), 'utf8')
  const js = ts.transpileModule(source, {
    compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext},
  }).outputText
  return import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'))
}

const {summarizeStudyProgress, buildStudyShareText, STUDY_SHARE_URL} = await loadStudyProgress()

const now = new Date(2026,0,2,12)
const at = (questionId, y, m, d, h=10) => ({questionId, answeredAt: new Date(y,m-1,d,h).getTime()})

test('seven local dates span the previous year and are ordered oldest first', () => {
  const {days, today, activeDays, weeklyTotal} = summarizeStudyProgress([
    at('outside',2025,12,26),
    at('start',2025,12,27),
    at('mid',2025,12,31),
    at('now',2026,1,2),
    at('future',2026,1,2,13),
    {questionId:'bad',answeredAt:NaN},
  ], now)
  assert.deepEqual(days.map(d=>d.date), ['2025-12-27','2025-12-28','2025-12-29','2025-12-30','2025-12-31','2026-01-01','2026-01-02'])
  assert.deepEqual(days.map(d=>d.count), [1,0,0,0,1,0,1])
  assert.equal(today, 1)
  assert.equal(activeDays, 3)
  assert.equal(weeklyTotal, 3)
})

test('first/repeat classification covers unsorted and older-than-week activity', () => {
  const p = summarizeStudyProgress([
    at('new',2026,1,2,11),
    at('old',2026,1,2),
    at('new',2026,1,2),
    at('other-new',2026,1,2),
    at('old',2025,11,1),
  ], now)
  assert.equal(p.today, 4)
  assert.equal(p.firstToday, 2)
  assert.equal(p.repeatToday, 2)
  assert.equal(p.weeklyTotal, 4)
})

test('spring DST boundary still produces consecutive local dates', () => {
  const p = summarizeStudyProgress([at('before',2026,3,7), at('after',2026,3,8)], new Date(2026,2,9,0,30))
  assert.deepEqual(p.days.slice(-3).map(d=>d.date), ['2026-03-07','2026-03-08','2026-03-09'])
  assert.equal(p.today, 0)
  assert.equal(p.activeDays, 2)
})

test('sharing includes only chosen aggregate numbers and fixed public URL', () => {
  const p = summarizeStudyProgress([at('PRIVATE-ANSWER',2026,1,2)], now)
  assert.match(buildStudyShareText(p), /今日は1回挑戦/)
  assert.doesNotMatch(buildStudyShareText(p), /PRIVATE-ANSWER/)
  assert.doesNotMatch(buildStudyShareText(p,false), /今日は|直近7日|学習/)
  assert.doesNotMatch(buildStudyShareText(summarizeStudyProgress([],now)), /今日は0|0日/)
  assert.ok(buildStudyShareText(p).endsWith(STUDY_SHARE_URL))
  assert.doesNotMatch(buildStudyShareText({today:'PRIVATE',activeDays:'PRIVATE'}), /PRIVATE/)
})
