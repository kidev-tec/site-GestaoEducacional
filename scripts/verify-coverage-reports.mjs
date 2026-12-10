#!/usr/bin/env node
/**
 * D-10 — Relatório de cobertura obrigatório (Req 14): para cada workspace da
 * lista, coverage/coverage-summary.json deve EXISTIR, parsear e ter
 * total.{statements,branches,functions,lines}.pct == 100. Ausente = FALHA.
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const workspaces = ['apps/web']

const failures = []
for (const ws of workspaces) {
  const file = join(root, ws, 'coverage', 'coverage-summary.json')
  if (!existsSync(file)) {
    failures.push(`${ws}: coverage-summary.json AUSENTE (relatório obrigatório — Req 14)`)
    continue
  }
  let summary
  try {
    summary = JSON.parse(readFileSync(file, 'utf8'))
  } catch (e) {
    failures.push(`${ws}: coverage-summary.json ilegível: ${e.message}`)
    continue
  }
  const total = summary.total
  if (!total) {
    failures.push(`${ws}: coverage-summary.json sem "total"`)
    continue
  }
  for (const key of ['statements', 'branches', 'functions', 'lines']) {
    const pct = total[key]?.pct
    if (pct !== 100) failures.push(`${ws}: ${key} = ${pct} (esperado 100)`)
  }
}

if (failures.length > 0) {
  console.error(`FAIL (${failures.length}):`)
  for (const f of failures) console.error(`  - ${f}`)
  process.exit(1)
}
console.log(`PASS: cobertura 100x4 verificada por relatório em ${workspaces.join(', ')}`)
