/** Visualisations for chapters 3 and 4. Each reacts to the real result of the last run. */
import { motion } from 'framer-motion'
import type { PyValue } from '../../engine/types'
import { outLines } from '../../engine/checks'
import type { VizInput } from './MissionViz'

const num = (v: PyValue | undefined, d = 0) => (typeof v === 'number' ? v : d)

function Row({ label, value, tone = 'text-steel-300' }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-white/5 py-1 text-xs">
      <span className="text-steel-400 tracking-wider uppercase text-[10px]">{label}</span>
      <span className={`${tone} font-bold truncate`}>{value}</span>
    </div>
  )
}

/* ---------- 3.1 forge ---------- */

export function ForgeViz({ run, preset, phase }: VizInput) {
  const start = num(preset?.forge_temp, 300)
  const target = num(preset?.target_temp, 1450)
  const cycles = run
    ? outLines(run)
        .map((l) => l.match(/CYCLE\s*(\d+)\s*:\s*(-?\d+)/i))
        .filter((m): m is RegExpMatchArray => !!m)
        .map((m) => +m[2])
    : []
  const max = Math.max(target * 1.15, start, ...cycles, 1)
  const temps = [start, ...cycles]
  const last = temps[temps.length - 1]
  const hot = last >= target
  const W = 300,
    H = 170
  const x = (i: number) => 20 + (i / Math.max(temps.length - 1, 1)) * (W - 40)
  const y = (t: number) => H - 14 - (t / max) * (H - 30)
  const glow = Math.min(last / target, 1.2)
  return (
    <div className="flex h-full flex-col gap-2 p-3">
      <div className="flex items-center gap-3">
        <svg width="70" height="80" viewBox="0 0 70 80">
          <rect x="10" y="20" width="50" height="55" rx="4" fill="#241a12" stroke="#5a4636" />
          <motion.ellipse cx="35" cy="28" rx="22" ry="6" animate={{ opacity: [0.6, 1, 0.7] }} transition={{ repeat: Infinity, duration: 1.2 }} fill={`rgba(255,${Math.round(160 - 110 * Math.min(glow, 1))},40,${0.3 + 0.6 * Math.min(glow, 1)})`} />
          {[0, 1, 2].map((i) => (
            <motion.path key={i} d={`M${24 + i * 11} 20 q-4 -8 0 -14 q4 6 0 14`} fill="#ff8a3a" animate={{ opacity: [0.3, 0.9, 0.3], y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 0.8 + i * 0.2 }} style={{ opacity: Math.min(glow, 1) }} />
          ))}
        </svg>
        <div className="flex-1">
          <Row label="temperatura" value={`${last} °C`} tone={hot ? 'text-ok' : 'text-forge'} />
          <Row label="alvo" value={`${target} °C`} />
          <Row label="ciclos do fole" value={run ? String(cycles.length) : '—'} tone="text-holo" />
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full flex-1">
        <line x1="14" x2={W - 10} y1={y(target)} y2={y(target)} stroke="#ff9a4a" strokeDasharray="4 4" />
        <text x={W - 12} y={y(target) - 4} fontSize="9" fill="#ff9a4a" textAnchor="end">
          alvo {target}°C
        </text>
        {temps.length > 1 && <motion.polyline key={temps.join(',')} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8 }} points={temps.map((t, i) => `${x(i)},${y(t)}`).join(' ')} fill="none" stroke={phase === 'fail' ? '#ff4d5e' : '#5fd4ff'} strokeWidth="2" />}
        {temps.map((t, i) => (
          <circle key={i} cx={x(i)} cy={y(t)} r="3" fill={t >= target ? '#3dffa0' : '#5fd4ff'} />
        ))}
        {!run && (
          <text x={W / 2} y={H / 2} fontSize="11" fill="#6b7680" textAnchor="middle">
            execute para ver a curva de aquecimento
          </text>
        )}
      </svg>
    </div>
  )
}

/* ---------- 3.2 plates ---------- */

