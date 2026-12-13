/** Cinematic scene that interrupts the HUD: letterbox, portrait, typed lines. */
import { motion } from 'framer-motion'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { DialogueLine } from '../data/types'
import { CHARACTERS } from '../data/characters'
import { audio } from '../engine/audio'
import { Portrait } from './Portrait'
import { Typewriter } from './Typewriter'

export function DialogueOverlay({ lines, onDone }: { lines: DialogueLine[]; onDone: () => void }) {
  const [i, setI] = useState(0)
  const [typed, setTyped] = useState(false)
  const line = lines[i]
  const ch = CHARACTERS[line.who]

  useEffect(() => {
    if (line.who === 'system') audio.play('notify')
    if (line.who === 'raza') audio.play('glitch')
  }, [line])

  const next = useCallback(() => {
    if (!typed) return setTyped(true)
    audio.play('click')
    if (i + 1 < lines.length) {
      setI(i + 1)
      setTyped(false)
    } else onDone()
  }, [typed, i, lines.length, onDone])

  const ref = useRef({ next, onDone })
  useEffect(() => {
    ref.current = { next, onDone }
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        ref.current.next()
      } else if (e.key === 'Escape') ref.current.onDone()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const narrator = line.who === 'narrator'
  const chapterCard = narrator && /^CAPÍTULO/.test(line.text)

  return (
    <motion.div className="fixed inset-0 z-50 cursor-pointer select-none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={next}>
      <div className="absolute inset-0 bg-black/75 backdrop-blur-[3px]" />
      <motion.div className="absolute top-0 inset-x-0 bg-black" initial={{ height: 0 }} animate={{ height: '11vh' }} transition={{ duration: 0.5 }} />
      <motion.div className="absolute bottom-0 inset-x-0 bg-black" initial={{ height: 0 }} animate={{ height: '11vh' }} transition={{ duration: 0.5 }} />
      <div className="absolute inset-0" style={{ background: 'radial-gradient(50% 40% at 30% 80%, rgba(255,122,26,0.12), transparent 70%)' }} />

      <button className="btn absolute top-[calc(11vh+16px)] right-6 z-10" onClick={(e) => (e.stopPropagation(), onDone())}>
        pular cena · esc
      </button>

      {chapterCard ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <motion.div key={i} initial={{ opacity: 0, letterSpacing: '0.8em' }} animate={{ opacity: 1, letterSpacing: '0.35em' }} transition={{ duration: 1.2 }} className="font-display font-bold text-4xl text-forge glow-text-forge text-center">
            <Typewriter text={line.text} speed={40} skip={typed} onDone={() => setTyped(true)} />
          </motion.div>
        </div>
      ) : (
        <div className="absolute inset-x-0 bottom-[14vh] flex justify-center px-6">
          <motion.div key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className={`w-full max-w-4xl ${narrator ? '' : 'panel'} p-6 flex gap-6 items-start`}>
            {!narrator && <Portrait who={line.who} />}
            <div className="flex-1 min-w-0">
              {!narrator && (
                <div className="flex items-baseline gap-3 mb-2">
                  <span className="font-display font-bold tracking-[0.3em] text-sm" style={{ color: ch.color }}>
                    {ch.name}
                  </span>
                  <span className="text-[10px] tracking-[0.2em] text-steel-400 uppercase">{ch.role}</span>
                </div>
              )}
              <div className={`${narrator ? 'text-center italic text-steel-300 text-lg' : line.who === 'system' ? 'text-holo text-base font-mono' : 'text-steel-100 text-lg'} leading-relaxed min-h-[3.2em]`}>
                <Typewriter text={line.text} speed={line.who === 'system' ? 14 : 22} skip={typed} sound={line.who === 'system'} onDone={() => setTyped(true)} />
              </div>
            </div>
          </motion.div>
        </div>
      )}

      <div className="absolute bottom-[11vh] inset-x-0 flex justify-between px-8 pb-3 text-[10px] tracking-[0.3em] text-steel-600">
        <span>
          {i + 1} / {lines.length}
        </span>
        <span className={typed ? 'blink text-steel-400' : 'opacity-0'}>▸ ESPAÇO / CLIQUE</span>
      </div>
    </motion.div>
  )
}
