# Verification ledger — documentation-state reconciliation

All commands read-only, run 2026-11-28.

| # | Command / method | Outcome | Evidence label |
|---|---|---|---|
| 1 | `node_modules/.bin/lat check` | All checks passed, exit 0 | runtime-probed |
| 2 | `lat_check` tool | "Check failed"; CLI authoritative | runtime-probed |
| 3 | `node_modules/.bin/tsc --noEmit` | exit 0 | runtime-probed |
| 4 | `node_modules/.bin/biome check src tests scripts` | exit 0; 478 warnings | runtime-probed |
| 5 | `command -v bun` | not found | runtime-probed |
| 6 | `bun run check` + CLI probes | NOT RUN | blocker |
| 7 | Faithful function-length gate | 12 violations > 800 lines | runtime-probed (reimplementation) |
| 8 | Faithful file-length gate | 12 files past baseline; 0 new oversized audit paths | runtime-probed (reimplementation) |
| 9 | `scripts/check-file-length.ts:24` | `prompt_results/` now excluded | source-verified |
| 10 | `lat.md/design-decisions.md:57` + `validity/gates.ts:190-236` | V10 claim matches code | source-verified |
| 11 | `lat.md/remediation-state.md:19,21` + `cli/commands/run.ts#persistScoredRun` | persistence claim matches code | source-verified |
| 12 | `lat.md/testing-readiness.md:5,9` | audit-folder inventory still present | source-verified |

No file was edited outside `prompt_results/code-quality-v2/documentation-state-reconciliation/`. Fixed seed `--seed 1`; no live model provider invoked.
