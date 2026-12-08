// 学習履歴の保存層
// 原則として IndexedDB に保存し、利用できない場合は localStorage にフォールバックします。
// 学習データはすべて端末内に保持され、外部へ送信されることはありません。

export interface Attempt {
  questionId: string
  correct: boolean
  /** 自由記述の自己採点（チェックした項目数 / 項目総数）。選択式では undefined */
  selfScore?: { checked: number; total: number }
  answeredAt: number
}

export interface Settings {
  grade: string
}

const DB_NAME = 'bunshouken-trainer'
const DB_VERSION = 1
const STORE_NAME = 'attempts'
const LS_KEY = 'bunshouken-trainer:attempts:v1'
const LS_SETTINGS_KEY = 'bunshouken-trainer:settings:v1'

function idbAvailable(): boolean {
  try {
    return typeof indexedDB !== 'undefined'
  } catch {
    return false
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE_NAME)) {
        req.result.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function idbAddAttempt(attempt: Attempt): Promise<void> {
  const db = await openDb()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).add({ ...attempt })
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

async function idbGetAttempts(): Promise<Attempt[]> {
  const db = await openDb()
  try {
    return await new Promise<Attempt[]>((resolve, reject) => {
      const req = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).getAll()
      req.onsuccess = () => resolve(req.result as Attempt[])
      req.onerror = () => reject(req.error)
    })
  } finally {
    db.close()
  }
}

async function idbClearAttempts(): Promise<void> {
  const db = await openDb()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).clear()
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

async function idbReplaceAttempts(attempts: Attempt[]): Promise<void> {
  const db = await openDb()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      const store = tx.objectStore(STORE_NAME)
      store.clear()
      for (const a of attempts) store.add({ ...a })
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

function lsGetAttempts(): Attempt[] {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as Attempt[]) : []
  } catch {
    return []
  }
}

function lsSaveAttempts(attempts: Attempt[]): void {
  localStorage.setItem(LS_KEY, JSON.stringify(attempts))
}

/** IndexedDB が使えない場合のフォールバック先を示す */
export let storageBackend: 'indexeddb' | 'localstorage' = idbAvailable()
  ? 'indexeddb'
  : 'localstorage'

export async function saveAttempt(attempt: Attempt): Promise<void> {
  if (storageBackend === 'indexeddb') {
    try {
      await idbAddAttempt(attempt)
      return
    } catch {
      storageBackend = 'localstorage'
    }
  }
  const attempts = lsGetAttempts()
  attempts.push(attempt)
  lsSaveAttempts(attempts)
}

export async function loadAttempts(): Promise<Attempt[]> {
  if (storageBackend === 'indexeddb') {
    try {
      return await idbGetAttempts()
    } catch {
      storageBackend = 'localstorage'
    }
  }
  return lsGetAttempts()
}

export async function clearAttempts(): Promise<void> {
  if (storageBackend === 'indexeddb') {
    try {
      await idbClearAttempts()
      return
    } catch {
      storageBackend = 'localstorage'
    }
  }
  localStorage.removeItem(LS_KEY)
}

export async function replaceAttempts(attempts: Attempt[]): Promise<void> {
  if (storageBackend === 'indexeddb') {
    try {
      await idbReplaceAttempts(attempts)
      return
    } catch {
      storageBackend = 'localstorage'
    }
  }
  lsSaveAttempts(attempts)
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(LS_SETTINGS_KEY)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (parsed && typeof parsed === 'object' && 'grade' in parsed) {
        return { grade: String((parsed as Settings).grade) }
      }
    }
  } catch {
    // 既定値にフォールバック
  }
  return { grade: '2級' }
}

export function saveSettings(settings: Settings): void {
  localStorage.setItem(LS_SETTINGS_KEY, JSON.stringify(settings))
}

/** 連続学習日数を計算する */
export function calcStreak(attempts: Attempt[]): number {
  const days = new Set(
    attempts.map((a) => new Date(a.answeredAt).toDateString()),
  )
  let streak = 0
  const d = new Date()
  // 今日の記録がなければ昨日から数える
  if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1)
  while (days.has(d.toDateString())) {
    streak += 1
    d.setDate(d.getDate() - 1)
  }
  return streak
}
