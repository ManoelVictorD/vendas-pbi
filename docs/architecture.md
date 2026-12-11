# Arquitetura — vendas-pbi

## Visão geral

Site 100% estático, sem servidor e sem dependência de runtime. O navegador
baixa 4 arquivos (`index.html`, `styles.css`, `src/app.mjs`,
`src/analytics.mjs`) e o dataset é gerado em memória com semente fixa — o
mesmo dataset que está commitado em `data/vendas.csv`. Publicação no GitHub
Pages via workflow dedicado.

```
┌─────────────────────────────────────────────────────────────┐
│ Navegador (tudo local, sem rede após o carregamento)        │
│                                                             │
│  index.html ──► styles.css (design system próprio)          │
│       │                                                     │
│       └──► src/app.mjs ──► src/analytics.mjs (lógica pura) │
│                │  render, SVG, eventos, drill-down          │
│                └──► dados gerados (seed 42, 1.500 vendas)  │
└─────────────────────────────────────────────────────────────┘
```

## Decisões (e o porquê)

1. **Zero dependência de runtime, sem framework, sem CDN.**
   Um dashboard de vendas para pequena empresa não precisa de React, Vite ou
   biblioteca de gráficos: SVG próprio + JS vanilla bastam, e eliminam a
   maior superfície de ataque (CDN comprometido, SRI, fonte externa) e o
   build. O preço é código próprio de gráfico — aceito, porque são 2 gráficos
   simples (linha + barras) e o teste cobre a lógica.
2. **Lógica pura separada da UI (`src/analytics.mjs`).**
   Gerador, filtros, KPIs, agregações e CSV são funções puras e
   determinísticas — testáveis com `node:test` sem DOM, sem navegador.
   A UI só renderiza o que elas devolvem. Se um dia houver back-end, a
   lógica migra sem reescrever a UI.
3. **Dataset determinístico (mulberry32, seed 42).**
   O mesmo seed gera sempre as mesmas 1.500 vendas, na mesma ordem. Isso
   torna o dashboard, o CSV embutido e os testes coerentes entre si — e
   permite reproduzir qualquer número do demo. O teste `data.test.js` prova
   que `data/vendas.csv` é byte a byte igual ao gerador.
4. **Filtros na URL (estado compartilhável).**
   Cada recorte tem uma URL (`?periodo=90d&canal=whatsapp`) — o dono da loja
   compartilha o recorte com o contador sem print. Valores fora da allowlist
   são ignorados (nunca quebram a página).
5. **Gráficos em SVG construídos por DOM API, nunca por `innerHTML`.**
   Dado que vem do dataset (nome de produto, vendedor) nunca passa por
   parser de HTML — só `textContent`. É o controle anti-XSS estrutural,
   verificado por teste estático em CI.
6. **Modelo dimensional documentado, não binário `.pbix`.**
   O `.pbix` é proprietário e não é gerável de forma reproduzível/auditável.
   O equivalente entregue (`powerbi/modelo.md` + `medidas.dax` +
   `data/vendas.csv`) é importável no Power BI Desktop e versionável.

## Modelo de dados (resumo — detalhe em `powerbi/modelo.md`)

Estrela: `fato_vendas` (1.500 linhas: data, produto, canal, vendedor, região,
quantidade, preço unitário, total) + dimensões `dim_produto` (12),
`dim_canal` (5), `dim_vendedor` (6), `dim_regiao` (5), `dim_data`.
Camada semântica única: “receita” = soma de `total`; “ticket médio” =
receita / pedidos; “pedido” = uma venda (uma linha). Sem essa definição única,
dois relatórios discordariam.

## Fluxos

- **Carregar:** gera o dataset → lê filtros da URL → filtra → calcula KPIs
  (período atual vs. anterior) → renderiza gráficos, tabela e filtros ativos.
- **Filtrar:** select/busca/período → sanitiza → re-renderiza tudo (o gráfico
  de evolução, os 4 rankings e a tabela usam sempre o mesmo conjunto filtrado).
- **Drill-down:** clique (ou Enter) numa barra → fixa aquele filtro → todo o
  dashboard recalcula; “Limpar filtros” volta (mantém o período).
- **Exportar:** filtra → `salesToCsv` (com neutralização de fórmula) → Blob
  → download `vendas-pbi-<periodo>.csv`.
- **Gerar dados:** semente/quantidade validadas (faixa 100–10.000) → regenera
  → re-renderiza; a nota do painel registra o dataset ativo.

## Segurança (resumo — detalhe em `THREAT-MODEL.md`)

CSP restritiva via `<meta>` (sem `frame-ancestors`), frame-buster, validação
de entrada com allowlists, CSV Injection neutralizado, fuzz em CI, console
silencioso (A39) verificado com navegador headless real.

## Testes

`npm test` — 43 testes: gerador, filtros, KPIs, séries, CSV, dataset embutido,
fuzz (500 entradas), segurança estática. O console-check (`npm run
console-check`) abre o site no Chromium headless e interage com os filtros.
