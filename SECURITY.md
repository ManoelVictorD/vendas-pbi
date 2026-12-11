# Política de Segurança — vendas-pbi

## Reportar uma vulnerabilidade

**Não abra issue pública com detalhes da falha.** Use o reporte privado de
vulnerabilidades do GitHub (aba *Security → Report a vulnerability*) ou
escreva para o mantenedor pelo canal indicado no perfil do GitHub
([ManoelVictorD](https://github.com/ManoelVictorD)).

- Prazo de primeira resposta: **5 dias úteis**.
- Prazo de correção para falha crítica: **até 24 h** após a confirmação.
- O reporte é tratado em privado até a correção estar no ar; depois, o
  agradecimento (se o pesquisador quiser) vai para o `CHANGELOG.md`.

Também vale o contato em `/.well-known/security.txt` no site publicado
(RFC 9116).

## O que este projeto faz com dados

- **Nenhum dado real.** O dataset (“Mercadinho Bom Preço”) é fictício e
  gerado localmente com semente fixa (`scripts/generate-data.mjs`).
- **Nada sai do navegador.** Não há back-end, conta, cookie, analytics nem
  chamada de rede: a página só carrega arquivos do próprio repositório.
- **Nenhum dado pessoal** é coletado, armazenado ou transmitido — nem no
  dashboard, nem nos testes, nem no CI.
- A exportação CSV baixa só as vendas filtradas que já estão na tela, com
  neutralização de injeção de fórmula.

## Controles aplicados

Ver `THREAT-MODEL.md` (modelo de ameaças + mapa OWASP Top 10:2025) e
`docs/adversarial-test.md` (teste adversário executado antes desta versão).
Resumo: Gitleaks + TruffleHog `--verify`, Trivy, Semgrep + SARIF, dependency
review, Socket.dev, ZAP DAST, OSSF Scorecard, CSP restritiva, frame-buster,
validação de entrada com allowlists, fuzz de filtros em CI.

## Plano de resposta a incidente

1. **Quem age:** o mantenedor (Manoel Victor Duarte).
2. **Conter:** se um segredo vazar, ele é revogado/rotacionado primeiro; o
   histórico é tratado depois (segredo vazado = comprometido).
3. **Prazo:** falha crítica em até 24 h; demais, no próximo ciclo.
4. **Comunicar:** quem usa o projeto é avisado via release notes e, se houver
   dado afetado (não há dado real aqui), pelos canais do repositório.
5. **Registrar:** post-mortem curto no `CHANGELOG.md` + ajuste na baseline
   quando a falha revelar um controle ausente.
