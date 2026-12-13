/** A JSON-serialisable Python value as seen from the JS side. */
export type PyValue = null | boolean | number | string | PyValue[] | { [k: string]: PyValue }

export interface PyVar {
  /** Python type name: int, float, str, bool, list, dict, NoneType, … */
  type: string
  /** JSON value when the object is serialisable, otherwise null. */
  value: PyValue
  repr: string
}

export interface PyError {
  type: string
  message: string
  /** 1-based line in the player's code, when known. */
  line: number | null
  /** Source text of that line, when known. */
  source: string | null
  /** Traceback filtered to the player's code. */
  traceback: string
}

export interface RunRequest {
  code: string
  /** Lines fed to input(), in order. */
  inputs?: string[]
  /** Globals defined before the player's code runs (simulated sensor feed). */
  preset?: Record<string, PyValue>
  /** Python expressions evaluated after the program (e.g. calls to the player's functions). */
  probes?: Record<string, string>
}

export interface ProbeResult extends PyVar {
  /** Exception class name when the expression raised. */
  exc?: string
  stdout?: string
}

export interface RunResult {
  ok: boolean
  stdout: string
  vars: Record<string, PyVar>
  error: PyError | null
  /** Inputs that the program never consumed. */
  unusedInputs: number
  /** How many times input() was called. */
  inputCalls: number
  /** Results of RunRequest.probes, by name (empty when the program itself failed). */
  probes: Record<string, ProbeResult>
  durationMs: number
  /** Set when the runtime had to be killed (infinite loop / hang). */
  timedOut?: boolean
}

export type RuntimeStatus = 'idle' | 'loading' | 'ready' | 'running' | 'restarting' | 'error'
