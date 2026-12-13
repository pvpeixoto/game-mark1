/**
 * Mission-specific visualisation of the system being programmed. It reacts to
 * the real result of the player's code: variables, printed status and the
 * scenario (inputs / sensor values) of the last run.
 */
import { AnimatePresence, motion } from 'framer-motion'
import type { ReactNode } from 'react'
import type { Mission } from '../../data/types'
import type { TestOutcome } from '../../engine/testRunner'
import type { PyValue, RunResult } from '../../engine/types'
import { outLines, statusWords } from '../../engine/checks'
import { ArcReactor, type ReactorState } from './ArcReactor'
import { BalanceViz, CircuitViz, ForgeViz, PlatesViz, TransmissionViz } from './Ch34Viz'

export type VizPhase = 'idle' | 'running' | 'fail' | 'success'

export interface VizInput {
  mission: Mission
  run: RunResult | null
  preset: Record<string, PyValue> | null
  inputs: string[] | null
  phase: VizPhase
  outcomes: TestOutcome[]
}

export function MissionViz(p: VizInput) {
  return (
    <div className="relative h-full w-full overflow-hidden">
      {p.mission.viz === 'scanner' && <ScannerViz {...p} />}
      {p.mission.viz === 'manifest' && <ManifestViz {...p} />}
      {p.mission.viz === 'battery' && <BatteryViz {...p} />}
      {p.mission.viz === 'coils' && <CoilsViz {...p} />}
      {p.mission.viz === 'reactor-temp' && <ReactorTempViz {...p} />}
      {p.mission.viz === 'reactor-stability' && <StabilityViz {...p} />}
      {p.mission.viz === 'reactor-energy' && <EnergyViz {...p} />}
      {p.mission.viz === 'reactor-alerts' && <AlertsViz {...p} />}
      {p.mission.viz === 'forge-heat' && <ForgeViz {...p} />}
      {p.mission.viz === 'plates' && <PlatesViz {...p} />}
      {p.mission.viz === 'balance' && <BalanceViz {...p} />}
      {p.mission.viz === 'transmission' && <TransmissionViz {...p} />}
      {p.mission.viz === 'circuit' && <CircuitViz {...p} />}
      <AnimatePresence>
        {p.phase === 'fail' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0.6, 1] }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-0 flex items-start justify-center pt-2">
            <div className="absolute inset-0 bg-alert/10 mix-blend-screen" />
            <div className="relative font-display font-bold tracking-[0.35em] text-alert text-sm bg-black/70 px-3 py-1 border border-alert/50">⚠ FALHA SIMULADA</div>
          </motion.div>
        )}
        {p.phase === 'success' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-x-0 top-2 flex justify-center">
            <div className="font-display font-bold tracking-[0.35em] text-ok text-sm bg-black/70 px-3 py-1 border border-ok/50">✓ SISTEMA VALIDADO</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ---------- helpers ---------- */

function Readout({ label, value, tone = 'dim' }: { label: string; value: string; tone?: 'ok' | 'bad' | 'warn' | 'dim' | 'holo' }) {
  const cls = { ok: 'text-ok', bad: 'text-alert', warn: 'text-forge', dim: 'text-steel-300', holo: 'text-holo' }[tone]
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-white/5 py-1 text-xs">
      <span className="text-steel-400 tracking-wider uppercase text-[10px]">{label}</span>
      <span className={`${cls} font-bold truncate`}>{value}</span>
    </div>
  )
}

const num = (v: PyValue | undefined, d = 0) => (typeof v === 'number' ? v : d)
const bool = (v: PyValue | undefined) => v === true

function Center({ children }: { children: ReactNode }) {
  return <div className="flex h-full flex-col items-center justify-center gap-3 p-3">{children}</div>
}

/* ---------- 1.1 scanner ---------- */

