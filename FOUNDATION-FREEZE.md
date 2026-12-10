# FOUNDATION FREEZE — kidev-tec/site-GestaoEducacional (baseline candidate)

> **Este arquivo registra uma BASELINE CANDIDATA, não um freeze aprovado.**
> Freeze real exige: aprovação humana do PR #1 (Ezequias) + branch protection configurada (ação humana) + decisão DES-DEC-01.

## 1. Baseline registrada

| Campo                      | Valor                                                                                                                                                                                                                   |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repo                       | kidev-tec/site-GestaoEducacional                                                                                                                                                                                        |
| Branch de origem (PR #1)   | `docs/foundation-readiness` @ `3c31a3cab82d9e9b96d948857a9a3527b7a45f64` (head atual pós-reassinatura)                                                                                                                  |
| Branch desta reconciliação | `feat/f0-reconciliation` (derivada de `3c31a3c`, sem tocar o PR)                                                                                                                                                        |
| CI no head de origem       | ci-pr verde: runs [48438456924](https://github.com/kidev-tec/site-GestaoEducacional/actions/runs/48438456924) (PR) e [48438450058](https://github.com/kidev-tec/site-GestaoEducacional/actions/runs/48438450058) (push) |
| Thresholds                 | 100×4 intactos — nenhum gate enfraquecido nesta branch                                                                                                                                                                  |

## 2. Reconciliação F0 executada nesta branch

1. **context/ criado** (manifest.json + foundation-readiness.md): heads pós-reassinatura, modelo de 3 estados (baseline candidata vs aprovação humana vs integração) — espelha o padrão do repo api.
2. **AGENTS.md `python` → `python3` (D-G12 MEDIUM)**: PENDENTE CONSENTIMENTO HUMANO — arquivo de instrução de agente; escrita automatizada exige aprovação explícita do usuário. Edição preparada: linha 50, `` `python scripts/validate_kit.py` `` → `` `python3 scripts/validate_kit.py` ``.
3. Este repo NÃO possui gates.yml legado (apenas ci-pr/ci-nightly/ci-release) — item 2 do F0 não se aplica.

## 3. DES-DEC-01 — pendência humana (NÃO decidida por agentes)

Tokens documentados (`DESIGN_TOKENS.json`) vs tokens CSS de runtime (`packages/tokens/src/tokens.css`, repo site). Opções:

- **A** — `DESIGN_TOKENS.json` canônico: migrar `tokens.css` a gerar dele.
- **B** — `tokens.css` runtime autoridade: regenerar `DESIGN_TOKENS.json` do CSS real.
- **C** — Figma variables fonte única: gerar ambos (exige workspace comercial verificado).

Recomendação registrada (não decisão): B curto prazo, A como alvo de evolução. **Decisão é do Rafael.** Até decidir: preservar ambos, sem overwrite silencioso.

## 4. Revisões consideradas

| Task Kanban | Papel                                            |
| ----------- | ------------------------------------------------ |
| t_0605fb4b  | Review foundation                                |
| t_16783d3d  | Review (governança/estrutural)                   |
| t_8795f97a  | Review CI/CD foundation                          |
| t_e1c033ae  | Reviewer GOV — originou D-G12 (AGENTS.md python) |
| t_5068c812  | Review (contratos/context)                       |

## 5. Bloqueadores declarados (humanos)

- Aprovação do PR #1 por Ezequias (pendente nos 3 repos).
- Branch protection em main/staging (ação humana).
- DES-DEC-01 sem decisão.
- Consentimento p/ escrita em AGENTS.md.

## 6. Regras desta baseline

- Sem merge/deploy/proteção por agentes; merge é humano (Rafael decide).
- Thresholds 100×4 intactos; nenhum arquivo excluído da cobertura.
- Agenva e site-kidev fora de escopo.
