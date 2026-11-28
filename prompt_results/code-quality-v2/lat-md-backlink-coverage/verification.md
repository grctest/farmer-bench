# Verification ledger — lat.md backlink coverage

All commands were read-only and run on 2026-11-28 against the current worktree.

| # | Command / method | Outcome | Evidence label |
|---|---|---|---|
| 1 | `node_modules/.bin/lat check` | All checks passed, exit 0 (31.7 s) | runtime-probed |
| 2 | `lat_check` tool | "Check failed" (undifferentiated); CLI result taken as authoritative | runtime-probed |
| 3 | `node_modules/.bin/tsc --noEmit` | exit 0 | runtime-probed |
| 4 | `node_modules/.bin/biome check src tests scripts` | exit 0; 478 warnings, 3 infos | runtime-probed |
| 5 | `command -v bun` | not found | runtime-probed |
| 6 | `bun run check`, `bun run lint` | NOT RUN (no bun) | blocker |
| 7 | Direct grep of 27 prompt-named symbols across `src/` | all 27 exist | source-verified |
| 8 | Adjacency scan (5 lines above declaration) of 8 anchor symbols | 1 fixed (`snapshot`), 7 open | source-verified |
| 9 | Whole-file link count in non-test `lat.md/` | 217 | source-verified |
| 10 | `lat.md/navigation.md` narrow-link inventory | 11 distinct links; 5 gaps | source-verified |

No file was created, modified or deleted outside `prompt_results/code-quality-v2/lat-md-backlink-coverage/`. No live model provider was invoked; fixed seed `--seed 1` adopted where reproduction was relevant.
