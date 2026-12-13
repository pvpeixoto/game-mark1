/**
 * Full-screen mission briefing: each part of the mission (situation, problem,
 * concept, worked examples, tech doc, checks) gets its own readable section.
 */
import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useEffect, useState } from 'react'
import { CHAPTERS } from '../data/chapters'
import type { Mission } from '../data/types'
import { audio } from '../engine/audio'
import { CHARACTERS } from '../data/characters'
import { Md } from './Md'
import { RunnableCode } from './RunnableCode'

export type BriefSection = 'situacao' | 'problema' | 'conceito' | 'exemplos' | 'doc' | 'testes'

const SECTIONS: { id: BriefSection; label: string; hint: string }[] = [
  { id: 'situacao', label: 'Situação', hint: 'o que está acontecendo' },
  { id: 'problema', label: 'O problema', hint: 'o que o programa deve fazer' },
  { id: 'conceito', label: 'Conceito Python', hint: 'a ferramenta nova' },
  { id: 'exemplos', label: 'Exemplos', hint: 'rode e veja o resultado' },
  { id: 'doc', label: 'Doc técnica', hint: 'dados do componente' },
  { id: 'testes', label: 'Verificações', hint: 'como o sistema confere' },
]

export function Briefing({ mission, initial = 'situacao', onClose, onSandbox }: { mission: Mission; initial?: BriefSection; onClose: () => void; onSandbox: (code: string) => void }) {
  const [sec, setSec] = useState<BriefSection>(initial)
  const idx = SECTIONS.findIndex((s) => s.id === sec)
  const chapter = CHAPTERS.find((c) => c.id === mission.chapter)!
  const go = useCallback((d: number) => {
    audio.play('click')
    setSec((cur) => {
      const i = SECTIONS.findIndex((s) => s.id === cur) + d
      return SECTIONS[Math.max(0, Math.min(SECTIONS.length - 1, i))].id
    })
  }, [])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t?.tagName === 'TEXTAREA' || t?.tagName === 'INPUT') return
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [go, onClose])

  const lastLine = [...mission.before].reverse().find((l) => l.who !== 'narrator' && l.who !== 'system')

  return (
    <motion.div className="fixed inset-0 z-40 flex flex-col bg-[#050607]/[0.97] backdrop-blur" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="forge-glow" />
      {/* header */}
      <div className="relative flex items-start gap-6 border-b border-white/5 px-10 pt-7 pb-5">
        <div className="flex-1">
          <div className="text-[12px] tracking-[0.35em] text-steel-400">
            <span className="text-forge">{chapter.code} · {chapter.title.toUpperCase()}</span> · <span className="text-holo">{mission.codename}</span> · BRIEFING DA MISSÃO
          </div>
          <h1 className="mt-1 font-display text-5xl font-bold text-white">{mission.title}</h1>
          <div className="mt-3 max-w-4xl border-l-4 border-forge bg-forge/[0.07] px-4 py-2.5 text-[16px] leading-relaxed text-ember">
            <span className="font-display font-bold tracking-[0.2em] text-forge text-[12px] mr-2">OBJETIVO</span>
            {mission.objective}
          </div>
        </div>
        <button className="btn btn-primary mt-2 px-6 py-2.5 text-[13px]" onClick={onClose}>
          ir para o editor ▸
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1">
        {/* nav */}
        <nav className="w-[270px] shrink-0 border-r border-white/5 px-5 py-6 space-y-1.5">
          {SECTIONS.map((s, i) => (
            <button
              key={s.id}
              onClick={() => setSec(s.id)}
              className={`flex w-full items-center gap-3 px-3 py-3 text-left border-l-2 transition-colors ${sec === s.id ? 'border-forge bg-forge/10' : 'border-transparent hover:bg-white/[0.03]'}`}
            >
              <span className={`font-display text-2xl font-bold ${sec === s.id ? 'text-forge' : 'text-steel-600'}`}>{String(i + 1).padStart(2, '0')}</span>
              <span>
                <span className={`block font-display text-[17px] font-bold tracking-wide ${sec === s.id ? 'text-white' : 'text-steel-300'}`}>{s.label}</span>
                <span className="block text-[11px] text-steel-400">{s.hint}</span>
              </span>
            </button>
          ))}
          <div className="pt-4 text-[11px] leading-relaxed text-steel-600">← → navegam entre as seções · Esc volta ao editor. O briefing pode ser reaberto a qualquer momento pelo painel esquerdo.</div>
        </nav>

        {/* content */}
        <div className="min-h-0 flex-1 overflow-auto">
          <AnimatePresence mode="wait">
            <motion.div key={sec} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="mx-auto max-w-[920px] px-10 py-8 text-[16px] leading-[1.75] text-steel-300 [&_.md_pre]:text-[14px] [&_.md_pre]:leading-6 [&_.md_pre]:px-4 [&_.md_pre]:py-3">
              <h2 className="mb-5 font-display text-3xl font-bold text-white">
                <span className="text-forge mr-3">{String(idx + 1).padStart(2, '0')}</span>
                {SECTIONS[idx].label}
              </h2>

              {sec === 'situacao' && (
                <>
                  <Md text={mission.context} />
                  {lastLine && (
                    <div className="mt-6 border border-white/10 bg-white/[0.02] px-5 py-4">
                      <div className="text-[12px] font-bold tracking-[0.25em]" style={{ color: CHARACTERS[lastLine.who].color }}>
                        {CHARACTERS[lastLine.who].name}
                      </div>
                      <div className="mt-1 italic text-steel-100">“{lastLine.text}”</div>
                    </div>
                  )}
                </>
              )}

              {sec === 'problema' && (
                <>
                  <Md text={mission.problem} />
                  <div className="mt-6 border border-holo/25 bg-holo/[0.04] px-5 py-4 text-[15px]">
                    <div className="mb-1 font-display text-[13px] font-bold tracking-[0.25em] text-holo">COMO TRABALHAR</div>
                    <ol className="list-decimal pl-5 space-y-1">
                      <li>Escreva o código no editor.</li>
                      <li>
                        <b className="text-white">▶ EXECUTAR</b> roda uma vez com os valores do painel {mission.defaultPreset ? 'SENSOR FEED' : mission.defaultInputs ? 'STDIN' : 'de entrada'}: use para experimentar.
                      </li>
                      <li>
                        <b className="text-white">⚡ TESTAR SISTEMA</b> roda seu código em {mission.tests.length} cenário(s) diferentes e valida o comportamento.
                      </li>
                    </ol>
                  </div>
                </>
              )}

              {sec === 'conceito' && (
                <>
                  <div className="font-display text-2xl font-bold text-ember mb-3">{mission.concept.title}</div>
                  <Md text={mission.concept.body} />
                  {mission.concept.fromC && (
                    <div className="mt-6 border-l-4 border-holo bg-holo/[0.05] px-5 py-4">
                      <div className="mb-1 font-display text-[13px] font-bold tracking-[0.25em] text-holo">VINDO DE C</div>
                      <Md text={mission.concept.fromC} />
                    </div>
                  )}
                  <button className="btn btn-holo mt-6" onClick={() => setSec('exemplos')}>
                    ver exemplos executáveis ▸
                  </button>
                </>
              )}

              {sec === 'exemplos' && (
                <div className="space-y-8">
                  <p className="text-steel-400 text-[15px]">Cada exemplo roda no mesmo Python da estação. Execute, leia a saída e tente prever o resultado antes de clicar.</p>
                  {[{ title: 'Exemplo base', code: mission.concept.example, explain: 'O conceito em poucas linhas.', inputs: mission.concept.exampleInputs }, ...mission.examples].map((ex, i) => (
                    <div key={i}>
                      <div className="mb-2 flex items-baseline gap-3">
                        <span className="font-display text-xl font-bold text-forge">{String.fromCharCode(65 + i)}</span>
                        <span className="font-display text-xl font-bold text-white">{ex.title}</span>
                      </div>
                      <RunnableCode code={ex.code} inputs={ex.inputs} onSandbox={onSandbox} />
                      <Md text={ex.explain} className="mt-2 text-[15px] text-steel-300" />
                    </div>
                  ))}
                </div>
              )}

              {sec === 'doc' && <Md text={mission.techDoc} />}

              {sec === 'testes' && (
                <>
                  <p>
                    Ao apertar <b className="text-white">⚡ TESTAR SISTEMA</b>, o seu programa roda do zero em cada cenário abaixo. O sistema confere o <b className="text-white">comportamento</b> (o que foi impresso, as variáveis e os valores devolvidos), nunca o texto do código: qualquer solução correta é aceita.
                  </p>
                  <div className="mt-5 border border-white/10">
                    {mission.tests.map((t, i) => (
                      <div key={i} className="flex gap-4 border-b border-white/5 px-4 py-2.5 text-[15px] last:border-0">
                        <span className="font-display font-bold text-forge">#{i + 1}</span>
                        <span className="text-steel-100">{t.label}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}

              <div className="mt-10 flex justify-between border-t border-white/5 pt-5">
                <button className="btn" disabled={idx === 0} onClick={() => go(-1)}>
                  ◂ {SECTIONS[idx - 1]?.label ?? 'anterior'}
                </button>
                {idx < SECTIONS.length - 1 ? (
                  <button className="btn btn-holo" onClick={() => go(1)}>
                    {SECTIONS[idx + 1].label} ▸
                  </button>
                ) : (
                  <button className="btn btn-primary" onClick={onClose}>
                    ir para o editor ▸
                  </button>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  )
}
