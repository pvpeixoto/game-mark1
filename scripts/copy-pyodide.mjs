// Copies the Pyodide runtime from node_modules into public/pyodide so the game
// runs fully offline (no CDN). Runs automatically before `dev` and `build`.
import { cpSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = join(root, 'node_modules', 'pyodide')
const dest = join(root, 'public', 'pyodide')
const files = ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']

if (!existsSync(src)) {
  console.error('[copy-pyodide] node_modules/pyodide not found — run npm install first')
  process.exit(1)
}
mkdirSync(dest, { recursive: true })
for (const f of files) cpSync(join(src, f), join(dest, f))
console.log(`[copy-pyodide] ${files.length} files -> public/pyodide`)
