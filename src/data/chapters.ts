// Os 8 capítulos, a ordem das missões e as cenas de abertura e encerramento.
import type { Chapter, Mission } from './types'
import { chapter1Missions } from './missions/ch1'
import { chapter2Missions } from './missions/ch2'
import { chapter3Missions } from './missions/ch3'
import { chapter4Missions } from './missions/ch4'

/**
 * All chapters of the campaign. Chapters 3–8 are declared (and shown on the map)
 * but have no missions yet: adding one means writing a missions/chN.ts file,
 * listing its ids here and flipping `available`.
 */
export const CHAPTERS: Chapter[] = [
  {
    id: 1,
    code: 'CH.01',
    title: 'Awakening',
    subtitle: 'Despertar na caverna',
    topics: ['variáveis', 'tipos', 'print', 'input', 'conversão', 'aritmética'],
    theme: 'forge',
    missions: chapter1Missions.map((m) => m.id),
    available: true,
    intro: [],
    outro: [
      { who: 'narrator', text: 'CAPÍTULO 1 CONCLUÍDO · AWAKENING' },
      { who: 'yinsen', text: 'Três dias atrás você mal conseguia ficar de pé. Agora a máquina obedece você.' },
      { who: 'stark', text: 'Ela obedece o Python. Eu só sei pedir direito.' },
    ],
    pos: { x: 11, y: 70 },
  },
  {
    id: 2,
    code: 'CH.02',
    title: 'The Arc Reactor',
    subtitle: 'O coração de paládio',
    topics: ['comparações', 'booleanos', 'if/elif/else', 'and/or/not'],
    theme: 'forge',
    missions: chapter2Missions.map((m) => m.id),
    available: true,
    intro: [
      { who: 'narrator', text: 'CAPÍTULO 2 · THE ARC REACTOR' },
      { who: 'narrator', text: 'Dia 4. Sob uma lâmpada pendurada e as brasas da forja, Stark derrete o paládio de seis mísseis.' },
      { who: 'stark', text: 'Se eu acertar, três gigajoules por segundo. Se eu errar… Yinsen, dê dois passos para trás.' },
      { who: 'yinsen', text: 'Dois passos resolvem?' },
      { who: 'stark', text: 'Não. Mas fazem você se sentir melhor.' },
    ],
    outro: [
      { who: 'narrator', text: 'CAPÍTULO 2 CONCLUÍDO · THE ARC REACTOR' },
      { who: 'system', text: 'NOVOS DIAGRAMAS DESBLOQUEADOS › MARK I · ESTRUTURA EXTERNA' },
      { who: 'narrator', text: 'Os desenhos do Jericho ficam sobre a mesa, virados do avesso. Neles, um homem de ferro.' },
    ],
    pos: { x: 24, y: 42 },
  },
  {
    id: 3,
    code: 'CH.03',
    title: 'Engineering the Armor',
    subtitle: 'Placas, rebites e repetição',
    topics: ['for / while', 'range', 'listas', 'tuplas', 'dicionários', 'strings'],
    theme: 'forge',
    missions: chapter3Missions.map((m) => m.id),
    available: true,
    intro: [
      { who: 'narrator', text: 'CAPÍTULO 3 · ENGINEERING THE ARMOR' },
      { who: 'narrator', text: 'Dia 9. Os desenhos do Jericho viraram outra coisa: placas, juntas, rebites. Uma armadura.' },
      { who: 'stark', text: 'Centenas de peças parecidas, Yinsen. Ninguém escreve centenas de linhas iguais. A gente escreve um laço.' },
      { who: 'yinsen', text: 'E se os guardas perguntarem o que é?' },
      { who: 'stark', text: 'É um míssil. Um míssil muito… com formato de gente.' },
    ],
    outro: [
      { who: 'narrator', text: 'CAPÍTULO 3 CONCLUÍDO · ENGINEERING THE ARMOR' },
      { who: 'yinsen', text: 'Placas, pesos, horários dos guardas. Isso já parece um plano.' },
      { who: 'stark', text: 'É um plano. Agora cada sistema precisa conversar com os outros sem virar uma bagunça.' },
    ],
    pos: { x: 38, y: 66 },
  },
  {
    id: 4,
    code: 'CH.04',
    title: 'System Integration',
    subtitle: 'Cada sistema, uma função',
    topics: ['funções', 'escopo', 'módulos', 'exceções'],
    theme: 'forge',
    missions: chapter4Missions.map((m) => m.id),
    available: true,
    intro: [
      { who: 'narrator', text: 'CAPÍTULO 4 · SYSTEM INTEGRATION' },
      { who: 'narrator', text: 'Dia 14. A armadura existe em pedaços. Cada pedaço tem seu código, e o código já não cabe numa cabeça só.' },
      { who: 'stark', text: 'Hora de empacotar. Cada sistema vira uma função: entra um valor, sai uma resposta.' },
      { who: 'yinsen', text: 'Como órgãos. Cada um com o seu trabalho.' },
      { who: 'stark', text: 'Exato. E quando um falha, o corpo não pode cair junto.' },
    ],
    outro: [
      { who: 'narrator', text: 'CAPÍTULO 4 CONCLUÍDO · SYSTEM INTEGRATION' },
      { who: 'raza', text: '(pelo alto-falante) Amanhã eu venho ver o meu míssil, Stark.' },
      { who: 'stark', text: 'Ele vai ver. Só não do jeito que espera.' },
      { who: 'system', text: 'PRÓXIMO SETOR › MARK I ONLINE · a armadura vira um objeto (sinal ainda não forjado)' },
    ],
    pos: { x: 51, y: 34 },
  },
  {
    id: 5,
    code: 'CH.05',
    title: 'MARK I ONLINE',
    subtitle: 'A armadura como objeto',
    topics: ['classes', 'ArcReactor', 'Armor', 'Sensor', 'DiagnosticSystem'],
    theme: 'forge',
    missions: [],
    available: false,
    intro: [],
    outro: [],
    pos: { x: 63, y: 62 },
  },
  {
    id: 6,
    code: 'CH.06',
    title: 'Escape Protocol',
    subtitle: 'A fuga',
    topics: ['fuga interativa', 'tudo junto, em tempo real'],
    theme: 'forge',
    missions: [],
    available: false,
    intro: [],
    outro: [],
    pos: { x: 74, y: 30 },
  },
  {
    id: 7,
    code: 'CH.07',
    title: 'Stark Industries',
    subtitle: 'De volta à oficina · hologramas',
    topics: ['arquivos', 'JSON', 'APIs', 'async', 'algoritmos', 'testes'],
    theme: 'hologram',
    missions: [],
    available: false,
    intro: [],
    outro: [],
    pos: { x: 82, y: 60 },
  },
  {
    id: 8,
    code: 'CH.08',
    title: 'Project J.A.R.V.I.S.',
    subtitle: 'Uma mente para a armadura',
    topics: ['IA', 'LLMs', 'agentes'],
    theme: 'hologram',
    missions: [],
    available: false,
    intro: [],
    outro: [],
    pos: { x: 89, y: 24 },
  },
]

export const MISSIONS: Mission[] = [...chapter1Missions, ...chapter2Missions, ...chapter3Missions, ...chapter4Missions]
export const MISSION_BY_ID: Record<string, Mission> = Object.fromEntries(MISSIONS.map((m) => [m.id, m]))

export function chapterOf(missionId: string): Chapter {
  const m = MISSION_BY_ID[missionId]
  return CHAPTERS.find((c) => c.id === m.chapter)!
}

/** The mission after this one across the campaign, if any is playable. */
export function nextMission(missionId: string): Mission | null {
  const i = MISSIONS.findIndex((m) => m.id === missionId)
  return MISSIONS[i + 1] ?? null
}
