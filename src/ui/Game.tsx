/**
 * Main HUD: briefing (left), Monaco (centre), live system visualisation (right),
 * terminal (bottom). Owns run/test flow and the narrative transitions.
 */
import { AnimatePresence } from 'framer-motion'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CHAPTERS, MISSION_BY_ID, MISSIONS, chapterOf, nextMission } from '../data/chapters'
import { DOCS } from '../data/docs'
import type { DialogueLine, Mission } from '../data/types'
import { audio } from '../engine/audio'
import { diagnose, timeoutDiagnosis } from '../engine/errors'
import { DEFAULT_TIMEOUT_MS, pyRuntime } from '../engine/pyRuntime'
import { runMissionTests, type TestOutcome } from '../engine/testRunner'
import type { PyValue, RunResult, RuntimeStatus } from '../engine/types'
import { mastery, store, useGame, xpFor, type GameState, HISTORY_LIMIT } from '../state/store'
import { AchievementsPanel } from './AchievementsPanel'
import { HistoryPanel } from './HistoryPanel'
import { Briefing, type BriefSection } from './Briefing'
import { ChapterMap } from './ChapterMap'
import { CodeEditor, type EditorHandle } from './CodeEditor'
import { DialogueOverlay } from './DialogueOverlay'
import { DocsLibrary } from './DocsLibrary'
import { LeftPanel, type TestStatus } from './LeftPanel'
import { MissionComplete, type CompletionReport } from './MissionComplete'
import { Terminal, type TermData, type TermEntry } from './Terminal'
import { TopBar } from './TopBar'
import { ArmorSchematic } from './viz/ArmorSchematic'
import { ARMOR_PARTS } from '../data/armor'
import { MissionViz, type VizPhase } from './viz/MissionViz'

let entryId = 1
const E = (e: TermData): TermEntry => ({ ...e, id: entryId++ })

const FAIL_LINES = [
  'Respire. A máquina só fez o que você mandou. Leia o que ela respondeu.',
  'Quase. Olhe o caso que falhou: os números dizem onde está o erro.',
  'Eu costuro pessoas, Stark. Você costura lógica. Um ponto de cada vez.',
  'Os guardas não sabem ler Python. Temos tempo para mais uma tentativa.',
  'Teste o caso que falhou na cabeça, linha por linha.',
]

const splitStdin = (s: string) => {
  const lines = s.split('\n')
  while (lines.length && lines[lines.length - 1] === '') lines.pop()
  return lines
}

interface Scene {
  lines: DialogueLine[]
  then?: () => void
}