export function PlatesViz({ run, phase }: VizInput) {
  const v = run?.vars.plates
  const arr = v?.type === 'list' ? ((v.value as PyValue[]) ?? []).filter((x): x is number => typeof x === 'number') : []
  const max = Math.max(...arr, 1)
  return (
    <div className="flex h-full flex-col gap-2 p-3">
      <div className="panel-title">corte transversal do peitoral</div>
      <div className="flex flex-1 items-end justify-center gap-1.5 border-b border-white/10 pb-1">
        {arr.length === 0 && <div className="self-center text-xs text-steel-600">{v ? `plates = ${v.repr}` : 'A lista `plates` aparece aqui.'}</div>}
        {arr.slice(0, 16).map((t, i) => (
          <motion.div key={i} initial={{ height: 0 }} animate={{ height: `${20 + (t / max) * 75}%` }} transition={{ delay: i * 0.06 }} className="relative flex w-7 flex-col items-center justify-end" style={{ background: `linear-gradient(180deg, #8a96a0, #3a4248)`, boxShadow: phase === 'success' ? '0 0 8px #3dffa055' : undefined }}>
            <span className="absolute -top-4 text-[9px] text-steel-300">{t}</span>
            <span className="mb-0.5 text-[8px] text-black/70">{String(i + 1).padStart(2, '0')}</span>
          </motion.div>
        ))}
      </div>
      <Row label="placas" value={String(arr.length)} tone="text-holo" />
      <Row label="espessura total" value={arr.length ? `${arr.reduce((a, b) => a + b, 0).toFixed(1)} mm` : '—'} tone="text-forge" />
      <Row label="tipo de plates" value={v ? v.type : '—'} tone={v?.type === 'list' ? 'text-ok' : 'text-alert'} />
    </div>
  )
}

/* ---------- 3.3 balance ---------- */

export function BalanceViz({ run, preset }: VizInput) {
  const parts = (preset?.parts && typeof preset.parts === 'object' && !Array.isArray(preset.parts) ? preset.parts : {}) as Record<string, number>
  const max = num(preset?.max_weight, 30)
  const total = run?.vars.total && typeof run.vars.total.value === 'number' ? run.vars.total.value : null
  const heavy = run?.vars.heaviest?.type === 'tuple' ? (run.vars.heaviest.value as PyValue[])[0] : null
  const shown = total ?? 0
  const tilt = total === null ? 0 : Math.max(-14, Math.min(14, ((total - max) / max) * 40))
  const over = total !== null && total > max
  const maxPart = Math.max(...Object.values(parts), 1)
  return (
    <div className="flex h-full flex-col gap-2 p-3">
      <svg viewBox="0 0 300 120" className="w-full">
        <polygon points="150,110 136,118 164,118" fill="#5a6670" />
        <line x1="150" y1="40" x2="150" y2="110" stroke="#5a6670" strokeWidth="3" />
        <motion.g animate={{ rotate: tilt }} style={{ originX: '150px', originY: '40px' }}>
          <line x1="40" y1="40" x2="260" y2="40" stroke="#8a96a0" strokeWidth="3" />
          <rect x="15" y="44" width="70" height="24" fill="#1d2428" stroke="#5fd4ff" />
          <text x="50" y="60" fontSize="10" fill="#5fd4ff" textAnchor="middle">
            limite {max}
          </text>
          <rect x="215" y="44" width="70" height="24" fill="#1d2428" stroke={over ? '#ff4d5e' : '#3dffa0'} />
          <text x="250" y="60" fontSize="10" fill={over ? '#ff4d5e' : '#3dffa0'} textAnchor="middle">
            {total === null ? '?' : shown.toFixed(1)} kg
          </text>
        </motion.g>
      </svg>
      <div className="flex-1 space-y-1 overflow-auto text-xs">
        {Object.entries(parts).map(([k, w]) => (
          <div key={k} className="flex items-center gap-2">
            <span className={`w-24 truncate ${heavy === k ? 'text-forge font-bold' : 'text-steel-300'}`}>{k}</span>
            <div className="h-2 flex-1 bg-white/5">
              <div className={`h-full ${heavy === k ? 'bg-forge' : 'bg-holo/60'}`} style={{ width: `${(w / maxPart) * 100}%` }} />
            </div>
            <span className="w-12 text-right text-steel-300">{w} kg</span>
          </div>
        ))}
      </div>
      <Row label="status" value={total === null ? 'aguardando `total`' : over ? 'OVERWEIGHT' : 'OK'} tone={total === null ? 'text-steel-400' : over ? 'text-alert' : 'text-ok'} />
    </div>
  )
}

