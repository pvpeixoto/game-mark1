/** Helpers used by mission tests to judge behaviour (output, variables), never source text. */
import type { PyValue, RunResult } from './types'

export function outLines(r: RunResult): string[] {
  return r.stdout
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
}

export function showOut(r: RunResult, max = 6): string {
  const lines = outLines(r)
  if (!lines.length) return '(nenhuma saída)'
  const shown = lines.slice(-max)
  return shown.map((l) => `› ${l}`).join('\n') + (lines.length > max ? `\n(… ${lines.length - max} linhas antes)` : '')
}

export function pyRepr(v: PyValue): string {
  if (v === true) return 'True'
  if (v === false) return 'False'
  if (v === null) return 'None'
  if (typeof v === 'string') return `"${v}"`
  return JSON.stringify(v)
}

/** Which of the given status words appear (as whole words, any case) in stdout. */
export function statusWords(r: RunResult, words: string[]): string[] {
  const text = r.stdout.toUpperCase()
  // Longest first so "LOW POWER" is not confused with "LOW".
  return words.filter((w) => new RegExp(`(^|[^A-Z_])${w.replace(/ /g, '\\s+')}([^A-Z_]|$)`).test(text))
}

/**
 * The program must print exactly one of `all`, and it must be `expected`.
 * `why` explains the rule for this case, used in the failure message.
 */
export function expectStatus(r: RunResult, expected: string, all: string[], why: string): string | null {
  const found = statusWords(r, all)
  if (found.length === 0) return `Nenhum status reconhecido na saída. Esperado: ${expected} (${why}).\nSaída:\n${showOut(r)}`
  if (found.length > 1) return `A saída tem mais de um status (${found.join(', ')}). Deve haver só um: ${expected} (${why}).\nSaída:\n${showOut(r)}`
  if (found[0] !== expected) return `Imprimiu ${found[0]}, mas o esperado era ${expected}: ${why}.`
  return null
}

/** Check a variable's type and (optionally) value. */
export function expectVar(
  r: RunResult,
  name: string,
  type: 'int' | 'float' | 'str' | 'bool',
  pred?: (v: PyValue) => boolean,
  expectedDesc?: string,
): string | null {
  const v = r.vars[name]
  if (!v) return `A variável \`${name}\` não existe depois que o programa termina.`
  if (v.type !== type) {
    let extra = ''
    if (type === 'int' && v.type === 'float') extra = ' `12.0` é float; um inteiro é escrito sem ponto: `12`.'
    if (type === 'float' && v.type === 'int') extra = ' Para ser float, o valor precisa de ponto decimal (ex.: `0.38`).'
    if (type === 'bool' && v.type === 'str') extra = ' Booleanos não levam aspas: `True`, não `"True"`.'
    if ((type === 'int' || type === 'float') && v.type === 'str') extra = ' Números não levam aspas. Se veio de `input()`, converta.'
    return `\`${name}\` é do tipo ${v.type} (valor ${v.repr}), mas o sistema espera ${type}.${extra}`
  }
  if (pred && !pred(v.value)) return `\`${name}\` vale ${v.repr}, mas o esperado era ${expectedDesc ?? 'outro valor'}.`
  return null
}

export function near(a: number, b: number, tol = 1e-6) {
  return Math.abs(a - b) <= tol
}

/** First number after `label:` on some output line. */
export function numberAfter(r: RunResult, label: string): number | null {
  const re = new RegExp(`${label}\\s*:?\\s*(-?\\d+(?:\\.\\d+)?)`, 'i')
  for (const l of outLines(r)) {
    const m = l.match(re)
    if (m) return parseFloat(m[1])
  }
  return null
}
