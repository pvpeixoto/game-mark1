// Capítulo 2: comparações, booleanos, if/elif/else e operadores lógicos.
import { EXAMPLES_CH1_2 } from '../examples/ch1-2'
import type { Mission, TestCase } from '../types'
import { expectStatus, expectVar, outLines, showOut } from '../../engine/checks'
import type { RunResult } from '../../engine/types'

const fmt = (n: number) => String(n)

/* ------------------------------------------------------------------ */
/* 2.1 — monitorar temperatura                                         */
/* ------------------------------------------------------------------ */

function tempCase(t: number, c: number): TestCase {
  const critical = t >= c
  const expected = critical ? 'CRITICAL' : 'NORMAL'
  const why = critical ? `${fmt(t)} ≥ ${fmt(c)} (no limite ou acima é crítico)` : `${fmt(t)} < ${fmt(c)}`
  return {
    label: `temperatura ${fmt(t)}°C, limite ${fmt(c)}°C  →  ${expected}`,
    preset: { reactor_temperature: t, critical_temperature: c },
    check: (r) =>
      expectStatus(r, expected, ['NORMAL', 'CRITICAL'], why) ??
      expectVar(r, 'overheating', 'bool', (v) => v === critical, `${critical ? 'True' : 'False'} (${why})`),
  }
}

const m2_1: Mission = {
  id: 'c2m1',
  chapter: 2,
  codename: 'TEMP-05',
  title: 'Monitorar Temperatura',
  before: [
    { who: 'narrator', text: 'O paládio derretido escorre para o molde. O anel de cobre recebe o núcleo. Por um segundo, nada. Depois, um brilho azul.' },
    { who: 'yinsen', text: 'Está quente. Muito quente. Isso é normal?' },
    { who: 'stark', text: 'Ótima pergunta. Vamos fazer a máquina responder sozinha, toda vez, antes que a gente precise perguntar.' },
    { who: 'system', text: 'SENSOR TÉRMICO CONECTADO › reactor_temperature, critical_temperature disponíveis' },
  ],
  after: [
    { who: 'yinsen', text: 'Ela decide sozinha agora?' },
    { who: 'stark', text: 'Ela decide o que eu ensinei. Por isso eu ensino com cuidado.' },
  ],
  context:
    'O protótipo do reator arc está ligado na bancada. O termopar já envia duas leituras ao programa, como variáveis prontas: `reactor_temperature` e `critical_temperature`. **Não atribua valores a elas**: o sensor faz isso a cada leitura.',
  problem:
    'O programa precisa classificar a leitura atual:\n\n- abaixo do limite → imprimir `NORMAL`\n- no limite **ou acima** → imprimir `CRITICAL`\n\nAlém disso, guarde o resultado da comparação numa variável booleana `overheating` (`True` quando está no limite ou acima).\n\nOs testes vão injetar várias leituras diferentes, inclusive exatamente no limite.',
  objective: 'Compare a temperatura com o limite, guarde em overheating e imprima NORMAL ou CRITICAL.',
  techDoc:
    '**TERMOPAR · CANAL 01**\n\n```\nvariável               tipo    ex.\nreactor_temperature    float   85\ncritical_temperature   float   90\n```\n\n```\n85 / 90   → NORMAL\n90 / 90   → CRITICAL   (o limite já é crítico)\n95 / 90   → CRITICAL\n```\n\nNo modo **EXECUTAR**, o sensor envia os valores do painel SENSOR FEED (editáveis).',
  concept: {
    title: 'Comparações, booleanos e if/else',
    body:
      'Comparações (`< <= > >= == !=`) produzem um **bool**: `True` ou `False`. Esse valor pode ser guardado:\n\n```python\nhot = reactor_temperature >= 100\n```\n\nO `if` decide pelo bool. O bloco é definido pela **indentação** depois do `:`.\n\n```python\nif hot:\n    print("muito quente")\nelse:\n    print("ok")\n```\n\nNão há parênteses obrigatórios nem chaves. Quatro espaços por nível é a convenção.',
    fromC:
      'Em C, `x >= 90` vale `1` ou `0` (int). Em Python vale `True`/`False` (bool, que por baixo é subclasse de int). O `{ }` de C vira `:` + indentação, e o Python **exige** a indentação correta: ela não é estética.',
    example: 'reading = 72\nlimit = 80\nhot = reading >= limit\nprint(hot, type(hot))\nif hot:\n    print("acima")\nelse:\n    print("abaixo")',
  },
  examples: EXAMPLES_CH1_2.c2m1,
  starterCode:
    '# TEMP-05 · monitor térmico do reator\n# O sensor já definiu estas variáveis antes do seu código rodar:\n#   reactor_temperature   (ex.: 85)\n#   critical_temperature  (ex.: 90)\n# Não atribua valores a elas.\n\n',
  defaultPreset: { reactor_temperature: 85, critical_temperature: 90 },
  tests: [tempCase(85, 90), tempCase(90, 90), tempCase(95, 90), tempCase(89.9, 90), tempCase(120, 130), tempCase(60, 55)],
  hints: [
    'Uma comparação como `a >= b` já é um valor booleano. Você pode guardá-la direto numa variável, sem `if`.',
    'Atenção ao limite: "no limite ou acima" é `>=`, não `>`. Com o bool pronto, um `if`/`else` escolhe qual palavra imprimir.',
    'Estrutura: `overheating = <comparação>` e depois `if overheating:` com um `print` recuado, `else:` com o outro.',
  ],
  concepts: ['comparison', 'booleans', 'conditionals'],
  xp: 160,
  reward: { id: 'thermocouple', name: 'Termopar recuperado', description: 'Arrancado de um motor de caminhão. Ainda mede bem.' },
  viz: 'reactor-temp',
  docs: ['comparison', 'conditionals', 'booleans'],
}

