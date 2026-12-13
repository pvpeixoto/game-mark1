/** A code sample with a ▶ button that runs it in the real Python runtime and shows the output inline. */
import { useState } from 'react'
import { audio } from '../engine/audio'
import { pyRuntime } from '../engine/pyRuntime'
import type { RunResult } from '../engine/types'
import { highlightPython } from './highlight'

export function RunnableCode({ code, inputs, onSandbox }: { code: string; inputs?: string[]; onSandbox?: (code: string) => void }) {
  const [res, setRes] = useState<RunResult | null>(null)
  const [busy, setBusy] = useState(false)
  const run = async () => {
    audio.play('click')
    setBusy(true)
    setRes(await pyRuntime.run({ code, inputs }))
    setBusy(false)
  }
  return (
    <div className="border border-white/10 bg-[#07090b]">
      <div className="flex items-center gap-2 border-b border-white/5 px-3 py-1.5">
        <span className="text-[10px] tracking-[0.25em] text-steel-400">PYTHON</span>
        {inputs && <span className="text-[10px] text-steel-600">stdin: {inputs.map((i) => JSON.stringify(i)).join(', ')}</span>}
        <div className="ml-auto flex gap-1.5">
          {onSandbox && (
            <button className="btn !py-0.5 !text-[10px]" onClick={() => onSandbox(code)}>
              sandbox
            </button>
          )}
          <button className="btn btn-holo !py-0.5 !text-[10px]" disabled={busy} onClick={() => void run()}>
            {busy ? 'executando…' : '▶ executar exemplo'}
          </button>
        </div>
      </div>
      <pre className="m-0 overflow-x-auto px-4 py-3 text-[14px] leading-6">{highlightPython(code)}</pre>
      {res && (
        <div className="border-t border-holo/20 bg-holo/[0.03] px-4 py-2.5">
          <div className="mb-1 text-[10px] tracking-[0.25em] text-holo/70">SAÍDA</div>
          {res.stdout && <pre className="m-0 whitespace-pre-wrap text-[13.5px] leading-6 text-steel-100">{res.stdout.replace(/\n$/, '')}</pre>}
          {res.error && <pre className="m-0 whitespace-pre-wrap text-[13px] leading-6 text-[#ff6a76]">{`${res.error.type}: ${res.error.message}`}</pre>}
          {res.timedOut && <div className="text-[13px] text-alert">timeout: o exemplo não terminou</div>}
          {!res.stdout && !res.error && !res.timedOut && <div className="text-[12px] text-steel-400">(nenhuma saída)</div>}
        </div>
      )}
    </div>
  )
}