function ScannerViz({ run, phase }: VizInput) {
  const v = run?.vars ?? {}
  const field = (name: string, type: string, ok: (x: PyValue) => boolean) => {
    const x = v[name]
    if (!x) return { text: '— sem registro', tone: 'dim' as const }
    if (x.type !== type) return { text: `${x.repr} · ${x.type} ✗`, tone: 'bad' as const }
    return { text: `${x.repr} · ${x.type}${ok(x.value) ? ' ✓' : ' ?'}`, tone: ok(x.value) ? ('ok' as const) : ('warn' as const) }
  }
  const charge = v.charge?.type === 'float' ? Math.max(0, Math.min(1, num(v.charge.value))) : 0
  const fields = [
    ['component', field('component', 'str', (x) => typeof x === 'string' && /battery/i.test(x))],
    ['voltage', field('voltage', 'int', (x) => x === 12)],
    ['charge', field('charge', 'float', (x) => typeof x === 'number' && Math.abs(x - 0.38) < 1e-6)],
    ['functional', field('functional', 'bool', (x) => x === true)],
  ] as const
  return (
    <Center>
      <svg viewBox="0 0 260 150" className="w-full max-w-[300px]">
        <rect x="0" y="128" width="260" height="4" fill="#2a2018" />
        <g transform="translate(60 40)">
          <rect width="140" height="88" rx="4" fill="#15191d" stroke="#4b5660" strokeWidth="2" />
          <rect x="18" y="-10" width="22" height="10" fill="#8b1a1a" />
          <rect x="100" y="-10" width="22" height="10" fill="#1a1a1a" stroke="#4b5660" />
          <text x="29" y="-14" fill="#ff6a76" fontSize="10" textAnchor="middle">+</text>
          <text x="111" y="-14" fill="#9aa3ad" fontSize="10" textAnchor="middle">−</text>
          <rect x="12" y="58" width="116" height="16" fill="#0a0c0e" stroke="#343e47" />
          <motion.rect x="13" y="59" height="14" fill={charge < 0.25 ? '#ff2a3a' : charge < 0.5 ? '#ff7a1a' : '#46f2a0'} initial={{ width: 0 }} animate={{ width: 114 * charge }} transition={{ duration: 0.8 }} />
          <text x="70" y="40" fill="#6b7682" fontSize="11" textAnchor="middle" fontFamily="JetBrains Mono">
            {v.voltage?.type === 'int' ? `${v.voltage.repr} V` : '?? V'}
          </text>
        </g>
        <motion.rect x="40" width="180" height="2" fill="#38d6ff" opacity="0.7" animate={{ y: [30, 132, 30] }} transition={{ duration: phase === 'running' ? 0.8 : 3, repeat: Infinity, ease: 'easeInOut' }} />
      </svg>
      <div className="w-full max-w-[320px]">
        {fields.map(([k, f]) => (
          <Readout key={k} label={k} value={f.text} tone={f.tone} />
        ))}
      </div>
    </Center>
  )
}

/* ---------- 1.2 manifest ---------- */

