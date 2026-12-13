// Capítulo 1: variáveis, tipos, print, input, conversão e aritmética.
import { EXAMPLES_CH1_2 } from '../examples/ch1-2'
import type { Mission } from '../types'
import { expectVar, near, numberAfter, outLines, showOut } from '../../engine/checks'
import type { RunResult } from '../../engine/types'

/* ------------------------------------------------------------------ */
/* 1.1 — identificar componentes                                       */
/* ------------------------------------------------------------------ */

const m1_1: Mission = {
  id: 'c1m1',
  chapter: 1,
  codename: 'SCAN-01',
  title: 'Identificar Componentes',
  before: [
    { who: 'narrator', text: 'Dia 1. A bateria de carro ligada ao seu peito zumbe baixo. Cada batida do coração lembra que há estilhaços tentando chegar lá.' },
    { who: 'yinsen', text: 'Eles trouxeram caixas com o seu nome gravado. Armas da Stark Industries. Querem que você monte o Jericho aqui dentro.' },
    { who: 'stark', text: 'Então vamos ver com o que estamos trabalhando. Antes de construir qualquer coisa, eu catalogo.' },
    { who: 'yinsen', text: 'Aquele computador só tem um interpretador Python. Sem rede, sem manual, sem ninguém do outro lado.' },
    { who: 'stark', text: 'Python serve. Primeiro componente: a bateria que está me mantendo vivo.' },
  ],
  after: [
    { who: 'system', text: 'INVENTÁRIO › 1 componente registrado: car battery · 12 V · carga 38%' },
    { who: 'yinsen', text: 'Doze volts e trinta e oito por cento. Isso não dura muito, Stark.' },
    { who: 'stark', text: 'Então o relógio está correndo. Ótimo. Eu trabalho melhor com prazo.' },
  ],
  context:
    'O scanner da bancada leu a bateria automotiva ligada ao eletroímã no seu peito. Mas a estação não guarda nada que não esteja numa **variável**: se a leitura não for registrada, ela some.',
  problem:
    'O módulo de inventário procura quatro nomes na memória do programa, cada um com um **tipo** específico. Se o tipo estiver errado (um número escrito como texto, por exemplo), o inventário rejeita o registro.\n\nDepois, o operador precisa ver na tela o nome do componente e a tensão.',
  objective: 'Registre as quatro propriedades da bateria em variáveis com os tipos certos e exiba o nome e a tensão com print.',
  techDoc:
    '**FICHA DO SCANNER · BANCADA 01**\n\n```\nCAMPO        NOME NA MEMÓRIA   TIPO    LEITURA\ncomponente   component         str     car battery\ntensão (V)   voltage           int     12\ncarga        charge            float   0.38  (38% como fração)\nfuncional    functional        bool    sim\n```\n\nO inventário confere **nome, tipo e valor** de cada variável quando o programa termina. A saída precisa conter o nome do componente e a tensão.',
  concept: {
    title: 'Variáveis, tipos e print',
    body:
      'Em Python, uma variável nasce na primeira atribuição. Não existe declaração: o **valor** carrega o tipo.\n\n```python\nvoltage = 12        # int\ncharge = 0.38       # float\ncomponent = "car battery"   # str\nfunctional = True   # bool (com maiúscula!)\n```\n\n`type(x)` revela o tipo em tempo de execução. `print` aceita vários argumentos e separa com espaço:\n\n```python\nprint(component, voltage)   # car battery 12\nprint("tensão:", voltage, "V")\n```\n\nO mesmo nome pode depois receber um valor de outro tipo. Python deixa (tipagem dinâmica), mas o inventário desta missão não.',
    fromC:
      '`int voltage = 12;` vira `voltage = 12`. Sem `;`, sem declaração de tipo. Strings são objetos de verdade, não `char[]`; não há `\\0` nem tamanho fixo. `print` já adiciona `\\n` no final, como um `puts`.',
    example: 'voltage = 12\ncharge = 0.38\nprint(type(voltage), type(charge))\nprint("tensão:", voltage, "V")',
  },
  examples: EXAMPLES_CH1_2.c1m1,
  starterCode:
    '# STARK INDUSTRIES · OFFLINE ENGINEERING WORKSTATION\n# Inventário · leitura do scanner na bancada 01\n#\n# Em Python não se declara o tipo: o valor define o tipo.\n#   nome = valor\n\n# registre aqui as propriedades da bateria\n\n',
  tests: [
    {
      label: 'inventário confere as 4 variáveis e a saída',
      check: (r) =>
        expectVar(r, 'component', 'str', (v) => typeof v === 'string' && /battery/i.test(v), '"car battery"') ??
        expectVar(r, 'voltage', 'int', (v) => v === 12, '12') ??
        expectVar(r, 'charge', 'float', (v) => typeof v === 'number' && near(v, 0.38), '0.38 (38% escrito como fração)') ??
        expectVar(r, 'functional', 'bool', (v) => v === true, 'True') ??
        checkPrinted(r),
    },
  ],
  hints: [
    'Uma atribuição é `nome = valor`. O tipo vem do jeito que o valor é escrito: `12` é int, `12.0` é float, `"12"` é str, `True` é bool.',
    'São quatro linhas de atribuição, uma por campo da ficha, com os nomes exatamente como na coluna "NOME NA MEMÓRIA". A carga de 38% vira a fração `0.38`.',
    'Para a saída, um `print` com dois argumentos resolve: o nome do componente e a tensão. Se ficar em dúvida sobre um tipo, rode `print(type(charge))`.',
  ],
  concepts: ['variables', 'types', 'print'],
  xp: 100,
  reward: { id: 'battery', name: 'Bateria automotiva 12V', description: 'Mantém o eletroímã no seu peito. Por enquanto.' },
  viz: 'scanner',
  docs: ['variables', 'types', 'print'],
}

