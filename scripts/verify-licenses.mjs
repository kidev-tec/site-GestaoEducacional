#!/usr/bin/env node
/**
 * D-13 — Verifica licenses.json (license-checker) contra config/licenses.allowlist.json.
 * Licença fora da allowlist ou UNKNOWN = FALHA (triagem honesta: remover dep,
 * upgrade ou allowlist justificada em commit explícito).
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const allow = new Set(
  JSON.parse(readFileSync(join(root, 'config/licenses/allowlist.json'), 'utf8')).allow,
)
const file = process.argv[2] ?? join(root, 'licenses.json')

if (!existsSync(file)) {
  console.error(`FAIL: ${file} ausente — rode license-checker antes`)
  process.exit(1)
}
const deps = JSON.parse(readFileSync(file, 'utf8'))

const violations = []
for (const [name, meta] of Object.entries(deps)) {
  const lic = meta.licenses
  const list = Array.isArray(lic) ? lic : [lic]
  for (const l of list) {
    const norm = String(l)
      .replace(/\s*\*+/g, '')
      .trim()
    if (!allow.has(norm)) violations.push(`${name}: ${norm || 'UNKNOWN'}`)
  }
}

if (violations.length > 0) {
  console.error(`FAIL (${violations.length} fora da allowlist):`)
  for (const v of violations) console.error(`  - ${v}`)
  process.exit(1)
}
console.log(`PASS: ${Object.keys(deps).length} dependências com licenças dentro da allowlist`)
