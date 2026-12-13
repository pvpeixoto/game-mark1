// Painel e avisos de conquistas.
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { ACHIEVEMENTS } from '../data/achievements'
import { audio } from '../engine/audio'
import { store, useGame } from '../state/store'
import { Modal } from './Modal'

export function AchievementsPanel({ onClose }: { onClose: () => void }) {
  const got = useGame((s) => s.achievements)
  return (
    <Modal title={`conquistas · ${Object.keys(got).length}/${ACHIEVEMENTS.length}`} onClose={onClose}>
      <div className="grid grid-cols-2 gap-2 p-4">
        {ACHIEVEMENTS.map((a) => {
          const on = !!got[a.id]
          return (
            <div key={a.id} className={`flex gap-3 border p-3 ${on ? 'border-forge/50 bg-forge/[0.06]' : 'border-white/5 opacity-50'}`}>
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center border text-lg ${on ? 'border-forge text-forge glow-text-forge' : 'border-white/10 text-steel-600'}`}>{on ? a.glyph : '?'}</div>
              <div>
                <div className={`font-display font-bold tracking-wide ${on ? 'text-white' : 'text-steel-400'}`}>{a.title}</div>
                <div className="text-[11px] text-steel-400 leading-snug">{a.description}</div>
                {on && <div className="text-[10px] text-steel-600 mt-0.5">{new Date(got[a.id]).toLocaleString('pt-BR')}</div>}
              </div>
            </div>
          )
        })}
      </div>
    </Modal>
  )
}

/** Pops a toast whenever the store reports newly unlocked achievements. */
export function AchievementToasts() {
  const [queue, setQueue] = useState<string[]>([])
  useEffect(
    () =>
      store.onUnlock((ids) => {
        setQueue((q) => [...q, ...ids])
        audio.play('levelup')
      }),
    [],
  )
  useEffect(() => {
    if (!queue.length) return
    const t = window.setTimeout(() => setQueue((q) => q.slice(1)), 3800)
    return () => clearTimeout(t)
  }, [queue])
  const a = ACHIEVEMENTS.find((x) => x.id === queue[0])
  return (
    <div className="pointer-events-none fixed right-5 top-16 z-[60]">
      <AnimatePresence>
        {a && (
          <motion.div key={a.id} initial={{ x: 80, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 80, opacity: 0 }} className="panel flex w-80 gap-3 p-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-forge text-xl text-forge glow-text-forge">{a.glyph}</div>
            <div>
              <div className="text-[10px] tracking-[0.3em] text-forge">CONQUISTA DESBLOQUEADA</div>
              <div className="font-display text-lg font-bold text-white leading-tight">{a.title}</div>
              <div className="text-[11px] text-steel-400 leading-snug">{a.description}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