function checkPrinted(r: RunResult): string | null {
  const comp = String(r.vars.component?.value ?? '')
  const out = r.stdout
  if (!out.trim()) return 'O inventário está certo, mas nada apareceu na tela. Use `print(...)` para exibir o nome e a tensão.'
  if (!out.toLowerCase().includes(comp.toLowerCase())) return `A saída não mostra o nome do componente ("${comp}").\nSaída:\n${showOut(r)}`
  if (!/(^|\D)12(\D|$)/.test(out)) return `A saída não mostra a tensão (12).\nSaída:\n${showOut(r)}`
  return null
}

/* ------------------------------------------------------------------ */
/* 1.2 — registrar informações                                         */
/* ------------------------------------------------------------------ */

function registered(part: string, origin: string) {
  return (r: RunResult): string | null => {
    if (r.inputCalls < 2) return `O programa leu só ${r.inputCalls} valor(es) com \`input()\`. São dois: a peça e a origem.`
    if (r.unusedInputs > 0) return 'Sobrou entrada sem ler.'
    const want = `REGISTERED: ${part} (${origin})`
    const lines = outLines(r)
    if (lines.some((l) => l.endsWith(want))) return null
    const close = lines.find((l) => /REGISTERED/i.test(l))
    if (close) return `Linha impressa:\n› ${close}\nEsperado (exatamente):\n› ${want}`
    return `Nenhuma linha de registro encontrada. Esperado:\n› ${want}\nSaída:\n${showOut(r)}`
  }
}

