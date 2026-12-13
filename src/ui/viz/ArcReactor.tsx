// Desenho animado do reator ARC.
import { motion } from 'framer-motion'

export type ReactorState = 'off' | 'normal' | 'warn' | 'critical' | 'overload'

const COLORS: Record<ReactorState, string> = {
  off: '#3a444d',
  normal: '#38d6ff',
  warn: '#ffb347',
  critical: '#ff2a3a',
  overload: '#ff2a3a',
}

/** The miniature arc reactor. `power` 0–1 drives brightness, `wobble` 0–1 drives field instability. */
export function ArcReactor({ state, power = 1, wobble = 0, size = 220 }: { state: ReactorState; power?: number; wobble?: number; size?: number }) {
  const c = COLORS[state]
  const lit = state !== 'off'
  const glow = lit ? 0.25 + 0.75 * Math.max(0, Math.min(1, power)) : 0
  const spin = state === 'overload' ? 1.2 : state === 'critical' ? 3 : 9
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="-110 -110 220 220"
      animate={state === 'overload' ? { x: [0, -3, 4, -2, 3, 0], y: [0, 2, -3, 1, 0] } : wobble > 0.05 ? { rotate: [0, wobble * 4, -wobble * 4, 0] } : { x: 0, y: 0, rotate: 0 }}
      transition={state === 'overload' ? { duration: 0.35, repeat: Infinity } : { duration: 0.5, repeat: wobble > 0.05 ? Infinity : 0 }}
    >
      <defs>
        <radialGradient id="arc-core">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={lit ? 0.95 * glow + 0.05 : 0.05} />
          <stop offset="35%" stopColor={c} stopOpacity={lit ? 0.85 * glow : 0.1} />
          <stop offset="100%" stopColor={c} stopOpacity="0" />
        </radialGradient>
        <filter id="arc-blur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      {/* outer glow */}
      <motion.circle r="100" fill="url(#arc-core)" opacity={glow} animate={lit ? { opacity: [glow * 0.75, glow, glow * 0.8] } : {}} transition={{ duration: state === 'critical' || state === 'overload' ? 0.3 : 2.4, repeat: Infinity }} />

      {/* casing */}
      <circle r="86" fill="#0b0e11" stroke="#2c353d" strokeWidth="6" />
      <circle r="78" fill="none" stroke="#1a2026" strokeWidth="2" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2
        return <circle key={i} cx={Math.cos(a) * 82} cy={Math.sin(a) * 82} r="2.5" fill="#4b5660" />
      })}

      {/* coil ring */}
      <motion.g animate={{ rotate: 360 }} transition={{ duration: spin, repeat: Infinity, ease: 'linear' }}>
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * 360
          return (
            <g key={i} transform={`rotate(${a})`}>
              <rect x="-9" y="-72" width="18" height="26" rx="2" fill="#5a3a1e" stroke="#b8763a" strokeWidth="1.2" />
              {[0, 1, 2, 3, 4].map((k) => (
                <line key={k} x1="-9" x2="9" y1={-69 + k * 5} y2={-69 + k * 5} stroke="#d99a55" strokeWidth="1" opacity="0.8" />
              ))}
              <rect x="-9" y="-72" width="18" height="26" rx="2" fill={c} opacity={lit ? 0.18 * glow : 0} />
            </g>
          )
        })}
      </motion.g>

      {/* field ring */}
      <motion.circle
        r="40"
        fill="none"
        stroke={c}
        strokeWidth="3"
        opacity={lit ? 0.9 : 0.2}
        filter="url(#arc-blur)"
        animate={wobble > 0.05 ? { r: [40, 40 + wobble * 10, 40 - wobble * 6, 40] } : { r: 40 }}
        transition={{ duration: 0.6, repeat: Infinity }}
      />
      <circle r="40" fill="none" stroke={c} strokeWidth="1.5" opacity={lit ? 0.9 : 0.3} />

      {/* core */}
      <circle r="28" fill="#06080a" stroke="#38424b" strokeWidth="3" />
      <motion.circle r="20" fill={c} animate={lit ? { opacity: [glow * 0.7, glow, glow * 0.75] } : { opacity: 0.08 }} transition={{ duration: state === 'critical' || state === 'overload' ? 0.25 : 1.8, repeat: Infinity }} />
      <circle r="9" fill="#fff" opacity={lit ? glow : 0.05} />
      <polygon points="0,-20 17,10 -17,10" fill="none" stroke="#06080a" strokeWidth="2.5" opacity="0.7" />

      {state === 'overload' &&
        Array.from({ length: 6 }, (_, i) => (
          <motion.path
            key={i}
            d={`M0 0 L ${Math.cos(i) * 40} ${Math.sin(i) * 40} L ${Math.cos(i + 0.3) * 70} ${Math.sin(i + 0.3) * 70} L ${Math.cos(i) * 105} ${Math.sin(i) * 105}`}
            stroke="#ffd0d4"
            strokeWidth="1.5"
            fill="none"
            animate={{ opacity: [0, 1, 0] }}
            transition={{ duration: 0.2, repeat: Infinity, delay: i * 0.07, repeatDelay: 0.3 }}
          />
        ))}
    </motion.svg>
  )
}
