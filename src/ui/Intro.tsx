/**
 * Opening sequence: black screen → ambience and interference → Yinsen dialogue
 * → workstation boot (typed) → title card → first mission.
 */
import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useEffect, useRef, useState } from 'react'
import { audio } from '../engine/audio'
import { pyRuntime } from '../engine/pyRuntime'
import type { DialogueLine } from '../data/types'
import { CHARACTERS } from '../data/characters'
import { Typewriter } from './Typewriter'

type Phase = 'gate' | 'location' | 'dialogue' | 'boot' | 'title'

const DIALOGUE: DialogueLine[] = [
  { who: 'yinsen', text: 'Não tente se mexer. Ainda não.' },
  { who: 'stark', text: 'O que… o que é isso no meu peito?' },
  { who: 'yinsen', text: 'Um eletroímã, ligado a uma bateria de carro. Ele segura os estilhaços longe do seu coração.' },
  { who: 'yinsen', text: 'Na minha aldeia, vi muitos homens com estilhaços no peito. Nenhum durou muito.' },
  { who: 'stark', text: 'Que reconfortante.' },
  { who: 'yinsen', text: 'Eles querem que você construa o Jericho. Mas há um computador aqui. Velho, sem rede. Talvez sirva para outra coisa.' },
  { who: 'stark', text: 'Liga ele.' },
]

const BOOT: { text: string; tone?: 'ok' | 'bad' | 'warn' | 'title' | 'dim' }[] = [
  { text: 'STARK INDUSTRIES', tone: 'title' },
  { text: 'OFFLINE ENGINEERING WORKSTATION', tone: 'title' },
  { text: '' },
  { text: 'Initializing system...' },
  { text: 'Network connection: unavailable', tone: 'bad' },
  { text: 'External communications: offline', tone: 'bad' },
  { text: 'Python runtime: initialized', tone: 'ok' },
  { text: 'Reactor status: unstable', tone: 'warn' },
  { text: 'Armor systems: offline', tone: 'bad' },
  { text: '' },
  { text: 'Awaiting engineer input...', tone: 'dim' },
]

const TONE: Record<string, string> = {
  ok: 'text-ok',
  bad: 'text-alert',
  warn: 'text-forge',
  title: 'text-holo glow-text-holo font-bold tracking-[0.3em]',
  dim: 'text-steel-100',
}

