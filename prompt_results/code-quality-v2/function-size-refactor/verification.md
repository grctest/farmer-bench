# Verification ledger — function-size refactor

All commands read-only, run 2026-11-28.

| # | Command / method | Outcome | Evidence label |
|---|---|---|---|
| 1 | Faithful function-length gate (Node + TS 6.0.3) | 618 files, 12 violations > 800 | runtime-probed (reimplementation) |
| 2 | `node_modules/.bin/lat check` | All checks passed, exit 0 | runtime-probed |
| 3 | `lat_check` tool | "Check failed"; CLI authoritative | runtime-probed |
| 4 | `node_modules/.bin/tsc --noEmit` | exit 0 | runtime-probed |
| 5 | `node_modules/.bin/biome check src tests scripts` | exit 0; 478 warnings | runtime-probed |
| 6 | `command -v bun` | not found | runtime-probed |
| 7 | `bun run function-size / check`, golden, reference:check | NOT RUN | blocker |
| 8 | Direct read of draw/posting sites | `stones.damage` :2448, postings :2462/:2494/:2515, apiary :958/:1027/:1394 | source-verified |
| 9 | `grep -rl` test references | `applyHarvestCompletion` 0, `invokeToolCore` 0; new `crop-completion.test.ts` 4 tests, 0 `@lat:` | runtime-probed |
| 10 | `lat.md/code-quality-improvements.md:33,50` | gate failure + deferred splits recorded | committed-artifact |

No file was edited outside `prompt_results/code-quality-v2/function-size-refactor/`. Fixed seed `--seed 1`; no live model provider invoked.