function ManifestViz({ run, outcomes }: VizInput) {
  const items = new Map<string, boolean>()
  const add = (r: RunResult | null, ok: boolean) =>
    r &&
    outLines(r).forEach((l) => {
      const m = l.match(/REGISTERED:.*$/)
      if (m) items.set(m[0], ok || items.get(m[0]) === true)
    })
  outcomes.forEach((o) => add(o.result, o.pass))
  add(run, false)
  const list = [...items.entries()].slice(-7)
  return (
    <div className="flex h-full flex-col p-3 gap-2">
      <div className="flex gap-2 justify-center py-2">
        {[0, 1, 2, 3].map((i) => (
          <svg key={i} width="48" height="40" viewBox="0 0 48 40">
            <rect x="2" y="8" width="44" height="30" fill="#2a2018" stroke={i < list.length ? '#ff9a4a' : '#4b5660'} strokeWidth="1.5" />
            <path d="M2 8 L10 2 L54 2 L46 8" fill="#3a2a1c" />
            <line x1="2" y1="22" x2="46" y2="22" stroke="#1a120c" />
            {i < list.length && <text x="24" y="33" fontSize="8" fill="#ff9a4a" textAnchor="middle">#{i + 1}</text>}
          </svg>
        ))}
      </div>
      <div className="panel-title">manifesto da caverna</div>
      <div className="flex-1 overflow-auto text-xs space-y-1">
        {list.length === 0 && <div className="text-steel-600">Nenhuma linha REGISTERED: recebida ainda.</div>}
        {list.map(([l, ok]) => (
          <motion.div key={l} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className={`border-l-2 pl-2 py-0.5 ${ok ? 'border-ok text-steel-100' : 'border-forge text-steel-300'}`}>
            {l}
          </motion.div>
        ))}
      </div>
    </div>
  )
}

/* ---------- 1.3 battery ---------- */

function BatteryViz({ run, inputs, phase }: VizInput) {
  const energy = run ? (outLines(run).map((l) => l.match(/ENERGY\s*:?\s*(-?\d+(?:\.\d+)?)/i)).find(Boolean)?.[1] ?? null) : null
  const auto = run ? outLines(run).map((l) => l.match(/(\d+)\s*h\s*(\d+)\s*min/i)).find(Boolean) : null
  const hours = auto ? +auto[1] + +auto[2] / 60 : null
  const angle = hours !== null ? Math.min(hours / 24, 1) * 360 : 0
  const broken = phase === 'fail' || !!run?.error
  return (
    <Center>
      <div className="flex items-center gap-4">
        <svg width="140" height="140" viewBox="-70 -70 140 140">
          <circle r="62" fill="#0a0c0e" stroke="#343e47" strokeWidth="3" />
          {Array.from({ length: 24 }, (_, i) => {
            const a = (i / 24) * Math.PI * 2 - Math.PI / 2
            return <line key={i} x1={Math.cos(a) * 52} y1={Math.sin(a) * 52} x2={Math.cos(a) * (i % 6 === 0 ? 42 : 47)} y2={Math.sin(a) * (i % 6 === 0 ? 42 : 47)} stroke="#6b7682" strokeWidth={i % 6 === 0 ? 2 : 1} />
          })}
          {hours !== null && (
            <path
              d={describeArc(0, 0, 56, 0, Math.max(angle, 0.5))}
              fill="none"
              stroke={broken ? '#ff2a3a' : '#ff7a1a'}
              strokeWidth="5"
              strokeLinecap="round"
              style={{ filter: 'drop-shadow(0 0 4px #ff7a1a)' }}
            />
          )}
          <text y="-4" textAnchor="middle" fontSize="20" fill="#fff" fontFamily="JetBrains Mono" fontWeight="700">
            {auto ? `${auto[1]}h${auto[2].padStart(2, '0')}` : '--h--'}
          </text>
          <text y="16" textAnchor="middle" fontSize="8" fill="#6b7682" letterSpacing="2">
            AUTONOMIA / 24h
          </text>
        </svg>
        <div className="w-[150px]">
          <Readout label="tensão" value={inputs?.[0] ? `${inputs[0]} V` : '—'} />
          <Readout label="capacidade" value={inputs?.[1] ? `${inputs[1]} Ah` : '—'} />
          <Readout label="eletroímã" value={inputs?.[2] ? `${inputs[2]} W` : '—'} />
          <Readout label="energia" value={energy ? `${(+energy).toFixed(1)} Wh` : '—'} tone={energy ? 'holo' : 'dim'} />
        </div>
      </div>
      <div className={`text-[11px] tracking-widest ${broken ? 'text-alert' : 'text-steel-400'}`}>
        {broken ? 'LEITURA CORROMPIDA · eletroímã em reserva' : hours !== null ? (hours < 18 ? 'TROCA DE BATERIA NECESSÁRIA EM BREVE' : 'MARGEM CONFORTÁVEL') : 'aguardando cálculo'}
      </div>
    </Center>
  )
}

function describeArc(x: number, y: number, r: number, a0: number, a1: number) {
  const p = (a: number) => [x + r * Math.cos(((a - 90) * Math.PI) / 180), y + r * Math.sin(((a - 90) * Math.PI) / 180)]
  const [sx, sy] = p(a0)
  const [ex, ey] = p(a1)
  return `M ${sx} ${sy} A ${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${ex} ${ey}`
}

/* ---------- 1.4 coils ---------- */

function CoilsViz({ run, inputs, phase }: VizInput) {
  const n = Math.max(0, Math.min(24, parseInt(inputs?.[0] ?? '0') || 0))
  const out = run ? outLines(run).map((l) => l.match(/OUTPUT\s*:\s*(-?\d+(?:\.\d+)?)/i)).find(Boolean)?.[1] : undefined
  const online = run?.vars.monitor_online?.value === true
  const level = out ? Math.min(1, +out / 50) : 0
  const fail = phase === 'fail' || !!run?.error
  return (
    <Center>
      <svg width="200" height="200" viewBox="-100 -100 200 200">
        <circle r="70" fill="none" stroke="#2c353d" strokeWidth="14" />
        {Array.from({ length: n }, (_, i) => {
          const a = (i / Math.max(n, 1)) * 360
          return (
            <g key={i} transform={`rotate(${a}) translate(0 -70)`}>
              <motion.rect x="-6" y="-9" width="12" height="18" rx="2" fill={fail ? '#ff2a3a' : '#b8763a'} animate={{ opacity: out ? [0.6, 1, 0.6] : 0.5 }} transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.05 }} />
            </g>
          )
        })}
        <circle r="44" fill="#06080a" stroke="#343e47" strokeWidth="2" />
        <circle r="30" fill="#38d6ff" opacity={0.1 + level * 0.6} />
        <text y="4" textAnchor="middle" fontSize="15" fill="#fff" fontWeight="700" fontFamily="JetBrains Mono">
          {out ?? '--.-'}
        </text>
        <text y="20" textAnchor="middle" fontSize="8" fill="#6b7682" letterSpacing="2">
          WATTS
        </text>
      </svg>
      <div className="w-[260px]">
        <Readout label="bobinas" value={inputs?.[0] ?? '—'} />
        <Readout label="W / bobina" value={inputs?.[1] ?? '—'} />
        <Readout label="perda" value={inputs?.[2] ? `${inputs[2]} %` : '—'} />
        <Readout label="monitor" value={online ? '● ONLINE' : '○ OFFLINE'} tone={online ? 'ok' : 'bad'} />
      </div>
    </Center>
  )
}

