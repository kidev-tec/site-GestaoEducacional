#!/usr/bin/env node
/**
 * D-14 — Emite resultado estruturado JSON de um job de CI (Req 22).
 * Uso: node scripts/report-result.mjs <job-id> [status]
 * status: pass (default) | fail | skip — falha se o job que chamou já falhou (exit != 0)
 *       → quem chama deve garantir que só roda em sucesso real do step (default "pass")
 *       ou passar "fail" explicitamente em steps de erro.
 * Saída: results/<job-id>.json (schemaVersion, repo, job, sha, ref, runId, runUrl, status)
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const [jobId, statusArg] = process.argv.slice(2)
if (!jobId) {
  console.error('uso: report-result.mjs <job-id> [pass|fail|skip]')
  process.exit(2)
}
// R5 — status inválido é ERRO, não coerção para "pass"
const VALID_STATUS = ['pass', 'fail', 'skip']
if (statusArg !== undefined && !VALID_STATUS.includes(statusArg)) {
  console.error(`status inválido: ${statusArg} (válido: ${VALID_STATUS.join('|')})`)
  process.exit(2)
}
const status = statusArg ?? 'pass'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const repo = process.env.GITHUB_REPOSITORY ?? 'local'
const sha = process.env.GITHUB_SHA ?? 'local'
const ref = process.env.GITHUB_REF ?? 'local'
const runId = process.env.GITHUB_RUN_ID ?? 'local'
const runUrl = runId === 'local' ? null : `https://github.com/${repo}/actions/runs/${runId}`

const result = { schemaVersion: 1, repo, job: jobId, sha, ref, runId, runUrl, status }
const outDir = join(root, 'results')
mkdirSync(outDir, { recursive: true })
writeFileSync(join(outDir, `${jobId}.json`), `${JSON.stringify(result, null, 2)}\n`)
console.log(`result ${jobId}: ${status} -> results/${jobId}.json`)
if (status === 'fail') process.exit(1)
