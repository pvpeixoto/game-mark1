// Entradas da biblioteca Python dos capítulos 3 e 4.
import type { DocEntry } from './docs'

/** Reference entries unlocked by chapters 3 and 4. */
export const DOCS_CH3_4: DocEntry[] = [
  {
    id: 'while',
    title: 'while',
    tag: 'repetir enquanto',
    chapter: 3,
    body:
      '```python\nn = 0\nwhile n < 3:\n    print(n)\n    n += 1\n```\n\nA condição é testada antes de cada volta. `break` sai do laço; `continue` pula para a próxima volta. `while True:` + `break` substitui o `do/while`, que o Python não tem.',
    fromC: 'Mesmo `while` de C, sem parênteses e chaves. Não existe `do { } while (...)` nem `n++`.',
    example: 'n = 0\nwhile True:\n    n += 1\n    if n % 2 == 0:\n        continue\n    if n > 7:\n        break\n    print(n)',
  },
  {
    id: 'for',
    title: 'for e range',
    tag: 'percorrer sequências',
    chapter: 3,
    body:
      '```python\nfor i in range(3):          # 0 1 2\n    ...\nfor i in range(1, 10, 3):   # 1 4 7\n    ...\nfor item in ["a", "b"]:     # direto nos itens\n    ...\nfor i, item in enumerate(["a", "b"]):\n    print(i, item)          # índice e item\n```',
    fromC: '`for (i = 0; i < n; i++)` → `for i in range(n):`. O `for` de Python percorre coleções; não há inicialização, condição e incremento separados.',
    example: 'for i, sector in enumerate(["east", "west"], start=1):\n    print(i, sector.upper())\nprint(list(range(10, 0, -3)))',
  },
  {
    id: 'lists',
    title: 'Listas',
    tag: '[ ] · append · len · fatias',
    chapter: 3,
    body:
      '```python\nxs = [3, 1, 2]\nxs.append(5)       # [3, 1, 2, 5]\nxs[0], xs[-1]      # 3, 5\nxs[1:3]            # [1, 2]\nlen(xs), sum(xs), max(xs), min(xs)\nsorted(xs)         # nova lista ordenada\nxs.sort()          # ordena a própria lista\n2 in xs            # True\n```\n\nList comprehension: `[x * 2 for x in xs if x > 1]`.',
    fromC: 'Uma lista é um array dinâmico que cresce sozinho e aceita tipos diferentes. Índices fora do limite levantam `IndexError` em vez de ler lixo da memória.',
    example: 'xs = [3, 1, 2]\nxs.append(5)\nprint(xs, xs[-1], xs[1:3])\nprint(sorted(xs), sum(xs), max(xs))\nprint([x * 2 for x in xs if x > 1])',
  },
  {
    id: 'tuples',
    title: 'Tuplas',
    tag: '( ) · imutáveis',
    chapter: 3,
    body:
      '```python\np = (3, 4)\nx, y = p          # desempacotar\np[0]              # 3\nsingle = (5,)     # tupla de 1 elemento precisa da vírgula\n```\n\nUse tuplas para dados que andam juntos e não mudam: coordenadas, (nome, valor), registros. Funções podem devolver várias coisas como tupla: `return a, b`.',
    fromC: 'Lembra um `struct` anônimo e imutável. `return a, b` substitui passar ponteiros para "devolver" vários valores.',
    example: 'def minmax(xs):\n    return min(xs), max(xs)\n\nlo, hi = minmax([4, 9, 1])\nprint(lo, hi)',
  },
  {
    id: 'dicts',
    title: 'Dicionários',
    tag: '{chave: valor}',
    chapter: 3,
    body:
      '```python\nd = {"helmet": 9.5, "chest": 8.2}\nd["helmet"]            # 9.5\nd["boots"] = 6.0       # adiciona/atualiza\nd.get("cape", 0)       # 0 se não existir\n"chest" in d           # True\nfor k, v in d.items():\n    print(k, v)\n```\n\nAcessar uma chave inexistente com `d[k]` levanta `KeyError`; `d.get(k, padrão)` evita isso.',
    fromC: 'É uma tabela hash pronta. Em C você implementaria uma (ou usaria uma biblioteca). As chaves precisam ser imutáveis: str, int, tupla.',
    example: 'd = {"helmet": 9.5, "chest": 8.2}\nd["boots"] = 6.0\nfor k, v in d.items():\n    print(f"{k:>8}: {v}")\nprint(d.get("cape", "sem capa"))',
  },
  {
    id: 'strings',
    title: 'Strings',
    tag: 'métodos · fatias',
    chapter: 3,
    body:
      '```python\ns = "  Patrol:East:0430 "\ns.strip()            # sem espaços nas pontas\ns.lower(), s.upper()\ns.split(":")         # lista de pedaços\n"-".join(["a", "b"]) # "a-b"\ns.replace("a", "4")\ns.startswith("  P")\nlen(s), s[2:8], s[::-1]\n```\n\nStrings são imutáveis: todo método devolve uma string nova.',
    fromC: 'Nada de `strtok`, `strcpy` ou `\\0`. `split` e `join` resolvem o que em C levaria um laço com ponteiros.',
    example: 's = "  Patrol:East:0430 "\nparts = s.strip().split(":")\nprint(parts)\nprint("-".join(p.upper() for p in parts))',
  },
  {
    id: 'functions',
    title: 'Funções',
    tag: 'def · return · argumentos',
    chapter: 4,
    body:
      '```python\ndef power(coils, watts, loss=0):\n    return coils * watts * (1 - loss / 100)\n\npower(8, 2.5)              # posicional\npower(8, 2.5, loss=12)     # argumento nomeado\n```\n\nSem `return`, a função devolve `None`. Uma docstring (texto logo abaixo do `def`) documenta a função.',
    fromC: 'Sem tipos na assinatura e sem protótipos. Argumentos nomeados e valores padrão não existem em C.',
    example: 'def power(coils, watts, loss=0):\n    """Potência líquida do anel."""\n    return coils * watts * (1 - loss / 100)\n\nprint(power(8, 2.5), power(8, 2.5, loss=12))\nprint(power.__doc__)',
  },
  {
    id: 'scope',
    title: 'Escopo',
    tag: 'local · global',
    chapter: 4,
    body:
      'Nomes criados dentro de uma função são **locais**. A função pode **ler** nomes globais, mas atribuir a um nome cria uma variável local nova.\n\n```python\nlimit = 90\ndef check(t):\n    return t >= limit   # lê o global\n```\n\n`global x` permite reatribuir um global, mas quase sempre é melhor receber por parâmetro e devolver com `return`.',
    fromC: 'Parecido com variáveis locais e globais de C. Diferença importante: listas e dicionários passados como argumento são o **mesmo objeto**, como passar um ponteiro.',
    example: 'count = 0\ndef bump():\n    count = 99   # local, não altera o global\n    return count\n\nprint(bump(), count)',
  },
  {
    id: 'modules',
    title: 'Módulos e import',
    tag: 'math · random · statistics',
    chapter: 4,
    body:
      '```python\nimport math\nfrom statistics import mean\nimport random as rnd\n\nmath.sqrt(2), math.pi, math.radians(180)\nmean([1, 2, 3])\nrnd.choice(["a", "b"])\n```\n\nQualquer arquivo `.py` também é um módulo: `import meu_arquivo`.',
    fromC: '`import` ≈ `#include` + linkagem. Os nomes ficam sob o nome do módulo (`math.sin`), o que evita colisões.',
    example: 'import math\nfrom statistics import mean, median\nprint(math.sqrt(2), math.radians(180))\nprint(mean([1, 2, 9]), median([1, 2, 9]))',
  },
  {
    id: 'exceptions',
    title: 'Exceções',
    tag: 'try · except · raise · finally',
    chapter: 4,
    body:
      '```python\ntry:\n    x = float(text)\nexcept ValueError:\n    x = None\nelse:\n    print("convertido")     # só se não houve erro\nfinally:\n    print("sempre roda")\n\nraise ValueError("mensagem")\n```\n\nCapture exceções específicas. `except Exception as e:` dá acesso à mensagem em `e`.',
    fromC: 'Em vez de checar códigos de retorno depois de cada chamada, o erro sobe pela pilha até ser capturado.',
    example: 'for t in ["2.5", "abc"]:\n    try:\n        x = float(t)\n    except ValueError as e:\n        print("erro:", e)\n    else:\n        print("ok:", x)\n    finally:\n        print("--")',
  },
]