const m1_2: Mission = {
  id: 'c1m2',
  chapter: 1,
  codename: 'LOG-02',
  title: 'Registrar Informações',
  before: [
    { who: 'narrator', text: 'Yinsen arrasta caixotes para perto da bancada. Metal amassado, cabos, um rádio de carro, o casco de um míssil com o seu logotipo.' },
    { who: 'yinsen', text: 'Este veio de um míssil. Este, de um rádio. Este eu nem sei.' },
    { who: 'stark', text: 'Vou deixar o terminal perguntar. Você responde, ele registra. Um por vez.' },
    { who: 'system', text: 'MODO DE ENTRADA ATIVADO › leitura via teclado (stdin)' },
  ],
  after: [
    { who: 'yinsen', text: 'Você fala com a máquina como se ela fosse gente.' },
    { who: 'stark', text: 'Ela me entende melhor do que a maioria das pessoas. E não pergunta como eu estou.' },
  ],
  context: 'Cada peça que Yinsen traz precisa entrar no registro: o que é e de onde veio. Quem digita é ele; o programa precisa **perguntar** e **montar a linha do registro**.',
  problem:
    'O programa deve ler dois valores do teclado, nesta ordem:\n\n1. o nome da peça\n2. a origem da peça\n\nE imprimir uma linha exatamente neste formato:\n\n```\nREGISTERED: <peça> (<origem>)\n```\n\nOs testes vão digitar várias peças diferentes. O programa precisa funcionar para qualquer uma.',
  objective: 'Leia a peça e a origem com input() e imprima a linha de registro no formato exato.',
  techDoc:
    '**PROTOCOLO DE REGISTRO · LOG v0.2**\n\n```\nentrada 1  nome da peça     ex.: Jericho missile casing\nentrada 2  origem           ex.: Stark Industries\nsaída      REGISTERED: Jericho missile casing (Stark Industries)\n```\n\nO texto da pergunta (o argumento do `input`) é livre e aparece no terminal, mas não conta para o registro.\n\n**Modo EXECUTAR:** os valores digitados vêm do campo **STDIN**, um por linha.',
  concept: {
    title: 'input() e montagem de texto',
    body:
      '`input(prompt)` mostra o prompt, espera uma linha e a devolve **sempre como str**:\n\n```python\npart = input("Peça: ")\n```\n\nPara montar texto há três jeitos:\n\n```python\nprint("REG: " + part)        # concatenação com +\nprint("REG:", part)          # vírgula: insere espaço\nprint(f"REG: {part}!")       # f-string: o mais usado\n```\n\nNa f-string, tudo entre `{ }` é avaliado como expressão Python e inserido no texto.',
    fromC:
      '`input()` é o `fgets` sem o `\\n` final e sem buffer para gerenciar. `+` entre strings cria uma string nova (nada de `strcat` e estouro de buffer). A f-string é o `printf` moderno: `f"{x}"` ≈ `printf("%d", x)`.',
    example: 'part = input("Peça: ")\norigin = input("Origem: ")\nprint(f"peça={part}, origem={origin}")',
    exampleInputs: ["rádio de carro", "Stark Industries"],
  },
  examples: EXAMPLES_CH1_2.c1m2,
  starterCode: '# LOG v0.2 · registro de peças\n# Yinsen digita; o programa pergunta e registra.\n\n',
  defaultInputs: ['Jericho missile casing', 'Stark Industries'],
  tests: [
    { label: 'peça "Jericho missile casing", origem "Stark Industries"', inputs: ['Jericho missile casing', 'Stark Industries'], check: registered('Jericho missile casing', 'Stark Industries') },
    { label: 'peça "copper wire", origem "car radio"', inputs: ['copper wire', 'car radio'], check: registered('copper wire', 'car radio') },
    { label: 'peça "palladium", origem "missile guidance unit"', inputs: ['palladium', 'missile guidance unit'], check: registered('palladium', 'missile guidance unit') },
  ],
  hints: [
    '`input()` lê uma linha do teclado e devolve uma string. Guarde o resultado numa variável: `x = input("pergunta: ")`.',
    'São duas leituras, em ordem: primeiro a peça, depois a origem. Com as duas variáveis prontas, monte a frase. Uma f-string deixa isso legível: `f"...{variavel}..."`.',
    'Compare o seu texto com o formato caractere por caractere: `REGISTERED: `, a peça, um espaço, `(`, a origem, `)`. Os parênteses fazem parte do texto.',
  ],
  concepts: ['input', 'print', 'variables'],
  xp: 120,
  reward: { id: 'jericho', name: 'Carcaça de míssil Jericho', description: 'Seu próprio míssil. Agora sucata útil.' },
  viz: 'manifest',
  docs: ['input', 'fstrings'],
}

/* ------------------------------------------------------------------ */
/* 1.3 — calcular energia disponível                                   */
/* ------------------------------------------------------------------ */

