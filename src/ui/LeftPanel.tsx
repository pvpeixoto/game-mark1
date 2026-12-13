/** Coluna esquerda: objetivo, atalhos do briefing, dicas, verificações, inventário e domínio. */
import { motion } from 'framer-motion'
import { useState } from 'react'
import type { Mission } from '../data/types'
import { CHAPTERS, MISSIONS, MISSION_BY_ID } from '../data/chapters'
import type { TestOutcome } from '../engine/testRunner'
import { mastery, useGame } from '../state/store'
import { Md } from './Md'
import type { BriefSection } from './Briefing'

export type TestStatus = 'pending' | 'running' | 'pass' | 'fail'

export function LeftPanel({
  mission,
  testStatus,
  outcomes,
  hintsShown,
  onHint,
  onBrief,
  onHistory,
  replay,
}: {
  mission: Mission
  testStatus: TestStatus[]
  outcomes: TestOutcome[]
  hintsShown: number
  onHint: () => void
  onBrief: (section: BriefSection) => void
  onHistory: () => void
  replay: boolean
}) {
  const [lower, setLower] = useState<'inv' | 'mastery'>('mastery')
  const missions = useGame((s) => s.missions)
  const state = useGame((s) => s)
  const chapter = CHAPTERS.find((c) => c.id === mission.chapter)!
  const idx = chapter.missions.indexOf(mission.id)
  const inventory = MISSIONS.filter((m) => missions[m.id]?.completed).map((m) => m.reward)
  const passed = testStatus.filter((s) => s === 'pass').length

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      {/* mission card */}
      <div className="panel flex min-h-0 flex-[3] flex-col">
        <div className="px-4 pt-3">
          <div className="flex items-center gap-2 text-[10px] tracking-[0.25em] text-steel-400">
            <span className="text-forge">{chapter.code}</span>
            <span>·</span>
            <span>
              MISSÃO {idx + 1}/{chapter.missions.length}
            </span>
            <span>·</span>
            <span className="text-holo">{mission.codename}</span>
            {replay && <span className="ml-auto text-ok border border-ok/40 px-1">REVISÃO</span>}
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-wide text-white">{mission.title}</h2>
        </div>
        <div className="flex-1 overflow-auto px-4 py-3 space-y-4">
          <div className="border-l-4 border-forge bg-forge/[0.07] px-3 py-2">
            <div className="font-display text-[11px] font-bold tracking-[0.25em] text-forge">OBJETIVO</div>
            <div className="text-[14px] leading-snug text-ember">{mission.objective}</div>
          </div>

          <div>
            <button className="btn btn-primary w-full !py-2.5 !text-[13px]" onClick={() => onBrief('situacao')}>
              📋 abrir briefing completo
            </button>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              {(
                [
                  ['problema', 'o problema'],
                  ['conceito', 'conceito python'],
                  ['exemplos', 'exemplos ▶'],
                  ['doc', 'doc técnica'],
                ] as [BriefSection, string][]
              ).map(([k, l]) => (
                <button key={k} className="btn !text-[11px]" onClick={() => onBrief(k)}>
                  {l}
                </button>
              ))}
            </div>
          </div>

          <button className="btn w-full !text-[11px]" onClick={onHistory}>
            histórico de tentativas
          </button>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="panel-title">dicas</span>
              <span className="text-[10px] text-steel-400">
                {hintsShown}/{mission.hints.length}
              </span>
            </div>
            <div className="space-y-2">
              {mission.hints.slice(0, hintsShown).map((h, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="border border-ember/25 bg-ember/[0.04] p-2.5 text-[13px] leading-relaxed text-steel-300">
                  <div className="panel-title !text-ember mb-1">dica {i + 1} · {['conceito', 'direção', 'estrutura'][i] ?? 'extra'}</div>
                  <Md text={h} />
                </motion.div>
              ))}
              {hintsShown < mission.hints.length ? (
                <div>
                  <button className="btn w-full" onClick={onHint}>
                    solicitar dica {hintsShown + 1}
                  </button>
                  {!replay && <div className="mt-1 text-[10px] text-steel-400 leading-snug">Dicas não custam XP, mas reduzem o domínio registrado dos conceitos desta missão.</div>}
                </div>
              ) : (
                <div className="text-[11px] text-steel-400">Todas as dicas reveladas. A solução é com você.</div>
              )}
            </div>
          </div>
        </div>
        {/* objectives = behavioural tests */}
        <div className="border-t border-white/5 px-3 py-2">
          <div className="flex items-center justify-between mb-1">
            <span className="panel-title">verificações do sistema</span>
            <span className={`text-[10px] ${passed === testStatus.length ? 'text-ok' : 'text-steel-400'}`}>
              {passed}/{testStatus.length}
            </span>
          </div>
          <div className="max-h-[150px] overflow-auto space-y-0.5">
            {mission.tests.map((t, i) => {
              const s = testStatus[i] ?? 'pending'
              const icon = { pending: '○', running: '◌', pass: '✓', fail: '✗' }[s]
              const cls = { pending: 'text-steel-600', running: 'text-holo', pass: 'text-ok', fail: 'text-alert' }[s]
              return (
                <div key={i} className="flex gap-2 text-[11px] leading-snug" title={outcomes[i]?.message ?? ''}>
                  <span className={`${cls} ${s === 'running' ? 'blink' : ''}`}>{icon}</span>
                  <span className={s === 'fail' ? 'text-steel-100' : 'text-steel-400'}>{t.label}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* engineering */}
      <div className="panel flex min-h-0 flex-[2] flex-col">
        <div className="flex gap-1 px-3 pt-2 border-b border-white/5">
          {(
            [
              ['mastery', 'domínio'],
              ['inv', `componentes ${inventory.length}`],
            ] as const
          ).map(([k, l]) => (
            <button key={k} onClick={() => setLower(k)} className={`px-2 py-1.5 font-display text-[11px] font-bold uppercase tracking-[0.15em] border-b-2 -mb-px ${lower === k ? 'border-forge text-forge' : 'border-transparent text-steel-400 hover:text-steel-100'}`}>
              {l}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-auto px-3 py-2">
          {lower === 'mastery' && (
            <div className="space-y-1.5">
              {CHAPTERS.filter((c) => c.available).map((c) => {
                const done = c.missions.filter((id) => missions[id]?.completed).length
                return (
                  <div key={c.id} className="flex items-center gap-2 text-[11px]">
                    <span className="w-28 truncate text-steel-300">
                      {c.code} {c.title}
                    </span>
                    <div className="flex flex-1 gap-0.5">
                      {c.missions.map((id) => (
                        <div key={id} className={`h-2 flex-1 ${missions[id]?.completed ? 'bg-forge' : id === mission.id ? 'bg-holo/50' : 'bg-steel-700'}`} title={MISSION_BY_ID[id].title} />
                      ))}
                    </div>
                    <span className="w-8 text-right text-steel-400">
                      {done}/{c.missions.length}
                    </span>
                  </div>
                )
              })}
              <div className="panel-title pt-2">domínio por conceito</div>
              {mastery(state).map((m) => (
                <div key={m.id} className="flex items-center gap-2 text-[11px]">
                  <span className="w-24 text-steel-300">{m.label}</span>
                  <div className="h-1.5 flex-1 bg-steel-700">
                    <motion.div className="h-full" style={{ background: m.value >= 0.85 ? '#46f2a0' : m.value >= 0.5 ? '#ff7a1a' : '#ff2a3a' }} initial={{ width: 0 }} animate={{ width: `${m.value * 100}%` }} />
                  </div>
                  <span className="w-9 text-right text-steel-400">{Math.round(m.value * 100)}%</span>
                </div>
              ))}
              <div className="text-[10px] text-steel-600 pt-1 leading-snug">Domínio = média das missões do conceito. Cada missão vale 100%, menos 15% por dica e 10% por tentativa extra.</div>
            </div>
          )}
          {lower === 'inv' && (
            <div className="space-y-1.5">
              {inventory.length === 0 && <div className="text-[11px] text-steel-600">Nada ainda. Conclua missões para recuperar componentes.</div>}
              {inventory.map((it) => (
                <div key={it.id} className="flex gap-2 border border-white/5 bg-white/[0.02] p-2">
                  <div className="h-8 w-8 shrink-0 border border-forge/40 bg-forge/10 flex items-center justify-center text-forge text-xs">◆</div>
                  <div>
                    <div className="text-[12px] text-white">{it.name}</div>
                    <div className="text-[11px] text-steel-400">{it.description}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
