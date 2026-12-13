/**
 * Game state: a tiny external store with autosave to localStorage.
 * Achievements are evaluated on every update.
 */
import { useSyncExternalStore } from 'react'
import { MISSIONS } from '../data/chapters'
import type { ConceptId } from '../data/types'

export interface MissionRecord {
  /** Number of times TESTAR was pressed until (first) completion. */
  attempts: number
  hintsUsed: number
  completed: boolean
  hadError: boolean
  completedAt?: number
  xpEarned?: number
}

/** One press of TESTAR: when it happened, how it went and why it failed. */
export interface Attempt {
  at: number
  passed: number
  total: number
  /** Short reason of the first failing case; absent when everything passed. */
  reason?: string
  /** What to check next, when the failure was a Python error. */
  fix?: string
}

/** Only the most recent attempts of each mission are kept. */
export const HISTORY_LIMIT = 20

export interface GameState {
  version: 1
  introSeen: boolean
  currentMission: string
  missions: Record<string, MissionRecord>
  drafts: Record<string, string>
  history: Record<string, Attempt[]>
  xp: number
  achievements: Record<string, number>
  muted: boolean
  sandboxCode: string
  sandboxStdin: string
  seenScenes: Record<string, true>
  stats: {
    runs: number
    testRuns: number
    timeouts: number
    errors: number
    sandboxRuns: number
    replaysPassed: number
    docsOpened: string[]
  }
}

const KEY = 'mark1.escape-protocol.save.v1'

export function freshState(): GameState {
  return {
    version: 1,
    introSeen: false,
    currentMission: MISSIONS[0].id,
    missions: {},
    drafts: {},
    history: {},
    xp: 0,
    achievements: {},
    muted: false,
    sandboxCode:
      '# SANDBOX · laboratório livre\n# Nada aqui é avaliado. Experimente à vontade.\n\nfor i in range(3):\n    print(f"teste {i}: reator {\'ok\' if i < 2 else \'quente\'}")\n',
    sandboxStdin: '',
    seenScenes: {},
    stats: { runs: 0, testRuns: 0, timeouts: 0, errors: 0, sandboxRuns: 0, replaysPassed: 0, docsOpened: [] },
  }
}

/* ---------- loading: the saved text is untrusted ---------- */

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown, d: string) => (typeof v === 'string' ? v : d)
const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0)

/** Keeps only the entries of an object that pass the check. */
function entries<T>(v: unknown, parse: (x: unknown) => T | undefined): Record<string, T> {
  if (!isObj(v)) return {}
  const out: Record<string, T> = {}
  for (const [k, x] of Object.entries(v)) {
    const parsed = parse(x)
    if (parsed !== undefined) out[k] = parsed
  }
  return out
}

const record = (v: unknown): MissionRecord | undefined =>
  isObj(v)
    ? {
        attempts: count(v.attempts),
        hintsUsed: count(v.hintsUsed),
        completed: v.completed === true,
        hadError: v.hadError === true,
        completedAt: count(v.completedAt) || undefined,
        xpEarned: count(v.xpEarned) || undefined,
      }
    : undefined

const attempt = (v: unknown): Attempt | undefined =>
  isObj(v) && count(v.at) && count(v.total)
    ? { at: count(v.at), passed: count(v.passed), total: count(v.total), reason: typeof v.reason === 'string' ? v.reason : undefined, fix: typeof v.fix === 'string' ? v.fix : undefined }
    : undefined

/** Rebuilds a valid state from anything, replacing bad fields with defaults. */
export function sanitize(data: unknown): GameState {
  const base = freshState()
  if (!isObj(data)) return base
  const stats = isObj(data.stats) ? data.stats : {}
  const current = str(data.currentMission, base.currentMission)
  return {
    version: 1,
    introSeen: data.introSeen === true,
    currentMission: MISSIONS.some((m) => m.id === current) ? current : base.currentMission,
    missions: entries(data.missions, record),
    drafts: entries(data.drafts, (x) => (typeof x === 'string' ? x : undefined)),
    history: entries(data.history, (x) => (Array.isArray(x) ? x.map(attempt).filter((a) => a !== undefined).slice(-HISTORY_LIMIT) : undefined)),
    xp: count(data.xp),
    achievements: entries(data.achievements, (x) => count(x) || undefined),
    muted: data.muted === true,
    sandboxCode: str(data.sandboxCode, base.sandboxCode),
    sandboxStdin: str(data.sandboxStdin, ''),
    seenScenes: entries(data.seenScenes, (x) => (x === true ? (true as const) : undefined)),
    stats: {
      runs: count(stats.runs),
      testRuns: count(stats.testRuns),
      timeouts: count(stats.timeouts),
      errors: count(stats.errors),
      sandboxRuns: count(stats.sandboxRuns),
      replaysPassed: count(stats.replaysPassed),
      docsOpened: Array.isArray(stats.docsOpened) ? stats.docsOpened.filter((x): x is string => typeof x === 'string') : [],
    },
  }
}

