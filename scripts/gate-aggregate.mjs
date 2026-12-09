#!/usr/bin/env node
/**
 * D-14/D-2 — Gate agregador (quality-gate). Lê results/*.json baixados do run,
 * valida contra config/ci-jobs.json: cada job CANÔNICO deve ter exatamente um
 * result com status "pass" — faltou ou não-pass = FALHA (generaliza Req 14).
 * Results extras (fora do canônico) são ignorados, não falham o gate.
 * Saída: results/gate-summary.json + resumo humano no stdout.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const jobs = JSON.parse(readFileSync(join(root, 'config/ci-jobs.json'), 'utf8'))
// o próprio job agregador não pode exigir result de si mesmo (não existe antes de rodar)
const canonical = jobs.jobs.filter((j) => j !== 'quality-gate')
const resultsDir = join(root, 'results')

const results = {}
if (existsSync(resultsDir)) {
  for (const f of readdirSync(resultsDir)) {
    if (!f.endsWith('.json') || f === 'gate-summary.json') continue
    const r = JSON.parse(readFileSync(join(resultsDir, f), 'utf8'))
    if (r.job) results[r.job] = r
  }
}

const rows = canonical.map((job) => ({ job, status: results[job]?.status ?? 'missing' }))
const failures = rows.filter((r) => r.status !== 'pass')
const ok = failures.length === 0

const summary = {
  schemaVersion: 1,
  repo: jobs.repo,
  gate: 'quality-gate',
  sha: process.env.GITHUB_SHA ?? 'local',
  runUrl: process.env.GITHUB_RUN_ID
    ? `https://github.com/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
    : null,
  status: ok ? 'pass' : 'fail',
  jobs: rows,
}
writeFileSync(join(resultsDir, 'gate-summary.json'), `${JSON.stringify(summary, null, 2)}\n`)

console.log('| Job | Status |')
console.log('|---|---|')
for (const r of rows) console.log(`| ${r.job} | ${r.status} |`)
if (!ok) {
  console.error(`\nFAIL: ${failures.length} job(s) sem result pass:`)
  for (const f of failures) console.error(`  - ${f.job}: ${f.status}`)
  process.exit(1)
}
console.log('\ngate-summary: pass')
