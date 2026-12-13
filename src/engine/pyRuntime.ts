/**
 * Owns the Pyodide worker: queues runs, enforces a timeout, and kills/recreates
 * the worker when a program hangs, so the UI never freezes.
 */
import type { RunRequest, RunResult, RuntimeStatus } from './types'

type Listener = (s: RuntimeStatus, info?: string) => void

interface Pending {
  id: number
  resolve: (r: RunResult) => void
  reject: (e: Error) => void
  timer: number
}

export const DEFAULT_TIMEOUT_MS = 3000

class PyRuntime {
  private worker: Worker | null = null
  private status: RuntimeStatus = 'idle'
  private listeners = new Set<Listener>()
  private readyPromise: Promise<void> | null = null
  private pending: Pending | null = null
  private nextId = 1
  private chain: Promise<unknown> = Promise.resolve()
  version = ''
  bootMs = 0

  subscribe(fn: Listener) {
    this.listeners.add(fn)
    fn(this.status, this.version)
    return () => {
      this.listeners.delete(fn)
    }
  }

  getStatus() {
    return this.status
  }

  private set(s: RuntimeStatus, info?: string) {
    this.status = s
    this.listeners.forEach((l) => l(s, info))
  }

  /** Start (or reuse) the worker and wait until Python is loaded. */
  ensure(): Promise<void> {
    if (this.readyPromise) return this.readyPromise
    const restarting = this.status === 'restarting'
    if (!restarting) this.set('loading')
    const t0 = performance.now()
    this.readyPromise = new Promise<void>((resolve, reject) => {
      const w = new Worker(new URL('./py.worker.ts', import.meta.url), { type: 'module' })
      this.worker = w
      w.onmessage = (ev) => {
        const msg = ev.data
        if (msg.type === 'ready') {
          this.version = msg.version
          this.bootMs = Math.round(performance.now() - t0)
          this.set('ready', msg.version)
          resolve()
        } else if (msg.type === 'fatal') {
          this.set('error', msg.message)
          this.readyPromise = null
          reject(new Error(msg.message))
        } else if (msg.type === 'result') {
          const p = this.pending
          if (!p || p.id !== msg.id) return
          clearTimeout(p.timer)
          this.pending = null
          this.set('ready', this.version)
          if (msg.error) p.reject(new Error(msg.error))
          else p.resolve(msg.result as RunResult)
        }
      }
      w.onerror = (e) => {
        this.set('error', e.message)
        this.readyPromise = null
        reject(new Error(e.message || 'worker error'))
      }
    })
    return this.readyPromise
  }

  /** Kill the worker (e.g. abort button) and boot a fresh one. */
  restart(reason = 'manual') {
    this.worker?.terminate()
    this.worker = null
    this.readyPromise = null
    if (this.pending) {
      clearTimeout(this.pending.timer)
      const p = this.pending
      this.pending = null
      p.resolve({
        ok: false,
        stdout: '',
        vars: {},
        error: null,
        unusedInputs: 0,
        inputCalls: 0,
        probes: {},
        durationMs: 0,
        timedOut: true,
      })
    }
    this.set('restarting', reason)
    return this.ensure()
  }

  /** Run one program. Calls are serialised; each gets its own timeout. */
  run(req: RunRequest, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<RunResult> {
    const job = this.chain.then(() => this.runNow(req, timeoutMs))
    this.chain = job.catch(() => undefined)
    return job
  }

  private async runNow(req: RunRequest, timeoutMs: number): Promise<RunResult> {
    await this.ensure()
    const w = this.worker
    if (!w) throw new Error('runtime unavailable')
    const id = this.nextId++
    this.set('running')
    return new Promise<RunResult>((resolve, reject) => {
      const timer = window.setTimeout(() => {
        // The program did not return in time: kill the whole interpreter.
        const r: RunResult = {
          ok: false,
          stdout: '',
          vars: {},
          error: null,
          unusedInputs: 0,
          inputCalls: 0,
          probes: {},
          durationMs: timeoutMs,
          timedOut: true,
        }
        this.pending = null
        resolve(r)
        void this.restart('timeout')
      }, timeoutMs)
      this.pending = { id, resolve, reject, timer }
      w.postMessage({ id, req })
    })
  }
}

export const pyRuntime = new PyRuntime()
