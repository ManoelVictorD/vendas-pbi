# Teste adversário — vendas-pbi (A21)

Executado em 2026-12-11, antes do primeiro push, contra o site servido
localmente (`node scripts/serve.mjs`) e contra a lógica em `src/analytics.mjs`.
Método: tentar quebrar cada promessa do dashboard — injeção, bypass de filtro,
vazamento de dado, manipulação de valor, enumeração — e registrar o resultado.

## Vetores tentados e resultado

| # | Vetor | Como foi tentado | Resultado |
|---|---|---|---|
| 1 | XSS via busca | Buscar `<script>alert(1)</script>` e `<img src=x onerror=alert(1)>` no campo de busca | **Bloqueado** — a busca só filtra por `textContent`; nada é interpretado como HTML (teste `security.test.js` proíbe `innerHTML` no código) |
| 2 | XSS via parâmetro de URL | `?busca=<script>alert(1)</script>&canal=loja` e `?produto="><svg onload=alert(1)>` | **Bloqueado** — `sanitizeFilters` só aceita valores da allowlist; busca vira texto, nunca HTML |
| 3 | XSS via nome de produto no gráfico/tabela | Nomes de produto do dataset renderizados em SVG e na tabela | **Bloqueado** — renderização só com `textContent`/`createElementNS`; `tests/fuzz.test.js` inclui nomes hostis |
| 4 | CSV Injection na exportação | Produto `=2+5+cmd|' /C calc'!A0`, `@SUM(1+1)`, `+mal`, `-mal`, tab/CR + fórmula | **Bloqueado** — `csvEscape` prefixa `'` em célula que começa com `= + - @` tab CR (teste dedicado em `analytics.test.js`) |
| 5 | Filtro com valor fora da allowlist | `canal=telegram`, `regiao=atlantida`, `periodo=ontem` na URL | **Bloqueado (fail-closed)** — valor desconhecido é ignorado e cai no default; o dashboard mostra tudo, nunca quebra |
| 6 | Entrada nula/malformada | Filtros `null`, `undefined`, número, string; vendas com campos ausentes/nulos/`NaN`/`Infinity` | **Bloqueado** — 500 filtros fuzz + vendas sujas: nenhum lança exceção (A10); resultado sempre válido |
| 7 | Data inválida | `2025-02-30`, `2025-13-45`, `2025/01/01` como parâmetro e como dado | **Bloqueado** — `parseDate` rejeita (mês/dia fora da faixa, data inexistente); séries ignoram a linha |
| 8 | Gerador com valores extremos | seed negativa, count 1 / 999999, seed não-inteira | **Bloqueado** — `clampInt` limita count a 100–10.000 e seed a inteiro ≥ 0; o formulário rejeita fora da faixa |
| 9 | Quebra de total (manipulação de valor) | Verificar `total = qty × unitPrice` em todas as 1.500 vendas | **OK** — invariante testado; arredondamento em centavos (`round2`) |
| 10 | Clickjacking | Abrir o site dentro de `<iframe>` de outra origem | **Mitigado** — frame-buster em `src/app.mjs` (`window.top.location = window.self.location`); sem `frame-ancestors` em `<meta>` (A39) |
| 11 | Recurso externo comprometido | Inspecionar `index.html` e o código por CDN/fonte/script externo | **N/A (ausente por desenho)** — zero recurso externo; nada para comprometer |
| 12 | Enumeração / dado de outro usuário | Não há usuário nem dado por usuário | **N/A** — dataset único, fictício e público por desenho |
| 13 | Busca gigante (DoS local) | Busca com 5.000 caracteres; 10.000 vendas geradas | **OK** — busca truncada em 60 caracteres; count limitado a 10.000; renderização em ~ms |
| 14 | Console silencioso | Abrir no Chromium headless e interagir (período, canal, drill-down, gerar dados) | **OK** — 0 mensagens (`scripts/console-check.mjs`, A39) |

## Achados corrigidos na mesma passada (regra 23)

1. `periodRange`/`computeKpis` quebravam com vendas `null`/`undefined` no array
   (TypeError ao ler `.date`/`.total`) — endurecidos para ignorar entradas
   inválidas; o fuzz passou a cobrir o caso.
2. `monthlySeries`/`dailySeries` aceitavam data inválida (`2026-13-01`) e
   criavam mês fantasma — passam a validar com `parseDate`.
3. Rótulo do eixo Y cortado (“$ 864,99” sem o “R”) e último rótulo do eixo X
   cortado (“2026-1”) — padding do gráfico aumentado e âncoras dos rótulos
   corrigidas; re-verificado por captura de tela.
4. Dois testes com expectativa errada (assumiam última data 30/11; o dataset
   termina em 29/11) — corrigidos para derivar da data máxima real.

## Achados abertos

**Nenhum.** Todos os vetores acima resultaram em bloqueio, mitigação ou N/A
documentado.
