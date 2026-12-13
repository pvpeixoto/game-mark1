/**
 * Translates Python errors into contextual explanations in Portuguese,
 * written for someone who already knows C.
 */
import type { PyError } from './types'

export interface Diagnosis {
  title: string
  /** What happened, in plain Portuguese. */
  explanation: string
  /** Comparison with C, when it helps. */
  fromC?: string
  /** A concrete thing to check next. */
  fix: string
}

type Rule = { test: RegExp; build: (m: RegExpMatchArray, e: PyError) => Partial<Diagnosis> }

const RULES: Record<string, Rule[]> = {
  NameError: [
    {
      test: /name '(\w+)' is not defined/,
      build: (m) => ({
        explanation: `O Python não conhece nenhum nome chamado \`${m[1]}\` neste ponto do programa. Ou ele nunca recebeu um valor, ou foi escrito de outro jeito (maiúsculas contam: \`Voltage\` ≠ \`voltage\`).`,
        fromC: 'Em C isso seria um erro de compilação ("undeclared identifier"). Em Python só aparece quando a linha roda, porque variáveis passam a existir no momento da primeira atribuição.',
        fix:
          m[1] === 'true' || m[1] === 'false'
            ? 'Booleanos em Python começam com maiúscula: `True` e `False`.'
            : `Verifique a grafia de \`${m[1]}\` e se ela recebe um valor (\`${m[1]} = ...\`) antes desta linha. Se é texto, faltaram as aspas.`,
      }),
    },
  ],
  TypeError: [
    {
      test: /can only concatenate str \(not "(\w+)"\) to str/,
      build: (m) => ({
        explanation: `Você tentou juntar (\`+\`) um texto com um \`${m[1]}\`. Python não converte tipos sozinho nesse caso.`,
        fromC: 'Em C, somar `char*` com `int` faz aritmética de ponteiro, silenciosamente. Python prefere recusar.',
        fix: `Converta com \`str(...)\`, use vírgulas no \`print\` ou uma f-string: \`f"valor: {x}"\`.`,
      }),
    },
    {
      test: /unsupported operand type\(s\) for ([^:]+): '(\w+)' and '(\w+)'/,
      build: (m) => ({
        explanation: `O operador \`${m[1].trim()}\` não funciona entre \`${m[2]}\` e \`${m[3]}\`.${m[2] === 'str' || m[3] === 'str' ? ' Quase sempre isso significa que um valor vindo de `input()` ainda é texto.' : ''}`,
        fromC: '`input()` é como `fgets`: devolve sempre uma string. Não existe `scanf("%d")` embutido.',
        fix: 'Converta antes de calcular: `int(input())` ou `float(input())`.',
      }),
    },
    {
      test: /can't multiply sequence by non-int of type '(\w+)'/,
      build: (m) => ({
        explanation: `Você multiplicou um texto por um \`${m[1]}\`. Em Python, \`"12" * 3\` repete o texto ("121212"), mas \`"12" * "45"\` não faz sentido. Um dos valores ainda é string.`,
        fromC: 'É o equivalente a ler um número com `fgets` e esquecer o `atoi`.',
        fix: 'Converta os valores lidos com `int(...)` ou `float(...)` antes da conta.',
      }),
    },
    {
      test: /'(\w+)' and '(\w+)'/,
      build: (m) => ({
        explanation: `Uma operação recebeu tipos incompatíveis: \`${m[1]}\` e \`${m[2]}\`.`,
        fix: 'Confira o tipo de cada valor com `print(type(x))` e converta o que for preciso.',
      }),
    },
  ],
  ValueError: [
    {
      test: /invalid literal for int\(\) with base 10: '(.*)'/,
      build: (m) => ({
        explanation: `\`int()\` recebeu o texto '${m[1]}', que não é um número inteiro.${m[1].includes('.') ? ' Tem um ponto decimal: isso é um `float`.' : ''}`,
        fromC: 'Diferente de `atoi`, que devolveria 0 em silêncio, Python levanta um erro.',
        fix: m[1].includes('.') ? 'Use `float(...)` para valores com casas decimais.' : 'Confira se a entrada lida é mesmo um número.',
      }),
    },
    {
      test: /could not convert string to float: '(.*)'/,
      build: (m) => ({
        explanation: `\`float()\` recebeu '${m[1]}', que não é um número. Lembre: Python usa ponto como separador decimal, não vírgula.`,
        fix: 'Confira a ordem das leituras `input()` e qual valor vai para qual conversão.',
      }),
    },
  ],
  ZeroDivisionError: [
    {
      test: /.*/,
      build: () => ({
        explanation: 'Divisão por zero. Em Python isso é sempre um erro, inclusive com floats.',
        fromC: 'Em C, dividir float por zero dá `inf` e inteiro por zero é comportamento indefinido.',
        fix: 'Confira o divisor. Se zero for um valor possível, trate esse caso antes com um `if`.',
      }),
    },
  ],
  EOFError: [
    {
      test: /.*/,
      build: () => ({
        explanation: 'O programa chamou `input()` mais vezes do que há valores na entrada. O sensor não tinha mais nada para enviar.',
        fix: 'Confira quantos valores a missão fornece e chame `input()` exatamente essa quantidade de vezes. No modo EXECUTAR, os valores vêm do campo STDIN, um por linha.',
      }),
    },
  ],
  IndentationError: [
    {
      test: /.*/,
      build: (_m, e) => ({
        explanation: `A indentação está inconsistente${e.line ? ` perto da linha ${e.line}` : ''}. Em Python, os espaços no começo da linha definem os blocos; não existem \`{ }\`.`,
        fromC: 'O que em C fica entre chaves, em Python fica recuado (4 espaços) depois de uma linha terminada em `:`.',
        fix: /expected an indented block/.test(e.message)
          ? 'Depois de `if ...:`, `else:` etc., a linha seguinte precisa estar recuada.'
          : 'Alinhe as linhas do mesmo bloco na mesma coluna e não recue linhas que não estão dentro de um bloco.',
      }),
    },
  ],
  SyntaxError: [
    {
      test: /invalid syntax\. Maybe you meant '==' or ':=' instead of '='/,
      build: () => ({
        explanation: 'Você usou `=` (atribuição) onde deveria haver uma comparação.',
        fromC: 'Em C, `if (x = 5)` compila e é um bug clássico. Python recusa de propósito.',
        fix: 'Para comparar, use `==`.',
      }),
    },
    {
      test: /expected ':'/,
      build: () => ({
        explanation: 'Faltou o `:` no fim de uma linha que abre bloco (`if`, `elif`, `else`, `while`…).',
        fromC: 'O `:` faz o papel da `{` de C. E os parênteses em volta da condição são opcionais.',
        fix: 'Termine a linha com `:` e recue o bloco seguinte.',
      }),
    },
    {
      test: /unterminated string literal|EOL while scanning/,
      build: () => ({
        explanation: 'Uma string foi aberta com aspas e nunca fechada.',
        fix: 'Feche as aspas na mesma linha, com o mesmo tipo de aspas da abertura.',
      }),
    },
    {
      test: /'\(' was never closed|unexpected EOF/,
      build: () => ({
        explanation: 'Um parêntese foi aberto e não foi fechado.',
        fix: 'Conte os `(` e `)` da linha indicada (e da anterior).',
      }),
    },
    {
      test: /else if/,
      build: () => ({ explanation: 'Python não tem `else if`.', fix: 'Use `elif`.' }),
    },
    {
      test: /.*/,
      build: (_m, e) => ({
        explanation: `O Python não conseguiu nem ler o programa: há um erro de sintaxe${e.line ? ` na linha ${e.line}` : ''}. Nada foi executado.`,
        fromC: 'Equivale a um erro de compilação: o programa inteiro é rejeitado antes de rodar.',
        fix: e.source?.match(/&&|\|\||!(?!=)/)
          ? 'Os operadores lógicos em Python são palavras: `and`, `or`, `not`.'
          : e.source?.match(/;\s*$/)
            ? 'Ponto e vírgula não é necessário, mas também não causa erro sozinho. Confira o resto da linha.'
            : e.source?.match(/\b(true|false)\b/)
              ? 'Booleanos em Python são `True` e `False`, com maiúscula.'
              : 'Leia a linha indicada com atenção: aspas, parênteses, `:` no fim de `if/else`.',
      }),
    },
  ],
  AttributeError: [
    {
      test: /.*/,
      build: () => ({
        explanation: 'Você acessou um atributo ou método que esse tipo de objeto não possui.',
        fix: 'Confira o tipo do valor (`type(x)`) e a grafia do método.',
      }),
    },
  ],
  OutputLimitError: [
    {
      test: /.*/,
      build: () => ({
        explanation: 'O programa imprimiu texto demais. Provavelmente há um laço que nunca termina.',
        fix: 'Confira a condição de parada dos seus laços.',
      }),
    },
  ],
}