/* ------------------------------------------------------------------ */
/* 2.2 — detectar instabilidade                                        */
/* ------------------------------------------------------------------ */

function stabCase(field: number, coolant: boolean, vib: number): TestCase {
  const reasons: string[] = []
  if (!(field >= 0.8 && field <= 1.2)) reasons.push(`campo ${field} fora de 0.8–1.2`)
  if (!coolant) reasons.push('refrigeração falhou (coolant_ok = False)')
  if (vib > 7) reasons.push(`vibração ${vib} > 7`)
  const unstable = reasons.length > 0
  const expected = unstable ? 'UNSTABLE' : 'STABLE'
  const why = unstable ? reasons.join('; ') : 'todas as condições dentro da faixa'
  return {
    label: `campo ${field}, refrigeração ${coolant ? 'ok' : 'FALHA'}, vibração ${vib}  →  ${expected}`,
    preset: { field_strength: field, coolant_ok: coolant, vibration: vib },
    check: (r) =>
      expectStatus(r, expected, ['STABLE', 'UNSTABLE'], why) ??
      expectVar(r, 'unstable', 'bool', (v) => v === unstable, `${unstable ? 'True' : 'False'} (${why})`),
  }
}

const m2_2: Mission = {
  id: 'c2m2',
  chapter: 2,
  codename: 'STAB-06',
  title: 'Detectar Instabilidade',
  before: [
    { who: 'narrator', text: 'O brilho azul pulsa. Às vezes falha. A bancada vibra.' },
    { who: 'stark', text: 'Temperatura não basta. O campo magnético oscila, a refrigeração é um balde de água e a bancada treme.' },
    { who: 'yinsen', text: 'São três coisas para vigiar ao mesmo tempo.' },
    { who: 'stark', text: 'E basta uma delas sair da linha para tudo virar uma lâmpada muito cara. Lógica booleana, Yinsen.' },
  ],
  after: [
    { who: 'yinsen', text: 'Três sensores, uma resposta. Você pensa como uma máquina.' },
    { who: 'stark', text: 'As máquinas é que deviam pensar como eu.' },
  ],
  context:
    'Três sensores já alimentam o programa: `field_strength` (intensidade do campo, normalizada), `coolant_ok` (a refrigeração está funcionando?) e `vibration` (escala de 0 a 10).',
  problem:
    'O reator está **estável** somente se as três condições valerem ao mesmo tempo:\n\n- `field_strength` entre 0.8 e 1.2, **inclusive** nos extremos\n- a refrigeração está ok\n- `vibration` no máximo 7\n\nQualquer violação torna o reator instável. Imprima `STABLE` ou `UNSTABLE` e guarde em `unstable` um booleano (`True` quando instável).',
  objective: 'Combine as três condições com and/or/not e imprima STABLE ou UNSTABLE.',
  techDoc:
    '**ESTABILIZADOR DE CAMPO · STAB v0.6**\n\n```\nvariável        tipo    faixa segura\nfield_strength  float   0.8 ≤ x ≤ 1.2\ncoolant_ok      bool    True\nvibration       int     ≤ 7\n```\n\nUma única leitura fora da faixa já caracteriza instabilidade.',
  concept: {
    title: 'and, or, not e comparações encadeadas',
    body:
      'Os operadores lógicos em Python são palavras:\n\n```python\nok = temp < 90 and pressure < 3\nalarm = door_open or motion\nsafe = not alarm\n```\n\nE comparações podem ser **encadeadas**, como na matemática:\n\n```python\n0.8 <= x <= 1.2     # igual a: 0.8 <= x and x <= 1.2\n```\n\n`and` e `or` param de avaliar assim que o resultado está decidido (curto-circuito).',
    fromC:
      '`&&` → `and`, `||` → `or`, `!` → `not`. E atenção: em C, `0.8 <= x <= 1.2` compila, mas significa `(0.8 <= x) <= 1.2`, que é sempre verdadeiro (0 ou 1 ≤ 1.2). Em Python o encadeamento faz o que parece fazer.',
    example: 'x = 1.25\nprint(0.8 <= x <= 1.2)\nprint(not (x > 1) or x < 2)',
  },
  examples: EXAMPLES_CH1_2.c2m2,
  starterCode:
    '# STAB-06 · detector de instabilidade\n# Sensores pré-carregados:\n#   field_strength  (ex.: 1.0)\n#   coolant_ok      (ex.: True)\n#   vibration       (ex.: 3)\n\n',
  defaultPreset: { field_strength: 1.0, coolant_ok: true, vibration: 3 },
  tests: [stabCase(1.0, true, 3), stabCase(1.25, true, 2), stabCase(0.8, true, 7), stabCase(1.2, true, 8), stabCase(1.0, false, 0), stabCase(0.79, true, 0)],
  hints: [
    'Em Python os operadores lógicos se escrevem por extenso: `and`, `or`, `not`. Uma faixa inclusiva se escreve `a <= x <= b`.',
    'É mais fácil descrever quando está **estável** (as três condições juntas, com `and`) e depois negar com `not` para obter `unstable`.',
    'Estrutura: `stable = <faixa do campo> and <refrigeração> and <vibração>`, depois `unstable = not stable` e um `if`/`else` para imprimir.',
  ],
  concepts: ['logic', 'booleans', 'comparison'],
  xp: 170,
  reward: { id: 'stabilizer', name: 'Estabilizador de campo', description: 'Ímãs de alto-falante soldados em anel.' },
  viz: 'reactor-stability',
  docs: ['logic', 'comparison', 'booleans'],
}

