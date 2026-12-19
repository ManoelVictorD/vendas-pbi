# Vendas PBI — Dashboard de vendas para pequena empresa

Dashboard de vendas simples e padrão, o projeto-baseline da série BI: KPIs com
tendência, evolução temporal, vendas por produto, canal, vendedor e região,
filtros que funcionam de verdade, drill-down e exportação CSV — tudo em pt-BR,
rodando 100% no navegador, sem servidor e sem dado real.

**Demo ao vivo:** https://manoelvictord.github.io/vendas-pbi/

> Os dados são **fictícios** (“Mercadinho Bom Preço”, jan/2025 – nov/2026),
> gerados localmente com semente fixa. Nenhuma venda real, nenhum dado pessoal,
> nada sai do navegador.

## Captura de tela

![Captura de tela da interface do projeto](tests/visual/baseline-1440.png)

## O que o dashboard responde

- **Quanto vendemos, e estamos melhor ou pior?** Receita, pedidos, ticket médio
  e itens vendidos, cada um com a tendência vs. o período anterior de mesmo tamanho.
- **Para onde vai a venda?** Evolução mensal da receita e ranking por produto,
  canal, vendedor e região.
- **O que detalhar?** Clicar numa barra filtra todo o dashboard por aquele item
  (drill-down). Os filtros também vivem na URL — dá para compartilhar um recorte.
- **Como levar os números?** “Exportar CSV” baixa exatamente as vendas filtradas
  (com proteção contra injeção de fórmula em planilha).

## Como usar

Abra https://manoelvictord.github.io/vendas-pbi/ — ou localmente:

```bash
node scripts/serve.mjs 4173   # http://127.0.0.1:4173/
```

Para gerar outro cenário de dados (outra semente ou quantidade), use o painel
“Gerador de dados” no fim da página, ou:

```bash
node scripts/generate-data.mjs --seed 7 --count 2000   # reescreve data/vendas.csv
```

## Estrutura

| Caminho | O quê |
|---|---|
| `index.html` + `styles.css` | Página e design system (carvão `#1F2937`, laranja-vivo `#EA580C`, creme `#FFF7ED`) |
| `src/analytics.mjs` | Lógica pura: gerador determinístico, filtros, KPIs, agregações, CSV |
| `src/app.mjs` | UI: renderização, gráficos SVG próprios, drill-down, exportação |
| `data/vendas.csv` | Dataset embutido: 1.500 vendas (seed 42), igual ao gerador |
| `scripts/generate-data.mjs` | Gera `data/vendas.csv` (determinístico) |
| `scripts/serve.mjs` | Servidor estático mínimo (para teste local e console-check) |
| `scripts/console-check.mjs` | Verificação A39: console do navegador totalmente silencioso |
| `powerbi/` | Modelo dimensional + medidas DAX (o equivalente ao `.pbix`) |
| `tests/` | 43 testes (`node --test`) — KPIs, filtros, CSV, fuzz, segurança estática |

## Modelo Power BI (o `.pbix`, em equivalente aberto)

Não há binário `.pbix` neste repositório — o formato é proprietário e não pode
ser gerado de forma reproduzível e auditável. O equivalente entregue é:

1. **O dashboard web interativo** (esta página, no GitHub Pages) — é ele que o
   usuário abre e usa; o `.pbix` nunca iria sozinho.
2. **`powerbi/modelo.md`** — modelo dimensional estrela (`fato_vendas` +
   `dim_produto`, `dim_canal`, `dim_vendedor`, `dim_regiao`, `dim_data`),
   com relacionamentos e dicionário de dados.
3. **`powerbi/medidas.dax`** — as medidas DAX (Receita, Pedidos, Ticket Médio,
   Receita Período Anterior, Crescimento %) prontas para colar no Power BI Desktop.
4. **`data/vendas.csv`** — a tabela fato, pronta para importar como fonte.

No Power BI Desktop: importar `data/vendas.csv` → criar as dimensões conforme
`powerbi/modelo.md` → colar as medidas de `powerbi/medidas.dax`.

## Testes

```bash
npm test   # node --test — 43 testes, 0 falhas
```

Cobertura: gerador determinístico, filtros (incl. valores desconhecidos e
entradas nulas), KPIs e tendências, agregações, séries temporais, CSV (incl.
neutralização de injeção de fórmula), fuzz com 500 filtros aleatórios e
segurança estática do front-end (sem `innerHTML`/`eval`, CSP sem
`frame-ancestors`, sem recurso externo).

## Segurança

- Zero dependência de runtime e zero recurso externo (sem CDN, sem fonte
  externa): não há o que comprometer no carregamento.
- CSP restritiva via `<meta>` (sem `frame-ancestors` — só vale por header) +
  frame-buster em JS (A7/A39).
- Exportação CSV neutraliza injeção de fórmula (`=`, `+`, `-`, `@`, tab, CR).
- Toda entrada (URL, formulário, gerador) é validada contra allowlists; valor
  desconhecido é ignorado, nunca executado.
- CI com Gitleaks (histórico completo + trava A51), TruffleHog `--verify`,
  Trivy, Semgrep + SARIF, dependency review, Socket.dev, ZAP DAST semanal e
  OSSF Scorecard. Ver `SECURITY.md` e `THREAT-MODEL.md`.
- **Canary token (A49):** tripwire de detecção — https://canarytokens.com/tags/terms/n6ohkoo2p9acb1sxtf5jxaj25/post.jsp — se alguém acessar essa URL, um alerta vai para o e-mail de monitoramento do mantenedor.

## Roadmap

- [ ] Comparativo ano a ano no gráfico de evolução (2025 vs. 2026).
- [ ] Meta mensal por produto (linha de meta no gráfico).
- [ ] Importação de CSV próprio (com validação e o mesmo fuzz de entrada).
- [ ] Modo escuro (mesma identidade, carvão como fundo).
- [ ] Curva ABC de produtos (A/B/C por participação na receita).

## Licença

MIT — ver `LICENSE`.


Matriz de camadas de testes (baseline A65): [docs/MATRIZ-TESTES.md](docs/MATRIZ-TESTES.md).
