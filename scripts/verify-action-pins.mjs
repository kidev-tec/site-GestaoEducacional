#!/usr/bin/env node
/**
 * D-4 — Valida que todo `uses:` dos workflows casa com .github/ACTIONS.lock.json
 * (SHA 40-hex) e que todo uso tem entrada no lock. Divergência ou tag sem lock = FALHA.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const lock = JSON.parse(readFileSync(join(root, '.github/ACTIONS.lock.json'), 'utf8'))
const locked = new Map(lock.map((e) => [`${e.action}@${e.sha}`, e]))

const wfDir = join(root, '.github/workflows')
const problems = []
let checked = 0

for (const f of readdirSync(wfDir)) {
  if (!f.endsWith('.yml') && !f.endsWith('.yaml')) continue
  const text = readFileSync(join(wfDir, f), 'utf8')
  for (const m of text.matchAll(/uses:\s*([\w.-]+(?:\/[\w.-]+){1,2})@([^\s#]+)/g)) {
    const [, action, ref] = m
    checked++
    const _local = action.replace('/site-GestaoEducacional', '')
    if (!/^[0-9a-f]{40}$/.test(ref)) {
      const entry = [...locked.values()].find((e) => e.action === action && e.ref === ref)
      if (!entry) {
        problems.push(`${f}: ${action}@${ref} não está por SHA e não tem lock`)
      } else {
        problems.push(`${f}: ${action}@${ref} usa tag em vez do SHA ${entry.sha}`)
      }
      continue
    }
    if (!locked.has(`${action}@${ref}`)) {
      problems.push(`${f}: ${action}@${ref} sem entrada correspondente no ACTIONS.lock.json`)
    }
  }
}

if (problems.length > 0) {
  console.error(`FAIL (${problems.length}):`)
  for (const p of problems) console.error(`  - ${p}`)
  process.exit(1)
}
console.log(`PASS: ${checked} uses verificados contra ACTIONS.lock.json`)
