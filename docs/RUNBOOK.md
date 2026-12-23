# Runbook de operacao: vendas-pbi

Procedimento derivado do README, dos workflows em `.github/workflows/`
e de `docs/SLO.md` e `docs/ROLLBACK.md` deste repositorio. Nada aqui
foi inventado: sem endpoint, contato ou etapa que o repositorio nao
tenha.

## Escopo

Dashboard de vendas no estilo Power BI publicado no GitHub Pages,
com graficos, filtros e tabela pre-renderizados no HTML e dataset
ficticio com janela declarada de jan/2025 a nov/2026. Sem conta e
sem dado real de cliente.

## Subida local

Comando do README, na raiz do repositorio:

```bash
node scripts/serve.mjs 4173
npm test
```

O servidor local serve em http://127.0.0.1:4173/ e `npm test` roda
a suite node:test. O frescor do dataset ficticio confere com
`npm run check-frescor`.

## Publicacao

O workflow `pages.yml` publica o dashboard no GitHub Pages a
partir da branch principal, com `ci.yml` verde no commit. A
pre-renderizacao de graficos, filtros e tabela no HTML faz parte
do orcamento de performance: nao volte a renderizar so via
JavaScript sem remediar o budget.

## Saude e verificacao

- Uptime: `uptime.yml`. DAST: `zap.yml`.
- Frescor: `frescor-dados.yml` e `npm run check-frescor` conferem a
  janela declarada do dataset ficticio.
- CI de push: `ci.yml`, `secret-scan.yml`, `scorecard.yml`,
  `socket.yml` e `pre-commit.yml`. Mutacao agendada:
  `mutacao.yml`.
- Orcamento: `npm run perf-budget` sobre `index.html`,
  `styles.css` e `src`.
- Objetivo de `docs/SLO.md`: demonstracao ou servico disponivel e
  integro, com orcamento de erro mensal de 1% das verificacoes de
  uptime quando ha uptime. Falha de deteccao so fecha com recuperacao
  verificada, nunca por silencio.
- Nunca acesse a URL do canario A49, em nenhuma hipotese: ela existe
  para detectar acesso indevido, nao para teste.

## Incidente

- Site fora do ar ou adulterado: reverta para o ultimo commit
  integro e republica pelo `pages.yml`.
- Numero do dashboard divergindo do dataset: corrija na fonte do
  dado ou na analise em `src/analytics.mjs`, com teste, e registre
  no CHANGELOG. Dataset ficticio nunca e apresentado como dado
  real.
- Reporte de seguranca: canal privado de `SECURITY.md`, nunca
  issue publica com detalhe exploravel.
- Registre o observado, o commit em producao e o horario antes de
  corrigir. Correcao entra pelo fluxo normal, com CI verde, nunca por
  edicao direta no artefato publicado.
- Vulnerabilidade ou segredo exposto nunca vai para issue publica:
  siga o canal privado de `SECURITY.md`. Duvida de uso e bug sem
  detalhe exploravel seguem os templates citados em `SUPPORT.md`.

## Rollback

1. Identifique a ultima release ou tag boa em GitHub Releases.
2. Restaure o artefato dela sem tocar dado do usuario.
3. Verifique a demonstracao abrindo, o console limpo e a suite verde
   no commit restaurado.
4. Registre causa e correcao no CHANGELOG antes de nova release.
Pages: redeploy do commit da tag boa pelo workflow de
publicacao.
Drill: exercitar este roteiro a cada release maior, como manda
`docs/ROLLBACK.md`.
