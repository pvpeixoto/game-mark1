/** Built-in Python reference, each example can be sent to the sandbox. */
import { useEffect, useState } from 'react'
import { DOCS, DOC_BY_ID } from '../data/docs'
import { store } from '../state/store'
import { Md } from './Md'
import { Modal } from './Modal'
import { highlightPython } from './highlight'

export function DocsLibrary({ initial, onClose, onSandbox }: { initial?: string; onClose: () => void; onSandbox: (code: string) => void }) {
  const [id, setId] = useState(initial && DOC_BY_ID[initial] ? initial : DOCS[0].id)
  const [q, setQ] = useState('')
  const doc = DOC_BY_ID[id]

  useEffect(() => {
    store.update((s) => (s.stats.docsOpened.includes(id) ? s : { ...s, stats: { ...s.stats, docsOpened: [...s.stats.docsOpened, id] } }))
  }, [id])

  const list = DOCS.filter((d) => !q || (d.title + d.tag + d.body).toLowerCase().includes(q.toLowerCase()))

  return (
    <Modal title="biblioteca python · referência offline" onClose={onClose} wide tone="holo">
      <div className="grid h-full grid-cols-[260px_1fr]">
        <div className="flex flex-col border-r border-white/5 min-h-0">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="buscar…" className="m-2 border border-white/10 bg-black/40 px-2 py-1.5 text-[12px] outline-none focus:border-holo/60" />
          <div className="flex-1 overflow-auto">
            {[...new Set(DOCS.map((d) => d.chapter))].map((ch) => (
              <div key={ch}>
                <div className="panel-title px-3 pt-2 pb-1">capítulo {ch}</div>
                {list
                  .filter((d) => d.chapter === ch)
                  .map((d) => (
                    <button key={d.id} onClick={() => setId(d.id)} className={`block w-full text-left px-3 py-1.5 border-l-2 ${d.id === id ? 'border-holo bg-holo/10 text-white' : 'border-transparent text-steel-300 hover:bg-white/[0.03]'}`}>
                      <div className="text-[13px]">{d.title}</div>
                      <div className="text-[10px] text-steel-400">{d.tag}</div>
                    </button>
                  ))}
              </div>
            ))}
          </div>
        </div>
        <div className="overflow-auto p-5 text-[13.5px] leading-relaxed text-steel-300">
          <div className="text-[10px] tracking-[0.3em] text-holo">{doc.tag}</div>
          <h3 className="font-display text-3xl font-bold text-white mb-3">{doc.title}</h3>
          <Md text={doc.body} />
          {doc.fromC && (
            <div className="my-3 border-l-2 border-forge/70 bg-forge/[0.05] px-3 py-2">
              <div className="panel-title !text-forge mb-1">vindo de C</div>
              <Md text={doc.fromC} />
            </div>
          )}
          <div className="panel-title mt-4 mb-1">exemplo executável</div>
          <pre className="bg-[#07090b] border border-white/5 border-l-2 border-l-holo/50 p-3 text-[12.5px] overflow-x-auto">{highlightPython(doc.example)}</pre>
          <button className="btn btn-holo mt-2" onClick={() => onSandbox(doc.example)}>
            abrir no sandbox e executar ▸
          </button>
        </div>
      </div>
    </Modal>
  )
}