function load(): GameState {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? sanitize(JSON.parse(raw)) : freshState()
  } catch {
    return freshState()
  }
}

type Listener = () => void
let state: GameState = load()
const listeners = new Set<Listener>()
const unlockListeners = new Set<(ids: string[]) => void>()
let saveTimer: number | undefined
let lastSaved = 0

// Achievements are defined in data and import this module's types only.
let evaluate: (s: GameState) => string[] = () => []
export function setAchievementEvaluator(fn: (s: GameState) => string[]) {
  evaluate = fn
}

function persist() {
  clearTimeout(saveTimer)
  saveTimer = window.setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
      lastSaved = Date.now()
      listeners.forEach((l) => l())
    } catch {
      /* storage full or unavailable: keep playing */
    }
  }, 300)
}

export const store = {
  get: () => state,
  lastSaved: () => lastSaved,
  subscribe(l: Listener) {
    listeners.add(l)
    return () => {
      listeners.delete(l)
    }
  },
  onUnlock(fn: (ids: string[]) => void) {
    unlockListeners.add(fn)
    return () => {
      unlockListeners.delete(fn)
    }
  },
  update(fn: (s: GameState) => GameState) {
    let next = fn(state)
    const unlocked = evaluate(next).filter((id) => !next.achievements[id])
    if (unlocked.length) {
      const now = Date.now()
      next = { ...next, achievements: { ...next.achievements, ...Object.fromEntries(unlocked.map((id) => [id, now])) } }
    }
    state = next
    listeners.forEach((l) => l())
    persist()
    if (unlocked.length) unlockListeners.forEach((l) => l(unlocked))
  },
  reset() {
    localStorage.removeItem(KEY)
    state = freshState()
    listeners.forEach((l) => l())
  },
}

export function useGame<T>(sel: (s: GameState) => T): T {
  return useSyncExternalStore(store.subscribe, () => sel(store.get()))
}

/* ---------- progression ---------- */

export const LEVELS = [
  { xp: 0, title: 'Prisioneiro' },
  { xp: 150, title: 'Mecânico de Caverna' },
  { xp: 400, title: 'Ferreiro de Código' },
  { xp: 750, title: 'Engenheiro de Campo' },
  { xp: 1150, title: 'Arquiteto de Sistemas' },
  { xp: 1600, title: 'Gênio Bilionário' },
  { xp: 2200, title: 'Classe Stark' },
]

export function levelInfo(xp: number) {
  let i = 0
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].xp) i++
  const cur = LEVELS[i]
  const next = LEVELS[i + 1]
  const progress = next ? (xp - cur.xp) / (next.xp - cur.xp) : 1
  return { level: i + 1, title: cur.title, next: next?.xp ?? null, progress }
}

/** XP for a first completion: base + bonus for first try and for no hints. */
export function xpFor(base: number, attempts: number, hints: number) {
  return base + (attempts === 1 ? 50 : 0) + (hints === 0 ? 30 : 0)
}

/** 0–1 quality score of a completed mission: hints and retries lower it. */
export function missionScore(r: MissionRecord | undefined) {
  if (!r?.completed) return 0
  return Math.max(0.3, 1 - 0.15 * r.hintsUsed - 0.1 * Math.max(0, r.attempts - 1))
}

export const CONCEPT_LABELS: Record<ConceptId, string> = {
  variables: 'Variáveis',
  types: 'Tipos',
  print: 'print()',
  input: 'input()',
  conversion: 'Conversão',
  arithmetic: 'Aritmética',
  comparison: 'Comparações',
  booleans: 'Booleanos',
  conditionals: 'if/elif/else',
  logic: 'and/or/not',
  loops: 'for/while',
  lists: 'Listas',
  tuples: 'Tuplas',
  dicts: 'Dicionários',
  strings: 'Strings',
  functions: 'Funções',
  scope: 'Escopo',
  modules: 'Módulos',
  exceptions: 'Exceções',
}

/** Mastery per concept: mean mission score over the missions that train it. */
export function mastery(s: GameState): { id: ConceptId; label: string; value: number; missions: number }[] {
  return (Object.keys(CONCEPT_LABELS) as ConceptId[]).map((id) => {
    const ms = MISSIONS.filter((m) => m.concepts.includes(id))
    const value = ms.length ? ms.reduce((a, m) => a + missionScore(s.missions[m.id]), 0) / ms.length : 0
    return { id, label: CONCEPT_LABELS[id], value, missions: ms.length }
  })
}
