// Capítulo 3: laços, range, listas, tuplas, dicionários e strings.
import type { Mission, TestCase } from '../types'
import { expectVar, near, numberAfter, outLines, showOut } from '../../engine/checks'
import type { PyValue, RunResult } from '../../engine/types'

/* ------------------------------------------------------------------ */
/* 3.1 — while: aquecer a forja                                        */
/* ------------------------------------------------------------------ */

function forgeCase(start: number, target: number, heat: number): TestCase {
  const temps: number[] = []
  let t = start
  while (t < target) {
    t += heat
    temps.push(t)
  }
  return {
    label: `forja a ${start}°C, alvo ${target}°C, +${heat}°C por ciclo  →  ${temps.length} ciclo(s)`,
    preset: { forge_temp: start, target_temp: target, heat_per_cycle: heat },
    check: (r: RunResult) => {
      const got: [number, number][] = []
      for (const l of outLines(r)) {
        const m = l.match(/CYCLE\s*(\d+)\s*:\s*(-?\d+)/i)
        if (m) got.push([+m[1], +m[2]])
      }
      if (got.length !== temps.length) {
        const extra = temps.length === 0 ? ' A forja já começa quente o bastante: o laço não deve rodar nenhuma vez.' : got.length === temps.length + 1 ? ' Um ciclo a mais: confira a condição do `while` (`<` e não `<=`).' : ''
        return `Esperado ${temps.length} linha(s) CYCLE, saíram ${got.length}.${extra}\nSaída:\n${showOut(r)}`
      }
      for (let i = 0; i < temps.length; i++) {
        if (got[i][0] !== i + 1) return `A linha ${i + 1} deveria ser \`CYCLE ${i + 1}: …\`, mas veio \`CYCLE ${got[i][0]}\`.`
        if (got[i][1] !== temps[i]) return `CYCLE ${i + 1} mostrou ${got[i][1]}°C, esperado ${temps[i]}°C (${start} + ${heat} × ${i + 1}). Imprima depois de aquecer.`
      }
      const ready = numberAfter(r, 'FORGE READY')
      if (ready === null) return `Falta a linha final \`FORGE READY: <n> CYCLES\`.\nSaída:\n${showOut(r)}`
      if (ready !== temps.length) return `FORGE READY mostrou ${ready}, mas foram ${temps.length} ciclos.`
      return expectVar(r, 'cycles', 'int', (v) => v === temps.length, String(temps.length))
    },
  }
}

