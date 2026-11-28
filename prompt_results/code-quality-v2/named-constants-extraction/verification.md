# Verification ledger — named constants extraction

All commands read-only, run 2026-11-28.

| # | Command / method | Outcome | Evidence label |
|---|---|---|---|
| 1 | `node_modules/.bin/tsc --noEmit` | exit 0 | runtime-probed |
| 2 | `node_modules/.bin/biome check src tests scripts` | exit 0; 478 warnings, 3 infos | runtime-probed |
| 3 | `node_modules/.bin/lat check` | All checks passed, exit 0 | runtime-probed |
| 4 | `lat_check` tool | "Check failed"; CLI authoritative | runtime-probed |
| 5 | `command -v bun` | not found | runtime-probed |
| 6 | `bun run check / reference:check` | NOT RUN | blocker |
| 7 | `catalog/crops.ts` literal scan | `DAYS_PER_CROP_YEAR` used; no bare `365` | source-verified |
| 8 | `engine/agronomy.ts` literal scan | `365` ×6, spray-drift `21` at :488 | source-verified |
| 9 | CLI seed-cap grep | `128` in `run.ts:19`, `smoke.ts:17` | source-verified |
| 10 | Catalog literal grep | `24` in `labour.ts:50`, `40` in `loader.ts:531` | source-verified |
| 11 | Frozen-anchor existence check | all six present with original values | source-verified |

No file was edited outside `prompt_results/code-quality-v2/named-constants-extraction/`. Fixed seed `--seed 1`; no live model provider invoked.
