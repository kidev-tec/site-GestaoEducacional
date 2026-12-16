#!/usr/bin/env node
/**
 * GOV-2 D-4 — verify-quality-floor: piso de testes incremental + ratchet.
 * Uso: node scripts/verify-quality-floor.mjs   (após o floor run do vitest)
 * Env: GOV2_BASE_REF (ref base p/ anti-shrink; CI: origin/<base.ref>), GOV2_SKIP_SHRINK=1.
 * Checks: schema, workspace obrigatório, completude (não-vazia), config CORE 100×4 perFile + include⊇T1,
 * sync include==T1∪T2, T1=100, T2>=floor, anti-shrink vs base.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, matchesGlob, relative } from 'node:path'

const FLOOR_FILE = '.github/quality-floor.json'
const SCHEMA = 'kidev-gov2-quality-floor@1'
const METRICS = ['statements', 'branches', 'functions', 'lines']
const failures = []
const fail = (msg) => failures.push(msg)

function loadFloor(text, label) {
  let json
  try {
    json = JSON.parse(text)
  } catch (e) {
    fail(`${label}: JSON inválido: ${e.message}`)
    return null
  }
  if (json?.version !== 1 || json?.schema !== SCHEMA || typeof json?.workspaces !== 'object') {
    fail(`${label}: schema/version inválido (esperado ${SCHEMA} v1)`)
    return null
  }
  return json
}

function walk(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) out.push(...walk(p))
    else if (/\.(ts|tsx)$/.test(name)) out.push(p)
  }
  return out
}

function parseFloorInclude(file) {
  const src = readFileSync(file, 'utf8')
  const m = src.match(/coverage\s*:\s*\{[\s\S]*?include\s*:\s*\[([\s\S]*?)\]/)
  if (!m) return null
  return [...m[1].matchAll(/['"]([^'"]+)['"]/g)].map((x) => x[1])
}

// RF-01: workspaces do package.json raiz com código TS (src/) são OBRIGATÓRIOS no floor.
function listWorkspaces() {
  let globs = []
  try {
    const w = JSON.parse(readFileSync('package.json', 'utf8')).workspaces
    globs = Array.isArray(w) ? w : (w?.packages ?? [])
  } catch (e) {
    fail(`package.json ilegível: ${e.message}`)
  }
  const out = []
  for (const g of globs) {
    if (!g.includes('*')) {
      if (existsSync(g) && statSync(g).isDirectory()) out.push(g) // workspace literal
      continue
    }
    const base = g.split('/*')[0]
    if (!existsSync(base) || !statSync(base).isDirectory()) continue
    for (const name of readdirSync(base)) {
      const ws = `${base}/${name}`
      if (statSync(ws).isDirectory() && matchesGlob(ws, g)) out.push(ws)
    }
  }
  return out
}

// RF-04: parse mínimo do bloco coverage de uma config CORE (vite.config.ts / vitest.config.ts).
function parseCoreCoverage(file) {
  const src = readFileSync(file, 'utf8')
  const inc = parseFloorInclude(file)
  const th = src.match(/thresholds\s*:\s*\{([^}]*)\}/)
  const thresholds = {}
  if (th)
    for (const m of th[1].matchAll(/(\w+)\s*:\s*(true|false|[\d.]+)/g)) thresholds[m[1]] = m[2]
  return { include: inc, thresholds }
}

// include cobre o arquivo? (glob do vitest, relativo ao workspace)
const covers = (include, file) => include.some((g) => g === file || matchesGlob(file, g))

const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x))

if (!existsSync(FLOOR_FILE)) {
  console.error(`✗ ${FLOOR_FILE} ausente`)
  process.exit(1)
}
const floor = loadFloor(readFileSync(FLOOR_FILE, 'utf8'), FLOOR_FILE)

if (floor) {
  for (const ws of listWorkspaces()) {
    const hasSrc = existsSync(join(ws, 'src')) && walk(join(ws, 'src')).length > 0
    if (hasSrc && !floor.workspaces[ws])
      fail(
        `${ws}: workspace com src/ ausente de ${FLOOR_FILE}.workspaces (obrigatório — classifique T1/T2/T3)`,
      )
  }
  for (const [ws, cfg] of Object.entries(floor.workspaces)) {
    const t1 = cfg.t1_core ?? []
    const t2 = Object.keys(cfg.t2_ratchet ?? {})
    const t3 = cfg.t3_excluded ?? []

    // 2. completude — cada src em exatamente um tier
    const srcDir = join(ws, 'src')
    const files = existsSync(srcDir) ? walk(srcDir).map((f) => relative(ws, f)) : []
    const tiers = new Map()
    for (const [tier, list] of [
      ['T1', t1],
      ['T2', t2],
      ['T3', t3],
    ]) {
      for (const f of list) tiers.set(f, [...(tiers.get(f) ?? []), tier])
    }
    for (const f of files) {
      const t = tiers.get(f) ?? []
      if (t.length === 0)
        fail(
          `${ws}/${f}: NÃO CLASSIFICADO — classifique em ${FLOOR_FILE} (T1/T2/T3) no mesmo PR que cria o arquivo`,
        )
      else if (t.length > 1) fail(`${ws}/${f}: em mais de um tier (${t.join(',')})`)
    }
    for (const f of tiers.keys()) {
      if (!files.includes(f)) fail(`${ws}/${f}: listado no floor mas inexistente em src/`)
    }

    // 2b. workspace com src não pode ter classificação vazia
    if (files.length > 0 && t1.length + t2.length + t3.length === 0)
      fail(`${ws}: ${files.length} arquivos em src/ mas classificação vazia (T1/T2/T3)`)

    // 2c. RF-04: config CORE do workspace — thresholds 100×4 perFile + include ⊇ T1
    const coreFile = ['vite.config.ts', 'vitest.config.ts']
      .map((n) => join(ws, n))
      .find((p) => existsSync(p))
    if (!coreFile) fail(`${ws}: config CORE (vite.config.ts/vitest.config.ts) AUSENTE`)
    else {
      const core = parseCoreCoverage(coreFile)
      for (const m of METRICS)
        if (Number(core.thresholds[m]) !== 100)
          fail(
            `${coreFile}: coverage.thresholds.${m}=${core.thresholds[m] ?? 'ausente'} (esperado 100)`,
          )
      if (core.thresholds.perFile !== 'true')
        fail(`${coreFile}: coverage.thresholds.perFile != true`)
      if (!core.include) fail(`${coreFile}: coverage.include não encontrado`)
      else
        for (const f of t1)
          if (!covers(core.include, f)) fail(`${coreFile}: coverage.include não cobre T1 ${f}`)
    }

    // 3. sync include do floor config == T1 ∪ T2
    const cfgFile = join(ws, 'vitest.floor.config.ts')
    if (!existsSync(cfgFile)) fail(`${cfgFile}: AUSENTE`)
    else {
      const inc = parseFloorInclude(cfgFile)
      if (!inc) fail(`${cfgFile}: coverage.include não encontrado`)
      else if (!sameSet(inc, [...t1, ...t2]))
        fail(
          `${cfgFile}: include != T1∪T2 (drift). include=${JSON.stringify(inc)} floor=${JSON.stringify([...t1, ...t2])}`,
        )
    }

    // 4/5. T1 = 100; T2 >= floor
    const sumFile = join(ws, 'coverage-floor', 'coverage-summary.json')
    if (!existsSync(sumFile)) {
      fail(`${sumFile}: AUSENTE — rode o floor run antes`)
      continue
    }
    const summary = JSON.parse(readFileSync(sumFile, 'utf8'))
    const entries = Object.entries(summary).filter(([k]) => k !== 'total')
    const pct = (file, metric) => {
      const hit = entries.find(([k]) => k.replaceAll('\\', '/').endsWith(`/${ws}/${file}`))
      return hit ? Number(hit[1]?.[metric]?.pct) : 0 // ausente = 0
    }
    for (const f of t1) {
      for (const m of METRICS) {
        const v = pct(f, m)
        if (!(v >= 100)) fail(`${ws}/${f}: T1 ${m}=${v} (< 100)`)
      }
    }
    for (const [f, minimums] of Object.entries(cfg.t2_ratchet ?? {})) {
      for (const m of METRICS) {
        const min = Number(minimums?.[m])
        if (!Number.isFinite(min)) {
          fail(`${ws}/${f}: floor.${m} inválido`)
          continue
        }
        const v = pct(f, m)
        if (v < min) fail(`${ws}/${f}: T2 ${m}=${v} < piso ${min}`)
      }
    }
    console.log(`${ws}: T1=${t1.length} T2=${t2.length} T3=${t3.length} src=${files.length}`)
  }

  // 6. anti-shrink vs base (fail-closed: ref inválida/ilegível ≠ base válida sem floor)
  const baseRef = process.env.GOV2_BASE_REF
  const optional = process.env.GOV2_BASE_OPTIONAL === '1' // push: fallback best-effort vs origin/staging
  let base = null
  if (process.env.GOV2_SKIP_SHRINK === '1') {
    console.log('anti-shrink: pulado (GOV2_SKIP_SHRINK=1)')
  } else if (!baseRef) {
    console.log('anti-shrink: pulado (sem GOV2_BASE_REF — execução local)')
  } else {
    const git = (args) =>
      execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
    let resolved = false
    try {
      git(['rev-parse', '--verify', '--quiet', `${baseRef}^{commit}`])
      resolved = true
    } catch {
      if (optional)
        console.log(
          `anti-shrink: base ${baseRef} indisponível (fallback best-effort de push) — pulado`,
        )
      else
        fail(
          `anti-shrink: base ${baseRef} inválida/não resolvida — fetch falhou ou ref inexistente`,
        )
    }
    if (resolved) {
      let hasFloor = true
      try {
        git(['cat-file', '-e', `${baseRef}:${FLOOR_FILE}`])
      } catch {
        hasFloor = false // base VÁLIDA, árvore sem o arquivo
      }
      if (!hasFloor)
        console.log(
          `anti-shrink: base ${baseRef} sem ${FLOOR_FILE} (primeira introdução, W1) — pulado`,
        )
      else {
        try {
          base = loadFloor(git(['show', `${baseRef}:${FLOOR_FILE}`]), `${baseRef}:${FLOOR_FILE}`)
        } catch (e) {
          fail(`anti-shrink: erro lendo ${baseRef}:${FLOOR_FILE}: ${e.message}`)
        }
      }
    }
    if (base) {
      for (const [ws, bcfg] of Object.entries(base.workspaces)) {
        const cur = floor.workspaces[ws]
        if (!cur) {
          fail(`anti-shrink: workspace ${ws} removido`)
          continue
        }
        const curT1 = cur.t1_core ?? []
        const curT2 = cur.t2_ratchet ?? {}
        for (const f of bcfg.t1_core ?? [])
          if (!curT1.includes(f)) fail(`anti-shrink: ${ws}/${f} saiu de T1`)
        for (const [f, bmin] of Object.entries(bcfg.t2_ratchet ?? {})) {
          if (curT1.includes(f)) continue // promoção T2→T1 = subida
          const c = curT2[f]
          if (!c) {
            fail(`anti-shrink: ${ws}/${f} removido de T2 sem promoção a T1`)
            continue
          }
          for (const m of METRICS) {
            const cv = Number(c[m])
            if (c[m] === undefined || c[m] === null || !Number.isFinite(cv))
              fail(`anti-shrink: ${ws}/${f} ${m} ausente/inválido no floor atual (base ${bmin[m]})`)
            else if (cv < Number(bmin[m]))
              fail(`anti-shrink: ${ws}/${f} ${m} ${bmin[m]} -> ${c[m]} (piso só sobe)`)
          }
        }
        for (const f of bcfg.t3_excluded ?? [])
          if (!(cur.t3_excluded ?? []).includes(f))
            fail(`anti-shrink: ${ws}/${f} saiu de t3_excluded`)
        for (const f of cur.t3_excluded ?? []) {
          if ((bcfg.t3_excluded ?? []).includes(f)) continue
          if ((bcfg.t1_core ?? []).includes(f) || bcfg.t2_ratchet?.[f])
            fail(`anti-shrink: ${ws}/${f} movido de T1/T2 para T3 (proibido)`)
        }
      }
    }
  }
}

if (failures.length > 0) {
  for (const f of failures) console.error(`✗ ${f}`)
  process.exit(1)
}
console.log('PASS: piso de testes (completude, sync, T1=100, T2>=piso, anti-shrink)')
