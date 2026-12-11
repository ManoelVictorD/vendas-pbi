# Modelo de Ameaças — vendas-pbi

> Categoria do projeto (baseline, seção 3): **site estático / dashboard sem
> dados de usuário**. Não há login, banco, back-end, upload nem pagamento.
> Vale a seção 1 (A1–A51) com as adaptações da seção 3; a seção 2 (back-end)
> é N/A com o motivo registrado abaixo.

## Ativos (o que precisa de proteção)

| Ativo | Valor | Onde vive |
|---|---|---|
| Código-fonte e histórico Git | Alto — é o portfólio do autor | GitHub (público) |
| Site publicado (Pages) | Médio — reputação; se adulterado, engana quem usa | GitHub Pages |
| Dataset fictício | Baixo — dado inventado, sem valor fora do demo | `data/vendas.csv` |
| Credencial do CI (GITHUB_TOKEN) | Alto — se vazada/ampliada, permite push malicioso | GitHub Actions (efêmera, escopo mínimo) |

Não há dado pessoal, segredo de aplicação, chave de API nem dado de usuário.
Não há “joia da coroa” de dados — o alvo real é a **integridade do código e
do site**.

## Atores e vetores

| Ator | Vetor | Controle |
|---|---|---|
| Atacante externo | Empurrar segredo por engano / dependência maliciosa | Gitleaks + TruffleHog `--verify` (A1/A42), Trivy + Socket.dev (A2/A47), `npm audit` bloqueante, lockfile |
| Atacante externo | XSS via dado renderizado (nome de produto, busca, parâmetro de URL) | Sem `innerHTML`/`eval` (teste estático em CI); só `textContent`; validação com allowlists (A9); CSP restritiva (A7) |
| Atacante externo | CSV Injection na exportação (fórmula em célula) | Neutralização com `'` em célula que começa com `= + - @` tab CR (teste dedicado) |
| Atacante externo | Clickjacking (site em frame malicioso) | Frame-buster em JS (Pages não permite header; `frame-ancestors` nunca em `<meta>`, A39) |
| Atacante externo | Dependência de build comprometida | Actions fixadas por SHA (A17) + `actions.lock` verificado em CI (A34) + zizmor |
| Atacante externo | Site adulterado no deploy | Deploy só via workflow `pages.yml` com permissões mínimas; branch protection exige CI verde (A15) |
| Usuário legítimo (engano) | Filtro/URL malformada quebra o dashboard | Sanitização com defaults (A9/A10); fuzz de 500 entradas em CI (A46); testes com dado nulo/malformado |
| Operador | Runtime desatualizado com CVE | Node pinado ≥ 24.24.0 no CI (A32); `engines` no `package.json` |

## Mapa OWASP Top 10:2025 (web)

| Categoria | Aplicabilidade | Estado |
|---|---|---|
| A01 Broken Access Control | N/A — sem login nem recurso restrito | — |
| A02 Security Misconfiguration | CSP, headers via meta, CI | Aplicado; verificado por teste estático |
| A03 Software Supply Chain Failures | Deps de build + Actions | SHA pins, lockfile, Socket.dev, SBOM |
| A04 Cryptographic Failures | N/A — sem dado sensível em repouso/trânsito próprio; HTTPS pelo Pages | — |
| A05 Injection | XSS + CSV Injection + injeção via URL | Testes dedicados + fuzz; 0 achado aberto |
| A06 Insecure Design | Modelo de ameaças antes do código | Este documento |
| A07 Authentication Failures | N/A — sem autenticação | — |
| A08 Software or Data Integrity Failures | Integridade do build/deploy | SHA pins, lockfile, SBOM, branch protection |
| A09 Security Logging and Alerting Failures | Logs de CI + monitoramento de uptime | `uptime.yml` horário; sem log de dado sensível (A11) |
| A10 Mishandling of Exceptional Conditions | Falha fechada: entrada inválida = default/ignorado, nunca liberação | Fuzz + testes de dado inconsistente |

## O que NÃO se aplica (seção 2 — com motivo)

B1/B2 (auth/autorização), B3/B4/B5 (criptografia lado servidor, segredos),
B6 (audit logging de usuário), B7 (LGPD — nenhum dado pessoal coletado),
B8 (rate limiting — sem API própria), B9/B10 server-side, B11 (upload),
B12 (backup — o Git é o backup), B13 (pagamentos): **não há back-end nem
dado de usuário**. Se o projeto ganhar login, API ou persistência, ele MUDA
DE CATEGORIA e a seção 2 passa a valer integralmente — registrado aqui para
não haver dúvida.

## Itens P2 documentados (não bloqueiam, com motivo)

- **A18 OSSF Scorecard:** workflow `scorecard.yml` existe e roda a cada push
  (pontuação acompanhada).
- **A25 SBOM:** job `sbom` no CI gera CycloneDX a cada push. Build
  reproduzível N/A: não há artefato de release (site estático servido do repo).
- **A26 Plano de resposta a incidente:** em `SECURITY.md` (quem, conter,
  prazo, comunicar, registrar).
- **A27 Segurança de domínio:** N/A — o site usa domínio do GitHub Pages
  (`manoelvictord.github.io`), não domínio próprio.
- **A28 Monitoramento:** `uptime.yml` (check horário + issue de alerta).
- **A49 Canary tokens:** PENDENTE DE CRIAÇÃO VIA NAVEGADOR — a criação do
  token URL exige a interface web da canarytokens.org; a API pública não
  respondeu neste ambiente (tentativa registrada em 11/12/2026, retorno vazio).
  A URL canary será plantada no README assim que criada, sem depender de
  nenhuma outra entrega. Não é credencial (nunca canary de credencial — ela
  tripularia o A1).
- **A50 security.txt:** `/.well-known/security.txt` no site (RFC 9116).

## Exceções

**Nenhuma.** Nenhum item obrigatório em NÃO PASSA; nada registrado como
“exceção” para autorizar pendência (regra do Manoel, 2026-12-08).