const m3_1: Mission = {
  id: 'c3m1',
  chapter: 3,
  codename: 'FORGE-09',
  title: 'Aquecer a Forja',
  before: [
    { who: 'narrator', text: 'A forja é um tambor de óleo, carvão e um fole de couro. Cada bombeada sobe a temperatura um pouco.' },
    { who: 'yinsen', text: 'Para fundir o aço das placas precisamos de muito mais calor. Quantas bombeadas?' },
    { who: 'stark', text: 'Não sei. E não preciso saber: a gente repete enquanto não estiver quente o bastante.' },
    { who: 'stark', text: 'Isso é um while, Yinsen. A forma mais honesta de dizer "ainda não".' },
  ],
  after: [
    { who: 'system', text: 'FORJA › temperatura de trabalho atingida' },
    { who: 'yinsen', text: 'Ele parou sozinho, exatamente quando precisava.' },
    { who: 'stark', text: 'Todo laço precisa de um jeito de parar. As pessoas também, mas isso é outra conversa.' },
  ],
  context:
    'O sensor da forja envia três valores: a temperatura atual (`forge_temp`), a temperatura de trabalho (`target_temp`) e quanto cada bombeada do fole aquece (`heat_per_cycle`). Você não sabe de antemão quantas bombeadas serão necessárias: depende das leituras.',
  problem:
    'Enquanto a forja estiver **abaixo** do alvo, aplique um ciclo do fole:\n\n1. some `heat_per_cycle` à temperatura\n2. conte o ciclo\n3. imprima `CYCLE <n>: <temperatura>`\n\nQuando atingir ou passar do alvo, imprima `FORGE READY: <n> CYCLES`. A variável `cycles` deve terminar com o total de ciclos.\n\nExemplo com 300 → 1450, +200 por ciclo:\n\n```\nCYCLE 1: 500\nCYCLE 2: 700\n...\nCYCLE 6: 1500\nFORGE READY: 6 CYCLES\n```\n\nSe a forja já começar no alvo ou acima, nenhum ciclo roda.',
  objective: 'Use um while para aquecer a forja até o alvo, contando e mostrando cada ciclo.',
  techDoc:
    '**FORJA · FOLE MANUAL**\n\n```\nvariável         tipo   ex.\nforge_temp       int    300\ntarget_temp      int    1450\nheat_per_cycle   int    200\n```\n\nO aço das placas trabalha a partir de ~1450 °C. O fole nunca falha: cada ciclo soma exatamente `heat_per_cycle`.',
  concept: {
    title: 'while: repetir enquanto uma condição for verdadeira',
    body:
      '```python\nwhile condição:\n    # bloco repetido\n```\n\nA condição é testada **antes** de cada volta. Se já começar falsa, o bloco não roda nenhuma vez.\n\nAlgo dentro do laço precisa mudar a condição, senão ele nunca termina:\n\n```python\nfuel = 3\nwhile fuel > 0:\n    print("queimando", fuel)\n    fuel -= 1\n```\n\n`break` sai do laço na hora; `continue` pula para a próxima volta.',
    fromC: 'É o `while (cond) { ... }` de C, sem parênteses nem chaves. Não existe `do { } while`: quando precisar, use `while True:` com `break`. E lembre: não há `i++`, é `i += 1`.',
    example: 'fuel = 3\nwhile fuel > 0:\n    print("queimando", fuel)\n    fuel -= 1\nprint("apagou")',
  },
  examples: [
    {
      title: 'Contando as voltas',
      code: 'level = 10\nsteps = 0\nwhile level < 50:\n    level += 15\n    steps += 1\n    print(f"passo {steps}: {level}")\nprint("total de passos:", steps)',
      explain: 'O contador começa em 0 e cresce dentro do laço. A ordem das linhas dentro do bloco define o que é impresso: aqui imprimimos **depois** de subir o nível.',
    },
    {
      title: 'Quando o laço nem começa',
      code: 'level = 80\nsteps = 0\nwhile level < 50:\n    level += 15\n    steps += 1\nprint("passos:", steps)',
      explain: 'A condição `80 < 50` já é falsa: o bloco é pulado e `steps` continua 0.',
    },
    {
      title: 'while True com break',
      code: 'n = 0\nwhile True:\n    n += 7\n    if n > 30:\n        break\nprint(n)',
      explain: 'Útil quando a condição de parada fica no meio do bloco. Sem o `break`, isto seria um laço infinito (e o supervisor reiniciaria o Python).',
    },
  ],
  starterCode: '# FORGE-09 · controle do fole\n# Sensor: forge_temp, target_temp, heat_per_cycle\n\ncycles = 0\n',
  defaultPreset: { forge_temp: 300, target_temp: 1450, heat_per_cycle: 200 },
  tests: [forgeCase(300, 1450, 200), forgeCase(1000, 1450, 150), forgeCase(1500, 1450, 100), forgeCase(20, 100, 80), forgeCase(1449, 1450, 1)],
  hints: [
    'Um `while` repete enquanto a condição for verdadeira. A condição aqui compara a temperatura atual com o alvo.',
    'Dentro do laço são três coisas: aumentar `forge_temp`, aumentar `cycles` e imprimir a linha do ciclo. Depois do laço (sem recuo), a linha FORGE READY.',
    'Estrutura: `while forge_temp < target_temp:` → `forge_temp += heat_per_cycle` → `cycles += 1` → `print(f"CYCLE {cycles}: {forge_temp}")`.',
  ],
  concepts: ['loops', 'comparison'],
  xp: 180,
  reward: { id: 'bellows', name: 'Fole de couro', description: 'Remendado três vezes. Ainda sopra.' },
  viz: 'forge-heat',
  docs: ['while', 'for'],
}

/* ------------------------------------------------------------------ */
/* 3.2 — for, range, listas: forjar as placas                          */
/* ------------------------------------------------------------------ */

