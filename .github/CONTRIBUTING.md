# Contribuindo com o site-GestaoEducacional

Leia antes: [`AGENTS.md`](../../AGENTS.md) (entrada canônica), [`MOC.md`](../../MOC.md) e [`docs/GOVERNANCE/WORKFLOW.md`](../../docs/GOVERNANCE/WORKFLOW.md).

## Setup

- Node 22 (major exigido pelo CI/`doctor`).
- `npm ci` (nunca `npm install` — o lockfile é prova de reprodutibilidade).
- `npm run setup` → `npm run doctor` → `npm run verify`.
- `python3 scripts/validate_kit.py` — validação documental.

O workspace web é `apps/web` — comandos diretos: `npm --prefix apps/web <script>`.

## Fluxo de trabalho

1. Branch `feat/*` ou `docs/*` a partir de `staging`.
2. Commits **sempre assinados (`-S`)**, Conventional Commits em PT-BR (`feat(web): ...`).
3. PR pequeno com a branch → `staging` → `main`. Use os issue forms de `.github/ISSUE_TEMPLATE/` e o template de PR.
4. Revisão independente (autor ≠ reviewer); aprovação humana quando a política exigir (`docs/GOVERNANCE/AUTONOMY_POLICY.md`).
5. Uma entrada no `CHANGELOG.md` por PR mergeado (SemVer).

## Regras

- **Dados sintéticos em dev** — nada de dados pessoais reais, tokens ou credenciais em código, issues ou logs.
- **Gates do CI não são substituídos por hooks locais** — o verde vem dos jobs da lane CI/CD (ver `docs/GOVERNANCE/QUALITY_GATES_100.md` e `docs/GOVERNANCE/DEFINITION_OF_DONE.md`).
- Não declarar testes não executados como aprovados; `NOT RUN` é um estado válido e honesto.
- Vulnerabilidades: canal privado em [`SECURITY.md`](SECURITY.md) — nunca em issues públicas.

## Labels

Taxonomia de triagem: `type:*` (bug/enhancement/documentation/type:debt…), `priority:P0..P3`, `domain:*`, `risk:*`, `agent:*`, `gate:*`. **Não existe label `status:*`** — o status vive no GitHub Projects (fonte canônica).
