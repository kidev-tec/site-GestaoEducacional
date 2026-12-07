# Token reconciliation — DES-DEC-01 (DRAFT)
Source of target: docs/BRAND/DESIGN_TOKENS.json (draft). Current runtime: packages/tokens/src/tokens.css. Figma: https://www.figma.com/design/0cdOykyAtBsSdtayWGt9cF?node-id=0-1. Do not infer that the current runtime matches the target. No runtime values changed by this decision.
| Target key | Figma semantic | Existing runtime CSS | Current light | Target light | Target dark |
|---|---|---|---|---|---|
| bg | color/bg | --bg-page | #F7F8FA | #F7F9FC | #0C1423 |
| surface | color/surface | --bg-card | #FFFFFF | #FFFFFF | #152235 |
| surfaceMuted | color/surfaceMuted | no exact equivalent | — | #EDF2F6 | #1D3148 |
| text | color/text | --text-primary | #1A2433 | #14243A | #F2F6FA |
| textMuted | color/muted | --text-secondary | #4A5568 | #40546A | #D0DEE9 |
| border | color/border | --border | #D9DEE5 | #C6D2DE | #506981 |
| interactive | color/primary | --action-primary | #0B6E76 | #086B72 | #63CFD1 |
| interactiveText | color/onPrimary | hardcoded white | #FFFFFF | #FFFFFF | #0B1A23 |
| focus | color/focus | --focus-ring | #0B6E76 | #6254C7 | #D0C8FF |
| danger | color/danger | --danger | #B3452E | #A52531 | #FF8994 |
| success | color/success | --success | #1E7A57 | #176B4B | #77D9AE |
Brand primitives match. Runtime hover, selected, warning and secondary action need explicit target semantics before migration. Font stack remains system-ui; Roboto is provisional Figma representation. Typography size extension in Figma requires mapping to code. Verify exact variable names via Figma export before automation. No false Code Connect mappings: current views are not equivalent to premium frames. Map actual React components only after implementation. Proposed direction: one approved token source -> generated CSS + Figma synchronization + drift check; owner review required before changing runtime. Existing CSS compatibility is a migration requirement.