function energyCase(v: number, ah: number, w: number) {
  const energy = v * ah
  const minutes = Math.floor((energy * 60) / w + 1e-9)
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return {
    label: `${v} V · ${ah} Ah · eletroímã ${w} W  →  ${+energy.toFixed(2)} Wh, ${h}h ${m}min`,
    inputs: [String(v), String(ah), String(w)],
    check: (r: RunResult): string | null => {
      if (r.inputCalls !== 3) return `O programa leu ${r.inputCalls} valor(es). São três: tensão, capacidade e consumo.`
      const e = numberAfter(r, 'ENERGY')
      if (e === null) return `Linha \`ENERGY: ... Wh\` não encontrada.\nSaída:\n${showOut(r)}`
      if (!near(e, energy, 0.01)) return `ENERGY mostrou ${e}, mas ${v} V × ${ah} Ah = ${+energy.toFixed(2)} Wh.`
      const line = outLines(r).find((l) => /AUTONOMY/i.test(l))
      if (!line) return `Linha \`AUTONOMY: <h>h <m>min\` não encontrada.\nSaída:\n${showOut(r)}`
      const mm = line.match(/(\d+)\s*h\s*(\d+)\s*min/i)
      if (!mm) return `A linha de autonomia está fora do formato \`AUTONOMY: <h>h <m>min\`:\n› ${line}`
      const gh = +mm[1]
      const gm = +mm[2]
      if (gh !== h || gm !== m) {
        const why =
          gh * 60 + gm === minutes
            ? ''
            : ` Total de minutos = ${+energy.toFixed(2)} × 60 / ${w} = ${((energy * 60) / w).toFixed(2)}, truncado para ${minutes}.`
        return `Autonomia mostrada: ${gh}h ${gm}min. Esperado: ${h}h ${m}min.${why} Horas = minutos // 60; resto = minutos % 60.`
      }
      return null
    },
  }
}

const m1_3: Mission = {
  id: 'c1m3',
  chapter: 1,
  codename: 'PWR-03',
  title: 'Calcular Energia Disponível',
  before: [
    { who: 'yinsen', text: 'A bateria precisa ser trocada a cada poucas horas. Quanto tempo nós temos entre uma troca e outra?' },
    { who: 'stark', text: 'Energia é tensão vezes capacidade. Tempo é energia dividida pelo consumo. A máquina faz a conta, eu faço os planos.' },
    { who: 'yinsen', text: 'Os números estão no multímetro. Eu leio, você programa.' },
  ],
  after: [
    { who: 'stark', text: 'Quinze horas. Isso não é uma bateria, é uma sentença.' },
    { who: 'yinsen', text: 'Então construa algo melhor.' },
    { who: 'stark', text: 'Paládio. Tem paládio dentro desses mísseis. E eu sei exatamente o que fazer com ele.' },
  ],
  context: 'Yinsen lê três números no multímetro e os digita no terminal. Você precisa saber quanta energia a bateria ainda guarda e **por quanto tempo** ela mantém o eletroímã ligado.',
  problem:
    'Leia três valores, nesta ordem:\n\n1. tensão em volts (inteiro)\n2. capacidade em ampère-hora (pode ter casas decimais)\n3. consumo do eletroímã em watts (inteiro)\n\nCalcule:\n\n- energia (Wh) = tensão × capacidade\n- autonomia em minutos = energia × 60 / consumo, **truncada para inteiro**\n\nE imprima:\n\n```\nENERGY: <energia> Wh\nAUTONOMY: <horas>h <minutos>min\n```',
  objective: 'Converta as três leituras para número, calcule energia e autonomia e imprima as duas linhas.',
  techDoc:
    '**MULTÍMETRO · LEITURA DA BATERIA**\n\n```\nentrada  grandeza      unidade  tipo esperado\n1        tensão        V        inteiro   ex.: 12\n2        capacidade    Ah       decimal   ex.: 45 ou 60.5\n3        consumo       W        inteiro   ex.: 35\n```\n\nExemplo: 12 V, 45 Ah, 35 W\n\n```\nENERGY: 540.0 Wh\nAUTONOMY: 15h 25min\n```\n\n(540 × 60 / 35 = 925,7 min → 925 min → 15 h e 25 min.)',
  concept: {
    title: 'Conversão de tipos e operadores aritméticos',
    body:
      '`input()` devolve texto. Para fazer contas, converta:\n\n```python\nvoltage = int(input())      # "12"   -> 12\ncapacity = float(input())   # "60.5" -> 60.5\n```\n\nOperadores:\n\n```python\n7 / 2    # 3.5   divisão SEMPRE dá float\n7 // 2   # 3     divisão inteira (arredonda para baixo)\n7 % 2    # 1     resto\n2 ** 10  # 1024  potência\nint(9.9) # 9     trunca\n```',
    fromC:
      'Cuidado: em C, `7 / 2` entre ints dá `3`. Em Python dá `3.5`. Para o comportamento de C use `//`. E não há `atoi` silencioso: `int("abc")` levanta `ValueError`. Inteiros em Python não estouram: não existe `INT_MAX`.',
    example: 'total = 925\nprint(total // 60, "h", total % 60, "min")\nprint(7 / 2, 7 // 2, 2 ** 10)',
  },
  examples: EXAMPLES_CH1_2.c1m3,
  starterCode: '# PWR-03 · autonomia da bateria\n# Yinsen digita: tensão (V), capacidade (Ah), consumo (W)\n\n',
  defaultInputs: ['12', '45', '35'],
  tests: [energyCase(12, 45, 35), energyCase(12, 60.5, 40), energyCase(24, 10, 7), energyCase(12, 7.2, 50)],
  hints: [
    'Tudo que vem de `input()` é texto. `"12" * "45"` não é conta: converta cada leitura com `int(...)` ou `float(...)` antes.',
    'A capacidade pode ter casas decimais, então ela pede `float`. Para os minutos inteiros, `int(...)` trunca. Para separar horas e minutos, `//` e `%` por 60.',
    'Estrutura: três leituras convertidas → `energy = ...` → `minutes = int(...)` → `hours = minutes // 60` e `rest = minutes % 60` → dois `print` com f-strings.',
  ],
  concepts: ['conversion', 'arithmetic', 'input', 'types', 'variables'],
  xp: 150,
  reward: { id: 'multimeter', name: 'Multímetro improvisado', description: 'Fios, um ponteiro e muita fé.' },
  viz: 'battery',
  docs: ['conversion', 'arithmetic', 'input'],
}

