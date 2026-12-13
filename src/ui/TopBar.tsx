// Barra superior: indicadores, nível, XP e atalhos.
import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { audio } from '../engine/audio'
import { levelInfo, store, useGame } from '../state/store'

function Gauge({ label, value, unit, pct, tone }: { label: string; value: string; unit: string; pct: number; tone: 'forge' | 'holo' | 'alert' | 'ok' }) {
  const color = { forge: '#ff7a1a', holo: '#38d6ff', alert: '#ff2a3a', ok: '#46f2a0' }[tone]
  return (
    <div className="w-[118px]">
      <div className="flex items-baseline justify-between">
        <span className="text-[9px] tracking-[0.25em] text-steel-400">{label}</span>
        <span className="text-[12px] font-bold" style={{ color }}>
          {value}
          <span className="text-[9px] text-steel-400 ml-0.5">{unit}</span>
        </span>
      </div>
      <div className="mt-0.5 flex gap-[2px]">
        {Array.from({ length: 14 }, (_, i) => (
          <motion.div key={i} className="h-1.5 flex-1" animate={{ backgroundColor: i / 14 < pct ? color : '#1c2228' }} transition={{ duration: 0.4, delay: i * 0.015 }} />
        ))}
      </div>
    </div>
  )
}

export function TopBar({
  energy,
  temp,
  integrity,
  mode,
  onMap,
  onDocs,
  onSandbox,
  onAchievements,
}: {
  energy: number
  temp: number
  integrity: number
  mode: 'mission' | 'sandbox'
  onMap: () => void
  onDocs: () => void
  onSandbox: () => void
  onAchievements: () => void
}) {
  const xp = useGame((s) => s.xp)
  const muted = useGame((s) => s.muted)
  const nAch = useGame((s) => Object.keys(s.achievements).length)
  const lv = levelInfo(xp)
  const [saved, setSaved] = useState(0)
  useEffect(() => store.subscribe(() => setSaved(store.lastSaved())), [])
  const [now, setNow] = useState(0)
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const justSaved = now - saved < 2500

  return (
    <div className="flex h-12 items-center gap-5 border-b border-white/5 bg-black/60 px-4 backdrop-blur">
      <div className="flex items-baseline gap-2">
        <span className="font-display text-xl font-bold tracking-[0.2em] text-white glow-text-forge">MARK I</span>
        <span className="font-display text-[11px] tracking-[0.35em] text-forge">ESCAPE PROTOCOL</span>
      </div>

      <div className="flex items-center gap-4 ml-4">
        <Gauge label="ENERGIA" value={String(Math.round(energy))} unit="%" pct={energy / 100} tone={energy < 50 ? 'forge' : 'holo'} />
        <Gauge label="TEMP" value={String(Math.round(temp))} unit="°C" pct={Math.min(1, temp / 130)} tone={temp >= 90 ? 'alert' : 'forge'} />
        <Gauge label="INTEGRIDADE" value={String(Math.round(integrity))} unit="%" pct={integrity / 100} tone={integrity < 70 ? 'alert' : 'ok'} />
      </div>

      <div className="ml-auto flex items-center gap-3">
        <div className="w-[170px]" title={`${xp} XP${lv.next ? ` · próximo nível em ${lv.next} XP` : ''}`}>
          <div className="flex justify-between text-[9px] tracking-[0.2em]">
            <span className="text-forge">NÍVEL {lv.level}</span>
            <span className="text-steel-400">{xp} XP</span>
          </div>
          <div className="mt-0.5 h-1.5 bg-steel-700">
            <motion.div className="h-full bg-forge" animate={{ width: `${lv.progress * 100}%` }} />
          </div>
          <div className="text-[9px] text-steel-400 truncate">{lv.title}</div>
        </div>
        <span className={`text-[9px] tracking-widest transition-opacity ${justSaved ? 'text-ok opacity-100' : 'text-steel-600 opacity-60'}`}>● {justSaved ? 'SALVO' : 'AUTOSAVE'}</span>
        <button className="btn" onClick={onMap}>
          mapa
        </button>
        <button className="btn" onClick={onDocs}>
          biblioteca
        </button>
        <button className={`btn ${mode === 'sandbox' ? 'active' : ''}`} onClick={onSandbox}>
          {mode === 'sandbox' ? '◂ missão' : 'sandbox'}
        </button>
        <button className="btn" onClick={onAchievements}>
          conquistas {nAch}
        </button>
        <button
          className="btn !px-2.5"
          title={muted ? 'Ativar som' : 'Silenciar'}
          onClick={() => {
            audio.unlock()
            audio.setMuted(!muted)
            store.update((s) => ({ ...s, muted: !muted }))
          }}
        >
          {muted ? '🔇' : '🔊'}
        </button>
      </div>
    </div>
  )
}
