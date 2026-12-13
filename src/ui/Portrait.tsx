// Retratos dos personagens desenhados em SVG.
import type { CharacterId } from '../data/types'
import { CHARACTERS } from '../data/characters'

/** Stylised portrait: a hex frame with a silhouette and the character's glyph. */
export function Portrait({ who, size = 84 }: { who: CharacterId; size?: number }) {
  const c = CHARACTERS[who]
  const isSystem = who === 'system'
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="shrink-0">
      <defs>
        <radialGradient id={`pg-${who}`} cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor={c.color} stopOpacity="0.35" />
          <stop offset="100%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`pc-${who}`}>
          <polygon points="50,3 93,27 93,73 50,97 7,73 7,27" />
        </clipPath>
      </defs>
      <polygon points="50,3 93,27 93,73 50,97 7,73 7,27" fill="#07090b" stroke={c.color} strokeOpacity="0.7" strokeWidth="2" />
      <g clipPath={`url(#pc-${who})`}>
        <rect width="100" height="100" fill={`url(#pg-${who})`} />
        {isSystem ? (
          <g stroke={c.color} fill="none" strokeWidth="2.5" opacity="0.9">
            <circle cx="50" cy="50" r="22" />
            <circle cx="50" cy="50" r="10" fill={c.color} fillOpacity="0.3" />
            {Array.from({ length: 8 }, (_, i) => {
              const a = (i * Math.PI) / 4
              return <line key={i} x1={50 + Math.cos(a) * 14} y1={50 + Math.sin(a) * 14} x2={50 + Math.cos(a) * 21} y2={50 + Math.sin(a) * 21} />
            })}
          </g>
        ) : (
          <g fill="#000" stroke={c.color} strokeOpacity="0.45" strokeWidth="1.2">
            <ellipse cx="50" cy="42" rx="15" ry="18" />
            <path d="M18 100 C 20 72, 34 64, 50 64 C 66 64, 80 72, 82 100 Z" />
            {who === 'stark' && <circle cx="50" cy="84" r="5" fill="#38d6ff" stroke="none" opacity="0.9" />}
            {who === 'raza' && <path d="M33 34 Q50 16 67 34 L67 40 Q50 30 33 40 Z" fill={c.color} fillOpacity="0.35" />}
          </g>
        )}
      </g>
      <text x="50" y="94" textAnchor="middle" fontSize="9" fill={c.color} fontFamily="Rajdhani" fontWeight="700" letterSpacing="2">
        {c.glyph}
      </text>
    </svg>
  )
}
