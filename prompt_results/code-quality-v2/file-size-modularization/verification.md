# Verification ledger — file-size modularization

All commands read-only, run 2026-11-28.

| # | Command / method | Outcome | Evidence label |
|---|---|---|---|
| 1 | Faithful file-length gate (Node) | 10,924 files, 330 oversized, 12 violations, 0 new audit paths | runtime-probed (reimplementation) |
| 2 | `scripts/check-file-length.ts:24` | `prompt_results/` prefix present | source-verified |
| 3 | `scripts/file-size-baseline.json` | 330 entries; observed-views 3467, machinery 3119 | committed-artifact |
| 4 | `node_modules/.bin/lat check` | All checks passed, exit 0 | runtime-probed |
| 5 | `lat_check` tool | "Check failed"; CLI authoritative | runtime-probed |
| 6 | `node_modules/.bin/tsc --noEmit` | exit 0 | runtime-probed |
| 7 | `node_modules/.bin/biome check src tests scripts` | exit 0; 478 warnings | runtime-probed |
| 8 | `command -v bun` | not found | runtime-probed |
| 9 | `bun run file-size / graph gates / check / reference:check` | NOT RUN | blocker |
| 10 | `lat.md/code-quality-improvements.md:33,50` | gate failure, 71-module cycle, deferred splits | committed-artifact |
| 11 | Seam inventory (`observe-views`, 97 registry files, leaf modules) | seams present | source-verified |

No file was edited outside `prompt_results/code-quality-v2/file-size-modularization/`. Fixed seed `--seed 1`; no live model provider invoked.
