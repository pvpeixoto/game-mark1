# MARK I: Escape Protocol

Jogo web para aprender Python. Você programa os sistemas da armadura com código real,
que roda no próprio navegador (Pyodide).

## Ambiente

- Node.js 20.19+ ou 22.12+
- Navegador atual (Chrome, Edge, Firefox ou Safari)
- Internet apenas para o `npm install`

## Como executar

```bash
npm install
npm run dev
```

Abra o endereço mostrado no terminal (normalmente http://localhost:5173).

## Outros comandos

| Comando | O que faz |
| --- | --- |
| `npm run build` | Verifica os tipos e gera a versão final em `dist/` |
| `npm run lint` | Verifica o estilo do código |
| `npm run verify` | Testa soluções certas e erradas em todas as missões |

## Como testar

1. Passe pela introdução.
2. Leia o briefing, escreva o código e use o botão de testar o sistema.
3. Caso de borda: escreva `while True: pass` e execute. Após 3 s o Python é reiniciado e a tela continua respondendo.
4. Histórico: o botão "histórico de tentativas" mostra cada teste da missão.

## Organização

| Pasta | Conteúdo |
| --- | --- |
| `src/data` | Capítulos, missões, testes, biblioteca e conquistas |
| `src/engine` | Execução do Python, testes, tradução de erros e som |
| `src/state` | Progresso, XP e salvamento |
| `src/ui` | Telas e painéis |
| `scripts` | Cópia do Pyodide e verificação das missões |
