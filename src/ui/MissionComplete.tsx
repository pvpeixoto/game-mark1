// Relatório exibido ao concluir uma missão (XP e domínio).
import { motion } from 'framer-motion'
import { useEffect } from 'react'
import type { Mission } from '../data/types'
import { CONCEPT_LABELS, levelInfo } from '../state/store'

export interface CompletionReport {
  mission: Mission
  attempts: number
  hints: number
  xp: number
  xpBefore: number
  scores: { concept: string; before: number; after: number }[]
}

export function MissionComplete({ report, onContinue }: { report: CompletionReport; onContinue: () => void }) {
  const { mission, attempts, hints, xp, xpBefore } = report
  const before = levelInfo(xpBefore)
  const after = levelInfo(xpBefore + xp)
  const leveled = after.level > before.level
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Enter' && onContinue()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onContinue])

  const rows: [string, string][] = [
    ['base da missão', `+${mission.xp}`],
    ['primeira tentativa', attempts === 1 ? '+50' : '—'],
    ['sem dicas', hints === 0 ? '+30' : '—'],
  ]
  return (
    <motion.div className="fixed inset-0 z-50 flex items-center justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
      <motion.div className="absolute inset-0" initial={{ opacity: 0.9 }} animate={{ opacity: 0 }} transition={{ duration: 1.2 }} style={{ background: 'radial-gradient(circle, rgba(56,214,255,0.5), transparent 60%)' }} />
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.2, type: 'spring' }} className="panel holo relative w-[min(640px,92vw)] p-7">
        <div className="text-[11px] tracking-[0.35em] text-holo">{mission.codename} · VALIDADO</div>
        <div className="font-display text-4xl font-bold text-white glow-text-holo mt-1">SISTEMA ONLINE</div>
        <div className="text-steel-300 mt-1">{mission.title}</div>

        <div className="mt-5 grid grid-cols-2 gap-5">
          <div>
            <div className="panel-title mb-1.5">relatório</div>
            <div className="text-[12px] space-y-1">
              <div className="flex justify-between">
                <span className="text-steel-400">tentativas</span>
                <span>{attempts}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-steel-400">dicas usadas</span>
                <span>{hints}</span>
              </div>
              {rows.map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <span className="text-steel-400">{k}</span>
                  <span className={v === '—' ? 'text-steel-600' : 'text-forge'}>{v}</span>
                </div>
              ))}
              <div className="flex justify-between border-t border-white/10 pt-1 font-bold">
                <span>XP</span>
                <span className="text-forge">+{xp}</span>
              </div>
            </div>
          </div>
          <div>
            <div className="panel-title mb-1.5">componente recuperado</div>
            <div className="flex gap-2 border border-forge/40 bg-forge/[0.06] p-2">
              <div className="text-forge">◆</div>
              <div>
                <div className="text-white text-[13px]">{mission.reward.name}</div>
                <div className="text-[11px] text-steel-400">{mission.reward.description}</div>
              </div>
            </div>
            <div className="panel-title mt-3 mb-1">domínio</div>
            {report.scores.map((s) => (
              <div key={s.concept} className="flex justify-between text-[11px]">
                <span className="text-steel-400">{CONCEPT_LABELS[s.concept as keyof typeof CONCEPT_LABELS]}</span>
                <span>
                  {Math.round(s.before * 100)}% → <span className="text-ok">{Math.round(s.after * 100)}%</span>
                </span>
              </div>
            ))}
          </div>
        </div>

        {leveled && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }} className="mt-5 border border-forge bg-forge/10 p-2 text-center font-display tracking-[0.25em] text-forge">
            NÍVEL DE ENGENHARIA {after.level} · {after.title.toUpperCase()}
          </motion.div>
        )}

        <div className="mt-6 flex justify-end">
          <button className="btn btn-primary px-6 py-2" onClick={onContinue}>
            continuar ▸
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}