/* ------------------------------------------------------------------ */
/* 2.3 — classificar níveis de energia                                 */
/* ------------------------------------------------------------------ */

const LEVELS = ['OPTIMAL', 'NOMINAL', 'LOW', 'CRITICAL', 'DEPLETED']
function classify(e: number) {
  if (e >= 80) return ['OPTIMAL', '≥ 80']
  if (e >= 50) return ['NOMINAL', '50–79']
  if (e >= 20) return ['LOW', '20–49']
  if (e > 0) return ['CRITICAL', '1–19']
  return ['DEPLETED', '0 ou menos']
}
function energyCase(e: number): TestCase {
  const [expected, band] = classify(e)
  const why = `${e}% está na faixa ${band}`
  return {
    label: `energia ${e}%  →  ${expected}`,
    preset: { energy_level: e },
    check: (r) =>
      expectStatus(r, expected, LEVELS, why) ??
      expectVar(r, 'energy_status', 'str', (v) => typeof v === 'string' && v.trim().toUpperCase() === expected, `"${expected}"`),
  }
}

const m2_3: Mission = {
  id: 'c2m3',
  chapter: 2,
  codename: 'NRG-07',
  title: 'Classificar Níveis de Energia',
  before: [
    { who: 'raza', text: '(pelo alto-falante da câmera) Eu vejo luzes, Stark. Não vejo um míssil. Você tem até o fim da semana.' },
    { who: 'yinsen', text: 'Ele está olhando. Precisamos que tudo pareça trabalho no Jericho.' },
    { who: 'stark', text: 'Então o painel tem que ser rápido de ler. Uma palavra só, que diga tudo sobre a energia do reator.' },
  ],
  after: [
    { who: 'yinsen', text: 'Cinco palavras para cem números. Simples.' },
    { who: 'stark', text: 'Simples é o que funciona às três da manhã, numa caverna, com alguém apontando uma arma pra você.' },
  ],
  context:
    'O medidor do reator envia `energy_level`, um inteiro de porcentagem. O painel precisa reduzir isso a **uma única palavra**, para ser lida de relance enquanto os guardas observam.',
  problem:
    'Classifique `energy_level` e imprima **uma** destas palavras:\n\n```\n≥ 80          OPTIMAL\n50 a 79       NOMINAL\n20 a 49       LOW\n1 a 19        CRITICAL\n0 ou menos    DEPLETED\n```\n\nGuarde a palavra também na variável `energy_status` (str).',
  objective: 'Use if/elif/else para classificar energy_level em cinco faixas.',
  techDoc:
    '**MEDIDOR DE ENERGIA · NRG v0.7**\n\n```\nvariável       tipo   faixa\nenergy_level   int    -5 a 100 (leituras negativas = sensor saturado)\n```\n\nAs faixas não se sobrepõem. Os testes cobrem **todos os limites**: 80, 79, 50, 49, 20, 19, 1, 0.',
  concept: {
    title: 'if / elif / else',
    body:
      'Para várias faixas exclusivas, use uma cadeia `if`/`elif`/`else`. As condições são testadas **em ordem**, e só o primeiro bloco verdadeiro roda:\n\n```python\nif score >= 90:\n    grade = "A"\nelif score >= 70:\n    grade = "B"\nelse:\n    grade = "C"\n```\n\nComo a ordem importa, cada `elif` já sabe que as condições anteriores falharam: não precisa repetir `score < 90`.',
    fromC:
      '`elif` é o `else if` de C (em Python, `else if` é erro de sintaxe). Até o Python 3.10 não havia `switch`; hoje existe `match`, mas para faixas numéricas a cadeia de `elif` continua sendo o idioma certo.',
    example: 'score = 75\nif score >= 90:\n    print("A")\nelif score >= 70:\n    print("B")\nelse:\n    print("C")',
  },
  examples: EXAMPLES_CH1_2.c2m3,
  starterCode: '# NRG-07 · classificador de energia\n# Pré-carregado: energy_level (int, ex.: 64)\n\n',
  defaultPreset: { energy_level: 64 },
  tests: [100, 80, 79, 50, 49, 20, 19, 1, 0, -5].map(energyCase),
  hints: [
    'Uma cadeia `if` / `elif` / `else` testa condições em ordem e executa só a primeira verdadeira. Comece pela faixa mais alta.',
    'Se você começa testando `>= 80`, o próximo `elif` só é avaliado quando o valor é menor que 80. Por isso basta `>= 50`, sem repetir o limite de cima.',
    'Em cada ramo, atribua a palavra a `energy_status`. Depois da cadeia, um único `print(energy_status)` serve para todos os casos.',
  ],
  concepts: ['conditionals', 'comparison'],
  xp: 170,
  reward: { id: 'palladium', name: 'Núcleo de paládio', description: 'Extraído de mísseis. Brilha quando ligado.' },
  viz: 'reactor-energy',
  docs: ['conditionals', 'comparison'],
}