export function Intro({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useState<Phase>('gate')
  const [line, setLine] = useState(0)
  const [typed, setTyped] = useState(false)
  const [bootLine, setBootLine] = useState(0)
  const [pyState, setPyState] = useState(pyRuntime.getStatus())
  const [noise, setNoise] = useState<{ angle: number; gap: number; dy: number } | null>(null)

  useEffect(() => pyRuntime.subscribe((s) => setPyState(s)), [])

  const start = useCallback(() => {
    audio.unlock()
    audio.startAmbient()
    audio.play('glitch')
    // Start loading Python now, while the story plays.
    void pyRuntime.ensure().catch(() => undefined)
    setPhase('location')
  }, [])

  // Interference bursts during the dark phases.
  useEffect(() => {
    if (phase !== 'location' && phase !== 'dialogue') return
    let alive = true
    const tick = () => {
      if (!alive) return
      setNoise({ angle: Math.random() * 180, gap: 3 + Math.random() * 6, dy: (Math.random() - 0.5) * 20 })
      audio.play('glitch')
      window.setTimeout(() => setNoise(null), 90 + Math.random() * 140)
      window.setTimeout(tick, 2800 + Math.random() * 4000)
    }
    const t = window.setTimeout(tick, 1200)
    return () => {
      alive = false
      clearTimeout(t)
    }
  }, [phase])

  useEffect(() => {
    if (phase !== 'location') return
    const t = window.setTimeout(() => setPhase('dialogue'), 5200)
    return () => clearTimeout(t)
  }, [phase])

  const advanceDialogue = useCallback(() => {
    if (!typed) return setTyped(true)
    audio.play('click')
    if (line + 1 < DIALOGUE.length) {
      setLine(line + 1)
      setTyped(false)
    } else {
      setPhase('boot')
      audio.play('boot')
    }
  }, [line, typed])

  // Boot: one line after another; the Python line waits for the real runtime.
  const bootDone = bootLine >= BOOT.length
  const waitingPython = BOOT[bootLine]?.text.startsWith('Python runtime') && pyState !== 'ready'
  const onBootLineDone = useCallback(() => {
    window.setTimeout(() => setBootLine((n) => n + 1), 160)
  }, [])

  useEffect(() => {
    if (phase !== 'boot' || !bootDone) return
    const t = window.setTimeout(() => {
      setPhase('title')
      audio.play('notify')
    }, 1600)
    return () => clearTimeout(t)
  }, [phase, bootDone])

  const finish = useCallback(() => {
    audio.play('click')
    onDone()
  }, [onDone])

  // Keyboard: any key at the gate, space/enter to advance, Esc to skip.
  const handlers = useRef({ start, advanceDialogue, finish, phase })
  useEffect(() => {
    handlers.current = { start, advanceDialogue, finish, phase }
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const h = handlers.current
      if (h.phase === 'gate') return h.start()
      if (e.key === 'Escape') return h.finish()
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        if (h.phase === 'dialogue') h.advanceDialogue()
        if (h.phase === 'title') h.finish()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const cur = DIALOGUE[line]
  const ch = CHARACTERS[cur.who]

  return (
    <div className="fixed inset-0 bg-black select-none overflow-hidden" onClick={() => (phase === 'gate' ? start() : phase === 'dialogue' ? advanceDialogue() : undefined)}>
      {noise && <NoiseFlash {...noise} />}

      {phase !== 'gate' && phase !== 'title' && (
        <button className="btn absolute top-5 right-5 z-20 opacity-60 hover:opacity-100" onClick={(e) => (e.stopPropagation(), finish())}>
          pular introdução · esc
        </button>
      )}

      <AnimatePresence mode="wait">
        {phase === 'gate' && (
          <motion.div key="gate" className="absolute inset-0 flex flex-col items-center justify-center gap-6 cursor-pointer" exit={{ opacity: 0 }} transition={{ duration: 1.2 }}>
            <div className="text-steel-400 text-xs tracking-[0.4em] blink">[ CLIQUE OU PRESSIONE QUALQUER TECLA ]</div>
            <div className="text-steel-600 text-[11px] tracking-[0.2em]">use fones de ouvido · som gerado em tempo real</div>
          </motion.div>
        )}

        {phase === 'location' && (
          <motion.div key="loc" className="absolute inset-0 flex flex-col items-center justify-center gap-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 2 }}>
            <div className="font-display text-steel-300 text-2xl tracking-[0.5em]">PROVÍNCIA DE KUNAR · AFEGANISTÃO</div>
            <div className="text-steel-600 text-xs tracking-[0.35em]">LOCALIZAÇÃO EXATA DESCONHECIDA · 72 HORAS APÓS O ATAQUE AO COMBOIO</div>
          </motion.div>
        )}

        {phase === 'dialogue' && (
          <motion.div key="dlg" className="absolute inset-0 flex items-end justify-center pb-[18vh] cursor-pointer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1 }}>
            <div className="absolute inset-0" style={{ background: 'radial-gradient(40% 30% at 50% 60%, rgba(255,140,40,0.10), transparent 70%)' }} />
            <div className="relative max-w-3xl w-full px-8 text-center">
              <div className="font-display text-sm tracking-[0.4em] mb-4" style={{ color: ch.color }}>
                {ch.name}
              </div>
              <div className="text-xl md:text-2xl leading-relaxed text-steel-100 min-h-[4.5em]">
                <Typewriter key={line} text={cur.text} speed={28} skip={typed} onDone={() => setTyped(true)} />
              </div>
              <div className={`mt-8 text-[11px] tracking-[0.3em] text-steel-600 ${typed ? 'blink' : 'opacity-0'}`}>▸ ESPAÇO / CLIQUE</div>
            </div>
          </motion.div>
        )}

        {phase === 'boot' && (
          <motion.div key="boot" className="absolute inset-0 flex items-center justify-center" exit={{ opacity: 0 }} transition={{ duration: 0.8 }}>
            <div className="crt-on w-[min(760px,92vw)] border border-holo/20 bg-[#04080a] p-8 shadow-[0_0_80px_rgba(56,214,255,0.08)]" style={{ boxShadow: 'inset 0 0 60px rgba(56,214,255,0.06)' }}>
              <div className="text-[15px] leading-7 font-mono">
                {BOOT.slice(0, bootLine + 1).map((l, i) =>
                  i < bootLine ? (
                    <div key={i} className={TONE[l.tone ?? ''] ?? 'text-steel-300'}>
                      {l.text || ' '}
                    </div>
                  ) : waitingPython ? (
                    <div key={i} className="text-steel-400">
                      Python runtime: loading Pyodide<span className="blink">…</span>
                    </div>
                  ) : i < BOOT.length ? (
                    <div key={i} className={TONE[l.tone ?? ''] ?? 'text-steel-300'}>
                      <Typewriter text={l.text} speed={l.tone === 'title' ? 45 : 22} onDone={onBootLineDone} sound />
                    </div>
                  ) : null,
                )}
                {bootDone && <span className="blink text-holo">█</span>}
              </div>
              {pyState === 'error' && <div className="mt-4 text-alert text-sm">Falha ao carregar o Python. Recarregue a página.</div>}
            </div>
          </motion.div>
        )}

        {phase === 'title' && (
          <motion.div key="title" className="absolute inset-0 flex flex-col items-center justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.4 }}>
            <div className="absolute inset-0" style={{ background: 'radial-gradient(50% 40% at 50% 50%, rgba(255,122,26,0.18), transparent 70%)' }} />
            <motion.div initial={{ letterSpacing: '0.9em', opacity: 0 }} animate={{ letterSpacing: '0.28em', opacity: 1 }} transition={{ duration: 2.2, ease: 'easeOut' }} className="relative font-display font-bold text-5xl md:text-7xl text-white glow-text-forge">
              <span className="glitch-text" data-text="MARK I">
                MARK I
              </span>
            </motion.div>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1, duration: 1 }} className="relative mt-3 font-display text-2xl md:text-3xl tracking-[0.5em] text-forge">
              ESCAPE PROTOCOL
            </motion.div>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2, duration: 1 }} className="relative mt-6 text-steel-300 tracking-[0.25em] text-sm">
              Learn to code. Engineer your escape.
            </motion.div>
            <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 3 }} className="btn btn-primary relative mt-14 text-sm px-8 py-3" onClick={finish}>
              assumir o terminal ▸
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function NoiseFlash({ angle, gap, dy }: { angle: number; gap: number; dy: number }) {
  return (
    <div
      className="absolute inset-0 z-10 pointer-events-none mix-blend-screen"
      style={{
        background: `repeating-linear-gradient(${angle}deg, rgba(255,255,255,0.07) 0 2px, transparent 2px ${gap}px)`,
        transform: `translateY(${dy}px)`,
      }}
    />
  )
}