/* ------------------------------------------------------------------ */
/* 1.4 — inicializar o monitoramento                                   */
/* ------------------------------------------------------------------ */

function monitorCase(coils: number, watts: number, loss: number) {
  const net = coils * watts * (1 - loss / 100)
  const shown = net.toFixed(1)
  return {
    label: `${coils} bobinas × ${watts} W, perda ${loss}%  →  OUTPUT: ${shown} W`,
    inputs: [String(coils), String(watts), String(loss)],
    check: (r: RunResult): string | null => {
      const line = outLines(r).find((l) => /OUTPUT/i.test(l))
      if (!line) return `Linha \`OUTPUT: <valor> W\` não encontrada.\nSaída:\n${showOut(r)}`
      const m = line.match(/OUTPUT\s*:\s*(-?\d+(?:\.\d+)?)\s*W/i)
      if (!m) return `Formato da linha: \`OUTPUT: <valor> W\`. Recebido:\n› ${line}`
      const got = parseFloat(m[1])
      if (!near(got, net, 0.051)) return `OUTPUT mostrou ${m[1]}, mas ${coils} × ${watts} × (1 − ${loss}/100) = ${net.toFixed(3)}.`
      if (!/^-?\d+\.\d$/.test(m[1])) return `O valor está certo (${m[1]}), mas o painel exige exatamente 1 casa decimal: ${shown}. Uma f-string com \`:.1f\` formata assim.`
      const mon = expectVar(r, 'monitor_online', 'bool', (v) => v === true, 'True')
      if (mon) return mon
      if (!outLines(r).some((l) => /MONITOR\s*:\s*ONLINE/i.test(l))) return 'Falta a linha `MONITOR: ONLINE` na saída.'
      return null
    },
  }
}

