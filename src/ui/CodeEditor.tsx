/** Monaco editor, bundled locally (no CDN), with a forge-themed colour scheme. */
import Editor, { loader, type OnMount } from '@monaco-editor/react'
import * as monaco from 'monaco-editor'
import EditorWorker from 'monaco-editor/editor/editor.worker?worker'
import { useEffect, useRef } from 'react'
import { audio } from '../engine/audio'

self.MonacoEnvironment = { getWorker: () => new EditorWorker() }
loader.config({ monaco })

let themed = false
function defineTheme(m: typeof monaco) {
  if (themed) return
  themed = true
  m.editor.defineTheme('mark1', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '5f6b77', fontStyle: 'italic' },
      { token: 'keyword', foreground: 'ff8f3f' },
      { token: 'string', foreground: '9be37a' },
      { token: 'number', foreground: 'ffcf5c' },
      { token: 'identifier', foreground: 'd9dee3' },
      { token: 'delimiter', foreground: '9aa3ad' },
    ],
    colors: {
      'editor.background': '#07090b',
      'editor.foreground': '#d9dee3',
      'editorLineNumber.foreground': '#343e47',
      'editorLineNumber.activeForeground': '#ff7a1a',
      'editor.lineHighlightBackground': '#ff7a1a0d',
      'editor.lineHighlightBorder': '#00000000',
      'editorCursor.foreground': '#ff7a1a',
      'editor.selectionBackground': '#ff7a1a40',
      'editorIndentGuide.background1': '#1a2026',
      'editorIndentGuide.activeBackground1': '#38d6ff55',
      'editorGutter.background': '#07090b',
      'scrollbarSlider.background': '#2b333a80',
      'editorError.foreground': '#ff2a3a',
    },
  })
}

export interface EditorHandle {
  markErrorLine: (line: number | null, message?: string) => void
  focus: () => void
}

export function CodeEditor({
  value,
  onChange,
  onRun,
  onTest,
  handleRef,
}: {
  value: string
  onChange: (v: string) => void
  onRun: () => void
  onTest?: () => void
  handleRef?: React.MutableRefObject<EditorHandle | null>
}) {
  const cbs = useRef({ onRun, onTest })
  useEffect(() => {
    cbs.current = { onRun, onTest }
  })

  const mount: OnMount = (editor, m) => {
    editor.addCommand(m.KeyMod.CtrlCmd | m.KeyCode.Enter, () => cbs.current.onRun())
    editor.addCommand(m.KeyMod.CtrlCmd | m.KeyMod.Shift | m.KeyCode.Enter, () => cbs.current.onTest?.())
    editor.onKeyDown(() => audio.play('key'))
    if (handleRef)
      handleRef.current = {
        focus: () => editor.focus(),
        markErrorLine: (line, message) => {
          const model = editor.getModel()
          if (!model) return
          if (line === null || line < 1 || line > model.getLineCount()) {
            m.editor.setModelMarkers(model, 'mark1', [])
            return
          }
          m.editor.setModelMarkers(model, 'mark1', [
            {
              startLineNumber: line,
              endLineNumber: line,
              startColumn: model.getLineFirstNonWhitespaceColumn(line) || 1,
              endColumn: model.getLineMaxColumn(line),
              message: message ?? 'erro',
              severity: m.MarkerSeverity.Error,
            },
          ])
          editor.revealLineInCenterIfOutsideViewport(line)
        },
      }
    editor.focus()
  }

  return (
    <Editor
      height="100%"
      language="python"
      theme="mark1"
      value={value}
      beforeMount={(m) => defineTheme(m as typeof monaco)}
      onMount={mount}
      onChange={(v) => onChange(v ?? '')}
      loading={<div className="p-4 text-steel-400 text-xs">carregando editor…</div>}
      options={{
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: 14,
        lineHeight: 22,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        tabSize: 4,
        insertSpaces: true,
        autoIndent: 'full',
        renderLineHighlight: 'all',
        cursorBlinking: 'phase',
        cursorSmoothCaretAnimation: 'on',
        smoothScrolling: true,
        padding: { top: 12, bottom: 12 },
        automaticLayout: true,
        quickSuggestions: false,
        suggestOnTriggerCharacters: false,
        wordBasedSuggestions: 'off',
        guides: { indentation: true },
        bracketPairColorization: { enabled: false },
      }}
    />
  )
}
