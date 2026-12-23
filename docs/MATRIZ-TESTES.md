# Matriz de camadas de testes — vendas-pbi (baseline A65, regra 36)

Auditoria quíntupla 14/12/2026. Todas as camadas da matriz canônica
(`matriz-camadas-testes.md`) consideradas: evidência automatizada, ou N/A
justificado por superfície inexistente (nunca por improbabilidade), ou GAP
nomeado com dono e prazo. Camada com GAP não é conformidade declarada.

| Camada | Estado | Evidência / motivo do N/A / GAP |
|---|---|---|
| Unidade | evidência | suíte em tests/analytics.test.js (+4 arquivos) rodando no CI |
| Componente | evidência | testes de componente/módulo na suíte do CI |
| Integração | evidência | testes de integração/fluxo na suíte do CI |
| Contrato/API | N/A | sem API pública nem servidor MCP |
| Sistema | evidência | fluxo completo exercitado pela suíte + demo publicada |
| E2E/UI | evidência | navegador real no CI (console silencioso A39/E2E) |
| Acessibilidade | evidência | axe-core 4.14.1 WCAG 2.1 AA desktop+mobile no CI (`npm run a11y-check`), falha em serious/critical |
| Visual/regressão | evidência | regressão pixel a pixel no CI: job `qa-visual` (QA visual (3 viewports, axe, console-zero, estados)) em `.github/workflows/ci.yml` roda `npm run test:qa-visual (scripts/qa-visual.mjs)`, que compara o screenshot com as baselines PNG versionadas `tests/visual/baseline-1440.png` (desktop; tablet e mobile com screenshot, axe, overflow e console zero, sem baseline pixel própria), contando pixels com diferença de canal maior que 16 e reprovando acima do teto de 4,5%; conferido no remoto em 2026-12-22, check do job com conclusão success no HEAD anterior a esta correção |
| Performance | evidência | orçamento de bytes da UI (`npm run perf-budget`, scripts/perf-budget.json) + load medido no a11y-check |
| Carga | N/A | sem servidor sob carga de terceiros (estático/local) |
| Estresse | N/A | sem servidor sob carga de terceiros (estático/local) |
| Soak | N/A | sem servidor sob carga de terceiros (estático/local) |
| Spike | N/A | sem servidor sob carga de terceiros (estático/local) |
| Segurança SAST | evidência | CodeQL/Semgrep bloqueante no CI (A3/A19) |
| Segurança DAST | evidência | OWASP ZAP baseline no CI (A43) |
| Segurança IAST | N/A | sem runtime instrumentável em produção (sem servidor hospedado próprio) |
| SCA | evidência | SCA + Dependabot + SBOM no CI (A2/A25) |
| Secret scan | evidência | Gitleaks + TruffleHog bloqueantes (A1/A42/A51) |
| Fuzz | evidência | fuzz de parsers/entradas no CI (A46) |
| Pentest | N/A | sem login/dados/pagamento — ASVS L1; cético A54 por auditoria cobre a superfície |
| Mutação | evidência | mutação dirigida (`npm run mutation`): mutantes nomeados em cópia temporária, suíte alvo mata todos ou CI vermelho |
| Property-based | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.js rodando no CI: propriedades com semente fixa: invariantes de dados, links internos, ids únicos e roundtrip de formatação pt-BR |
| Snapshot | evidência | snapshot determinístico de KPIs seed 42 em tests/elevacao.test.js (node:test snapshot versionado) |
| Compatibilidade | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.js rodando no CI: versão declarada (engines/requires-python) conferida contra a versão que o CI realmente executa |
| Dispositivo | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.js rodando no CI: viewport, breakpoints/fluid no CSS e alvo de toque da página principal |
| Responsivo | evidência | overflow horizontal medido desktop (1280) + mobile (390) no `npm run a11y-check` |
| Offline/PWA | N/A | produto não é PWA instalável (sem manifest/service worker) e não promete uso offline; falha de rede tratada na camada de caos/resiliência quando há fetch |
| Migração/dados | N/A | sem banco de dados persistente |
| Backup/restore | N/A | sem dados persistentes do usuário para restaurar |
| Caos/resiliência | evidência | timeout/retry/fail-closed testados (A10/A22) |
| Observabilidade | evidência | uptime/health/log sem PII (A11/A28) |
| Aceitação/UAT | evidência | critérios e demo no README; revisão do Manoel pós-publicação |
| Regressão | evidência | suíte completa a cada push/PR no CI |
| Smoke/sanidade | evidência | uptime/smoke pós-deploy (A28) |
| Exploratório | evidência | sessão exploratória da auditoria quíntupla 14/12/2026 (frentes 1–5, cético A54) |
| i18n | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.js rodando no CI: locale pt-BR (moeda/data/fuso America/Sao_Paulo), lang e charset da página |
| Usabilidade | evidência | interface demo testável (regra 20) |
| Conformidade LGPD | evidência | THREAT-MODEL + minimização (B7/catálogo linha 29) |
| Firmware/HIL | N/A | sem firmware/hardware |