function platesCase(n: number, base: number): TestCase {
  const exp = Array.from({ length: n }, (_, i) => base + 0.5 * i)
  const total = exp.reduce((a, b) => a + b, 0)
  return {
    label: `${n} placa(s), espessura base ${base} mm  →  [${exp.join(', ')}], total ${total.toFixed(1)} mm`,
    inputs: [String(n), String(base)],
    check: (r: RunResult) => {
      const v = r.vars.plates
      if (!v) return 'A lista `plates` não existe ao final do programa.'
      if (v.type !== 'list') return `\`plates\` deveria ser uma lista, mas é ${v.type} (${v.repr}).`
      const arr = (v.value as PyValue[]) ?? []
      if (arr.length !== n) return `\`plates\` tem ${arr.length} elemento(s), esperado ${n}. Valor: ${v.repr}`
      for (let i = 0; i < n; i++) if (typeof arr[i] !== 'number' || !near(arr[i] as number, exp[i], 1e-6)) return `\`plates[${i}]\` vale ${JSON.stringify(arr[i])}, esperado ${exp[i]} (base + 0.5 × ${i}).`
      const lines = outLines(r).filter((l) => /PLATE\s*\d+\s*:/i.test(l))
      if (lines.length !== n) return `Esperado ${n} linha(s) \`PLATE NN: <mm> mm\`, saíram ${lines.length}.\nSaída:\n${showOut(r)}`
      for (let i = 0; i < n; i++) {
        const m = lines[i].match(/PLATE\s*(\d+)\s*:\s*(\d+(?:\.\d+)?)/i)!
        const label = String(i + 1).padStart(2, '0')
        if (m[1] !== label) return `A placa ${i + 1} deveria aparecer como \`PLATE ${label}\` (dois dígitos), veio \`PLATE ${m[1]}\`. Dica: \`{n:02d}\` numa f-string.`
        if (!near(+m[2], exp[i], 0.051)) return `\`PLATE ${label}\` mostrou ${m[2]} mm, esperado ${exp[i]}.`
      }
      const t = numberAfter(r, 'TOTAL THICKNESS')
      if (t === null) return 'Falta a linha `TOTAL THICKNESS: <mm> mm`.'
      if (!near(t, total, 0.051)) return `TOTAL THICKNESS mostrou ${t}, esperado ${total.toFixed(2)}.`
      return null
    },
  }
}

