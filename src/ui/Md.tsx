/** Tiny markdown-lite renderer: paragraphs, lists, **bold**, `code` and fenced code with Python colouring. */
import { Fragment, type ReactNode } from 'react'
import { highlightPython } from './highlight'

function inline(text: string): ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g)
  return parts.map((p, i) => {
    if (p.startsWith('`') && p.endsWith('`') && p.length > 1) return <code key={i} className="inline">{p.slice(1, -1)}</code>
    if (p.startsWith('**') && p.endsWith('**')) return <strong key={i}>{p.slice(2, -2)}</strong>
    return <Fragment key={i}>{p}</Fragment>
  })
}

export function Md({ text, className = '' }: { text: string; className?: string }) {
  const blocks: ReactNode[] = []
  const chunks = text.split(/```(\w*)\n([\s\S]*?)```/g)
  // split() with 2 groups yields: text, lang, code, text, lang, code, …
  for (let i = 0; i < chunks.length; i += 3) {
    const prose = chunks[i]
    prose
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean)
      .forEach((p, j) => {
        const lines = p.split('\n')
        if (lines.every((l) => /^- /.test(l)))
          blocks.push(<ul key={`${i}-${j}`}>{lines.map((l, n) => <li key={n}>{inline(l.slice(2))}</li>)}</ul>)
        else if (lines.every((l) => /^\d+\. /.test(l)))
          blocks.push(<ol key={`${i}-${j}`}>{lines.map((l, n) => <li key={n}>{inline(l.replace(/^\d+\. /, ''))}</li>)}</ol>)
        else
          blocks.push(
            <p key={`${i}-${j}`}>
              {lines.map((l, n) => (
                <Fragment key={n}>
                  {n > 0 && <br />}
                  {inline(l)}
                </Fragment>
              ))}
            </p>,
          )
      })
    if (i + 2 < chunks.length) {
      const lang = chunks[i + 1]
      const code = chunks[i + 2].replace(/\n$/, '')
      blocks.push(<pre key={`c${i}`}>{lang === 'python' ? highlightPython(code) : code}</pre>)
    }
  }
  return <div className={`md ${className}`}>{blocks}</div>
}
