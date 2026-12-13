// Capítulo 4: funções, escopo, módulos e exceções.
import type { Mission, TestCase } from '../types'
import { near, pyRepr } from '../../engine/checks'
import type { ProbeResult, PyValue, RunResult } from '../../engine/types'

/**
 * Chapter 4 tests call the player's functions directly (probes) and judge
 * what they return or raise.
 */

type Expect =
  | { value: PyValue; tol?: number }
  | { raises: string }
  /** The original argument must be unchanged after the call. */
  | { unchanged: PyValue }

interface Call {
  expr: string
  expect: Expect
  why?: string
}

function fnName(expr: string) {
  return expr.match(/^\(?\s*(?:lambda[^:]*:\s*\(?)?(\w+)\(/)?.[1] ?? expr.match(/(\w+)\(/)?.[1] ?? expr
}

function judge(call: Call, p: ProbeResult | undefined, r: RunResult): string | null {
  const shown = call.expr.replace(/^\(lambda r: \((.*), r\)\[1\]\)\((.*)\)$/, '$1 com r = $2')
  if (!p) return `O teste não conseguiu chamar \`${shown}\`.`
  if (p.exc === 'NameError' && /is not defined/.test(p.repr)) {
    const fn = fnName(call.expr)
    if (!r.vars[fn]) return `A função \`${fn}\` não foi definida. Use \`def ${fn}(...):\`.`
  }
  if ('raises' in call.expect) {
    if (p.exc === call.expect.raises) return null
    if (p.exc) return `\`${shown}\` levantou ${p.repr}, mas deveria levantar ${call.expect.raises}.`
    return `\`${shown}\` devolveu ${p.repr}, mas deveria levantar \`${call.expect.raises}\`${call.why ? ` (${call.why})` : ''}. Use \`raise ${call.expect.raises}("...")\`.`
  }
  if (p.exc) return `\`${shown}\` levantou uma exceção: ${p.repr}.${call.why ? ` Esperado: ${call.why}.` : ''}`
  const want = 'value' in call.expect ? call.expect.value : call.expect.unchanged
  const tol = 'value' in call.expect ? call.expect.tol : undefined
  const same = equal(p.value, want, tol ?? 1e-9) && (p.type !== 'NoneType' || want === null)
  if (same) return null
  if ('unchanged' in call.expect) return `A lista original foi modificada: depois de \`${shown}\` ela virou ${p.repr}, mas deveria continuar ${call.expr.match(/\)\((.*)\)$/)?.[1] ?? pyRepr(want)}. Crie uma lista nova em vez de alterar a recebida.`
  if (p.type === 'NoneType' && want !== null) {
    const printed = p.stdout?.trim()
    return `\`${shown}\` devolveu \`None\`.${printed ? ` Ela imprimiu "${printed.split('\n')[0]}", mas **imprimir não é devolver**: use \`return\`.` : ' Faltou o `return`.'}`
  }
  return `\`${shown}\` devolveu ${p.repr}, esperado ${pyRepr(want)}${call.why ? ` (${call.why})` : ''}.`
}

function equal(a: PyValue, b: PyValue, tol: number): boolean {
  if (typeof a === 'number' && typeof b === 'number') return near(a, b, tol)
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => equal(x, b[i], tol))
  return a === b
}

function probeCase(label: string, calls: Call[]): TestCase {
  const probes = Object.fromEntries(calls.map((c, i) => [`p${i}`, c.expr]))
  return {
    label,
    probes,
    check: (r) => {
      for (let i = 0; i < calls.length; i++) {
        const msg = judge(calls[i], r.probes[`p${i}`], r)
        if (msg) return msg
      }
      return null
    },
  }
}

/* ------------------------------------------------------------------ */
/* 4.1 — funções                                                       */
/* ------------------------------------------------------------------ */

const net = (c: number, w: number, l: number) => c * w * (1 - l / 100)

const m4_1: Mission = {
  id: 'c4m1',
  chapter: 4,
  codename: 'FUNC-13',
  title: 'Empacotar os Sistemas',
  before: [
    { who: 'stark', text: 'Olha esse código. O cálculo do reator está copiado em três lugares. Se eu corrigir um, esqueço os outros dois.' },
    { who: 'yinsen', text: 'Então escreva uma vez só.' },
    { who: 'stark', text: 'Exatamente. Uma função: entra coils, watts e perda, sai a potência. Quem chama não precisa saber como.' },
  ],
  after: [
    { who: 'yinsen', text: 'Agora qualquer parte da armadura pode perguntar ao reator como ele está.' },
    { who: 'stark', text: 'E o reator responde sempre do mesmo jeito. Confiabilidade é isso.' },
  ],
  context:
    'Os cálculos do reator que você escreveu nos capítulos 1 e 2 agora precisam ser usados por vários sistemas da armadura. Em vez de repetir o código, ele vira **funções** que recebem valores e **devolvem** respostas.',
  problem:
    'Defina duas funções:\n\n```python\npower_output(coils, watts, loss)\n```\nDevolve (com `return`) a potência líquida: `coils × watts × (1 − loss/100)`. Sem arredondar.\n\n```python\nreactor_status(temperature, critical)\n```\nDevolve a string `"CRITICAL"` se `temperature >= critical`, senão `"NORMAL"`.\n\nOs testes **chamam** as suas funções diretamente, por exemplo `power_output(8, 2.5, 12)` e conferem o valor devolvido. Imprimir não basta: é preciso `return`.',
  objective: 'Defina power_output e reactor_status com def e devolva os resultados com return.',
  techDoc:
    '**INTERFACE DOS SUBSISTEMAS**\n\n```\nchamada                        devolve\npower_output(8, 2.5, 12)       17.6\npower_output(10, 4.0, 0)       40.0\nreactor_status(85, 90)         "NORMAL"\nreactor_status(90, 90)         "CRITICAL"\n```\n\nO seu arquivo pode ter outras linhas (testes seus, prints). Os testes só olham o que as funções devolvem.',
  concept: {
    title: 'Funções: def, parâmetros e return',
    body:
      '```python\ndef area(width, height):\n    return width * height\n\nresult = area(3, 4)   # 12\n```\n\n- `def` cria a função; o bloco recuado é o corpo\n- os **parâmetros** recebem os valores passados na chamada\n- `return` devolve um valor e **encerra** a função\n- sem `return`, a função devolve `None`\n\nUma função pode ter vários `return`, um em cada caminho de um `if`.',
    fromC: 'Igual a uma função de C, sem declarar tipos: `def area(w, h):` em vez de `int area(int w, int h) {`. Não precisa de protótipo, mas a função precisa ser definida antes de ser **chamada** (o `def` é executado como qualquer outra linha).',
    example: 'def area(width, height):\n    return width * height\n\nprint(area(3, 4))\nprint(area(2.5, 2))',
  },
  examples: [
    {
      title: 'print × return',
      code: 'def shout(word):\n    print(word.upper())\n\ndef louder(word):\n    return word.upper()\n\na = shout("hey")\nb = louder("hey")\nprint("a =", a)\nprint("b =", b)',
      explain: '`shout` só mostra na tela e devolve `None`. `louder` **devolve** o valor, que pode ser guardado e reutilizado. Os testes deste capítulo olham o que é devolvido.',
    },
    {
      title: 'Vários return',
      code: 'def grade(score):\n    if score >= 90:\n        return "A"\n    if score >= 70:\n        return "B"\n    return "C"\n\nfor s in [95, 75, 10]:\n    print(s, grade(s))',
      explain: 'Assim que um `return` executa, a função termina. Por isso o segundo `if` não precisa de `elif`.',
    },
  ],
  starterCode: '# FUNC-13 · subsistemas como funções\n\ndef power_output(coils, watts, loss):\n    pass  # substitua pelo cálculo\n\n\n# teste você mesmo:\nprint(power_output(8, 2.5, 12))\n',
  tests: [
    probeCase('power_output(8, 2.5, 12) → 17.6 · power_output(10, 4.0, 0) → 40.0', [
      { expr: 'power_output(8, 2.5, 12)', expect: { value: net(8, 2.5, 12), tol: 1e-6 } },
      { expr: 'power_output(10, 4.0, 0)', expect: { value: 40, tol: 1e-6 } },
    ]),
    probeCase('power_output(12, 3.75, 20) → 36.0 · power_output(16, 1.2, 5) → 18.24', [
      { expr: 'power_output(12, 3.75, 20)', expect: { value: net(12, 3.75, 20), tol: 1e-6 } },
      { expr: 'power_output(16, 1.2, 5)', expect: { value: net(16, 1.2, 5), tol: 1e-6 } },
    ]),
    probeCase('reactor_status(85, 90) → "NORMAL" · (90, 90) → "CRITICAL"', [
      { expr: 'reactor_status(85, 90)', expect: { value: 'NORMAL' } },
      { expr: 'reactor_status(90, 90)', expect: { value: 'CRITICAL' }, why: 'no limite já é crítico' },
    ]),
    probeCase('reactor_status(130, 120) → "CRITICAL" · (40.5, 41) → "NORMAL"', [
      { expr: 'reactor_status(130, 120)', expect: { value: 'CRITICAL' } },
      { expr: 'reactor_status(40.5, 41)', expect: { value: 'NORMAL' } },
    ]),
  ],
  hints: [
    'Uma função começa com `def nome(parâmetros):` e o corpo vem recuado. O valor que ela entrega a quem chamou sai pelo `return`.',
    '`power_output` é uma única linha de cálculo com `return` na frente. `reactor_status` é um `if` com dois `return`, um para cada palavra.',
    'Estrutura: `def reactor_status(temperature, critical):` → `if temperature >= critical:` → `return "CRITICAL"` → (fora do if) `return "NORMAL"`.',
  ],
  concepts: ['functions'],
  xp: 200,
  reward: { id: 'wiring', name: 'Chicote de fios', description: 'Liga cada sistema ao reator.' },
  viz: 'circuit',
  docs: ['functions'],
}

/* ------------------------------------------------------------------ */
/* 4.2 — escopo, parâmetros padrão, não mutar                          */
/* ------------------------------------------------------------------ */

const m4_2: Mission = {
  id: 'c4m2',
  chapter: 4,
  codename: 'CAL-14',
  title: 'Calibrar os Sensores',
  before: [
    { who: 'yinsen', text: 'Os sensores do braço leem um pouco abaixo do real. Todos com o mesmo erro.' },
    { who: 'stark', text: 'Então a função de calibração soma um ajuste. Mas sem estragar as leituras originais: eu quero comparar antes e depois.' },
    { who: 'yinsen', text: 'E se ninguém informar o ajuste?' },
    { who: 'stark', text: 'Aí vale zero. Valor padrão. A função deve se virar com o que receber.' },
  ],
  after: [
    { who: 'yinsen', text: 'As leituras originais continuam intactas.' },
    { who: 'stark', text: 'Regra de oficina: nunca mexa no que não é seu. Funções também.' },
  ],
  context:
    'Cada sensor envia uma **lista** de leituras. Você vai escrever funções que trabalham com essa lista sem depender de variáveis de fora (tudo entra por parâmetro) e sem modificar a lista recebida.',
  problem:
    'Defina:\n\n```python\naverage(readings)\n```\nDevolve a média da lista. Para uma lista vazia, devolve `0.0`.\n\n```python\ncalibrate(readings, offset=0.0)\n```\nDevolve uma **lista nova** com `offset` somado a cada leitura. A lista original **não pode mudar**. Se `offset` não for passado, vale `0.0`.\n\nOs testes chamam as funções com listas diferentes e conferem que a original continua igual.',
  objective: 'Escreva average e calibrate usando só os parâmetros, com valor padrão e sem alterar a lista recebida.',
  techDoc:
    '**CALIBRAÇÃO · BRAÇO ESQUERDO**\n\n```\nchamada                          devolve\naverage([1.0, 2.0, 3.0])         2.0\naverage([])                      0.0\ncalibrate([1.0, 2.0], 0.5)       [1.5, 2.5]\ncalibrate([4.0])                 [4.0]\n```',
  concept: {
    title: 'Escopo, valores padrão e listas como argumento',
    body:
      'Variáveis criadas **dentro** de uma função são **locais**: só existem durante a chamada.\n\n```python\ndef f():\n    temp = 10      # local\n    return temp\n```\n\nParâmetros podem ter **valor padrão**:\n\n```python\ndef greet(name, title="Sr."):\n    return f"{title} {name}"\n\ngreet("Stark")             # "Sr. Stark"\ngreet("Stark", "Dr.")      # "Dr. Stark"\n```\n\nAtenção: uma lista passada como argumento é **o mesmo objeto** de fora. `readings.append(...)` dentro da função altera a lista de quem chamou. Para não alterar, crie uma lista nova.',
    fromC: 'Em C, passar um array é passar um ponteiro: a função pode alterar o original. Em Python é parecido para listas (o nome aponta para o mesmo objeto). Já números e strings são imutáveis, então não há esse risco com eles.',
    example: 'def add_one(values):\n    result = []\n    for v in values:\n        result.append(v + 1)\n    return result\n\noriginal = [1, 2, 3]\nnew = add_one(original)\nprint(original, new)',
  },
  examples: [
    {
      title: 'Alterando sem querer',
      code: 'def bad(values):\n    values.append(99)\n    return values\n\ndata = [1, 2]\nbad(data)\nprint(data)',
      explain: 'A função recebeu **a mesma lista** e a modificou. `data` mudou do lado de fora. É exatamente o que a calibração não pode fazer.',
    },
    {
      title: 'Variável local não vaza',
      code: 'def compute():\n    secret = 42\n    return secret * 2\n\nprint(compute())\ntry:\n    print(secret)\nexcept NameError as e:\n    print("NameError:", e)',
      explain: '`secret` só existe dentro de `compute`. Fora dela, o nome não está definido.',
    },
    {
      title: 'Valor padrão',
      code: 'def scale(values, factor=2):\n    return [v * factor for v in values]\n\nprint(scale([1, 2, 3]))\nprint(scale([1, 2, 3], 10))',
      explain: 'Sem o segundo argumento, `factor` vale 2. (A linha `[v * factor for v in values]` é uma *list comprehension*: um `for` que monta uma lista numa linha só.)',
    },
  ],
  starterCode: '# CAL-14 · calibração dos sensores do braço\n\n',
  tests: [
    probeCase('average([1.0, 2.0, 3.0]) → 2.0 · average([2.5]) → 2.5 · average([]) → 0.0', [
      { expr: 'average([1.0, 2.0, 3.0])', expect: { value: 2.0, tol: 1e-9 } },
      { expr: 'average([2.5])', expect: { value: 2.5, tol: 1e-9 } },
      { expr: 'average([])', expect: { value: 0.0 }, why: 'lista vazia devolve 0.0, sem dividir por zero' },
    ]),
    probeCase('calibrate([1.0, 2.0], 0.5) → [1.5, 2.5]', [{ expr: 'calibrate([1.0, 2.0], 0.5)', expect: { value: [1.5, 2.5], tol: 1e-9 } }]),
    probeCase('calibrate([4.0, 5.5]) usa offset padrão 0.0', [{ expr: 'calibrate([4.0, 5.5])', expect: { value: [4.0, 5.5], tol: 1e-9 } }]),
    probeCase('calibrate não altera a lista original', [{ expr: '(lambda r: (calibrate(r, 1.0), r)[1])([1.0, 2.0, 3.0])', expect: { unchanged: [1.0, 2.0, 3.0] } }]),
  ],
  hints: [
    'A média é `sum(lista) / len(lista)`, mas `len([])` é 0: trate a lista vazia antes, com um `if`. Valor padrão se escreve no `def`: `offset=0.0`.',
    'Em `calibrate`, crie `result = []` dentro da função, percorra `readings` e faça `result.append(r + offset)`. Devolva `result`, nunca altere `readings`.',
    'Estrutura: `def average(readings):` → `if not readings: return 0.0` → `return sum(readings) / len(readings)`.',
  ],
  concepts: ['scope', 'functions', 'lists'],
  xp: 210,
  reward: { id: 'gyro', name: 'Giroscópio de brinquedo', description: 'Do carrinho do filho de um guarda. Funciona.' },
  viz: 'circuit',
  docs: ['functions', 'scope'],
}

/* ------------------------------------------------------------------ */
/* 4.3 — módulos: math                                                  */
/* ------------------------------------------------------------------ */

const G = 9.81
const rad = (d: number) => (d * Math.PI) / 180
const dist = (v: number, a: number) => Math.round(((v * v * Math.sin(2 * rad(a))) / G) * 100) / 100
const flight = (v: number, a: number) => Math.round(((2 * v * Math.sin(rad(a))) / G) * 100) / 100

const m4_3: Mission = {
  id: 'c4m3',
  chapter: 4,
  codename: 'JUMP-15',
  title: 'Trajetória do Salto',
  before: [
    { who: 'stark', text: 'Os propulsores das botas não sustentam voo. Mas sustentam um salto. Um salto bem calculado.' },
    { who: 'yinsen', text: 'Você vai precisar de seno, cosseno… tudo isso de cabeça?' },
    { who: 'stark', text: 'De cabeça não. O Python já vem com uma oficina inteira de matemática. É só importar o módulo certo.' },
  ],
  after: [
    { who: 'yinsen', text: 'Quarenta e cinco graus é o ângulo do salto mais longo. Interessante.' },
    { who: 'stark', text: 'Física de colégio salvando a vida de um bilionário. Meus professores adorariam.' },
  ],
  context:
    'Os propulsores dão uma velocidade inicial ao salto. Com a velocidade e o ângulo de lançamento, a física de projéteis diz a distância e o tempo no ar. As funções trigonométricas estão no módulo **math**.',
  problem:
    'Use `import math` e defina (g = 9.81 m/s²):\n\n```python\njump_distance(speed, angle_deg)\n```\nDistância = speed² × sin(2θ) / g\n\n```python\nflight_time(speed, angle_deg)\n```\nTempo = 2 × speed × sin(θ) / g\n\nO ângulo chega em **graus**, mas `math.sin` trabalha em **radianos**: converta com `math.radians`. Devolva os dois resultados arredondados com `round(valor, 2)`.',
  objective: 'Importe math e escreva jump_distance e flight_time convertendo graus para radianos.',
  techDoc:
    '**PROPULSORES DAS BOTAS · MK I**\n\n```\nchamada                     devolve\njump_distance(12, 45)       14.68\nflight_time(12, 45)         1.73\njump_distance(10, 30)       8.83\n```\n\nθ em graus → radianos: `math.radians(θ)`.',
  concept: {
    title: 'Módulos e import',
    body:
      'Um **módulo** é um arquivo de código pronto. A biblioteca padrão do Python tem centenas:\n\n```python\nimport math\nmath.sqrt(16)        # 4.0\nmath.pi              # 3.14159…\nmath.sin(math.radians(30))   # 0.5\n```\n\nOutras formas:\n\n```python\nfrom math import sqrt, pi   # traz só esses nomes\nimport statistics as st     # apelido\n```\n\nO `import` costuma ficar no topo do arquivo.',
    fromC: '`import math` é o `#include <math.h>` sem precisar linkar com `-lm`. A diferença: os nomes ficam dentro do módulo (`math.sin`), evitando colisões; `from math import sin` traz o nome para o seu arquivo.',
    example: 'import math\nprint(math.sqrt(2))\nprint(math.degrees(math.pi))\nprint(round(math.sin(math.radians(30)), 2))',
  },
  examples: [
    {
      title: 'Graus × radianos',
      code: 'import math\nprint(math.sin(90))\nprint(math.sin(math.radians(90)))',
      explain: '`math.sin(90)` interpreta 90 como **radianos** e dá um número estranho. Convertendo, `sin(90°)` = 1.0.',
    },
    {
      title: 'from … import e round',
      code: 'from math import hypot, pi\nprint(hypot(3, 4))\nprint(round(pi, 2), round(2.71828, 3))',
      explain: '`from math import hypot` permite chamar `hypot` sem o prefixo. `round(x, n)` arredonda para n casas.',
    },
    {
      title: 'Outros módulos da biblioteca padrão',
      code: 'import statistics, random\nprint(statistics.mean([2, 4, 9]))\nrandom.seed(1)\nprint(random.randint(1, 6))',
      explain: '`statistics` tem média, mediana e desvio padrão; `random` gera números aleatórios. Tudo vem com o Python.',
    },
  ],
  starterCode: '# JUMP-15 · balística do salto\n\nG = 9.81\n\n',
  tests: [
    probeCase('jump_distance(12, 45) → 14.68 · flight_time(12, 45) → 1.73', [
      { expr: 'jump_distance(12, 45)', expect: { value: dist(12, 45), tol: 0.0051 } },
      { expr: 'flight_time(12, 45)', expect: { value: flight(12, 45), tol: 0.0051 } },
    ]),
    probeCase(`jump_distance(10, 30) → ${dist(10, 30)} · flight_time(10, 30) → ${flight(10, 30)}`, [
      { expr: 'jump_distance(10, 30)', expect: { value: dist(10, 30), tol: 0.0051 } },
      { expr: 'flight_time(10, 30)', expect: { value: flight(10, 30), tol: 0.0051 } },
    ]),
    probeCase(`jump_distance(20, 60) → ${dist(20, 60)} · flight_time(7.5, 80) → ${flight(7.5, 80)}`, [
      { expr: 'jump_distance(20, 60)', expect: { value: dist(20, 60), tol: 0.0051 }, why: 'ângulo em graus, convertido com math.radians' },
      { expr: 'flight_time(7.5, 80)', expect: { value: flight(7.5, 80), tol: 0.0051 } },
    ]),
  ],
  hints: [
    'Coloque `import math` no topo. Depois, dentro das funções, `math.sin(...)` e `math.radians(...)` ficam disponíveis.',
    'Primeiro converta: `theta = math.radians(angle_deg)`. Depois aplique a fórmula com `speed ** 2` e `math.sin(2 * theta)`.',
    'Estrutura: `def jump_distance(speed, angle_deg):` → `theta = math.radians(angle_deg)` → `return round(speed ** 2 * math.sin(2 * theta) / G, 2)`.',
  ],
  concepts: ['modules', 'functions', 'arithmetic'],
  xp: 210,
  reward: { id: 'boots', name: 'Propulsores das botas', description: 'Dois maçaricos e muita coragem.' },
  viz: 'circuit',
  docs: ['modules', 'functions'],
}

/* ------------------------------------------------------------------ */
/* 4.4 — exceções                                                       */
/* ------------------------------------------------------------------ */

const m4_4: Mission = {
  id: 'c4m4',
  chapter: 4,
  codename: 'EXC-16',
  title: 'Sensores à Prova de Falhas',
  before: [
    { who: 'narrator', text: 'Uma faísca. O sensor de pressão do peitoral envia "ERR" em vez de um número, e o programa inteiro para.' },
    { who: 'yinsen', text: 'Um sensor ruim derrubou tudo.' },
    { who: 'stark', text: 'No meio da fuga isso me mata. O sistema tem que tropeçar, se levantar e continuar.' },
    { who: 'stark', text: 'try, except. Prever o erro e decidir o que fazer com ele.' },
  ],
  after: [
    { who: 'system', text: 'SUBSISTEMAS INTEGRADOS › leituras inválidas são descartadas sem interromper o sistema' },
    { who: 'yinsen', text: 'Ele erra e continua. Como nós dois.' },
    { who: 'stark', text: 'Como nós dois. Só que ele vai sair daqui primeiro, e nos levar junto.' },
  ],
  context:
    'Os sensores enviam leituras como texto, e às vezes chega lixo: `"ERR"`, `""`, `"12,5"`. Uma conversão com `float()` nesses casos levanta `ValueError` e derrubaria o programa inteiro. Você vai **capturar** esses erros. E, quando uma leitura for fisicamente impossível, vai **levantar** um erro de propósito.',
  problem:
    'Defina três funções:\n\n```python\nparse_reading(text)\n```\nDevolve `float(text)`. Se a conversão falhar, devolve `None` (sem deixar o erro escapar).\n\n```python\nread_all(texts)\n```\nRecebe uma lista de textos e devolve a lista só com as leituras válidas, já como float, na ordem.\n\n```python\ncheck_pressure(p)\n```\nSe `p` for negativo, **levanta** `ValueError`. Senão, devolve `p`.',
  objective: 'Use try/except para tolerar leituras inválidas e raise para rejeitar pressões impossíveis.',
  techDoc:
    '**SENSORES DO PEITORAL**\n\n```\nchamada                                   devolve\nparse_reading("12.5")                     12.5\nparse_reading("ERR")                      None\nread_all(["1.5", "x", "2", ""])           [1.5, 2.0]\ncheck_pressure(3.2)                       3.2\ncheck_pressure(-1)                        ValueError\n```',
  concept: {
    title: 'Exceções: try, except e raise',
    body:
      'Quando algo dá errado, o Python **levanta** uma exceção. Você pode capturá-la:\n\n```python\ntry:\n    value = float(text)\nexcept ValueError:\n    value = None\n```\n\nSe o bloco `try` funcionar, o `except` é ignorado. Se levantar `ValueError`, o `except` roda e o programa **continua**.\n\nVocê também pode levantar um erro de propósito:\n\n```python\nif speed < 0:\n    raise ValueError("velocidade negativa")\n```\n\nCapture só os erros que você espera (`except ValueError`, não um `except` vazio): erros inesperados devem aparecer.',
    fromC: 'C não tem exceções: você devolveria um código de erro (`-1`, `NULL`) e checaria com `if` depois de cada chamada. Em Python o erro **sobe** sozinho até alguém capturar; quem não captura, para o programa com traceback.',
    example: 'for text in ["3.5", "ERR", "7"]:\n    try:\n        print(float(text) * 2)\n    except ValueError:\n        print("leitura inválida:", text)',
  },
  examples: [
    {
      title: 'O programa continua',
      code: 'def safe_int(text):\n    try:\n        return int(text)\n    except ValueError:\n        return None\n\nprint(safe_int("42"), safe_int("4x2"))\nprint("ainda rodando")',
      explain: 'O `return None` no `except` substitui o erro por um valor combinado. O programa segue normalmente.',
    },
    {
      title: 'Levantando um erro',
      code: 'def set_angle(a):\n    if a > 180:\n        raise ValueError("ângulo impossível")\n    return a\n\nprint(set_angle(90))\ntry:\n    set_angle(270)\nexcept ValueError as e:\n    print("rejeitado:", e)',
      explain: '`raise` interrompe a função na hora. Quem chamou decide se captura (`except ValueError as e` dá acesso à mensagem).',
    },
    {
      title: 'Filtrando uma lista',
      code: 'raw = ["1", "dois", "3"]\nnums = []\nfor t in raw:\n    try:\n        nums.append(int(t))\n    except ValueError:\n        pass\nprint(nums)',
      explain: '`pass` não faz nada: aqui significa "ignore esta leitura e siga para a próxima".',
    },
  ],
  starterCode: '# EXC-16 · sensores tolerantes a falhas\n\n',
  tests: [
    probeCase('parse_reading("12.5") → 12.5 · parse_reading("ERR") → None · parse_reading("") → None', [
      { expr: 'parse_reading("12.5")', expect: { value: 12.5 } },
      { expr: 'parse_reading("ERR")', expect: { value: null }, why: 'texto inválido devolve None' },
      { expr: 'parse_reading("")', expect: { value: null } },
    ]),
    probeCase('read_all(["1.5", "x", "2", ""]) → [1.5, 2.0] · read_all(["12,5", "-3"]) → [-3.0]', [
      { expr: 'read_all(["1.5", "x", "2", ""])', expect: { value: [1.5, 2.0] } },
      { expr: 'read_all(["12,5", "-3"])', expect: { value: [-3.0] }, why: '"12,5" usa vírgula e é inválido' },
    ]),
    probeCase('check_pressure(3.2) → 3.2 · check_pressure(0) → 0', [
      { expr: 'check_pressure(3.2)', expect: { value: 3.2 } },
      { expr: 'check_pressure(0)', expect: { value: 0 } },
    ]),
    probeCase('check_pressure(-1) levanta ValueError', [{ expr: 'check_pressure(-1)', expect: { raises: 'ValueError' }, why: 'pressão negativa é impossível' }]),
  ],
  hints: [
    'O que pode falhar vai dentro do `try:`. O que fazer quando falhar vai no `except ValueError:`. Para levantar: `raise ValueError("mensagem")`.',
    '`read_all` pode reaproveitar `parse_reading`: chame-a para cada texto e só adicione ao resultado quando o valor não for `None` (use `is not None`, porque `0.0` também é falso).',
    'Estrutura: `def parse_reading(text):` → `try: return float(text)` → `except ValueError: return None`.',
  ],
  concepts: ['exceptions', 'functions', 'lists'],
  xp: 230,
  reward: { id: 'fuse', name: 'Fusíveis de reserva', description: 'Quando um queima, o sistema segue.' },
  viz: 'circuit',
  docs: ['exceptions', 'functions'],
}

export const chapter4Missions: Mission[] = [m4_1, m4_2, m4_3, m4_4]