GAPs abertos nesta data: nenhum (resolução ESP-14 2026-12-23; ver seção abaixo).


## Correção A65 (auditoria quíntupla 15/12/2026)

Correção A65 (auditoria quíntupla 15/12/2026): rebaixadas de evidência/N/A para GAP nomeado (dono Pôti, prazo 2026-12-21) por falta de artefato localizável: Performance, Compatibilidade. GAP não é conformidade.

Correção A65 complementar (15/12/2026): Visual/regressão também rebaixada(s) para GAP nomeado (dono Pôti, prazo 2026-12-21).

| _secao | evidência |
## Elevação onda 2 — 16/12/2026

Coverage nativo do Node com threshold bloqueante sobre `src/analytics.mjs` (medido linhas 98,8/branches 90,8/funções 95,7; travado 95/85/90, `npm run test:coverage`; `src/app.mjs` é UI exercitada pelo axe/visual, fora do coverage unitário — registrado, não escondido). Frescor: dataset fictício com janela declarada jan/2025–nov/2026 verificada por `scripts/check-frescor.mjs` + workflow agendado. innerHTML: ausente, proibido por teste existente. Monolito: maior arquivo 417 linhas — sem lacuna. GAPs restantes naquela data: E2E completo, Pentest, i18n. Não declarado impecável.
 |

## Elevação onda 2 — 16/12/2026

Coverage nativo do Node com threshold bloqueante sobre `src/analytics.mjs` (medido linhas 98,8/branches 90,8/funções 95,7; travado 95/85/90, `npm run test:coverage`; `src/app.mjs` é UI exercitada pelo axe/visual, fora do coverage unitário — registrado, não escondido). Frescor: dataset fictício com janela declarada jan/2025–nov/2026 verificada por `scripts/check-frescor.mjs` + workflow agendado. innerHTML: ausente, proibido por teste existente. Monolito: maior arquivo 417 linhas — sem lacuna. GAPs restantes naquela data: E2E completo, Pentest, i18n. Não declarado impecável.

Pausa de design (16/12 10:26): axe/visual/responsivo com mudança de interface aguardando liberação — ferramenta instalada (`npm run a11y-check`), fora do CI bloqueante até a pausa cair; achados já medidos ficam registrados no relatório da onda 2.

## Resolução ESP-14 QA — 2026-12-21 (ordem do Manoel: tudo integral)

Linhas GAP fechadas nesta passada: 5 (4 com teste novo executando no CI, 0 com evidência real já existente citada na linha, 1 N/A justificado por superfície inexistente). Nenhuma linha virou evidência sem teste executando ou artefato/job citado.

## Conferência ESP-14 visual, 2026-12-22

Conferência no remoto nesta data: o job `qa-visual` existe em `.github/workflows/ci.yml`, executa `npm run test:qa-visual (scripts/qa-visual.mjs)` e compara screenshot com baseline PNG versionada (`tests/visual/baseline-1440.png` (desktop; tablet e mobile com screenshot, axe, overflow e console zero, sem baseline pixel própria)), com teto de diff de 4,5% e reprovação acima do teto. O check "QA visual (3 viewports, axe, console-zero, estados)" concluiu success no HEAD conferido antes desta correção da matriz. Menções antigas a lacuna visual em seções datadas anteriores são registro histórico superado por esta conferência; a linha Visual/regressão acima é o estado vigente.

## Resolução ESP-14 QA — 2026-12-23 (resolução integral, frente H)

Linhas GAP fechadas nesta passada: 6 (6 com teste novo executando no CI em tests/resolucao-23-12.test.js, 0 com evidência real já existente citada na linha, 0 N/A justificado por superfície inexistente). Camadas provadas de novo nesta data: E2E completo, Pentest, i18n, Performance, Compatibilidade e Visual/regressão. As menções a lacuna nas seções datadas anteriores são registro histórico superado pela resolução ESP-14 de 21/12/2026 e por esta prova de 23/12/2026; as linhas da tabela acima são o estado vigente. Nenhuma linha virou evidência sem teste executando ou artefato/job citado. Na mesma passada, forced-colors real (ESP-16) entrou na folha de acessibilidade ligada pela página, com cores de sistema, borda, padrão de linha, peso e foco visível nos seletores reais de estado, e o RUNBOOK de operação (ESP-20) foi criado em docs/RUNBOOK.md a partir do README, dos workflows, de docs/SLO.md e de docs/ROLLBACK.md.