/* ---------- 3.4 transmission ---------- */

export function TransmissionViz({ run, preset }: VizInput) {
  const raw = typeof preset?.transmission === 'string' ? preset.transmission : ''
  const sched = run?.vars.schedule?.type === 'list' ? ((run.vars.schedule.value as PyValue[]) ?? []) : []
  return (
    <div className="flex h-full flex-col gap-2 p-3">
      <div className="panel-title">sinal bruto</div>
      <div className="overflow-hidden border border-forge/30 bg-black/40 p-2 text-[11px] text-forge/80 break-all">
        <motion.span animate={{ opacity: [0.5, 1, 0.7] }} transition={{ repeat: Infinity, duration: 1.5 }}>
          {JSON.stringify(raw)}
        </motion.span>
      </div>
      <div className="text-center text-holo">▼ decodificado</div>
      <div className="flex-1 overflow-auto">
        {sched.length === 0 && <div className="text-xs text-steel-600">A lista `schedule` aparece aqui como uma escala de rondas.</div>}
        {sched.map((t, i) => {
          const tup = Array.isArray(t) ? t : [String(t), '?']
          return (
            <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }} className="mb-1 flex items-center gap-3 border-l-2 border-holo bg-holo/5 px-2 py-1 text-sm">
              <span className="w-6 text-[10px] text-steel-400">#{i + 1}</span>
              <span className="flex-1 font-bold text-steel-100">{String(tup[0])}</span>
              <span className="text-forge">{String(tup[1])}</span>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

/* ---------- 4.x circuit board of functions ---------- */

export function CircuitViz({ run, outcomes, mission }: VizInput) {
  const fns = Object.entries(run?.vars ?? {}).filter(([, v]) => v.type === 'function')
  const calls = outcomes.flatMap((o) =>
    Object.entries(o.test.probes ?? {}).map(([k, expr]) => {
      const p = o.result?.probes?.[k]
      return { expr, got: p ? p.repr : '—', pass: o.pass, exc: p?.exc }
    }),
  )
  const expected = [...new Set(mission.tests.flatMap((t) => Object.values(t.probes ?? {}).map((e) => e.match(/(\w+)\(/g)?.map((s) => s.slice(0, -1)).find((n) => n !== 'lambda') ?? '')))].filter(Boolean)
  return (
    <div className="flex h-full flex-col gap-2 p-3">
      <div className="panel-title">módulos da armadura</div>
      <div className="grid grid-cols-2 gap-2">
        {expected.map((name) => {
          const def = fns.some(([n]) => n === name)
          return (
            <div key={name} className={`border px-2 py-1.5 text-xs ${def ? 'border-ok/50 bg-ok/5 text-ok' : 'border-white/10 text-steel-400'}`}>
              <div className="font-bold">ƒ {name}</div>
              <div className="text-[10px]">{def ? 'definida' : 'não definida'}</div>
            </div>
          )
        })}
      </div>
      <div className="panel-title mt-1">chamadas de teste</div>
      <div className="flex-1 space-y-1 overflow-auto text-[11px]">
        {calls.length === 0 && <div className="text-steel-600">Valide para ver cada chamada das suas funções e o que elas devolveram.</div>}
        {calls.map((c, i) => (
          <div key={i} className={`border-l-2 pl-2 ${c.pass ? 'border-ok' : 'border-alert'}`}>
            <div className="truncate text-steel-300">{c.expr.replace(/^\(lambda r: \((.*), r\)\[1\]\)\((.*)\)$/, '$1 · r=$2')}</div>
            <div className={c.exc ? 'text-alert' : 'text-holo'}>→ {c.got}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