const m3_2: Mission = {
  id: 'c3m2',
  chapter: 3,
  codename: 'PLATE-10',
  title: 'Forjar as Placas',
  before: [
    { who: 'narrator', text: 'O aço brilha laranja. Stark desenha o peitoral em camadas: cada placa um pouco mais grossa que a anterior.' },
    { who: 'stark', text: 'Primeira placa fina, para dobrar. As de dentro mais grossas, para segurar bala.' },
    { who: 'yinsen', text: 'Quantas placas?' },
    { who: 'stark', text: 'Depende de quanto aço sobrar. O programa precisa funcionar para qualquer número. É aí que entra o for.' },
  ],
  after: [
    { who: 'yinsen', text: 'Uma lista com todas as placas. Agora dá para ver a armadura inteira de uma vez.' },
    { who: 'stark', text: 'Uma lista é só uma pilha organizada. Diferente da minha oficina em Malibu.' },
  ],
  context: 'Yinsen informa quantas placas o aço disponível permite e a espessura da primeira. Cada placa seguinte é **0.5 mm** mais grossa. O programa deve calcular todas, guardá-las numa **lista** e imprimir a ficha de forja.',
  problem:
    'Leia dois valores: o número de placas `n` (int) e a espessura base (float).\n\nPara cada placa `i` de 0 até n−1, a espessura é `base + 0.5 * i`.\n\n- guarde todas as espessuras, em ordem, numa lista chamada `plates`\n- imprima uma linha por placa, numerada a partir de 01\n- no fim, imprima a soma\n\nExemplo (4 placas, base 3.0):\n\n```\nPLATE 01: 3.0 mm\nPLATE 02: 3.5 mm\nPLATE 03: 4.0 mm\nPLATE 04: 4.5 mm\nTOTAL THICKNESS: 15.0 mm\n```',
  objective: 'Use for + range para gerar as espessuras numa lista, imprimir cada placa e o total.',
  techDoc: '**FICHA DE FORJA · PEITORAL**\n\n```\nentrada  grandeza          tipo   ex.\n1        número de placas  int    4\n2        espessura base    float  3.0\n```\n\nIncremento fixo: **0.5 mm por placa**. Numeração com dois dígitos: `01`, `02`, …',
  concept: {
    title: 'for, range e listas',
    body:
      '`range` gera uma sequência de inteiros:\n\n```python\nrange(4)        # 0, 1, 2, 3\nrange(1, 5)     # 1, 2, 3, 4\nrange(0, 10, 2) # 0, 2, 4, 6, 8\n```\n\nO `for` percorre **qualquer** sequência, um item por vez:\n\n```python\nfor i in range(3):\n    print(i)\n```\n\nUma **lista** guarda vários valores em ordem:\n\n```python\nplates = []          # lista vazia\nplates.append(3.0)   # adiciona no fim\nplates[0]            # primeiro item\nlen(plates)          # quantidade\nsum(plates)          # soma\n```',
    fromC: '`for (int i = 0; i < n; i++)` vira `for i in range(n):`. E a lista não tem tamanho fixo como um array de C: `append` cresce sozinho, sem `malloc`/`realloc`. Também dá para iterar direto nos valores: `for p in plates:`.',
    example: 'plates = []\nfor i in range(4):\n    plates.append(3.0 + 0.5 * i)\nprint(plates)\nprint(len(plates), sum(plates))',
  },
  examples: [
    {
      title: 'range com início e fim',
      code: 'for n in range(1, 4):\n    print("placa", n)\nprint(list(range(5)))\nprint(list(range(2, 11, 4)))',
      explain: 'O fim **não é incluído**: `range(1, 4)` dá 1, 2, 3. `list(range(...))` mostra todos os números de uma vez.',
    },
    {
      title: 'Construindo uma lista com append',
      code: 'squares = []\nfor x in range(5):\n    squares.append(x * x)\nprint(squares)\nprint(squares[0], squares[-1], len(squares))',
      explain: 'Comece com `[]` e adicione dentro do laço. `squares[-1]` é o último item (índice negativo conta do fim).',
    },
    {
      title: 'Número com dois dígitos',
      code: 'for i in range(1, 4):\n    print(f"PLATE {i:02d}")\nprint(f"{7:03d}")',
      explain: '`:02d` preenche com zeros à esquerda até 2 dígitos, como `%02d` em C.',
    },
  ],
  starterCode: '# PLATE-10 · ficha de forja do peitoral\n# entradas: número de placas, espessura base (mm)\n\n',
  defaultInputs: ['4', '3.0'],
  tests: [platesCase(4, 3.0), platesCase(1, 6.0), platesCase(6, 2.5), platesCase(3, 1.25)],
  hints: [
    '`for i in range(n):` repete n vezes, com `i` valendo 0, 1, 2… Comece criando uma lista vazia antes do laço.',
    'Dentro do laço: calcule a espessura com `base + 0.5 * i`, faça `plates.append(...)` e imprima. A numeração da linha é `i + 1`, com `:02d`.',
    'Depois do laço, `sum(plates)` dá o total. Formato: `print(f"PLATE {i + 1:02d}: {t:.1f} mm")` e `print(f"TOTAL THICKNESS: {total:.1f} mm")`.',
  ],
  concepts: ['loops', 'lists'],
  xp: 190,
  reward: { id: 'chest-plates', name: 'Placas do peitoral', description: 'Aço batido a martelo, em camadas.' },
  viz: 'plates',
  docs: ['for', 'lists'],
}

/* ------------------------------------------------------------------ */
/* 3.3 — dicionários e tuplas: balancear o peso                        */
/* ------------------------------------------------------------------ */