const m1_4: Mission = {
  id: 'c1m4',
  chapter: 1,
  codename: 'MON-04',
  title: 'Inicializar o Monitoramento',
  before: [
    { who: 'narrator', text: 'Noite. A forja estala. Sobre a bancada, um anel de cobre enrolado à mão espera o paládio.' },
    { who: 'stark', text: 'Um reator arc em miniatura. Anel de bobinas, núcleo de paládio. Mas antes de ligar qualquer coisa eu preciso de telemetria.' },
    { who: 'yinsen', text: 'E o que exatamente você precisa medir?' },
    { who: 'stark', text: 'Quanta potência sai do anel depois das perdas. Se o número estiver errado, a gente descobre do jeito mais quente possível.' },
  ],
  after: [
    { who: 'system', text: 'TELEMETRIA ONLINE › monitor do anel de bobinas ativo' },
    { who: 'yinsen', text: 'Agora a máquina vê o que você vê.' },
    { who: 'stark', text: 'Agora vamos dar um coração para ela.' },
  ],
  context: 'O anel tem bobinas de cobre. Cada uma gera alguns watts, e o circuito improvisado perde uma porcentagem no caminho. O monitor precisa mostrar a potência **líquida** com a precisão do painel.',
  problem:
    'Leia três valores:\n\n1. número de bobinas (inteiro)\n2. potência por bobina em W (decimal)\n3. perda do circuito em % (inteiro)\n\nCalcule a potência líquida = bobinas × potência × (1 − perda/100).\n\nImprima com **exatamente uma casa decimal**, depois ligue o monitor: a variável `monitor_online` deve terminar como `True`, e a última mensagem confirma:\n\n```\nOUTPUT: 17.6 W\nMONITOR: ONLINE\n```',
  objective: 'Calcule a potência líquida, mostre com 1 casa decimal e coloque o monitor online.',
  techDoc:
    '**PAINEL DE TELEMETRIA · MON v0.4**\n\n```\nentrada  grandeza              ex.\n1        bobinas               8\n2        W por bobina          2.5\n3        perda (%)             12\n\nsaída    OUTPUT: 17.6 W        8 × 2.5 × 0.88\n         MONITOR: ONLINE\nestado   monitor_online = True\n```\n\nO painel só aceita uma casa decimal: `17.60` ou `17.6000001` são rejeitados.',
  concept: {
    title: 'f-strings com formatação e precedência',
    body:
      'Dentro de uma f-string, `:` depois da expressão define o formato:\n\n```python\nnet = 18.24\nprint(f"OUTPUT: {net:.1f} W")   # OUTPUT: 18.2 W\nprint(f"{0.875:.0%}")            # 88%\n```\n\nPrecedência igual à da matemática: `**` antes de `* / // %`, que vêm antes de `+ -`. Parênteses resolvem dúvidas:\n\n```python\n1 - 12 / 100     # 0.88\n(1 - 12) / 100   # -0.11\n```\n\nAtribuição composta também existe: `x += 1`, `x *= 0.5`. Mas não existe `x++`.',
    fromC:
      '`{net:.1f}` é o `%.1f` do printf, escrito dentro do próprio texto. `round(x, 1)` também arredonda, mas formatar na saída é o jeito mais limpo. E `x++` não existe em Python: use `x += 1`.',
    example: 'net = 8 * 2.5 * (1 - 12 / 100)\nprint(net)\nprint(f"OUTPUT: {net:.1f} W")',
  },
  examples: EXAMPLES_CH1_2.c1m4,
  starterCode: '# MON-04 · telemetria do anel de bobinas\n# entradas: bobinas, W por bobina, perda (%)\n\n',
  defaultInputs: ['8', '2.5', '12'],
  tests: [monitorCase(8, 2.5, 12), monitorCase(12, 3.75, 20), monitorCase(16, 1.2, 5), monitorCase(10, 4.0, 0)],
  hints: [
    'O cálculo é uma linha de aritmética. A perda vem em porcentagem: 12% vira o fator `(1 - 12 / 100)`. Lembre de converter as três entradas.',
    'Para uma casa decimal, formate na f-string: `{valor:.1f}`. O monitor é só uma variável booleana que recebe `True`.',
    'Ordem sugerida: ler e converter → calcular `net` → `print(f"OUTPUT: ...")` → `monitor_online = True` → `print("MONITOR: ONLINE")`.',
  ],
  concepts: ['arithmetic', 'conversion', 'input', 'print', 'variables'],
  xp: 160,
  reward: { id: 'coils', name: 'Anel de bobinas de cobre', description: 'Enrolado à mão, uma volta de cada vez.' },
  viz: 'coils',
  docs: ['fstrings', 'arithmetic', 'conversion'],
}

export const chapter1Missions: Mission[] = [m1_1, m1_2, m1_3, m1_4]