/* ---------- 2.x reactor ---------- */

function reactorFrom(run: RunResult | null, phase: VizPhase, okWords: string[], badWords: string[]): ReactorState {
  if (!run) return 'off'
  if (run.error || run.timedOut) return 'overload'
  if (phase === 'fail') return 'overload'
  const words = statusWords(run, [...okWords, ...badWords])
  if (words.some((w) => badWords.includes(w))) return 'critical'
  if (words.some((w) => okWords.includes(w))) return 'normal'
  return 'warn'
}

function Thermo({ t, c }: { t: number; c: number }) {
  const max = Math.max(c * 1.4, t * 1.1, 10)
  const h = (v: number) => 150 * Math.min(1, Math.max(0, v / max))
  return (
    <svg width="54" height="180" viewBox="0 0 54 180">
      <rect x="20" y="10" width="14" height="150" rx="7" fill="#0a0c0e" stroke="#343e47" />
      <motion.rect x="22" width="10" rx="5" fill={t >= c ? '#ff2a3a' : '#ff7a1a'} animate={{ y: 160 - h(t), height: h(t) }} transition={{ duration: 0.8 }} />
      <line x1="12" x2="42" y1={160 - h(c)} y2={160 - h(c)} stroke="#ff2a3a" strokeDasharray="3 2" />
      <text x="44" y={163 - h(c)} fontSize="8" fill="#ff6a76">
        {c}
      </text>
      <circle cx="27" cy="166" r="10" fill={t >= c ? '#ff2a3a' : '#ff7a1a'} />
    </svg>
  )
}