function balanceCase(parts: Record<string, number>, max: number): TestCase {
  const entries = Object.entries(parts)
  const total = entries.reduce((a, [, w]) => a + w, 0)
  const heavy = entries.reduce((a, b) => (b[1] > a[1] ? b : a))
  const status = total > max ? 'OVERWEIGHT' : 'OK'
  return {
    label: `${entries.length} peças, limite ${max} kg  →  total ${total.toFixed(1)} kg, mais pesada ${heavy[0]}, ${status}`,
    preset: { parts, max_weight: max },
    check: (r: RunResult) => {
      const lines = outLines(r)
      for (const [name, w] of entries) {
        const l = lines.find((x) => x.toLowerCase().startsWith(name.toLowerCase() + ':'))
        if (!l) return `Falta a linha da peça \`${name}: ${w.toFixed(1)} kg\`.\nSaída:\n${showOut(r)}`
        const m = l.match(/:\s*(\d+(?:\.\d+)?)/)
        if (!m || !near(+m[1], w, 0.051)) return `A linha de \`${name}\` deveria mostrar ${w.toFixed(1)} kg:\n› ${l}`
      }
      const order = entries.map(([n]) => lines.findIndex((x) => x.toLowerCase().startsWith(n.toLowerCase() + ':')))
      if (order.some((v, i) => i > 0 && v < order[i - 1])) return 'As peças devem aparecer na mesma ordem do dicionário `parts`.'
      const tv = expectVar(r, 'total', 'float', (v) => typeof v === 'number' && near(v, total, 1e-6), total.toFixed(2))
      if (tv) return tv
      const t = numberAfter(r, 'TOTAL')
      if (t === null || !near(t, total, 0.051)) return `A linha \`TOTAL: <kg> kg\` deveria mostrar ${total.toFixed(1)}.`
      const h = r.vars.heaviest
      if (!h) return 'A variável `heaviest` não existe. Ela deve ser uma tupla `(nome, peso)`.'
      if (h.type !== 'tuple') return `\`heaviest\` deveria ser uma tupla \`(nome, peso)\`, mas é ${h.type}: ${h.repr}`
      const hv = h.value as PyValue[]
      if (hv?.[0] !== heavy[0] || typeof hv?.[1] !== 'number' || !near(hv[1] as number, heavy[1])) return `\`heaviest\` vale ${h.repr}, esperado ('${heavy[0]}', ${heavy[1]}).`
      if (!lines.some((l) => new RegExp(`HEAVIEST\\s*:\\s*${heavy[0]}`, 'i').test(l))) return `Falta a linha \`HEAVIEST: ${heavy[0]} (${heavy[1].toFixed(1)} kg)\`.`
      const st = lines.find((l) => /STATUS\s*:/i.test(l))
      if (!st) return 'Falta a linha `STATUS: OK` ou `STATUS: OVERWEIGHT`.'
      if (!new RegExp(`STATUS\\s*:\\s*${status}\\b`, 'i').test(st)) return `Com total ${total.toFixed(1)} kg e limite ${max} kg o status é ${status} (acima do limite = OVERWEIGHT). Veio:\n› ${st}`
      return null
    },
  }
}

