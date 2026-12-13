// Coloração de sintaxe Python nos textos explicativos.
import type { ReactNode } from 'react'

const KW =
  /\b(False|None|True|and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield|match|case)\b/

/** Minimal Python syntax colouring for static code samples. */
export function highlightPython(code: string): ReactNode[] {
  const re = /(#[^\n]*)|(f?"(?:[^"\\\n]|\\.)*"|f?'(?:[^'\\\n]|\\.)*')|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_]\w*\b)(?=\()|(\b[A-Za-z_]\w*\b)/g
  const out: ReactNode[] = []
  let last = 0
  let m: RegExpExecArray | null
  let k = 0
  while ((m = re.exec(code))) {
    if (m.index > last) out.push(code.slice(last, m.index))
    const [t] = m
    if (m[1]) out.push(<span key={k++} className="tok-com">{t}</span>)
    else if (m[2]) out.push(<span key={k++} className="tok-str">{t}</span>)
    else if (m[3]) out.push(<span key={k++} className="tok-num">{t}</span>)
    else if (m[4]) out.push(<span key={k++} className={KW.test(t) ? 'tok-kw' : 'tok-fn'}>{t}</span>)
    else if (m[5] && KW.test(t) && t.match(KW)![0] === t) out.push(<span key={k++} className="tok-kw">{t}</span>)
    else out.push(t)
    last = m.index + t.length
  }
  if (last < code.length) out.push(code.slice(last))
  return out
}

