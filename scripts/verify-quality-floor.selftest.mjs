#!/usr/bin/env node
import assert from 'node:assert/strict'
/**
 * GOV-2 D-4 — selftest do anti-shrink (RF-03/RF-08). Sem framework: `node scripts/verify-quality-floor.selftest.mjs`.
 * Cria um repo git temporário com floor/coverage mínimos e prova: workspace obrigatório/CORE 100×4/include⊇T1 (RF-01/RF-04); reduz→rc=1, chave ausente→rc=1,
 * ref inválida→rc=1 (fail-closed), base sem floor→rc=0 + log W1, push (OPTIONAL)+ref ausente→rc=0, sem ref→rc=0.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const SCRIPT = resolve(import.meta.dirname, 'verify-quality-floor.mjs')
const dir = mkdtempSync(join(tmpdir(), 'gov2-selftest-'))
const sh = (...a) => execFileSync('git', a, { cwd: dir, stdio: 'ignore' })
const W = (p, c) => {
  mkdirSync(join(dir, p, '..'), { recursive: true })
  writeFileSync(join(dir, p), c)
}
const M = (s) => ({ statements: s, branches: s, functions: s, lines: s })
const floor = (t2, extra = {}) =>
  JSON.stringify({
    version: 1,
    schema: 'kidev-gov2-quality-floor@1',
    workspaces: { ws: { t1_core: [], t2_ratchet: t2, t3_excluded: [], ...extra } },
  })
const cov = (n) => {
  const e = { total: {} }
  e['/x/ws/src/a.ts'] = {
    statements: { pct: n },
    branches: { pct: n },
    functions: { pct: n },
    lines: { pct: n },
  }
  return JSON.stringify(e)
}
const CORE = (
  th = 'statements: 100, branches: 100, functions: 100, lines: 100, perFile: true',
  inc = "'src/a.ts'",
) => `export default { test: { coverage: { include: [${inc}], thresholds: { ${th} } } } }`
W('package.json', JSON.stringify({ workspaces: ['ws'] }))
W('ws/vite.config.ts', CORE())
W('ws/src/a.ts', 'export {}')
W('ws/vitest.floor.config.ts', "export default { test: { coverage: { include: ['src/a.ts'] } } }")
W('ws/coverage-floor/coverage-summary.json', cov(100))
sh('init', '-q', '-b', 'main')
sh('config', 'user.email', 't@t')
sh('config', 'user.name', 't')
sh('config', 'commit.gpgsign', 'false')
W('README', 'x')
sh('add', '-A')
sh('commit', '-qm', 'sem-floor') // base SEM floor (válida)
sh('branch', 'nofloor')
W('.github/quality-floor.json', floor({ 'src/a.ts': M(100) }))
sh('add', '-A')
sh('commit', '-qm', 'com-floor')
sh('branch', 'base') // base COM floor 100

const run = (floorJson, env) => {
  W('.github/quality-floor.json', floorJson)
  const r = spawnSync('node', [SCRIPT], {
    cwd: dir,
    encoding: 'utf8',
    env: { PATH: process.env.PATH, ...env },
  })
  return { rc: r.status, out: r.stdout + r.stderr }
}

let r = run(floor({ 'src/a.ts': M(99) }), { GOV2_BASE_REF: 'base' })
assert.equal(r.rc, 1, r.out)
assert.match(r.out, /piso só sobe/)
r = run(floor({ 'src/a.ts': { statements: 100 } }), { GOV2_BASE_REF: 'base' })
assert.equal(r.rc, 1, r.out)
assert.match(r.out, /branches ausente\/inválido/)
r = run(floor({}), { GOV2_BASE_REF: 'base' })
assert.equal(r.rc, 1, r.out)
assert.match(r.out, /removido de T2/)
r = run(floor({ 'src/a.ts': M(100) }), { GOV2_BASE_REF: 'refs/nao/existe' })
assert.equal(r.rc, 1, r.out)
assert.match(r.out, /inválida\/não resolvida/)
r = run(floor({ 'src/a.ts': M(100) }), {
  GOV2_BASE_REF: 'refs/nao/existe',
  GOV2_BASE_OPTIONAL: '1',
})
assert.equal(r.rc, 0, r.out)
assert.match(r.out, /fallback best-effort/)
r = run(floor({ 'src/a.ts': M(100) }), { GOV2_BASE_REF: 'nofloor' })
assert.equal(r.rc, 0, r.out)
assert.match(r.out, /primeira introdução, W1/)
r = run(floor({ 'src/a.ts': M(100) }), { GOV2_BASE_REF: 'base' })
assert.equal(r.rc, 0, r.out)
r = run(floor({ 'src/a.ts': M(100) }), {})
assert.equal(r.rc, 0, r.out)
assert.match(r.out, /execução local/)

// --- GOV-2 RF-01/RF-04: workspace obrigatório, classificação não-vazia, config CORE ---
const runCore = (floorJson, coreSrc) => {
  W('ws/vite.config.ts', coreSrc)
  return run(floorJson, {})
}
const ok = floor({ 'src/a.ts': M(100) })
r = run(JSON.stringify({ version: 1, schema: 'kidev-gov2-quality-floor@1', workspaces: {} }), {})
assert.equal(r.rc, 1, r.out)
assert.match(r.out, /ausente de .*workspaces \(obrigatório/) // workspaces:{} com src
r = run(floor({}), {})
assert.equal(r.rc, 1, r.out)
assert.match(r.out, /NÃO CLASSIFICADO/)
r = run(floor({}, { t3_excluded: [] }), {})
assert.match(r.out, /classificação vazia/)
r = runCore(ok, CORE('statements: 99, branches: 100, functions: 100, lines: 100, perFile: true'))
assert.equal(r.rc, 1, r.out)
assert.match(r.out, /thresholds\.statements=99/) // CORE statements 100 -> 99
r = runCore(ok, CORE('statements: 100, branches: 100, functions: 100, lines: 100'))
assert.equal(r.rc, 1, r.out)
assert.match(r.out, /perFile != true/)
const okT1 = floor({}, { t1_core: ['src/a.ts'] })
r = runCore(okT1, CORE(undefined, "'src/outro.ts'"))
assert.equal(r.rc, 1, r.out)
assert.match(r.out, /include não cobre T1/) // include sem T1
r = runCore(ok, 'export default {}')
assert.equal(r.rc, 1, r.out)
assert.match(r.out, /thresholds\.statements=ausente/)
r = runCore(okT1, CORE(undefined, "'src/**/*.ts'")) // glob cobre T1 -> ok
assert.equal(r.rc, 0, r.out)
console.log('selftest OK (16 cenários)')
