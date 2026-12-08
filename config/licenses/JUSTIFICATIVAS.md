# Allowlist de licenças — justificativas (D-13)

Commit explícito exigido pela SPEC para qualquer ajuste da allowlist. Entradas
acima do default (MIT, Apache-2.0, ISC, 0BSD, BSD-2/3-Clause, CC0-1.0, Unlicense):

| Licença                         | Pacote(s)                                                                                   | Justificativa                                                                            |
| ------------------------------- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| MIT OR Apache-2.0               | @biomejs/biome, @biomejs/cli-linux-x64                                                      | Dupla: ambas as opções já estão permitidas individualmente.                              |
| MIT-0                           | @csstools/color-helpers                                                                     | MIT sem requerer atribuição (MIT-0 ⊂ MIT).                                               |
| BlueOak-1.0.0                   | graceful-fs, jackspeak, lru-cache, minimatch, minipass, package-json-from-dist, path-scurry | Permissiva, estilo MIT, sem copyleft; transitivas do toolchain.                          |
| CC-BY-4.0                       | caniuse-lite                                                                                | Dados de compatibilidade (não código), atribuição exigida e concedida via notícia legal. |
| CC-BY-3.0 / (MIT AND CC-BY-3.0) | spdx-ranges, spdx-exceptions, spdx-ranges                                                   | Metadados SPDX transitivos, não vinculados ao bundle.                                    |
| UNLICENSED                      | @erp/tokens, @erp/web                                                                       | Pacotes privados deste monorepo (não publicados) — não são dependência de terceiros.     |

Nenhuma licença copyleft (GPL/AGPL/LGPL/SSPL) foi adicionada.