function StatusBig({ run, words }: { run: RunResult | null; words: string[] }) {
  const w = run ? statusWords(run, words) : []
  const txt = w.length === 1 ? w[0] : w.length > 1 ? 'AMBÍGUO' : run ? 'SEM STATUS' : 'AGUARDANDO'
  const bad = /CRITICAL|UNSTABLE|DEPLETED|AMBÍGUO|SEM/.test(txt)
  return <div className={`font-display font-bold text-2xl tracking-[0.3em] ${bad ? 'text-alert' : run ? 'text-holo glow-text-holo' : 'text-steel-600'}`}>{txt}</div>
}

function ReactorTempViz({ run, preset, phase }: VizInput) {
  const t = num(preset?.reactor_temperature, 0)
  const c = num(preset?.critical_temperature, 90)
  return (
    <Center>
      <div className="flex items-center gap-4">
        <ArcReactor state={reactorFrom(run, phase, ['NORMAL'], ['CRITICAL'])} power={run ? 0.9 : 0} size={180} />
        <Thermo t={t} c={c} />
      </div>
      <StatusBig run={run} words={['NORMAL', 'CRITICAL']} />
      <div className="w-[260px]">
        <Readout label="reactor_temperature" value={preset ? `${t} °C` : '—'} tone={t >= c ? 'bad' : 'dim'} />
        <Readout label="critical_temperature" value={preset ? `${c} °C` : '—'} />
        <Readout label="overheating" value={run?.vars.overheating?.repr ?? '—'} tone={run?.vars.overheating?.value === true ? 'bad' : 'dim'} />
      </div>
    </Center>
  )
}

function StabilityViz({ run, preset, phase }: VizInput) {
  const f = num(preset?.field_strength, 1)
  const cool = bool(preset?.coolant_ok)
  const vib = num(preset?.vibration, 0)
  const wobble = Math.min(1, Math.abs(f - 1) * 3 + (vib > 7 ? 0.4 : vib / 30) + (cool ? 0 : 0.3))
  return (
    <Center>
      <ArcReactor state={reactorFrom(run, phase, ['STABLE'], ['UNSTABLE'])} power={run ? 0.85 : 0} wobble={run ? wobble : 0} size={180} />
      <StatusBig run={run} words={['STABLE', 'UNSTABLE']} />
      <div className="w-[260px]">
        <Readout label="field_strength" value={preset ? String(f) : '—'} tone={f >= 0.8 && f <= 1.2 ? 'dim' : 'bad'} />
        <Readout label="coolant_ok" value={preset ? (cool ? 'True' : 'False') : '—'} tone={cool ? 'dim' : 'bad'} />
        <Readout label="vibration" value={preset ? `${vib} / 10` : '—'} tone={vib > 7 ? 'bad' : 'dim'} />
        <Readout label="unstable" value={run?.vars.unstable?.repr ?? '—'} tone={run?.vars.unstable?.value === true ? 'bad' : 'dim'} />
      </div>
    </Center>
  )
}

const BANDS = [
  { w: 'DEPLETED', min: -Infinity, color: '#3a444d' },
  { w: 'CRITICAL', min: 1, color: '#ff2a3a' },
  { w: 'LOW', min: 20, color: '#ff7a1a' },
  { w: 'NOMINAL', min: 50, color: '#ffcf5c' },
  { w: 'OPTIMAL', min: 80, color: '#38d6ff' },
]

function EnergyViz({ run, preset, phase }: VizInput) {
  const e = num(preset?.energy_level, 0)
  const said = run ? statusWords(run, BANDS.map((b) => b.w)) : []
  return (
    <Center>
      <ArcReactor state={reactorFrom(run, phase, ['OPTIMAL', 'NOMINAL', 'LOW'], ['CRITICAL', 'DEPLETED'])} power={Math.max(0, e) / 100} size={170} />
      <div className="w-[280px]">
        <div className="flex gap-1 h-6">
          {Array.from({ length: 20 }, (_, i) => {
            const on = (i + 1) * 5 <= e
            const band = [...BANDS].reverse().find((b) => (i + 1) * 5 >= b.min)!
            return <motion.div key={i} className="flex-1" animate={{ backgroundColor: on ? band.color : '#15191d', opacity: on ? 1 : 0.6 }} />
          })}
        </div>
        <div className="mt-2 flex justify-between text-[9px] tracking-wider">
          {BANDS.map((b) => (
            <span key={b.w} className={said.includes(b.w) ? 'font-bold' : 'text-steel-600'} style={said.includes(b.w) ? { color: b.color } : undefined}>
              {b.w}
            </span>
          ))}
        </div>
        <Readout label="energy_level" value={preset ? `${e} %` : '—'} />
        <Readout label="energy_status" value={run?.vars.energy_status?.repr ?? '—'} tone="holo" />
      </div>
    </Center>
  )
}