const GENERIC: Record<string, string> = {
  KeyError: 'Uma chave pedida não existe no dicionário.',
  IndexError: 'Você acessou uma posição fora da lista.',
  RecursionError: 'Recursão profunda demais.',
}

export function diagnose(e: PyError): Diagnosis {
  const rules = RULES[e.type] ?? []
  for (const r of rules) {
    const m = e.message.match(r.test)
    if (m) {
      const d = r.build(m, e)
      return {
        title: `${e.type}${e.line ? ` · linha ${e.line}` : ''}`,
        explanation: d.explanation ?? e.message,
        fromC: d.fromC,
        fix: d.fix ?? 'Leia a linha indicada e o traceback acima.',
      }
    }
  }
  return {
    title: `${e.type}${e.line ? ` · linha ${e.line}` : ''}`,
    explanation: GENERIC[e.type] ?? `O Python levantou um ${e.type}: ${e.message}`,
    fix: 'Leia a última linha do traceback: ela diz o tipo de erro e a causa.',
  }
}

export function timeoutDiagnosis(ms: number): Diagnosis {
  return {
    title: 'TIMEOUT · runtime reiniciado',
    explanation: `O programa não terminou em ${(ms / 1000).toFixed(1)}s. O núcleo Python foi desligado e religado para não travar a estação. Quase sempre é um \`while\` cuja condição nunca fica falsa.`,
    fromC: 'Mesmo comportamento de um `while (1)` em C, só que aqui o supervisor corta a energia por você.',
    fix: 'Confira se algo dentro do laço muda a condição de parada, ou se há um `break`.',
  }
}
