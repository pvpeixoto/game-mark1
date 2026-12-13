// Histórico de tentativas da missão atual (ciclo 3).
import type { Mission } from '../data/types'
import { HISTORY_LIMIT, useGame } from '../state/store'
import { Md } from './Md'
import { Modal } from './Modal'

const when = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })

export function HistoryPanel({ mission, onClose }: { mission: Mission; onClose: () => void }) {
  const list = useGame((s) => s.history[mission.id])
  return (
    <Modal title={`histórico · ${mission.codename} · ${mission.title}`} onClose={onClose}>
      <div className="space-y-2 p-4">
        {!list?.length && <p className="text-[14px] text-steel-300">Nenhuma tentativa ainda. Cada vez que você usar o botão de testar o sistema, o resultado aparece aqui.</p>}
        {[...(list ?? [])].reverse().map((a, i) => {
          const ok = a.passed === a.total
          return (
            <div key={`${a.at}-${i}`} className={`border-l-4 px-3 py-2 ${ok ? 'border-ok bg-ok/5' : 'border-alert bg-alert/5'}`}>
              <div className="flex justify-between gap-3 text-[13px]">
                <span className={`font-bold ${ok ? 'text-ok' : 'text-alert'}`}>{ok ? '✓ validado' : '✗ falhou'}</span>
                <span className="text-steel-300">
                  {a.passed}/{a.total} casos · {when.format(a.at)}
                </span>
              </div>
              {a.reason && <Md text={a.reason} className="mt-1 text-[14px] leading-relaxed text-steel-100" />}
              {a.fix && <Md text={`→ ${a.fix}`} className="mt-1 text-[13px] leading-relaxed text-ember" />}
            </div>
          )
        })}
        {!!list?.length && <p className="text-[11px] text-steel-400">Mais recentes primeiro. São guardadas as últimas {HISTORY_LIMIT} tentativas de cada missão.</p>}
      </div>
    </Modal>
  )
}
