#!/usr/bin/env node
/**
 * Verifica o release de evidência (site) SEM internet: cada artefato do
 * manifesto (inputs + dist) existe, e tamanho e SHA-256 batem. Uso:
 *   node scripts/verify-release.mjs   → EXIT 0 ok / 1 divergência.
 */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const MANIFEST = join(root, 'release', 'release-manifest.json')

function fail(msg) {
  console.error(`FALHOU: ${msg}`)
  process.exit(1)
}

if (!existsSync(MANIFEST))
  fail('release/release-manifest.json ausente — rode scripts/release-manifest.mjs primeiro')
const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'))
if (!manifest.artifacts?.length) fail('manifesto sem artefatos')

let checked = 0
for (const art of manifest.artifacts) {
  const full = join(root, art.name)
  if (!existsSync(full)) fail(`${art.name}: arquivo ausente`)
  const st = statSync(full)
  if (st.size !== art.bytes) fail(`${art.name}: tamanho ${st.size} ≠ manifesto ${art.bytes}`)
  const hash = createHash('sha256').update(readFileSync(full)).digest('hex')
  if (hash !== art.sha256)
    fail(
      `${art.name}: SHA-256 divergiu (esperado ${art.sha256.slice(0, 16)}…, obtido ${hash.slice(0, 16)}…)`,
    )
  checked++
}
console.log(
  `verify-release: PASSOU (${checked}/${manifest.artifacts.length} artefatos verificados por SHA-256)`,
)