export function Game() {
  const missionId = useGame((s) => s.currentMission)
  const mission = MISSION_BY_ID[missionId]
  const chapter = chapterOf(missionId)
  const record = useGame((s) => s.missions[missionId])
  const completedCount = useGame((s) => MISSIONS.filter((m) => s.missions[m.id]?.completed).length)
  const replay = !!record?.completed

  const [mode, setMode] = useState<'mission' | 'sandbox'>('mission')
  const [code, setCode] = useState(() => store.get().drafts[missionId] ?? mission.starterCode)
  const [sandboxCode, setSandboxCode] = useState(() => store.get().sandboxCode)
  const [stdin, setStdin] = useState((mission.defaultInputs ?? []).join('\n'))
  const [sandboxStdin, setSandboxStdin] = useState(() => store.get().sandboxStdin)
  const [preset, setPreset] = useState<Record<string, string>>({})
  const [entries, setEntries] = useState<TermEntry[]>([])
  const [status, setStatus] = useState<RuntimeStatus>(pyRuntime.getStatus())
  const [busy, setBusy] = useState(false)
  const [phase, setPhase] = useState<VizPhase>('idle')
  const [viz, setViz] = useState<{ run: RunResult | null; preset: Record<string, PyValue> | null; inputs: string[] | null }>({ run: null, preset: null, inputs: null })
  const [sandboxRun, setSandboxRun] = useState<RunResult | null>(null)
  const [outcomes, setOutcomes] = useState<TestOutcome[]>([])
  const [testStatus, setTestStatus] = useState<TestStatus[]>([])
  const [fails, setFails] = useState(0)
  const [shake, setShake] = useState(false)
  const [replayHints, setReplayHints] = useState(0)
  const [scene, setScene] = useState<Scene | null>(null)
  const [overlay, setOverlay] = useState<null | { kind: 'map' } | { kind: 'docs'; id?: string } | { kind: 'ach' } | { kind: 'brief'; section?: BriefSection } | { kind: 'history' }>(null)
  const [report, setReport] = useState<CompletionReport | null>(null)
  const [newPart, setNewPart] = useState<number | undefined>(undefined)
  const editorRef = useRef<EditorHandle | null>(null)

  const push = useCallback((...es: TermData[]) => setEntries((cur) => [...cur.slice(-400), ...es.map(E)]), [])

  /* ---------- runtime status ---------- */
  useEffect(
    () =>
      pyRuntime.subscribe((s, info) => {
        setStatus(s)
        if (s === 'restarting') push({ kind: 'warn', text: `[supervisor] runtime Python reiniciado (${info === 'timeout' ? 'timeout' : 'manual'}).` })
        if (s === 'error') push({ kind: 'fail', text: `[supervisor] falha ao carregar o Python: ${info}` })
      }),
    [push],
  )
  const announced = useRef(false)
  useEffect(() => {
    if (announced.current) return
    announced.current = true
    void pyRuntime.ensure().then(() => push({ kind: 'sys', text: `Python ${pyRuntime.version} (Pyodide · WebAssembly) pronto em ${pyRuntime.bootMs} ms. Ctrl+Enter executa · Ctrl+Shift+Enter testa.` }))
  }, [push])

  /* ---------- mission switching ---------- */
  const resetForMission = useCallback(
    (m: Mission) => {
      setCode(store.get().drafts[m.id] ?? m.starterCode)
      setStdin((m.defaultInputs ?? []).join('\n'))
      setPreset(Object.fromEntries(Object.entries(m.defaultPreset ?? {}).map(([k, v]) => [k, String(v === true ? 'True' : v === false ? 'False' : v)])))
      setOutcomes([])
      setTestStatus(m.tests.map(() => 'pending'))
      setViz({ run: null, preset: m.defaultPreset ?? null, inputs: m.defaultInputs ?? null })
      setPhase('idle')
      setReplayHints(0)
      editorRef.current?.markErrorLine(null)
      push({ kind: 'sys', text: `── ${m.codename} · ${m.title.toUpperCase()} ──` })
    },
    [push],
  )

  const loadedFor = useRef<string | null>(null)
  useEffect(() => {
    if (loadedFor.current === missionId) return
    loadedFor.current = missionId
    resetForMission(mission)
    const key = `${missionId}:before`
    if (!store.get().seenScenes[key]) {
      setScene({
        lines: mission.before,
        then: () => {
          store.update((s) => ({ ...s, seenScenes: { ...s.seenScenes, [key]: true } }))
          setOverlay({ kind: 'brief' })
        },
      })
    } else if (!store.get().missions[missionId]?.completed && !store.get().missions[missionId]?.attempts) setOverlay({ kind: 'brief' })
  }, [missionId, mission, resetForMission])

  // Autosave drafts.
  useEffect(() => {
    const t = window.setTimeout(() => {
      store.update((s) => (s.drafts[missionId] === code ? s : { ...s, drafts: { ...s.drafts, [missionId]: code } }))
    }, 600)
    return () => clearTimeout(t)
  }, [code, missionId])
  useEffect(() => {
    const t = window.setTimeout(() => store.update((s) => ({ ...s, sandboxCode, sandboxStdin })), 600)
    return () => clearTimeout(t)
  }, [sandboxCode, sandboxStdin])

  const goToMission = useCallback((id: string) => {
    setOverlay(null)
    setMode('mission')
    store.update((s) => ({ ...s, currentMission: id }))
  }, [])

  /* ---------- helpers ---------- */
  const parsedPreset = useMemo((): Record<string, PyValue> | undefined => {
    if (!mission.defaultPreset) return undefined
    const out: Record<string, PyValue> = {}
    for (const [k, def] of Object.entries(mission.defaultPreset)) {
      const raw = (preset[k] ?? '').trim()
      if (typeof def === 'boolean') out[k] = raw === 'True'
      else {
        const n = Number(raw)
        out[k] = raw !== '' && Number.isFinite(n) ? n : def
      }
    }
    return out
  }, [preset, mission])

  const failFx = useCallback(() => {
    audio.play('fail')
    audio.play('glitch')
    setShake(true)
    window.setTimeout(() => setShake(false), 460)
  }, [])

  const reportRun = useCallback(
    (r: RunResult) => {
      if (r.stdout) push({ kind: 'out', text: r.stdout.replace(/\n$/, '') })
      if (r.timedOut) {
        push({ kind: 'fail', text: `⏱ TIMEOUT: o programa passou de ${DEFAULT_TIMEOUT_MS / 1000}s e foi terminado.` }, { kind: 'diag', diag: timeoutDiagnosis(DEFAULT_TIMEOUT_MS) })
        store.update((s) => ({ ...s, stats: { ...s.stats, timeouts: s.stats.timeouts + 1 } }))
        return
      }
      if (r.error) {
        push({ kind: 'err', text: r.error.traceback.replace(/\n$/, '') }, { kind: 'diag', diag: diagnose(r.error) })
        editorRef.current?.markErrorLine(r.error.line, `${r.error.type}: ${r.error.message}`)
        store.update((s) => ({ ...s, stats: { ...s.stats, errors: s.stats.errors + 1 } }))
        return
      }
      editorRef.current?.markErrorLine(null)
      push({ kind: 'sys', text: `[processo encerrado · código 0 · ${r.durationMs} ms]` })
      if (r.unusedInputs > 0) push({ kind: 'warn', text: `aviso: ${r.unusedInputs} linha(s) do STDIN não foram lidas pelo programa.` })
    },
    [push],
  )

  /* ---------- EXECUTAR ---------- */
  const run = useCallback(async () => {
    if (busy) return
    audio.unlock()
    audio.play('click')
    setBusy(true)
    if (mode === 'sandbox') {
      push({ kind: 'cmd', text: '$ python3 sandbox.py' })
      const r = await pyRuntime.run({ code: sandboxCode, inputs: splitStdin(sandboxStdin) })
      reportRun(r)
      setSandboxRun(r)
      store.update((s) => ({ ...s, stats: { ...s.stats, runs: s.stats.runs + 1, sandboxRuns: s.stats.sandboxRuns + 1 } }))
      if (!r.ok) failFx()
      setBusy(false)
      return
    }
    setPhase('running')
    const inputs = splitStdin(stdin)
    const feed = parsedPreset
    const args = feed ? ' --sensor ' + Object.entries(feed).map(([k, v]) => `${k}=${v === true ? 'True' : v === false ? 'False' : v}`).join(' ') : ''
    push({ kind: 'cmd', text: `$ python3 ${mission.codename.toLowerCase()}.py${args}` })
    const r = await pyRuntime.run({ code, inputs, preset: feed })
    reportRun(r)
    setViz({ run: r, preset: feed ?? null, inputs })
    setPhase(r.ok ? 'idle' : 'fail')
    if (!r.ok) failFx()
    store.update((s) => ({ ...s, stats: { ...s.stats, runs: s.stats.runs + 1 } }))
    setBusy(false)
  }, [busy, mode, sandboxCode, sandboxStdin, stdin, parsedPreset, code, mission, push, reportRun, failFx])

  /* ---------- TESTAR ---------- */
  const playAfter = useCallback(
    (m: Mission) => {
      const s = store.get()
      const ch = chapterOf(m.id)
      const lines: DialogueLine[] = [...m.after]
      if (ch.missions.every((id) => s.missions[id]?.completed)) lines.push(...ch.outro)
      const next = nextMission(m.id)
      if (next && next.chapter !== m.chapter) lines.push(...CHAPTERS.find((c) => c.id === next.chapter)!.intro)
      const target = next && !s.missions[next.id]?.completed ? next : MISSIONS.find((x) => !s.missions[x.id]?.completed)
      if (target) {
        lines.push(...target.before)
        setScene({
          lines,
          then: () => {
            store.update((st) => ({ ...st, currentMission: target.id, seenScenes: { ...st.seenScenes, [`${target.id}:before`]: true } }))
            setOverlay({ kind: 'brief' })
          },
        })
      } else {
        lines.push({ who: 'system', text: 'FIM DA TRANSMISSÃO DISPONÍVEL › Capítulo 3: Engineering the Armor ainda está sendo forjado.' })
        setScene({ lines, then: () => setOverlay({ kind: 'map' }) })
      }
    },
    [],
  )

  const test = useCallback(async () => {
    if (busy || mode !== 'mission') return
    audio.unlock()
    audio.play('click')
    setBusy(true)
    setPhase('running')
    const wasReplay = !!store.get().missions[mission.id]?.completed
    if (!wasReplay)
      store.update((s) => {
        const r = s.missions[mission.id] ?? { attempts: 0, hintsUsed: 0, completed: false, hadError: false }
        return { ...s, missions: { ...s.missions, [mission.id]: { ...r, attempts: r.attempts + 1 } }, stats: { ...s.stats, testRuns: s.stats.testRuns + 1 } }
      })
    else store.update((s) => ({ ...s, stats: { ...s.stats, testRuns: s.stats.testRuns + 1 } }))

    setOutcomes([])
    setTestStatus(mission.tests.map(() => 'running'))
    push({ kind: 'cmd', text: `$ mark1 verify ${mission.codename} --cases ${mission.tests.length}` })
    const outs = await runMissionTests(mission, code, (o, i) => {
      setTestStatus((cur) => cur.map((s, j) => (j === i ? (o.pass ? 'pass' : 'fail') : s)))
      setOutcomes((cur) => [...cur, o])
      push({ kind: o.pass ? 'ok' : 'fail', text: `${o.pass ? '✓' : '✗'} caso ${i + 1}: ${o.test.label}` })
    })
    setTestStatus((cur) => cur.map((s, i) => (i >= outs.length ? 'pending' : s)))
    const failed = outs.find((o) => !o.pass)
    // Motivo em português, no mesmo tom do terminal (ciclo 5).
    let reason: string | undefined
    let fix: string | undefined
    if (failed) {
      const { timedOut, error } = failed.result
      const diag = timedOut ? timeoutDiagnosis(DEFAULT_TIMEOUT_MS) : error ? diagnose(error) : null
      reason = diag ? diag.title : (failed.message ?? 'comportamento incorreto').split('\n')[0].slice(0, 200)
      fix = diag?.fix
    }
    const entry = { at: Date.now(), passed: outs.filter((o) => o.pass).length, total: mission.tests.length, reason, fix }
    store.update((s) => ({ ...s, history: { ...s.history, [mission.id]: [...(s.history[mission.id] ?? []), entry].slice(-HISTORY_LIMIT) } }))

    if (!failed) {
      const last = outs[outs.length - 1]
      setViz({ run: last.result, preset: last.test.preset ?? null, inputs: last.test.inputs ?? null })
      setPhase('success')
      setFails(0)
      editorRef.current?.markErrorLine(null)
      audio.play('success')
      push({ kind: 'ok', text: `══ ${outs.length}/${mission.tests.length} verificações aprovadas · ${mission.codename} VALIDADO ══` })
      if (wasReplay) {
        store.update((s) => ({ ...s, stats: { ...s.stats, replaysPassed: s.stats.replaysPassed + 1 } }))
        push({ kind: 'voice', who: 'yinsen', text: 'Caminho diferente, mesmo destino. Isso é engenharia.' })
      } else {
        const before = store.get()
        const rec = before.missions[mission.id]!
        const gained = xpFor(mission.xp, rec.attempts, rec.hintsUsed)
        const mBefore = mastery(before)
        let after: GameState = before
        store.update((s) => {
          after = {
            ...s,
            xp: s.xp + gained,
            missions: { ...s.missions, [mission.id]: { ...s.missions[mission.id]!, completed: true, completedAt: Date.now(), xpEarned: gained } },
          }
          return after
        })
        const mAfter = mastery(after)
        setNewPart(MISSIONS.filter((m) => after.missions[m.id]?.completed).length - 1)
        setReport({
          mission,
          attempts: rec.attempts,
          hints: rec.hintsUsed,
          xp: gained,
          xpBefore: before.xp,
          scores: mission.concepts.map((c) => ({ concept: c, before: mBefore.find((x) => x.id === c)!.value, after: mAfter.find((x) => x.id === c)!.value })),
        })
      }
    } else {
      setViz({ run: failed.result, preset: failed.test.preset ?? null, inputs: failed.test.inputs ?? null })
      setPhase('fail')
      setFails((f) => f + 1)
      failFx()
      const lines = [`── falha no caso: ${failed.test.label}`]
      if (failed.test.inputs) lines.push(`   entrada (stdin): ${failed.test.inputs.map((x) => JSON.stringify(x)).join(', ')}`)
      push({ kind: 'fail', text: lines.join('\n') })
      const r = failed.result
      if (r.timedOut) reportRun(r)
      else if (r.error) {
        reportRun(r)
        if (!wasReplay) store.update((s) => ({ ...s, missions: { ...s.missions, [mission.id]: { ...s.missions[mission.id]!, hadError: true } } }))
      } else {
        push({ kind: 'warn', text: failed.message ?? 'comportamento incorreto' })
        if (r.stdout.trim()) push({ kind: 'sys', text: 'saída do seu programa neste caso:' }, { kind: 'out', text: r.stdout.replace(/\n$/, '') })
      }
      const n = store.get().missions[mission.id]?.attempts ?? 1
      push({ kind: 'voice', who: 'yinsen', text: FAIL_LINES[n % FAIL_LINES.length] })
    }
    setBusy(false)
  }, [busy, mode, mission, code, push, failFx, reportRun])

  /* ---------- hints ---------- */
  const hintsShown = replay ? replayHints : (record?.hintsUsed ?? 0)
  const onHint = useCallback(() => {
    audio.play('notify')
    if (replay) return setReplayHints((n) => Math.min(n + 1, mission.hints.length))
    store.update((s) => {
      const r = s.missions[mission.id] ?? { attempts: 0, hintsUsed: 0, completed: false, hadError: false }
      return { ...s, missions: { ...s.missions, [mission.id]: { ...r, hintsUsed: Math.min(r.hintsUsed + 1, mission.hints.length) } } }
    })
  }, [replay, mission])

  /* ---------- global shortcuts ---------- */
  const keys = useRef({ run, test })
  useEffect(() => {
    keys.current = { run, test }
  })
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault()
        if (e.shiftKey) void keys.current.test()
        else void keys.current.run()
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  const openSandbox = useCallback((src?: string) => {
    if (src !== undefined) setSandboxCode(src)
    setOverlay(null)
    setMode('sandbox')
  }, [])

  /* ---------- telemetry ---------- */
  const energy = Math.min(100, 38 + completedCount * (62 / MISSIONS.length))
  const temp = typeof viz.preset?.reactor_temperature === 'number' ? viz.preset.reactor_temperature : 31
  const integrity = Math.max(40, 100 - fails * 12)
  const sandbox = mode === 'sandbox'

  return (
    <div className={`fixed inset-0 flex flex-col ${chapter.theme === 'hologram' ? 'theme-hologram' : ''}`}>
      <div className="forge-glow" />
      <TopBar
        energy={energy}
        temp={temp}
        integrity={integrity}
        mode={mode}
        onMap={() => setOverlay({ kind: 'map' })}
        onDocs={() => setOverlay({ kind: 'docs' })}
        onSandbox={() => (sandbox ? setMode('mission') : openSandbox())}
        onAchievements={() => setOverlay({ kind: 'ach' })}
      />

      <div className={`relative grid min-h-0 flex-1 gap-2 p-2 grid-cols-[minmax(300px,24%)_1fr_minmax(320px,26%)] grid-rows-[1fr_minmax(180px,30%)] ${shake ? 'glitch-shake' : ''}`}>
        {/* LEFT */}
        <div className="row-span-2 min-h-0">
          {sandbox ? (
            <SandboxSide onDoc={(id) => setOverlay({ kind: 'docs', id })} onBack={() => setMode('mission')} />
          ) : (
            <LeftPanel mission={mission} testStatus={testStatus} outcomes={outcomes} hintsShown={hintsShown} onHint={onHint} onBrief={(section) => setOverlay({ kind: 'brief', section })} onHistory={() => setOverlay({ kind: 'history' })} replay={replay} />
          )}
        </div>

        {/* CENTRE */}
        <div className="panel flex min-h-0 flex-col">
          <div className="flex items-center gap-2 border-b border-white/5 px-3 py-1.5">
            <span className="panel-title">{sandbox ? 'sandbox.py' : `${mission.codename.toLowerCase()}.py`}</span>
            <span className="text-[10px] text-steel-600">python 3 · {sandbox ? 'modo livre, sem avaliação' : 'editor'}</span>
            <div className="ml-auto flex gap-1.5">
              {!sandbox && (
                <button
                  className="btn !text-[10px]"
                  onClick={() => {
                    if (code === mission.starterCode || window.confirm('Restaurar o código inicial desta missão? O seu código atual será perdido.')) setCode(mission.starterCode)
                  }}
                >
                  restaurar
                </button>
              )}
              <button className="btn btn-holo" disabled={busy || status === 'loading' || status === 'restarting'} onClick={() => void run()} title="Ctrl/Cmd + Enter">
                ▶ executar
              </button>
              {!sandbox && (
                <button className="btn btn-primary" disabled={busy || status === 'loading' || status === 'restarting'} onClick={() => void test()} title="Ctrl/Cmd + Shift + Enter">
                  ⚡ testar sistema
                </button>
              )}
            </div>
          </div>
          <div className="min-h-0 flex-1">
            {sandbox ? (
              <CodeEditor key="sandbox" value={sandboxCode} onChange={setSandboxCode} onRun={() => void run()} handleRef={editorRef} />
            ) : (
              <CodeEditor key={missionId} value={code} onChange={setCode} onRun={() => void run()} onTest={() => void test()} handleRef={editorRef} />
            )}
          </div>
          <InputStrip
            stdin={sandbox ? sandboxStdin : stdin}
            setStdin={sandbox ? setSandboxStdin : setStdin}
            showStdin={sandbox || !!mission.defaultInputs}
            preset={sandbox ? null : mission.defaultPreset ? preset : null}
            setPreset={setPreset}
          />
        </div>

        {/* RIGHT */}
        <div className="row-span-1 panel holo flex min-h-0 flex-col">
          <div className="flex items-center border-b border-white/5 px-3 py-1.5">
            <span className="panel-title">{sandbox ? 'inspetor de variáveis' : 'sistema em programação'}</span>
            <span className="ml-auto text-[10px] text-holo/70">{sandbox ? 'última execução' : chapter.title.toUpperCase()}</span>
          </div>
          <div className="min-h-0 flex-1">{sandbox ? <VarInspector run={sandboxRun} /> : <MissionViz mission={mission} run={viz.run} preset={viz.preset} inputs={viz.inputs} phase={phase} outcomes={outcomes} />}</div>
          <div className="flex h-[132px] items-center gap-3 border-t border-white/5 px-3 py-2">
            <ArmorSchematic built={completedCount} highlight={newPart} />
            <div className="text-[10px] leading-relaxed">
              <div className="panel-title !text-[10px]">MARK I · esquema</div>
              <div className="text-steel-400">
                {completedCount}/{ARMOR_PARTS.length} subsistemas projetados
              </div>
              <div className="text-forge mt-1">{completedCount < ARMOR_PARTS.length ? `próximo: ${ARMOR_PARTS[completedCount]}` : 'estrutura base completa'}</div>
            </div>
          </div>
        </div>

        {/* TERMINAL */}
        <div className="col-start-2 col-span-2 min-h-0">
          <Terminal
            entries={entries}
            status={status}
            onClear={() => setEntries([])}
            onAbort={() => {
              push({ kind: 'warn', text: '[supervisor] execução abortada pelo engenheiro.' })
              void pyRuntime.restart('manual')
            }}
            onRestart={() => void pyRuntime.restart('manual')}
          />
        </div>
      </div>

      <AnimatePresence>
        {overlay?.kind === 'map' && <ChapterMap key="map" current={missionId} onClose={() => setOverlay(null)} onSelect={goToMission} />}
        {overlay?.kind === 'docs' && <DocsLibrary key="docs" initial={overlay.id} onClose={() => setOverlay(null)} onSandbox={openSandbox} />}
        {overlay?.kind === 'history' && <HistoryPanel key="history" mission={mission} onClose={() => setOverlay(null)} />}
        {overlay?.kind === 'ach' && <AchievementsPanel key="ach" onClose={() => setOverlay(null)} />}
        {overlay?.kind === 'brief' && <Briefing key={`brief-${missionId}`} mission={mission} initial={overlay.section} onClose={() => setOverlay(null)} onSandbox={openSandbox} />}
        {report && (
          <MissionComplete
            key="done"
            report={report}
            onContinue={() => {
              const m = report.mission
              setReport(null)
              playAfter(m)
            }}
          />
        )}
        {scene && (
          <DialogueOverlay
            key={`scene-${scene.lines.length}-${scene.lines[0]?.text}`}
            lines={scene.lines}
            onDone={() => {
              const then = scene.then
              setScene(null)
              then?.()
            }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

/* ---------- small pieces ---------- */

function InputStrip({
  stdin,
  setStdin,
  showStdin,
  preset,
  setPreset,
}: {
  stdin: string
  setStdin: (s: string) => void
  showStdin: boolean
  preset: Record<string, string> | null
  setPreset: (fn: (p: Record<string, string>) => Record<string, string>) => void
}) {
  if (!showStdin && !preset) return null
  return (
    <div className="flex gap-3 border-t border-white/5 px-3 py-2">
      {showStdin && (
        <label className="flex flex-1 flex-col gap-1">
          <span className="panel-title !text-[10px]">stdin · uma entrada por linha (modo executar)</span>
          <textarea value={stdin} onChange={(e) => setStdin(e.target.value)} rows={3} spellCheck={false} className="resize-none border border-white/10 bg-black/50 px-2 py-1 font-mono text-[12px] text-steel-100 outline-none focus:border-holo/50" />
        </label>
      )}
      {preset && (
        <div className="flex flex-1 flex-col gap-1">
          <span className="panel-title !text-[10px]">sensor feed · valores injetados no modo executar</span>
          <div className="flex flex-wrap gap-2">
            {Object.entries(preset).map(([k, v]) =>
              v === 'True' || v === 'False' ? (
                <button key={k} className={`btn !text-[10px] !normal-case !tracking-normal ${v === 'True' ? 'btn-holo' : 'btn-danger'}`} onClick={() => setPreset((p) => ({ ...p, [k]: v === 'True' ? 'False' : 'True' }))}>
                  {k} = {v}
                </button>
              ) : (
                <label key={k} className="flex items-center gap-1 border border-white/10 bg-black/50 px-2 py-0.5 text-[11px]">
                  <span className="text-steel-400">{k} =</span>
                  <input value={v} onChange={(e) => setPreset((p) => ({ ...p, [k]: e.target.value }))} className="w-14 bg-transparent font-mono text-holo outline-none" />
                </label>
              ),
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function VarInspector({ run }: { run: RunResult | null }) {
  if (!run) return <div className="p-4 text-[12px] text-steel-400">Execute o código para ver as variáveis criadas, com tipo e valor.</div>
  const vars = Object.entries(run.vars)
  return (
    <div className="h-full overflow-auto p-3">
      {vars.length === 0 && <div className="text-[12px] text-steel-400">Nenhuma variável global ao final da execução.</div>}
      <table className="w-full text-[12px]">
        <tbody>
          {vars.map(([k, v]) => (
            <tr key={k} className="border-b border-white/5">
              <td className="py-1 pr-2 text-white">{k}</td>
              <td className="py-1 pr-2 text-forge">{v.type}</td>
              <td className="py-1 text-holo break-all">{v.repr}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function SandboxSide({ onDoc, onBack }: { onDoc: (id: string) => void; onBack: () => void }) {
  return (
    <div className="panel flex h-full flex-col p-4 gap-3 overflow-auto">
      <div>
        <div className="text-[10px] tracking-[0.3em] text-holo">MODO LIVRE</div>
        <div className="font-display text-2xl font-bold text-white">Sandbox</div>
        <p className="mt-2 text-[13px] text-steel-300 leading-relaxed">Um interpretador Python 3 completo, sem testes e sem missão. Experimente ideias, teste a biblioteca padrão, quebre coisas. O código fica salvo automaticamente.</p>
      </div>
      <div>
        <div className="panel-title mb-1.5">abrir exemplo da biblioteca</div>
        <div className="flex flex-wrap gap-1.5">
          {DOCS.map((d) => (
            <button key={d.id} className="btn btn-holo !text-[10px]" onClick={() => onDoc(d.id)}>
              {d.title}
            </button>
          ))}
        </div>
      </div>
      <button className="btn mt-auto" onClick={onBack}>
        ◂ voltar à missão
      </button>
    </div>
  )
}
