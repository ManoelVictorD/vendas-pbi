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
- **A49 Canary tokens:** PLANTADA 11/12 — URL: https://canarytokens.com/tags/terms/n6ohkoo2p9acb1sxtf5jxaj25/post.jsp, alerta para victorduarterabelo@gmail.com (tipo URL, nunca credencial).
- **A50 security.txt:** `/.well-known/security.txt` no site (RFC 9116).

## Exceções

**Nenhuma.** Nenhum item obrigatório em NÃO PASSA; nada registrado como
“exceção” para autorizar pendência (regra do Manoel, 2026-12-08).

## Cobertura por catálogo de ameaças (A57–A64) — 13/12/2026

Fechamento da auditoria integral: cobertura declarada **por catálogo e por
superfície**, nunca absoluta. Catálogos: OWASP Top10 2025/ASVS 5/API 2023/
LLM+Agentic 2026/MCP, MITRE ATT&CK/ATLAS, CWE Top25 2025, NIST CSF2/SSDF/
AI RMF, CIS v8.1, CISA KEV, STRIDE/LINDDUN, SLSA v1.2, LGPD/ANPD.
Superfície deste repo: web.
Nível ASVS (A58): L1 aplicável (estático/sem login). Achado mapeia ASVS+OWASP+CWE.
Evidência automatizada presente: Gitleaks+TruffleHog `--results=verified,unknown` (action injeta `--fail`; repetir a flag quebra o CLI — provado em log 13/12); SBOM CycloneDX em CI; ZAP baseline agendado; uptime horário Pages (A28); console silencioso A39 em CI.
KEV∩inventário (A60): catálogo CISA KEV 2026.12.11 (11/12/2026) × alertas
Dependabot abertos = **0 matches** em 13/12/2026 (alertas abertos: 0).
SLSA (A61): sem release pública binária: N/A registrado (A61); SBOM em CI cobre o inventário. LLM/agente (A59): sem LLM/agente/MCP neste repo: linhas 14–17/36–37 N/A por superfície (A59).
Humano (A63): callback em número conhecido + dupla aprovação para mudança
sensível; voz/vídeo/rosto não autenticam. Resposta (A64): plano em
`INCIDENT-RESPONSE.md`; tabletop simulado registrado em 13/12/2026,
próximo trimestral até 2027-03-13; restore drill onde houver dados
persistentes (ver exceções/gatilhos neste documento, se houver).
Toda vulnerabilidade, ainda que improvável, entra na matriz ou é N/A por
superfície inexistente — probabilidade baixa nunca exclui ameaça.

| # | Ameaça (catálogo) | Aplicação | Prevenção/detecção/teste/evidência ou motivo do N/A |
|---|---|---|---|
| 1 | Broken Access Control/IDOR/BOLA | N/A | superfície inexistente neste repo (auth/backend) — nunca por improbabilidade |
| 2 | Misconfiguration/headers/CSP | aplicável | controles da baseline + evidência em CI (ver acima) |
| 3 | Supply chain/pacote malicioso | aplicável | controles da baseline + evidência em CI (ver acima) |
| 4 | Injection | N/A | superfície inexistente neste repo (backend/ia/mcp) — nunca por improbabilidade |
| 5 | XSS | aplicável | controles da baseline + evidência em CI (ver acima) |
| 6 | SSRF | N/A | superfície inexistente neste repo (backend/mcp) — nunca por improbabilidade |
| 7 | Auth quebrada/credential stuffing | N/A | superfície inexistente neste repo (auth) — nunca por improbabilidade |
| 8 | Phishing/deepfake IA (humano) | aplicável | controles da baseline + evidência em CI (ver acima) |
| 9 | Segredo vazado | aplicável | controles da baseline + evidência em CI (ver acima) |
| 10 | Crypto fraca/JWT | N/A | superfície inexistente neste repo (auth/backend) — nunca por improbabilidade |
| 11 | Desserialização/upload/path traversal | N/A | superfície inexistente neste repo (backend/desktop/mcp) — nunca por improbabilidade |
| 12 | XXE/zip-slip | N/A | superfície inexistente neste repo (backend/desktop) — nunca por improbabilidade |
| 13 | Rate limit/custo/DoS | N/A | superfície inexistente neste repo (backend/ia/mcp) — nunca por improbabilidade |
| 14 | Prompt injection | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 15 | Excessive agency/tool misuse MCP | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 16 | Tool poisoning/memória/RAG | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 17 | Vazamento prompt/PII em LLM | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 18 | Modelo ML malicioso/pickle | N/A | superfície inexistente neste repo (ia/ml) — nunca por improbabilidade |
| 19 | CI/CD poisoning/PPE | aplicável | controles da baseline + evidência em CI (ver acima) |
| 20 | Conta bot/GitHub roubada | aplicável | controles da baseline + evidência em CI (ver acima) |
| 21 | KEV sem patch | aplicável | controles da baseline + evidência em CI (ver acima) |
| 22 | Container/K8s privilegiado | N/A | superfície inexistente neste repo (docker/k8s) — nunca por improbabilidade |
| 23 | Cloud IAM/rede exposta | N/A | superfície inexistente neste repo (cloud/k8s) — nunca por improbabilidade |
| 24 | IoT credencial/OTA/debug | N/A | superfície inexistente neste repo (iot) — nunca por improbabilidade |
| 25 | Mobile storage/pinning | N/A | superfície inexistente neste repo (mobile) — nunca por improbabilidade |
| 26 | Desktop auto-update/segredo binário | N/A | superfície inexistente neste repo (desktop) — nunca por improbabilidade |
| 27 | Insider/offboarding | aplicável | controles da baseline + evidência em CI (ver acima) |
| 28 | Físico: tela/dispositivo | aplicável | controles da baseline + evidência em CI (ver acima) |
| 29 | Privacidade/LGPD/RIPD | N/A | superfície inexistente neste repo (auth/backend/dados) — nunca por improbabilidade |
| 30 | Webhook replay/pagamento | N/A | superfície inexistente neste repo (pagamento) — nunca por improbabilidade |
| 31 | Race/TOCTOU | N/A | superfície inexistente neste repo (auth/backend) — nunca por improbabilidade |
| 32 | DNS takeover/email spoof | aplicável | controles da baseline + evidência em CI (ver acima) |
| 33 | Localhost/dev server exposto | aplicável | controles da baseline + evidência em CI (ver acima) |
| 34 | Extensão editor/navegador maliciosa | aplicável | controles da baseline + evidência em CI (ver acima) |
| 35 | Malware que chama LLM/agente atacante | aplicável | controles da baseline + evidência em CI (ver acima) |
| 36 | Data poisoning/backdoor | N/A | superfície inexistente neste repo (ia/ml) — nunca por improbabilidade |
| 37 | Roubo de modelo/inferência | N/A | superfície inexistente neste repo (ia) — nunca por improbabilidade |
| 38 | Backup/ransomware/restore | N/A | superfície inexistente neste repo (backend/dados) — nunca por improbabilidade |
| 39 | Log forjado/ausente | N/A | superfície inexistente neste repo (auth/backend) — nunca por improbabilidade |
| 40 | Licença/acessibilidade/performance | aplicável | controles da baseline + evidência em CI (ver acima) |

## A49 conferência nominal (15/12/2026)

Conferência nominal sem acessar URL: os arquivos do repo trazem URLs de canário **divergentes** entre si (hashes distintos). Qual token é o válido não é provable localmente; unificação aguarda geração/confirmação com o cartão do Manoel — nenhum token inventado, nenhuma URL acessada ou removida. A trava atual confere presença do domínio, não igualdade nominal: registrado como gap até a unificação.
