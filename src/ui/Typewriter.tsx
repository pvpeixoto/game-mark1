// Efeito de texto digitado.
import { useEffect, useRef, useState } from 'react'
import { audio } from '../engine/audio'

/** Types text out character by character. `skip` reveals everything at once. */
export function Typewriter({ text, speed = 24, skip = false, sound = false, onDone }: { text: string; speed?: number; skip?: boolean; sound?: boolean; onDone?: () => void }) {
  const [n, setN] = useState(0)
  const done = useRef(false)
  const cb = useRef(onDone)
  useEffect(() => {
    cb.current = onDone
  })

  useEffect(() => {
    if (skip) return
    if (n >= text.length) return
    const ch = text[n]
    const delay = /[.,!?…:]/.test(ch) ? speed * 5 : speed
    const t = window.setTimeout(() => {
      setN((v) => v + 1)
      if (sound && ch !== ' ') audio.play('key')
    }, delay)
    return () => clearTimeout(t)
  }, [n, text, speed, skip, sound])

  const shown = skip ? text.length : n
  useEffect(() => {
    if (shown >= text.length && !done.current) {
      done.current = true
      cb.current?.()
    }
  }, [shown, text.length])

  return (
    <span>
      {text.slice(0, shown)}
      {shown < text.length && <span className="blink opacity-70">▌</span>}
    </span>
  )
}
