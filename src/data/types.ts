// Tipos dos dados do jogo (missão, capítulo, teste, conceito).
import type { PyValue, RunResult } from '../engine/types'

export type CharacterId = 'stark' | 'yinsen' | 'raza' | 'system' | 'narrator'

export interface DialogueLine {
  who: CharacterId
  text: string
}

export type ConceptId =
  | 'variables'
  | 'types'
  | 'print'
  | 'input'
  | 'conversion'
  | 'arithmetic'
  | 'comparison'
  | 'booleans'
  | 'conditionals'
  | 'logic'
  | 'loops'
  | 'lists'
  | 'tuples'
  | 'dicts'
  | 'strings'
  | 'functions'
  | 'scope'
  | 'modules'
  | 'exceptions'

/** A behavioural test: run the player's code with these inputs, then judge the result. */
export interface TestCase {
  /** Human description of the scenario, e.g. "temperatura 90°C, limite 90°C". */
  label: string
  inputs?: string[]
  preset?: Record<string, PyValue>
  /** Python expressions evaluated after the program, e.g. { a: "power_output(8, 2.5, 12)" }. */
  probes?: Record<string, string>
  /** Returns null when the behaviour is correct, otherwise a Portuguese explanation. */
  check: (r: RunResult) => string | null
}

export type VizKind =
  | 'scanner'
  | 'manifest'
  | 'battery'
  | 'coils'
  | 'reactor-temp'
  | 'reactor-stability'
  | 'reactor-energy'
  | 'reactor-alerts'
  | 'forge-heat'
  | 'plates'
  | 'balance'
  | 'transmission'
  | 'circuit'

export interface CodeExample {
  title: string
  code: string
  /** What to notice, md-lite. */
  explain: string
  /** stdin lines when the example calls input(). */
  inputs?: string[]
}

export interface InventoryItem {
  id: string
  name: string
  description: string
}

export interface Mission {
  id: string
  chapter: number
  codename: string
  title: string
  before: DialogueLine[]
  after: DialogueLine[]
  /** Narrative context, md-lite. */
  context: string
  /** The engineering problem, md-lite. */
  problem: string
  /** One-line goal. */
  objective: string
  /** Technical documentation for the component (md-lite). */
  techDoc: string
  concept: { title: string; body: string; fromC?: string; example: string; exampleInputs?: string[] }
  /** Worked examples shown (and runnable) in the briefing. */
  examples: CodeExample[]
  starterCode: string
  /** stdin lines for the EXECUTAR button. */
  defaultInputs?: string[]
  /** Simulated sensor values for the EXECUTAR button. */
  defaultPreset?: Record<string, PyValue>
  tests: TestCase[]
  hints: string[]
  concepts: ConceptId[]
  xp: number
  reward: InventoryItem
  viz: VizKind
  /** Docs library entries relevant to this mission. */
  docs: string[]
}

export type ChapterTheme = 'forge' | 'hologram'

export interface Chapter {
  id: number
  code: string
  title: string
  subtitle: string
  topics: string[]
  theme: ChapterTheme
  /** Mission ids; empty for chapters not built yet. */
  missions: string[]
  /** False while the chapter content does not exist yet. */
  available: boolean
  intro: DialogueLine[]
  outro: DialogueLine[]
  /** Map coordinates (0–100) for the chapter map. */
  pos: { x: number; y: number }
}
