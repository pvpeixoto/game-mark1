// Raiz do app: escolhe entre a introdução e o jogo (carregado sob demanda).
import { lazy, Suspense, useEffect } from 'react'
import { audio } from './engine/audio'
import { store, useGame } from './state/store'
import { Intro } from './ui/Intro'
import { AchievementToasts } from './ui/AchievementsPanel'

// Monaco is large: load the HUD (and the editor with it) as a separate chunk.
const Game = lazy(() => import('./ui/Game').then((m) => ({ default: m.Game })))

export default function App() {
  const introSeen = useGame((s) => s.introSeen)

  // Returning players: audio needs one gesture before ambience can start.
  useEffect(() => {
    if (!introSeen) return
    const start = () => {
      audio.unlock()
      audio.startAmbient()
    }
    window.addEventListener('pointerdown', start, { once: true })
    window.addEventListener('keydown', start, { once: true })
    return () => {
      window.removeEventListener('pointerdown', start)
      window.removeEventListener('keydown', start)
    }
  }, [introSeen])

  return (
    <div className="scanlines vignette h-full">
      {introSeen ? (
        <Suspense fallback={<div className="fixed inset-0 flex items-center justify-center text-steel-400 text-xs tracking-[0.3em]">INICIALIZANDO ESTAÇÃO<span className="blink">_</span></div>}>
          <Game />
        </Suspense>
      ) : (
        <Intro onDone={() => store.update((s) => ({ ...s, introSeen: true }))} />
      )}
      <AchievementToasts />
    </div>
  )
}
