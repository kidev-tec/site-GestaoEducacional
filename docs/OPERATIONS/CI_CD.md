# CI/CD e supply chain

> **Foundation Readiness — fase CI/CD Foundation Hardening (SPEC v1.0.0 FROZEN).**
> Consolidado em 2026-12-09 (release t_2925d173). Foundation pronta ≠ produto 10/10:
> os gates abaixo provam a **estrutura**; funcionalidades de produto inexistentes seguem
> NOT_IMPLEMENTED com critérios de ativação (SPEC D-17) — nunca apresentadas como aprovadas.

## Estado real (comprovado por execução — SPEC D-18)

| Item                                                     | Estado       | Evidência                                                                                                                                                                                                                                                                                                         |
| -------------------------------------------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lane PR `ci-pr.yml` (12 jobs + agregador)                | READY        | runs [48249345803](https://github.com/kidev-tec/site-GestaoEducacional/actions/runs/48249345803) + [48249338592](https://github.com/kidev-tec/site-GestaoEducacional/actions/runs/48249338592) no head `844a3d5` — 25/25 checks PASS; paridade vs `gates.yml` legado provada nos reruns QA 26/26 (head `61b7e17`) |
| `gates.yml` legado                                       | REMOVIDO     | commit `844a3d5` (PLAN T9) — paridade provada **antes** da remoção                                                                                                                                                                                                                                                |
| Cobertura 100×4 (`functions: 100` adicionado)            | READY        | artifact coverage-summary do run 48226785688, verificação independente (review t_0ff09515)                                                                                                                                                                                                                        |
| Lanes nightly (`mutation-score`, `full-audit`) e release | NOT_VERIFIED | definidas em `config/ci-jobs.json`; 0 runs (schedule 03:00 UTC ainda não disparou)                                                                                                                                                                                                                                |

**Jobs da lane PR (IDs estáveis — renomear job = quebrar required check):**
`setup-doctor` (npm ci + doctor + `verify-action-pins` D-4) · `lint-format` (Biome `ci --error-on-warnings`) ·
`typecheck` · `unit-coverage` (thresholds vitest 100×4 + `verify-coverage-reports.mjs`) · `web-build` ·
`kit-validate` · `gpg-verify` · `secret-scan` (gitleaks) · `sast-codeql` · `dependency-audit` ·
`sbom-licenses` (CycloneDX + allowlist) · `quality-gate` (agregador fail-closed, fonte `config/ci-jobs.json`).

Regras vigentes (SPEC): `npm ci` sem fallback em todo job; actions externas por SHA imutável
(`.github/ACTIONS.lock.json` + `scripts/verify-action-pins.mjs` rodando em CI); `permissions: {}`
top-level + permissões mínimas por job; resultado JSON por job (`report-result.mjs`) vinculado ao
SHA do head do PR; `concurrency` + `timeout-minutes` por job; zero segredos de produção.
Thresholds 100×4 e mutation break 95 são **intocáveis** — nunca rebaixar.

## Required checks + branch protection (proposta — HUMANO aplica)

Required checks para `staging`/`main` = os 12 jobs da lane PR acima (lista canônica:
`config/ci-jobs.json`). Proposta completa (payload ruleset, PR obrigatório com 1 approval
independente, dismiss stale, linear history, bloqueio de force-push/delete):
`docs/GOVERNANCE/BRANCH_PROTECTION.md`.
Estado atual: **UNPROTECTED** — aplicação é responsabilidade humana (Rafael), somente após o
merge do PR #1 com checks verdes. Agentes não alteram proteções de branch.

## Pendências NOT_IMPLEMENTED / NOT_VERIFIED (reservadas à evolução do produto — SPEC D-17)

- **OpenAPI/SDK/breaking changes (Req 18)** — NOT_IMPLEMENTED. Ativação: corrigir path do
  `generate-client.mjs` e tipar body/response; exportar `/openapi.json` do release candidate
  real (staging integrado); diff breaking (oasdiff) no lane release; contrato de consumidor
  testado (web+desktop).
- **Design tokens/Storybook/regressão visual/a11y (Req 19)** — NOT_IMPLEMENTED. Ativação:
  aprovação DES-DEC-01 (fonte de tokens); Storybook cobrindo variantes/estados; tool de
  visual regression com baseline aprovada; axe/WCAG 2.2 AA com revisão humana.
- **E2E integrado (Req 20)** — NOT_IMPLEMENTED. Ativação: infra Playwright (browsers alvo);
  matriz de cenários P0; runs estáveis em CI sem flaky não mitigado.
- **mutation-score** — NOT_VERIFIED: score local real **70.39** (Stryker, 304 mutantes:
  214 killed / 87 survived / 3 NoCoverage). Break 95 **intacto** — remediação = matar
  mutantes com testes reais + primeira run nightly (relatório: `stryker-report.json` do card
  do rework).
- **nightly/release lanes** — NOT_VERIFIED (0 runs agendadas).
- LOW registradas (não-bloqueantes): R8 — nightly sem re-run do lane PR; R11 — registro:
  cópia do `audit-dod.mjs` removida no commit `498b557`.

## Princípios permanentes

CI não deve receber segredos de produção em PR não confiável. Publicações externas e deploy
requerem configuração e aprovação humana. Relatório obrigatório ausente = FALHA (Req 14).
Nenhum gate entra como READY sem run real verde no head (D-18).