const m3_3: Mission = {
  id: 'c3m3',
  chapter: 3,
  codename: 'BAL-11',
  title: 'Balancear o Peso',
  before: [
    { who: 'yinsen', text: 'Você vai vestir isso. Se for pesado demais, não vai conseguir nem levantar o braço.' },
    { who: 'stark', text: 'Por isso cada peça tem nome e peso. Nome é a chave, peso é o valor. Um dicionário.' },
    { who: 'yinsen', text: 'E qual é o limite?' },
    { who: 'stark', text: 'O que as minhas pernas e um reator de bolso aguentarem.' },
  ],
  after: [
    { who: 'yinsen', text: 'O elmo é a peça mais pesada. Não esperava isso.' },
    { who: 'stark', text: 'A cabeça sempre é a parte mais pesada. Pergunte a qualquer um que já me conheceu.' },
  ],
  context:
    'O sensor da balança envia `parts`, um **dicionário** `{nome da peça: peso em kg}`, e `max_weight`, o peso máximo que a estrutura aguenta. O programa precisa listar as peças, somar, encontrar a mais pesada e dar o veredito.',
  problem:
    'Percorra o dicionário `parts` e:\n\n- imprima cada peça, na ordem do dicionário: `<nome>: <peso> kg` (1 casa decimal)\n- some todos os pesos na variável `total` (float)\n- guarde a peça mais pesada na tupla `heaviest = (nome, peso)`\n\nDepois imprima:\n\n```\nTOTAL: <total> kg\nHEAVIEST: <nome> (<peso> kg)\nSTATUS: OK            (ou OVERWEIGHT se total > max_weight)\n```',
  objective: 'Percorra o dicionário de peças, some os pesos, ache a mais pesada como tupla e dê o status.',
  techDoc:
    '**BALANÇA DA BANCADA**\n\n```python\nparts = {"helmet": 9.5, "chest": 8.2, "left arm": 4.1}\nmax_weight = 30.0\n```\n\nSaída esperada para esse exemplo:\n\n```\nhelmet: 9.5 kg\nchest: 8.2 kg\nleft arm: 4.1 kg\nTOTAL: 21.8 kg\nHEAVIEST: helmet (9.5 kg)\nSTATUS: OK\n```',
  concept: {
    title: 'Dicionários e tuplas',
    body:
      'Um **dicionário** associa chaves a valores:\n\n```python\nstock = {"bolts": 40, "plates": 12}\nstock["bolts"]        # 40\nstock["wire"] = 7     # adiciona\nlen(stock)            # 3\n```\n\nPara percorrer chave e valor juntos, use `.items()`:\n\n```python\nfor name, qty in stock.items():\n    print(name, qty)\n```\n\nUma **tupla** é uma sequência **imutável**, ótima para agrupar dados que andam juntos:\n\n```python\nbest = ("bolts", 40)\nname, qty = best      # desempacotar\n```',
    fromC: 'Um dicionário é uma tabela hash pronta (o que em C você teria que implementar). Uma tupla lembra um `struct` sem nomes de campo, e o desempacotamento `a, b = t` substitui ler campo por campo. Desde o Python 3.7, dicionários mantêm a ordem de inserção.',
    example: 'stock = {"bolts": 40, "plates": 12, "wire": 7}\nfor name, qty in stock.items():\n    print(f"{name}: {qty}")\nprint(sum(stock.values()))',
  },
  examples: [
    {
      title: 'Guardando o maior enquanto percorre',
      code: 'scores = {"ana": 7.5, "bia": 9.0, "caio": 8.1}\nbest = ("", 0.0)\nfor name, s in scores.items():\n    if s > best[1]:\n        best = (name, s)\nprint(best)\nname, value = best\nprint(name, "tem", value)',
      explain: 'A tupla `best` guarda o melhor até agora; `best[1]` é o segundo elemento. No fim, desempacotamos em duas variáveis.',
    },
    {
      title: 'Somando valores',
      code: 'weights = {"a": 1.5, "b": 2.25}\ntotal = 0.0\nfor w in weights.values():\n    total += w\nprint(total, sum(weights.values()))',
      explain: '`.values()` dá só os valores; `.keys()` só as chaves. Somar manualmente ou com `sum` dá o mesmo resultado.',
    },
    {
      title: 'Tuplas não mudam',
      code: 'point = (3, 4)\nprint(point[0], point[1])\ntry:\n    point[0] = 10\nexcept TypeError as e:\n    print("erro:", e)',
      explain: 'Tentar alterar uma tupla dá `TypeError`. (Esse `try/except` é assunto do capítulo 4.)',
    },
  ],
  starterCode: '# BAL-11 · balanço de peso da armadura\n# Sensor: parts (dict nome -> kg), max_weight (float)\n\n',
  defaultPreset: { parts: { helmet: 9.5, chest: 8.2, 'left arm': 4.1 }, max_weight: 30.0 },
  tests: [
    balanceCase({ helmet: 9.5, chest: 8.2, 'left arm': 4.1 }, 30.0),
    balanceCase({ chest: 12.0, helmet: 7.5, 'right arm': 4.25, boots: 6.0 }, 25.0),
    balanceCase({ gauntlet: 2.5 }, 2.5),
    balanceCase({ 'left leg': 5.5, 'right leg': 5.5, flamethrower: 6.75, back: 3.0 }, 30.0),
  ],
  hints: [
    '`for name, kg in parts.items():` percorre o dicionário entregando nome e peso a cada volta.',
    'Antes do laço, prepare `total = 0.0` e uma tupla inicial para `heaviest`, como `("", 0.0)`. Dentro do laço: imprima, some e compare com `heaviest[1]`.',
    'Depois do laço: `print(f"TOTAL: {total:.1f} kg")`, `print(f"HEAVIEST: {heaviest[0]} ({heaviest[1]:.1f} kg)")` e um `if total > max_weight` para o status.',
  ],
  concepts: ['dicts', 'tuples', 'loops'],
  xp: 200,
  reward: { id: 'scale', name: 'Balança de mola', description: 'Roubada da cozinha dos guardas.' },
  viz: 'balance',
  docs: ['dicts', 'tuples'],
}

