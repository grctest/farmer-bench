# Verification ledger — untested logic coverage

All commands read-only, run 2026-11-28.

| # | Command / method | Outcome | Evidence label |
|---|---|---|---|
| 1 | `node_modules/.bin/lat check` | All checks passed, exit 0 | runtime-probed |
| 2 | `lat_check` tool | "Check failed"; CLI authoritative | runtime-probed |
| 3 | `node_modules/.bin/tsc --noEmit` | exit 0 | runtime-probed |
| 4 | `node_modules/.bin/biome check src tests scripts` | exit 0; 478 warnings, 3 infos | runtime-probed |
| 5 | `command -v bun` | not found | runtime-probed |
| 6 | `bun test`, `test:coverage`, `bun run types` | NOT RUN | blocker |
| 7 | `grep -rl` symbol scan over `tests/` | 0 refs for `persistScoredRun`, `applyHarvestCompletion`, `invokeToolCore` | runtime-probed |
| 8 | `tests/unit/engine/crop-completion.test.ts` read | 4 fixed-seed tests, 0 `@lat:` | source-verified |
| 9 | `lat.md/tests/unit-engine.md` grep | no crop-completion spec leaf | source-verified |
| 10 | Seed convention in new fixture | `createRun({ seed: '1', catalog })` | source-verified |
| 11 | `lat.md/tests/tests.md` | `require-code-mention: true` | committed-artifact |

No file was edited outside `prompt_results/code-quality-v2/untested-logic-coverage/`. Fixed seed `--seed 1`; no live model provider invoked.
