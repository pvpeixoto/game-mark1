// Exemplos executáveis do briefing nos capítulos 1 e 2.
import type { CodeExample } from '../types'

/** Worked examples for the briefings of chapters 1 and 2, keyed by mission id. */
export const EXAMPLES_CH1_2: Record<string, CodeExample[]> = {
  c1m1: [
    {
      title: 'Cada valor tem um tipo',
      code: 'part = "rádio de carro"\nwatts = 40\nweight = 1.75\nworking = False\n\nprint(part, watts, weight, working)\nprint(type(part), type(watts), type(weight), type(working))',
      explain: 'O tipo vem da **forma como o valor é escrito**: aspas → `str`, número sem ponto → `int`, com ponto → `float`, `True/False` → `bool`.',
    },
    {
      title: 'O mesmo número, três tipos',
      code: 'a = 12\nb = 12.0\nc = "12"\nprint(a, b, c)\nprint(type(a), type(b), type(c))\nprint(a == b, a == c)',
      explain: 'Na tela parecem iguais, mas para o Python não são. `12 == "12"` é `False`: um é número, o outro é texto. É por isso que o inventário confere o **tipo**.',
    },
    {
      title: 'print com vários argumentos',
      code: 'component = "bateria"\nvoltage = 12\nprint(component, voltage)\nprint("tensão:", voltage, "V")\nprint(f"{component} de {voltage} V")',
      explain: 'Vírgulas separam com espaço. A f-string (`f"..."`) insere variáveis direto no texto, dentro de `{ }`.',
    },
  ],
  c1m2: [
    {
      title: 'Lendo uma linha',
      code: 'name = input("Seu nome: ")\nprint("Olá,", name)\nprint(type(name))',
      inputs: ['Tony'],
      explain: '`input()` mostra a pergunta, lê uma linha e devolve **sempre** uma `str`. Aqui o STDIN simulado digitou `Tony`.',
    },
    {
      title: 'Duas leituras, uma frase',
      code: 'weapon = input("Arma: ")\nmaker = input("Fabricante: ")\nprint("ITEM: " + weapon + " [" + maker + "]")\nprint(f"ITEM: {weapon} [{maker}]")',
      inputs: ['rifle', 'Stark Industries'],
      explain: 'As duas linhas impressas são idênticas: concatenação com `+` e f-string. Repare que espaços e colchetes fazem parte do texto que você escreve.',
    },
  ],
  c1m3: [
    {
      title: 'Texto não faz conta',
      code: 'a = "12"\nb = "3"\nprint(a + b)\nprint(int(a) + int(b))\nprint(a * 3)',
      explain: '`"12" + "3"` junta textos (`123`). Convertendo com `int()`, vira soma (`15`). E `"12" * 3` repete o texto.',
    },
    {
      title: 'Divisão em Python',
      code: 'minutes = 925\nprint(minutes / 60)\nprint(minutes // 60)\nprint(minutes % 60)\nprint(int(925.71))',
      explain: '`/` sempre dá float. `//` é a divisão inteira e `%` o resto: 925 min = **15** h e **25** min. `int()` corta as casas decimais.',
    },
    {
      title: 'Lendo números de verdade',
      code: 'v = int(input())\nah = float(input())\nprint(v * ah, "Wh")',
      inputs: ['12', '7.5'],
      explain: 'Converta **na hora da leitura**: `int(input())`. A capacidade usa `float` porque pode ter casas decimais.',
    },
  ],
  c1m4: [
    {
      title: 'Formatando casas decimais',
      code: 'x = 18.2399\nprint(x)\nprint(f"{x:.1f}")\nprint(f"{x:.3f}")\nprint(f"[{x:8.2f}]")',
      explain: '`:.1f` = uma casa decimal, arredondando. `8.2f` reserva 8 colunas. É o mesmo mini-idioma do `printf` de C.',
    },
    {
      title: 'Porcentagem como fator',
      code: 'loss = 12\nfactor = 1 - loss / 100\nprint(factor)\nprint(100 * factor)\nprint(1 - 12 / 100, (1 - 12) / 100)',
      explain: 'Perder 12% é multiplicar por `0.88`. Os parênteses mudam tudo: compare as duas últimas contas.',
    },
  ],
  c2m1: [
    {
      title: 'Comparação devolve bool',
      code: 'temp = 90\nlimit = 90\nprint(temp > limit)\nprint(temp >= limit)\nhot = temp >= limit\nprint(hot, type(hot))',
      explain: 'No limite exato, `>` dá `False` e `>=` dá `True`. O resultado pode ser guardado numa variável.',
    },
    {
      title: 'if / else e indentação',
      code: 'pressure = 3.4\nif pressure > 3.0:\n    print("ALTA")\n    print("abrir válvula")\nelse:\n    print("ok")\nprint("fim da leitura")',
      explain: 'As duas linhas recuadas pertencem ao `if`. A última, sem recuo, roda **sempre**. O recuo é o `{ }` do Python.',
    },
  ],
  c2m2: [
    {
      title: 'and, or, not',
      code: 'door_open = True\nguard_near = False\nprint(door_open and guard_near)\nprint(door_open or guard_near)\nprint(not guard_near)',
      explain: '`and` exige as duas; `or` aceita qualquer uma; `not` inverte.',
    },
    {
      title: 'Faixas com comparação encadeada',
      code: 'for x in [0.79, 0.8, 1.0, 1.2, 1.21]:\n    print(x, 0.8 <= x <= 1.2)',
      explain: '`0.8 <= x <= 1.2` inclui os extremos. (O `for` aparece só para testar vários valores; você o verá no capítulo 3.)',
    },
    {
      title: 'Negar um conjunto de condições',
      code: 'ok = True\nvib = 9\nstable = ok and vib <= 7\nprint("stable:", stable, "unstable:", not stable)',
      explain: 'Muitas vezes é mais fácil descrever o caso **bom** e negar com `not`.',
    },
  ],
  c2m3: [
    {
      title: 'Cadeia if / elif / else',
      code: 'speed = 65\nif speed >= 100:\n    label = "RÁPIDO"\nelif speed >= 50:\n    label = "MÉDIO"\nelse:\n    label = "LENTO"\nprint(label)',
      explain: 'Só o **primeiro** ramo verdadeiro roda. Quando chega no `elif`, já se sabe que `speed < 100`.',
    },
    {
      title: 'A ordem importa',
      code: 'speed = 120\nif speed >= 50:\n    print("MÉDIO")\nelif speed >= 100:\n    print("RÁPIDO")',
      explain: 'Errado de propósito: 120 cai no primeiro ramo e nunca chega ao segundo. Teste da faixa **mais alta** para a mais baixa.',
    },
  ],
  c2m4: [
    {
      title: 'ifs independentes',
      code: 'count = 0\nif 5 > 3:\n    print("A")\n    count += 1\nif 2 > 1:\n    print("B")\n    count += 1\nprint("total:", count)',
      explain: 'Dois `if` separados: os dois rodam. Com `elif`, só o primeiro rodaria.',
    },
    {
      title: 'Zero é falso',
      code: 'alerts = 0\nif not alerts:\n    print("nenhum alerta")\nalerts += 2\nif alerts:\n    print(alerts, "alertas")',
      explain: '`0`, `""`, `[]` e `None` são falsos num `if`. `if not alerts:` lê-se "se não há alertas".',
    },
  ],
}