/* ------------------------------------------------------------------ */
/* 3.4 — strings: interceptar a transmissão                            */
/* ------------------------------------------------------------------ */

function radioCase(tx: string): TestCase {
  const exp = tx
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const [, sector, time] = s.split(':')
      return [sector.trim().toUpperCase(), `${time.trim().slice(0, 2)}:${time.trim().slice(2)}`] as [string, string]
    })
  return {
    label: `"${tx}"  →  ${exp.map((e) => `${e[0]} ${e[1]}`).join(', ')}`,
    preset: { transmission: tx },
    check: (r: RunResult) => {
      const v = r.vars.schedule
      if (!v) return 'A lista `schedule` não existe ao final do programa.'
      if (v.type !== 'list') return `\`schedule\` deveria ser uma lista de tuplas, mas é ${v.type}.`
      if (exp.length && !v.repr.startsWith('[(')) return `\`schedule\` deve conter **tuplas** (setor, horário). Valor atual: ${v.repr}`
      const got = (v.value as PyValue[]) ?? []
      if (got.length !== exp.length) return `\`schedule\` tem ${got.length} item(ns), esperado ${exp.length}. Itens vazios (como depois de um \`;\` final) devem ser ignorados. Valor: ${v.repr}`
      for (let i = 0; i < exp.length; i++) {
        const g = got[i] as PyValue[]
        if (g?.[0] !== exp[i][0] || g?.[1] !== exp[i][1]) return `\`schedule[${i}]\` vale ${JSON.stringify(g)}, esperado ('${exp[i][0]}', '${exp[i][1]}'). Lembre: setor em maiúsculas, horário com \`:\`, sem espaços sobrando.`
      }
      const lines = outLines(r)
      for (const [s, t] of exp) if (!lines.includes(`${s} ${t}`)) return `Falta a linha \`${s} ${t}\`.\nSaída:\n${showOut(r)}`
      const n = numberAfter(r, 'PATROLS')
      if (n !== exp.length) return `A última linha deve ser \`PATROLS: ${exp.length}\`.`
      return null
    },
  }
}