/* ------------------------------------------------------------------ */
/* 2.4 — alertas automáticos                                           */
/* ------------------------------------------------------------------ */

interface AlertIn {
  t: number
  c: number
  e: number
  d: number
  locked: boolean
}
const ALERT_ORDER = ['OVERHEAT', 'LOW POWER', 'INTRUSION']

function alertCase(a: AlertIn): TestCase {
  const exp: string[] = []
  if (a.t >= a.c) exp.push('OVERHEAT')
  if (a.e < 20) exp.push('LOW POWER')
  if (a.d < 10 && !a.locked) exp.push('INTRUSION')
  const label = `temp ${a.t}/${a.c}, energia ${a.e}%, guarda a ${a.d} m, porta ${a.locked ? 'trancada' : 'ABERTA'}  →  ${exp.length ? exp.join(' + ') : 'NOMINAL'}`
  return {
    label,
    preset: {
      reactor_temperature: a.t,
      critical_temperature: a.c,
      energy_level: a.e,
      guard_distance: a.d,
      door_locked: a.locked,
    },
    check: (r: RunResult) => {
      const got: string[] = []
      for (const l of outLines(r)) {
        const m = l.toUpperCase().match(/ALERT\s*:\s*(OVERHEAT|LOW\s+POWER|INTRUSION)/)
        if (m) got.push(m[1].replace(/\s+/, ' '))
      }
      const nominal = outLines(r).some((l) => /ALL SYSTEMS NOMINAL/i.test(l))
      const expTxt = exp.length ? exp.map((x) => `ALERT: ${x}`).join(', ') : 'ALL SYSTEMS NOMINAL'
      if (exp.length === 0) {
        if (got.length) return `Nenhum alerta deveria disparar aqui, mas saiu: ${got.map((g) => `ALERT: ${g}`).join(', ')}.`
        if (!nominal) return `Sem alertas, o painel deve imprimir \`ALL SYSTEMS NOMINAL\`.\nSaída:\n${showOut(r)}`
      } else {
        if (nominal) return `Com alertas ativos, \`ALL SYSTEMS NOMINAL\` não pode aparecer. Esperado: ${expTxt}.`
        const missing = exp.filter((x) => !got.includes(x))
        const extra = got.filter((x) => !exp.includes(x))
        if (missing.length || extra.length) {
          const parts = []
          if (missing.length) parts.push(`faltou ${missing.map((x) => `ALERT: ${x}`).join(', ')}`)
          if (extra.length) parts.push(`sobrou ${extra.map((x) => `ALERT: ${x}`).join(', ')}`)
          const elifHint = missing.length && got.length ? ' Se só o primeiro alerta aparece, suas condições estão numa cadeia `elif`: aqui cada uma é independente.' : ''
          return `Alertas: ${parts.join('; ')}. Esperado: ${expTxt}.${elifHint}`
        }
        const order = got.filter((g) => exp.includes(g))
        if (order.join() !== ALERT_ORDER.filter((x) => exp.includes(x)).join()) return `Os alertas estão certos, mas fora de ordem. Ordem do protocolo: OVERHEAT, LOW POWER, INTRUSION.`
        if (got.length !== new Set(got).size) return 'Algum alerta foi impresso mais de uma vez.'
      }
      return expectVar(r, 'alert_count', 'int', (v) => v === exp.length, String(exp.length))
    },
  }
}