function AlertsViz({ run, preset, phase }: VizInput) {
  const lines = run ? outLines(run).map((l) => l.toUpperCase()) : []
  const lit = (k: string) => lines.some((l) => new RegExp(`ALERT\\s*:\\s*${k.replace(' ', '\\s+')}`).test(l))
  const nominal = lines.some((l) => l.includes('ALL SYSTEMS NOMINAL'))
  const d = num(preset?.guard_distance, 50)
  const locked = bool(preset?.door_locked)
  const t = num(preset?.reactor_temperature, 0)
  const c = num(preset?.critical_temperature, 90)
  const e = num(preset?.energy_level, 0)
  const guardX = 30 + Math.min(1, d / 60) * 180
  return (
    <Center>
      <div className="flex items-center gap-3">
        <ArcReactor state={run ? (run.error || phase === 'fail' ? 'overload' : lit('OVERHEAT') ? 'critical' : lit('LOW POWER') ? 'warn' : 'normal') : 'off'} power={Math.max(0.1, e / 100)} size={130} />
        <div className="space-y-1.5">
          {['OVERHEAT', 'LOW POWER', 'INTRUSION'].map((k) => (
            <motion.div key={k} animate={lit(k) ? { opacity: [1, 0.4, 1] } : { opacity: 1 }} transition={{ duration: 0.6, repeat: lit(k) ? Infinity : 0 }} className={`text-[11px] font-bold tracking-widest px-2 py-1 border ${lit(k) ? 'border-alert text-alert bg-alert/10' : 'border-white/10 text-steel-600'}`}>
              ALERT: {k}
            </motion.div>
          ))}
          <div className={`text-[11px] font-bold tracking-widest px-2 py-1 border ${nominal ? 'border-ok text-ok bg-ok/10' : 'border-white/10 text-steel-600'}`}>ALL SYSTEMS NOMINAL</div>
        </div>
      </div>
      <svg viewBox="0 0 240 60" className="w-[300px]">
        <rect x="0" y="20" width="240" height="22" fill="#0d1013" stroke="#2c353d" />
        <rect x="6" y="14" width="10" height="34" fill={locked ? '#46f2a0' : '#ff2a3a'} opacity="0.85" />
        <text x="11" y="10" fontSize="7" fill="#9aa3ad" textAnchor="middle">
          PORTA
        </text>
        <line x1="16" x2="76" y1="31" y2="31" stroke="#ff2a3a" strokeDasharray="2 3" opacity="0.4" />
        <text x="46" y="56" fontSize="7" fill="#ff6a76" textAnchor="middle">
          zona 10 m
        </text>
        <motion.g animate={{ x: guardX }} transition={{ duration: 0.8 }}>
          <circle cy="31" r="5" fill="#ff2a3a" />
          <text y="14" fontSize="7" fill="#ff9aa2" textAnchor="middle">
            {d} m
          </text>
        </motion.g>
      </svg>
      <div className="grid grid-cols-2 gap-x-4 w-[300px]">
        <Readout label="temp" value={preset ? `${t}/${c}` : '—'} tone={t >= c ? 'bad' : 'dim'} />
        <Readout label="energia" value={preset ? `${e}%` : '—'} tone={e < 20 ? 'bad' : 'dim'} />
        <Readout label="porta" value={preset ? (locked ? 'trancada' : 'ABERTA') : '—'} tone={locked ? 'dim' : 'bad'} />
        <Readout label="alert_count" value={run?.vars.alert_count?.repr ?? '—'} tone="holo" />
      </div>
    </Center>
  )
}