const m3_4: Mission = {
  id: 'c3m4',
  chapter: 3,
  codename: 'RADIO-12',
  title: 'Interceptar a Transmissão',
  before: [
    { who: 'narrator', text: 'O rádio dos guardas chia através da parede. Yinsen improvisou uma antena com arame do colchão.' },
    { who: 'yinsen', text: 'Eles passam os horários de ronda pelo rádio. Mas o texto chega bagunçado: maiúsculas, espaços, tudo misturado.' },
    { who: 'stark', text: 'Texto bagunçado é só texto esperando um método. split, strip, upper. Vamos limpar isso.' },
  ],
  after: [
    { who: 'system', text: 'TRANSMISSÃO DECODIFICADA › escala de rondas disponível' },
    { who: 'yinsen', text: 'Agora sabemos quando a porta fica sozinha.' },
    { who: 'stark', text: 'E sabemos quanto tempo temos. Não é muito. É o suficiente.' },
  ],
  context:
    'A transmissão chega na variável `transmission` como uma única string. Cada ronda vem no formato `patrol:<setor>:<HHMM>`, separadas por `;`. O texto é sujo: espaços extras, maiúsculas e minúsculas misturadas, às vezes um `;` sobrando no fim.',
  problem:
    'Transforme a transmissão numa escala limpa:\n\n1. separe as rondas pelo `;` e ignore pedaços vazios\n2. em cada ronda, separe pelo `:` e pegue setor e horário\n3. setor em **maiúsculas**, horário `0300` vira `03:00`\n4. guarde tudo em `schedule`, uma **lista de tuplas** `(setor, horário)`\n5. imprima uma linha por ronda e o total\n\nExemplo:\n\n```\ntransmission = "  patrol:east:0300 ; PATROL:West:0430;"\n\nEAST 03:00\nWEST 04:30\nPATROLS: 2\n```',
  objective: 'Limpe e decodifique a string com split, strip, upper e fatiamento, montando uma lista de tuplas.',
  techDoc:
    '**RÁDIO DOS GUARDAS · FORMATO**\n\n```\npatrol:<setor>:<HHMM>   separadas por ;\n```\n\n- espaços podem aparecer antes/depois de cada ronda\n- a palavra `patrol` e o setor podem vir em qualquer caixa\n- o horário sempre tem 4 dígitos',
  concept: {
    title: 'Strings: métodos e fatiamento',
    body:
      'Strings têm métodos que devolvem **novas** strings:\n\n```python\n"  oi  ".strip()     # "oi"\n"east".upper()       # "EAST"\n"a;b;c".split(";")   # ["a", "b", "c"]\n```\n\n**Fatiamento** pega pedaços por posição: `s[início:fim]` (o fim não entra):\n\n```python\nt = "0430"\nt[:2]    # "04"\nt[2:]    # "30"\nt[-1]    # "0"\n```\n\nStrings são imutáveis: `s.upper()` não altera `s`, devolve outra string.',
    fromC: 'Nada de `strtok`, `toupper` em laço ou buffers. `split` devolve uma lista pronta; fatiar `t[:2]` substitui copiar caracteres com `strncpy`. E não existe `\\0` no fim.',
    example: 'raw = "  patrol:East:0430 "\nclean = raw.strip()\nparts = clean.split(":")\nprint(parts)\nsector = parts[1].upper()\ntime = parts[2][:2] + ":" + parts[2][2:]\nprint(sector, time)',
  },
  examples: [
    {
      title: 'split e pedaços vazios',
      code: 'msg = "a;b; c ;"\nprint(msg.split(";"))\nfor piece in msg.split(";"):\n    piece = piece.strip()\n    if piece:\n        print("item:", piece)',
      explain: 'Um `;` no fim gera uma string vazia no final da lista. `if piece:` pula as vazias (string vazia é falsa).',
    },
    {
      title: 'Fatiamento',
      code: 's = "STARK"\nprint(s[0], s[-1])\nprint(s[1:4])\nprint(s[:2], s[2:])\nprint(s[::-1])',
      explain: '`s[1:4]` pega as posições 1, 2 e 3. Omitir início ou fim significa "desde o começo" ou "até o final". `[::-1]` inverte.',
    },
    {
      title: 'Lista de tuplas',
      code: 'log = []\nlog.append(("EAST", "03:00"))\nlog.append(("WEST", "04:30"))\nfor sector, time in log:\n    print(sector, time)\nprint(log)',
      explain: 'Cada item é uma tupla; o `for` desempacota os dois campos direto.',
    },
  ],
  starterCode: '# RADIO-12 · decodificador de transmissão\n# Sensor: transmission (str)\n\nschedule = []\n',
  defaultPreset: { transmission: '  patrol:east:0300 ; PATROL:West:0430;patrol:NORTH:0615  ' },
  tests: [
    radioCase('  patrol:east:0300 ; PATROL:West:0430;patrol:NORTH:0615  '),
    radioCase('PATROL:gate:2350;'),
    radioCase(' patrol:Cave:0015 ;patrol:armory:0145;  patrol:EAST:0230;patrol:roof:0400 '),
  ],
  hints: [
    'Comece com `transmission.split(";")`: isso dá uma lista de pedaços. Cada pedaço precisa de `.strip()`, e os vazios devem ser ignorados.',
    'Para cada pedaço limpo, `piece.split(":")` dá três partes: a palavra patrol, o setor e o horário. O setor vai com `.upper()`; o horário se monta com `hhmm[:2] + ":" + hhmm[2:]`.',
    'Monte a tupla `(sector, time)`, faça `schedule.append(...)` e imprima `f"{sector} {time}"`. No fim: `print(f"PATROLS: {len(schedule)}")`.',
  ],
  concepts: ['strings', 'tuples', 'lists', 'loops'],
  xp: 210,
  reward: { id: 'antenna', name: 'Antena de arame', description: 'Feita com as molas do colchão.' },
  viz: 'transmission',
  docs: ['strings', 'tuples', 'lists'],
}

export const chapter3Missions: Mission[] = [m3_1, m3_2, m3_3, m3_4]
