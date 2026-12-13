/// <reference lib="webworker" />
/**
 * Pyodide runtime, isolated in a Web Worker.
 * The main thread owns the timeout: if a program never returns (while True:),
 * it terminates this worker and starts a fresh one.
 */
import type { RunRequest } from './types'
import { HARNESS } from './harness'

interface PyodideLike {
  runPython(code: string): unknown
  globals: { get(name: string): (...args: unknown[]) => string }
}


let py: PyodideLike | null = null

async function boot() {
  try {
    const base = new URL(`${import.meta.env.BASE_URL}pyodide/`, self.location.origin).href
    const mod = (await import(/* @vite-ignore */ `${base}pyodide.mjs`)) as {
      loadPyodide: (o: { indexURL: string }) => Promise<PyodideLike>
    }
    py = await mod.loadPyodide({ indexURL: base })
    py.runPython(HARNESS)
    const version = String(py.runPython('import sys; sys.version.split()[0]'))
    self.postMessage({ type: 'ready', version })
  } catch (e) {
    self.postMessage({ type: 'fatal', message: String(e) })
  }
}

self.onmessage = (ev: MessageEvent<{ id: number; req: RunRequest }>) => {
  const { id, req } = ev.data
  if (!py) {
    self.postMessage({ type: 'result', id, error: 'runtime not ready' })
    return
  }
  const t0 = performance.now()
  try {
    const run = py.globals.get('__mark1_run')
    const json = run(req.code, JSON.stringify(req.inputs ?? []), JSON.stringify(req.preset ?? {}), JSON.stringify(req.probes ?? {}))
    const result = JSON.parse(json)
    result.durationMs = Math.round(performance.now() - t0)
    self.postMessage({ type: 'result', id, result })
  } catch (e) {
    self.postMessage({ type: 'result', id, error: String(e) })
  }
}

boot()
