/** The built-in Python reference library. Each entry can be opened in the sandbox. */
import { DOCS_CH3_4 } from './docsCh3_4'
export interface DocEntry {
  id: string
  title: string
  tag: string
  /** Chapter where it becomes relevant. */
  chapter: number
  body: string
  fromC?: string
  example: string
}

export const DOCS: DocEntry[] = [
  {
    id: 'variables',
    title: 'Variáveis',
    tag: 'nomes · atribuição',
    chapter: 1,
    body:
      'Uma variável é um **nome que aponta para um valor**. Ela é criada na primeira atribuição e pode ser reatribuída a qualquer momento, inclusive com outro tipo.\n\n```python\nx = 10\nx = x + 5\na, b = 1, 2      # atribuição múltipla\na, b = b, a      # troca sem variável temporária\n```\n\nConvenção de nomes: `snake_case`, letras minúsculas e `_`. Nomes são sensíveis a maiúsculas.',
    fromC: 'Não há declaração nem tipo fixo. Em C a variável é uma caixa de tamanho fixo na memória; em Python o nome é um rótulo colado num objeto.',
    example: 'a, b = 1, 2\na, b = b, a\nprint(a, b)\nx = 10\nx = "agora sou texto"\nprint(x)',
  },
  {
    id: 'types',
    title: 'Tipos básicos',
    tag: 'int · float · str · bool · None',
    chapter: 1,
    body:
      '```python\n42          # int   inteiro de tamanho ilimitado\n3.14        # float ponto flutuante (double)\n"texto"     # str   imutável, unicode\nTrue/False  # bool\nNone        # ausência de valor\n```\n\n`type(x)` mostra o tipo. `isinstance(x, int)` testa.',
    fromC: '`int` do Python não estoura (`2 ** 100` funciona). `float` é o `double` de C. Não existe `char`: um caractere é uma str de tamanho 1. `None` ocupa o lugar de `NULL`.',
    example: 'print(type(42), type(3.14), type("a"), type(True), type(None))\nprint(2 ** 100)',
  },
  {
    id: 'print',
    title: 'print()',
    tag: 'saída',
    chapter: 1,
    body:
      '```python\nprint("a", "b", 3)          # a b 3\nprint("a", "b", sep="-")    # a-b\nprint("sem quebra", end="")\n```\n\nCada argumento é convertido para texto com `str()`. Por padrão, separa com espaço e termina com `\\n`.',
    fromC: 'Não precisa de especificadores de formato: `print(x)` funciona para qualquer tipo. Para formatar números, use f-strings.',
    example: 'print("a", "b", 3)\nprint("a", "b", sep="-")\nprint("x", end="")\nprint("y")',
  },
  {
    id: 'input',
    title: 'input()',
    tag: 'entrada · stdin',
    chapter: 1,
    body:
      '`input(prompt)` imprime o prompt, lê uma linha e devolve **str**, sem o `\\n`.\n\n```python\nname = input("nome: ")\nage = int(input("idade: "))\n```\n\nSe não houver mais linhas para ler, levanta `EOFError`.\n\nNesta estação, no modo **EXECUTAR**, as linhas vêm do campo STDIN. Nos testes, cada caso fornece as suas.',
    fromC: '≈ `fgets(buf, n, stdin)` + remover o `\\n`, sem buffer fixo. Para números, converta com `int()`/`float()`; não há `scanf("%d")`.',
    example: 'name = input("nome: ")\nprint("olá,", name)',
  },
  {
    id: 'fstrings',
    title: 'f-strings e formatação',
    tag: 'f"{x:.1f}"',
    chapter: 1,
    body:
      '```python\nv = 12.3456\nprint(f"{v}")        # 12.3456\nprint(f"{v:.1f}")    # 12.3\nprint(f"{v:8.2f}|")  #    12.35|\nprint(f"{42:05d}")   # 00042\nprint(f"{0.5:.0%}")  # 50%\nprint(f"{v=}")       # v=12.3456 (debug)\n```\n\nQualquer expressão cabe entre as chaves: `f"{a * b}"`.',
    fromC: 'O mini-idioma depois do `:` é quase o do `printf`: `.2f`, `5d`, `x`. A diferença é que o valor fica dentro do texto, não numa lista de argumentos.',
    example: 'v = 12.3456\nprint(f"{v:.1f} | {42:05d} | {0.5:.0%} | {v=}")',
  },
  {
    id: 'conversion',
    title: 'Conversão de tipos',
    tag: 'int() · float() · str() · bool()',
    chapter: 1,
    body:
      '```python\nint("42")      # 42\nint(9.99)      # 9  (trunca)\nfloat("2.5")   # 2.5\nstr(3.0)       # "3.0"\nbool(0), bool("")   # False False\nround(2.675, 2)     # 2.67 (ponto flutuante!)\n```\n\nConversões inválidas levantam `ValueError`: `int("2.5")` falha; use `float` primeiro.',
    fromC: 'Nada de cast implícito entre texto e número. `int("abc")` não devolve 0 como `atoi`: levanta erro.',
    example: 'print(int("42") + 1)\nprint(int(9.99), float("2.5"), str(3.0))\nprint(int(float("2.5")))',
  },
  {
    id: 'arithmetic',
    title: 'Operadores aritméticos',
    tag: '+ - * / // % **',
    chapter: 1,
    body:
      '```python\n7 + 2   # 9\n7 - 2   # 5\n7 * 2   # 14\n7 / 2   # 3.5   sempre float\n7 // 2  # 3     divisão inteira (piso)\n7 % 2   # 1     resto\n2 ** 3  # 8     potência\n-7 // 2 # -4    piso, não truncamento!\n```\n\nAtribuição composta: `+= -= *= /= //= %= **=`.',
    fromC: '`/` em Python nunca é divisão inteira. `//` arredonda para **baixo** (C trunca em direção a zero: `-7/2 == -3` em C, `-7//2 == -4` em Python). Não existe `++`.',
    example: 'print(7 / 2, 7 // 2, 7 % 2, 2 ** 10)\nprint(-7 // 2, -7 % 2)',
  },
  {
    id: 'comparison',
    title: 'Comparações',
    tag: '== != < <= > >=',
    chapter: 2,
    body:
      'Toda comparação produz `True` ou `False`.\n\n```python\n3 == 3.0         # True\n"a" < "b"        # True (ordem lexicográfica)\n0.8 <= x <= 1.2  # encadeamento\n```\n\n`is` compara **identidade** (mesmo objeto), não valor. Use `==` para valores e `is` só para `None`: `if x is None:`.',
    fromC: 'Strings se comparam com `==` diretamente, sem `strcmp`. E o encadeamento `a < b < c` funciona como na matemática.',
    example: 'x = 1.0\nprint(0.8 <= x <= 1.2, "abc" == "abc", 3 == 3.0)',
  },
  {
    id: 'booleans',
    title: 'Booleanos',
    tag: 'True · False',
    chapter: 2,
    body:
      '`bool` tem dois valores: `True` e `False`, com maiúscula. São resultado de comparações e podem ser guardados em variáveis:\n\n```python\nonline = temperature < 90\nif online:\n    ...\n```\n\nEscreva `if online:`, não `if online == True:`.',
    fromC: 'C99 tem `stdbool.h`, mas `true` é só `1`. Em Python `True` é um objeto próprio (subclasse de int: `True + True == 2`).',
    example: 'online = 72 < 90\nprint(online, type(online), True + True)',
  },
  {
    id: 'conditionals',
    title: 'if / elif / else',
    tag: 'decisões',
    chapter: 2,
    body:
      '```python\nif temp >= 90:\n    status = "CRITICAL"\nelif temp >= 70:\n    status = "WARM"\nelse:\n    status = "NORMAL"\n```\n\nO bloco é definido pela **indentação** (4 espaços). Só o primeiro ramo verdadeiro executa.\n\nExpressão condicional (ternário):\n\n```python\nlabel = "ON" if online else "OFF"\n```',
    fromC: '`else if` → `elif`. `cond ? a : b` → `a if cond else b`. Sem chaves, sem parênteses obrigatórios.',
    example: 'temp = 75\nif temp >= 90:\n    print("CRITICAL")\nelif temp >= 70:\n    print("WARM")\nelse:\n    print("NORMAL")\nprint("ON" if temp < 90 else "OFF")',
  },
  {
    id: 'logic',
    title: 'and · or · not',
    tag: 'lógica booleana',
    chapter: 2,
    body:
      '```python\nsafe = temp < 90 and coolant_ok\nalarm = door_open or motion\nquiet = not alarm\n```\n\nPrecedência: `not` > `and` > `or`. Ambos fazem curto-circuito e devolvem um dos operandos:\n\n```python\nname = "" or "anônimo"   # "anônimo"\n```',
    fromC: '`&&` `||` `!` não existem em Python: são palavras. Usar `&&` é erro de sintaxe; `&` e `|` existem, mas são operadores **bit a bit**.',
    example: 'temp, coolant_ok = 85, True\nprint(temp < 90 and coolant_ok)\nprint(not (temp < 90) or False)\nprint("" or "anônimo")',
  },
  {
    id: 'truthiness',
    title: 'Veracidade (truthiness)',
    tag: 'o que é falso',
    chapter: 2,
    body:
      'Em um `if`, qualquer valor é avaliado como verdadeiro ou falso.\n\nFalsos: `False`, `None`, `0`, `0.0`, `""`, `[]`, `{}`, `()`.\nTodo o resto é verdadeiro.\n\n```python\nalerts = 0\nif not alerts:\n    print("tudo ok")\n```',
    fromC: 'Igual a C para números (zero é falso), estendido para coleções e strings vazias. Não existe ponteiro nulo: o equivalente é `None`, também falso.',
    example: 'for v in [0, 1, "", "x", None, [], [0]]:\n    print(repr(v), bool(v))',
  },
  {
    id: 'errors',
    title: 'Lendo um traceback',
    tag: 'erros',
    chapter: 1,
    body:
      'Leia de **baixo para cima**: a última linha diz o tipo do erro e a causa; acima dela, a linha do seu código que falhou.\n\n```\nTraceback (most recent call last):\n  File "<mark1>", line 3, in <module>\n    print(v * c)\nTypeError: can\'t multiply sequence by non-int of type \'str\'\n```\n\nErros comuns: `NameError` (nome inexistente), `TypeError` (tipos incompatíveis), `ValueError` (valor inválido para a conversão), `SyntaxError`/`IndentationError` (o código nem chegou a rodar).',
    fromC: 'Em vez de segfault ou comportamento indefinido, Python para e diz exatamente onde e por quê.',
    example: 'v = "12"\nc = "45"\nprint(v * c)',
  },
  ...DOCS_CH3_4,
]

export const DOC_BY_ID: Record<string, DocEntry> = Object.fromEntries(DOCS.map((d) => [d.id, d]))
