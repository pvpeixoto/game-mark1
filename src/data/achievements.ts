// Conquistas e a condição que libera cada uma.
import type { GameState } from '../state/store'
import { CHAPTERS, MISSIONS } from './chapters'

export interface Achievement {
  id: string
  title: string
  description: string
  glyph: string
  test: (s: GameState) => boolean
}

const done = (s: GameState, id: string) => !!s.missions[id]?.completed
const chapterDone = (s: GameState, n: number) => CHAPTERS.find((c) => c.id === n)!.missions.every((id) => done(s, id))

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_run', title: 'Primeira Faísca', description: 'Executou código Python na estação pela primeira vez.', glyph: '⚡', test: (s) => s.stats.runs >= 1 },
  { id: 'first_mission', title: 'Inventário Aberto', description: 'Concluiu a primeira missão.', glyph: '▣', test: (s) => done(s, 'c1m1') },
  { id: 'clean_shot', title: 'Na Primeira', description: 'Passou em todos os testes de uma missão na primeira tentativa.', glyph: '◎', test: (s) => Object.values(s.missions).some((m) => m.completed && m.attempts === 1) },
  { id: 'no_manual', title: 'Sem Manual', description: 'Concluiu 3 missões sem pedir nenhuma dica.', glyph: '✦', test: (s) => Object.values(s.missions).filter((m) => m.completed && m.hintsUsed === 0).length >= 3 },
  { id: 'traceback', title: 'Traceback Decifrado', description: 'Encontrou uma exceção Python durante os testes e mesmo assim concluiu a missão.', glyph: '⌁', test: (s) => Object.values(s.missions).some((m) => m.completed && m.hadError) },
  { id: 'contained', title: 'Loop Contido', description: 'Um programa seu não terminou e o supervisor reiniciou o runtime.', glyph: '∞', test: (s) => s.stats.timeouts >= 1 },
  { id: 'chapter1', title: 'Awakening', description: 'Concluiu o Capítulo 1.', glyph: 'I', test: (s) => chapterDone(s, 1) },
  { id: 'chapter2', title: 'Coração de Paládio', description: 'Concluiu o Capítulo 2: o reator arc está estável.', glyph: '◉', test: (s) => chapterDone(s, 2) },
  { id: 'chapter3', title: 'Ferreiro de Aço', description: 'Concluiu o Capítulo 3: a armadura tem forma.', glyph: '▦', test: (s) => chapterDone(s, 3) },
  { id: 'chapter4', title: 'Sistemas Integrados', description: 'Concluiu o Capítulo 4: cada sistema é uma função confiável.', glyph: 'ƒ', test: (s) => chapterDone(s, 4) },
  { id: 'scholar', title: 'Engenheiro Curioso', description: 'Consultou 5 entradas diferentes da biblioteca Python.', glyph: '¶', test: (s) => s.stats.docsOpened.length >= 5 },
  { id: 'sandbox', title: 'Laboratório Livre', description: 'Rodou um experimento no modo sandbox.', glyph: '⌬', test: (s) => s.stats.sandboxRuns >= 1 },
  { id: 'another_way', title: 'Outro Caminho', description: 'Revisitou uma missão concluída e passou nos testes de novo.', glyph: '↺', test: (s) => s.stats.replaysPassed >= 1 },
  {
    id: 'stark_precision',
    title: 'Precisão Stark',
    description: 'Todas as missões disponíveis concluídas na primeira tentativa.',
    glyph: '★',
    test: (s) => MISSIONS.every((m) => s.missions[m.id]?.completed && s.missions[m.id]?.attempts === 1),
  },
]
