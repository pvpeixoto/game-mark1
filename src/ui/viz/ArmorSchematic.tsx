// Esquema da armadura, revelado conforme as missões.
import { motion } from 'framer-motion'

import { ARMOR_PARTS } from '../../data/armor'

/** Wireframe of the MARK I. Each completed mission reveals one more part. */
const PATHS: string[] = [
  'M88 78 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0',
  'M68 58 L132 58 L140 92 L128 118 L72 118 L60 92 Z',
  'M82 14 L118 14 L124 30 L120 50 L80 50 L76 30 Z M86 30 L96 30 M104 30 L114 30 M90 40 L110 40',
  'M58 60 L40 66 L30 110 L36 150 L50 150 L54 112 L62 92 Z',
  'M142 60 L160 66 L170 110 L164 150 L150 150 L146 112 L138 92 Z',
  'M72 120 L128 120 L132 142 L68 142 Z',
  'M70 144 L98 144 L96 200 L92 236 L66 236 L68 196 Z',
  'M102 144 L130 144 L132 196 L134 236 L108 236 L104 200 Z',
  'M50 52 L70 50 L66 66 L44 70 Z',
  'M150 52 L130 50 L134 66 L156 70 Z',
  'M32 150 L54 150 L56 166 L34 168 Z',
  'M168 150 L146 150 L144 166 L166 168 Z',
  'M62 236 L94 236 L96 246 L58 246 Z',
  'M106 236 L138 236 L142 246 L104 246 Z',
  'M168 112 L186 108 L188 116 L170 120 Z M186 110 L194 104 M186 114 L196 114',
  'M84 26 L116 26 L114 32 L86 32 Z',
]

export function ArmorSchematic({ built, highlight }: { built: number; highlight?: number }) {
  return (
    <svg viewBox="0 0 200 250" className="h-full w-auto">
      <defs>
        <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M10 0 L0 0 0 10" fill="none" stroke="#38d6ff" strokeOpacity="0.06" strokeWidth="0.5" />
        </pattern>
      </defs>
      <rect width="200" height="250" fill="url(#grid)" />
      {PATHS.map((d, i) => {
        const done = i < built
        const isNew = highlight === i
        return (
          <motion.path
            key={ARMOR_PARTS[i]}
            d={d}
            fill={done ? 'rgba(255,122,26,0.12)' : 'none'}
            stroke={done ? (i === 0 ? '#38d6ff' : '#ff9a4a') : '#38d6ff'}
            strokeOpacity={done ? 0.95 : 0.18}
            strokeDasharray={done ? '0' : '3 3'}
            strokeWidth={done ? 1.4 : 0.8}
            initial={isNew ? { pathLength: 0, opacity: 0.2 } : false}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 1.6 }}
          />
        )
      })}
      {built > 0 && <circle cx="100" cy="78" r="5" fill="#38d6ff" opacity="0.9" />}
    </svg>
  )
}

