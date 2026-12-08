#!/usr/bin/env node
/**
 * Release de evidência (site) — Gera release/release-manifest.json com
 * SHA-256 dos inputs do release: package.json, package-lock.json,
 * apps/web/package.json, apps/web/vite.config.ts e apps/web/dist/**
 * (após build). Uso:
 *   npm --prefix apps/web run build && node scripts/release-manifest.mjs
 * Sem deploy: o manifest prova o que entrou no build (D-15 — evidência por SHA).
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const RELEASE_DIR = join(root, 'release')
const INPUT_FILES = [
  'package.json',
  'package-lock.json',
  'apps/web/package.json',
  'apps/web/vite.config.ts',
]
const DIST_DIR = join(root, 'apps/web', 'dist')

function sha256(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex')
}

const artifacts = []
for (const rel of INPUT_FILES) {
  const full = join(root, rel)
  if (!existsSync(full)) {
    console.error(`ERRO: input de release ausente: ${rel}`)
    process.exit(1)
  }
  artifacts.push({ name: rel, bytes: statSync(full).size, sha256: sha256(full) })
}

if (!existsSync(DIST_DIR)) {
  console.error(
    'ERRO: apps/web/dist ausente — rode o build antes (npm --prefix apps/web run build)',
  )
  process.exit(1)
}
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) walk(full)
    else
      artifacts.push({
        name: relative(root, full),
        bytes: statSync(full).size,
        sha256: sha256(full),
      })
  }
}
walk(DIST_DIR)
artifacts.sort((a, b) => a.name.localeCompare(b.name))

mkdirSync(RELEASE_DIR, { recursive: true })
const manifest = {
  schemaVersion: 1,
  repo: 'site-GestaoEducacional',
  kind: 'evidence',
  generatedAt: new Date().toISOString(),
  sha: process.env.GITHUB_SHA ?? 'local',
  runUrl: process.env.GITHUB_RUN_ID
    ? `https://github.com/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
    : null,
  artifacts,
}
writeFileSync(join(RELEASE_DIR, 'release-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)
console.log(`release-manifest.json: ${artifacts.length} artefatos de evidência (inputs + dist)`)
