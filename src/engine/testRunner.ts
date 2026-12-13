// Roda o código do jogador contra cada caso de teste da missão.
import type { Mission, TestCase } from '../data/types'
import { pyRuntime } from './pyRuntime'
import type { RunResult } from './types'

export interface TestOutcome {
  test: TestCase
  pass: boolean
  message: string | null
  result: RunResult
}

/**
 * Runs the player's code once per test case (fresh namespace every time) and
 * judges behaviour. Stops early on syntax errors and timeouts: they would fail
 * every remaining case the same way.
 */
export async function runMissionTests(mission: Mission, code: string, onEach?: (o: TestOutcome, i: number) => void): Promise<TestOutcome[]> {
  const out: TestOutcome[] = []
  for (let i = 0; i < mission.tests.length; i++) {
    const test = mission.tests[i]
    const result = await pyRuntime.run({ code, inputs: test.inputs, preset: test.preset, probes: test.probes })
    let message: string | null
    if (result.timedOut) message = 'O programa não terminou a tempo.'
    else if (result.error) message = `${result.error.type}: ${result.error.message}`
    else message = test.check(result)
    const o: TestOutcome = { test, pass: message === null, message, result }
    out.push(o)
    onEach?.(o, i)
    if (result.timedOut) break
    if (result.error && (result.error.type === 'SyntaxError' || result.error.type === 'IndentationError')) break
  }
  return out
}
