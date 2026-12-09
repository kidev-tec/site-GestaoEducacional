# Branch Protection — site-GestaoEducacional (POLÍTICA PROPOSTA)

> **DRAFT de política — aplicação é exclusivamente humana (Rafael), somente APÓS o merge dos PRs #1 das duas lanes com CI verde.** `staging-local` permanece sandbox desprotegido. Estado atual (AS-IS §7, 2026-12-07): 51/51 branches `protected:false`.

## Alvo: `main` e `staging`

- **Required status checks** (nomes estáveis = job IDs do CI — tabela site):
  `setup-doctor` · `lint-format` · `typecheck` · `unit-coverage` · `web-build` · `kit-validate` · `gpg-verify` · `secret-scan` · `sast-codeql` · `dependency-audit` · `sbom-licenses` · `quality-gate`
- **PR obrigatório** com **1 approval independente** (sem self-approval), dismiss stale approvals, exigir resolução de conversas, exigir branches atualizadas, incluir administradores.
- **Bloquear force-push e exclusão**; linear history.
- `web_commit_signoff_required: true` (settings do repositório).
- **Bypass**: apenas @kidev-tec (humano), modo `always`, documentado — nenhum agente/bot.
- CODEOWNERS review exigido: **não ativa nesta fase** (`require_code_owner_review: false` — CODEOWNERS global `*` cobre tudo; revisão independente já coberta pelo 1 approval).

## Rascunho de payload (gh api)

> DRAFT: validar nomes de parâmetros contra a doc da API no momento da aplicação.

```bash
gh api -X POST /repos/kidev-tec/site-GestaoEducacional/rulesets --input - <<'EOF'
{
  "name": "protection-site-v1",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["refs/heads/main", "refs/heads/staging"], "exclude": [] } },
  "bypass_actors": [{ "actor_id": <id-kidev-tec>, "actor_type": "RepositoryRole", "bypass_mode": "always" }],
  "rules": [
    { "type": "required_status_checks", "parameters": { "required_status_checks": [
      {"context": "setup-doctor"}, {"context": "lint-format"}, {"context": "typecheck"},
      {"context": "unit-coverage"}, {"context": "web-build"}, {"context": "kit-validate"},
      {"context": "gpg-verify"}, {"context": "secret-scan"}, {"context": "sast-codeql"},
      {"context": "dependency-audit"}, {"context": "sbom-licenses"}, {"context": "quality-gate"}
    ], "strict_required_status_checks_policy": true } },
    { "type": "pull_request", "parameters": { "required_approving_review_count": 1,
      "dismisses_stale_reviews": true, "resolve_conversations": true,
      "require_code_owner_review": false, "require_last_push_approval": false } },
    { "type": "non_fast_forward" },
    { "type": "deletion" }
  ]
}
EOF
```

Aplicador: **Rafael (humano)** — pendência BG-02 da matriz de governança.
