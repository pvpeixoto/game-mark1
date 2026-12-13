// Ponto de entrada: monta o React na página.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { ACHIEVEMENTS } from './data/achievements'
import { setAchievementEvaluator, store } from './state/store'
import { audio } from './engine/audio'

setAchievementEvaluator((s) => ACHIEVEMENTS.filter((a) => a.test(s)).map((a) => a.id))
audio.setMuted(store.get().muted)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
