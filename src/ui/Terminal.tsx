/** Bottom terminal: real stdout, tracebacks, test results, diagnostics and voices. */
import { motion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import type { Diagnosis } from '../engine/errors'
import type { RuntimeStatus } from '../engine/types'
import type { CharacterId } from '../data/types'
import { CHARACTERS } from '../data/characters'
import { Md } from './Md'

export type TermData =
  | { kind: 'cmd' | 'out' | 'err' | 'sys' | 'ok' | 'fail' | 'warn'; text: string }
  | { kind: 'diag'; diag: Diagnosis }
  | { kind: 'voice'; who: CharacterId; text: string }

export type TermEntry = TermData & { id: number }

const CLS: Record<string, string> = {
  cmd: 'text-forge',
  out: 'text-steel-100',
  err: 'text-[#ff6a76]',
  sys: 'text-holo/80',
  ok: 'text-ok',
  fail: 'text-alert',
  warn: 'text-ember',
}

export function Terminal({ entries, status, onClear, onAbort, onRestart, title = 'terminal' }: { entries: TermEntry[]; status: RuntimeStatus; onClear: () => void; onAbort: () => void; onRestart: () => void; title?: string }) {
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [entries])

  const st = {
    idle: ['OFFLINE', 'text-steel-400'],
    loading: ['CARREGANDO PYODIDE', 'text-forge'],
    ready: ['PRONTO', 'text-ok'],
    running: ['EXECUTANDO', 'text-holo'],
    restarting: ['REINICIANDO RUNTIME', 'text-alert'],
    error: ['FALHA DO RUNTIME', 'text-alert'],
  }[status]

  return (
    <div className="panel holo flex h-full flex-col min-h-0">
      <div className="flex items-center gap-3 px-3 py-1.5 border-b border-white/5">
        <span className="panel-title">{title}</span>
        <span className={`text-[10px] tracking-widest ${st[1]}`}>
          ● {st[0]}
          {(status === 'running' || status === 'loading' || status === 'restarting') && <span className="blink">_</span>}
        </span>
        <div className="ml-auto flex gap-1.5">
          <button className="btn btn-danger !py-0.5 !text-[10px]" disabled={status !== 'running'} onClick={onAbort} title="Termina o worker Python imediatamente">
            abortar
          </button>
          <button className="btn !py-0.5 !text-[10px]" disabled={status === 'loading' || status === 'restarting'} onClick={onRestart} title="Desliga e religa o interpretador">
            reiniciar runtime
          </button>
          <button className="btn !py-0.5 !text-[10px]" onClick={onClear}>
            limpar
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-auto px-3 py-2 text-[12.5px] leading-[1.55] font-mono">
        {entries.map((e) => {
          if (e.kind === 'diag')
            return (
              <motion.div key={e.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="my-2 border border-alert/40 bg-alert/[0.06] p-3 max-w-[900px]">
                <div className="font-display font-bold tracking-[0.25em] text-alert text-xs mb-1.5">DIAGNÓSTICO · {e.diag.title}</div>
                <Md text={e.diag.explanation} className="text-steel-100 text-[12.5px]" />
                {e.diag.fromC && <Md text={`**Vindo de C:** ${e.diag.fromC}`} className="text-steel-300 text-[12px]" />}
                <Md text={`→ ${e.diag.fix}`} className="text-ember text-[12.5px] font-bold" />
              </motion.div>
            )
          if (e.kind === 'voice') {
            const c = CHARACTERS[e.who]
            return (
              <div key={e.id} className="my-1 italic text-steel-300">
                <span className="not-italic font-bold tracking-widest text-[11px]" style={{ color: c.color }}>
                  {c.name}:
                </span>{' '}
                {e.text}
              </div>
            )
          }
          return (
            <pre key={e.id} className={`whitespace-pre-wrap break-words m-0 ${CLS[e.kind]}`}>
              {e.text}
            </pre>
          )
        })}
        <div ref={end} />
      </div>
    </div>
  )
}