const m2_4: Mission = {
  id: 'c2m4',
  chapter: 2,
  codename: 'ALRT-08',
  title: 'Alertas Automáticos',
  before: [
    { who: 'narrator', text: 'Passos no corredor. A porta de metal range. Os guardas fazem a ronda a cada poucas horas, e nunca no mesmo horário.' },
    { who: 'yinsen', text: 'Se eles virem o reator no seu peito antes da hora, acabou. Para nós dois.' },
    { who: 'stark', text: 'Então o sistema vigia tudo por mim: calor, energia e quem chega perto da porta. E grita só quando precisa.' },
  ],
  after: [
    { who: 'system', text: 'REATOR ARC MK I › ESTÁVEL · 3 GJ/s · protocolo de alertas ativo' },
    { who: 'yinsen', text: 'Isso... não é uma bateria.' },
    { who: 'stark', text: 'Não. Isso aguenta o meu coração por cinquenta vidas. Ou alimenta algo bem maior por quinze minutos.' },
    { who: 'yinsen', text: 'E o que é algo bem maior?' },
    { who: 'stark', text: 'Pegue os desenhos do Jericho. Vire do avesso. Vamos construir uma saída.' },
  ],
  context:
    'Cinco leituras chegam ao programa: `reactor_temperature`, `critical_temperature`, `energy_level` (%), `guard_distance` (metros do guarda mais próximo) e `door_locked`. O sistema de alertas precisa cobrir **todas** as situações ao mesmo tempo: várias coisas podem dar errado juntas.',
  problem:
    'Verifique cada condição **independentemente**, nesta ordem, imprimindo uma linha por alerta ativo:\n\n```\ntemperatura ≥ limite                        ALERT: OVERHEAT\nenergia abaixo de 20                        ALERT: LOW POWER\nguarda a menos de 10 m E porta destrancada  ALERT: INTRUSION\n```\n\nSe nenhum alerta disparar, imprima `ALL SYSTEMS NOMINAL`. A variável `alert_count` (int) deve terminar com o número de alertas disparados.',
  objective: 'Dispare todos os alertas aplicáveis, na ordem, conte-os em alert_count e imprima o estado nominal quando não houver nenhum.',
  techDoc:
    '**PROTOCOLO DE ALERTAS · ALRT v0.8**\n\n```\nvariável               tipo    ex.\nreactor_temperature    float   85\ncritical_temperature   float   90\nenergy_level           int     60\nguard_distance         float   50\ndoor_locked            bool    True\n```\n\nVários alertas podem disparar na mesma leitura. A ordem das linhas é fixa: OVERHEAT, LOW POWER, INTRUSION.',
  concept: {
    title: 'ifs independentes, contadores e truthiness',
    body:
      'Uma cadeia `if/elif` escolhe **um** caminho. Quando vários podem valer ao mesmo tempo, use `if`s **separados**:\n\n```python\ncount = 0\nif a:\n    count += 1\nif b:\n    count += 1\n```\n\nEm Python, todo valor tem "veracidade": `0`, `0.0`, `""`, `[]` e `None` são falsos; o resto é verdadeiro. Então `if not count:` significa "se count é zero".',
    fromC:
      'Igual a C: zero é falso. Mas em Python isso vale também para strings e listas vazias. E `count += 1` é o único jeito: não existe `count++`.',
    example: 'count = 0\nif 3 > 2:\n    count += 1\nif "abc":\n    count += 1\nif not 0:\n    count += 1\nprint(count)',
  },
  examples: EXAMPLES_CH1_2.c2m4,
  starterCode:
    '# ALRT-08 · protocolo de alertas\n# Pré-carregados: reactor_temperature, critical_temperature,\n#                 energy_level, guard_distance, door_locked\n\n',
  defaultPreset: { reactor_temperature: 85, critical_temperature: 90, energy_level: 60, guard_distance: 50, door_locked: true },
  tests: [
    alertCase({ t: 85, c: 90, e: 60, d: 50, locked: true }),
    alertCase({ t: 95, c: 90, e: 60, d: 50, locked: true }),
    alertCase({ t: 95, c: 90, e: 10, d: 5, locked: false }),
    alertCase({ t: 70, c: 90, e: 15, d: 5, locked: true }),
    alertCase({ t: 70, c: 90, e: 50, d: 9, locked: false }),
    alertCase({ t: 90, c: 90, e: 20, d: 10, locked: false }),
  ],
  hints: [
    'Aqui vários alertas podem valer ao mesmo tempo. Uma cadeia `if/elif` pararia no primeiro. Use um `if` separado para cada condição.',
    'Comece com `alert_count = 0` e, dentro de cada `if`, imprima o alerta e faça `alert_count += 1`. No fim, se `alert_count` continuar zero, o sistema está nominal.',
    'O alerta de intrusão tem duas condições juntas: distância menor que 10 **e** porta destrancada (`not door_locked`).',
  ],
  concepts: ['conditionals', 'booleans', 'logic'],
  xp: 200,
  reward: { id: 'arc-reactor', name: 'Reator arc em miniatura', description: '3 GJ/s num anel do tamanho de uma mão. Estável.' },
  viz: 'reactor-alerts',
  docs: ['conditionals', 'logic', 'truthiness'],
}

export const chapter2Missions: Mission[] = [m2_1, m2_2, m2_3, m2_4]
