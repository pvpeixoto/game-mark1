/** Campaign map in the style of a network map: chapters as nodes, missions inside. */
import { motion } from 'framer-motion'
import { useState } from 'react'
import { CHAPTERS, MISSION_BY_ID } from '../data/chapters'
import { useGame } from '../state/store'
import { isMissionUnlocked } from '../state/progress'
import { Modal } from './Modal'

export function ChapterMap({ current, onClose, onSelect }: { current: string; onClose: () => void; onSelect: (missionId: string) => void }) {
  const missions = useGame((s) => s.missions)
  const curCh = MISSION_BY_ID[current]?.chapter ?? 1
  const [sel, setSel] = useState(curCh)
  const chapter = CHAPTERS.find((c) => c.id === sel)!
  const chDone = (id: number) => {
    const c = CHAPTERS.find((x) => x.id === id)!
    return c.available && c.missions.every((m) => missions[m]?.completed)
  }
  const chOpen = (id: number) => {
    const c = CHAPTERS.find((x) => x.id === id)!
    return c.available && (id === 1 || chDone(id - 1))
  }

  return (
    <Modal title="mapa da campanha · netMap" onClose={onClose} wide>
      <div className="grid h-full grid-cols-[1fr_380px]">
        <div className="relative border-r border-white/5">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
            {CHAPTERS.slice(1).map((c, i) => {
              const p = CHAPTERS[i]
              const lit = chOpen(c.id)
              return <line key={c.id} x1={p.pos.x} y1={p.pos.y} x2={c.pos.x} y2={c.pos.y} stroke={lit ? '#ff7a1a' : '#38d6ff'} strokeOpacity={lit ? 0.6 : 0.15} strokeWidth="0.25" strokeDasharray={lit ? '0' : '1 1'} vectorEffect="non-scaling-stroke" />
            })}
          </svg>
          {Array.from({ length: 30 }, (_, i) => (
            <div key={i} className="absolute h-1.5 w-1.5 rounded-full bg-holo/10" style={{ left: `${(i * 37) % 97}%`, top: `${(i * 53) % 93}%` }} />
          ))}
          {CHAPTERS.map((c) => {
            const open = chOpen(c.id)
            const done = chDone(c.id)
            const isSel = sel === c.id
            return (
              <button key={c.id} onClick={() => setSel(c.id)} className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 group" style={{ left: `${c.pos.x}%`, top: `${c.pos.y}%` }}>
                <motion.div
                  className={`relative flex h-14 w-14 items-center justify-center rounded-full border-2 font-display font-bold ${done ? 'border-ok bg-ok/10 text-ok' : open ? 'border-forge bg-forge/15 text-forge' : 'border-holo/25 bg-holo/[0.03] text-holo/40'}`}
                  animate={c.id === curCh ? { boxShadow: ['0 0 0px #ff7a1a', '0 0 26px #ff7a1a', '0 0 0px #ff7a1a'] } : {}}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  {open ? String(c.id).padStart(2, '0') : '🔒'}
                  {isSel && <div className="absolute -inset-2 rounded-full border border-dashed border-white/40" />}
                </motion.div>
                <div className={`text-[10px] tracking-[0.15em] uppercase whitespace-nowrap ${open ? 'text-steel-100' : 'text-steel-600'}`}>{c.title}</div>
              </button>
            )
          })}
        </div>

        <div className="flex flex-col p-4 overflow-auto">
          <div className="text-[10px] tracking-[0.3em] text-forge">{chapter.code}</div>
          <div className="font-display text-2xl font-bold text-white">{chapter.title}</div>
          <div className="text-steel-400 text-sm">{chapter.subtitle}</div>
          <div className="mt-3 flex flex-wrap gap-1">
            {chapter.topics.map((t) => (
              <span key={t} className="border border-white/10 px-1.5 py-0.5 text-[10px] text-steel-300">
                {t}
              </span>
            ))}
          </div>
          {chapter.theme === 'hologram' && <div className="mt-2 text-[11px] text-holo">Interface holográfica neste capítulo.</div>}

          {chapter.available && chOpen(chapter.id) ? (
            <div className="mt-5 space-y-1.5">
              {chapter.missions.map((id, i) => {
                const m = MISSION_BY_ID[id]
                const done = missions[id]?.completed
                const unlocked = isMissionUnlocked(id, missions)
                return (
                  <button
                    key={id}
                    disabled={!unlocked}
                    onClick={() => onSelect(id)}
                    className={`w-full text-left border p-2.5 transition-colors ${id === current ? 'border-forge bg-forge/10' : 'border-white/10 hover:border-forge/50'} disabled:opacity-40 disabled:cursor-not-allowed`}
                  >
                    <div className="flex items-center gap-2 text-[10px] tracking-[0.2em]">
                      <span className="text-holo">{m.codename}</span>
                      <span className={`ml-auto ${done ? 'text-ok' : unlocked ? 'text-forge' : 'text-steel-600'}`}>{done ? '✓ CONCLUÍDA · REVISITAR' : unlocked ? '▸ EM ANDAMENTO' : 'BLOQUEADA'}</span>
                    </div>
                    <div className="text-white text-sm mt-0.5">
                      {i + 1}. {m.title}
                    </div>
                  </button>
                )
              })}
            </div>
          ) : (
            <div className="mt-6 border border-holo/20 bg-holo/[0.03] p-3 text-[12px] text-steel-300 leading-relaxed">
              <div className="font-display font-bold tracking-[0.25em] text-holo/70 mb-1">BLOQUEADO</div>
              {!chapter.available && chOpen(chapter.id - 1) && chDone(chapter.id - 1)
                ? 'Sinal ainda não forjado: este capítulo chega numa próxima atualização da estação.'
                : `Conclua o ${CHAPTERS.find((c) => c.id === chapter.id - 1)?.code ?? 'capítulo anterior'} para liberar este setor.`}
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}
