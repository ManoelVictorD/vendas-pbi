# Changelog — vendas-pbi

Todas as mudanças relevantes deste projeto, em ordem reversa.

## [1.0.0] — 2026-12-11

### Adicionado

- Dashboard interativo completo (GitHub Pages): KPIs com tendência vs.
  período anterior (receita, pedidos, ticket médio, itens), evolução mensal
  da receita, vendas por produto/canal/vendedor/região com drill-down,
  tabela de top produtos, filtros (período, canal, região, vendedor,
  produto, busca) com estado na URL e exportação CSV.
- Gerador de dados determinístico (seed 42, 1.500 vendas, jan/2025–nov/2026)
  + dataset embutido `data/vendas.csv` byte a byte igual ao gerador.
- Modelo Power BI documentado (`powerbi/modelo.md` + `powerbi/medidas.dax`)
  — o equivalente aberto ao `.pbix`, que acompanha o dashboard web.
- 43 testes (`node --test`): gerador, filtros, KPIs, séries, CSV, dataset,
  fuzz (500 entradas) e segurança estática do front-end.
- Teste adversário documentado (`docs/adversarial-test.md`): 14 vetores,
  0 achados abertos; 4 achados corrigidos na mesma passada.
- CI completa: Gitleaks (+ trava A51), TruffleHog `--verify`, Trivy,
  Semgrep + SARIF, dependency review, Socket.dev, ZAP DAST, OSSF Scorecard,
  SBOM, verificação de `actions.lock`, console silencioso (A39) com
  navegador headless e interação real.
- `SECURITY.md`, `THREAT-MODEL.md` (mapa OWASP Top 10:2025), `docs/architecture.md`,
  `/.well-known/security.txt`, pre-commit com Gitleaks, Dependabot.
