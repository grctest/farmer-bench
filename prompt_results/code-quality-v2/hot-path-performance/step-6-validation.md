# Step 6 — Validation

All commands read-only; outputs captured under `/tmp/opencode/evidence/`. Evidence: **[RT]**.

| Command | Result |
|---|---|
| `bun run bench:tick` | PASS — p95 17.421 ms standard / 0.834 ms realism; checksum 33.8787 (`bench-tick.txt`) |
| `bun test tests/unit/parallel-determinism.test.ts` | 2 pass / 0 fail (`test-parallel-determinism.txt`) |
| `bun test tests/unit/parallel-rollup-cache.test.ts` | 6 pass / 0 fail (`test-parallel-rollup-cache.txt`) |
| `bun test tests/unit/wire-canonical-helpers.test.ts` | 8 pass / 0 fail (`test-wire-canonical-helpers.txt`) |
| `bun test tests/unit/tool-schema-parity.test.ts` | 4 pass / 0 fail, 987 expects (`test-tool-schema-parity.txt`) |
| `bun test tests/unit/zz-todo-v3-contracts.test.ts` | 37 pass / 1 fail — unrelated CLI-leaderboard artifact case at `:793` (`test-zz-todo-v3-contracts.txt`) |
| `bun test tests/golden` | FAIL — catalog hash drift `e0adb84b…` vs `408500d4…` (`golden.txt`) |
| `bun run reference:check` | FAIL — seed-2 profit drift (`reference:check.txt`) |
| `bun run api:check` | FAIL — manifest out of date (`api:check.txt`) |
| `node_modules/.bin/lat check` | PASS — `All checks passed in 40.8s` (`lat-check.txt`) |
| `bun run check` | Not completed: chain stops at `file-size` (four grown source files) |

No file was changed to force a gate green. The golden/reference failures are committed-artifact drift unrelated to the proposed optimizations [ART].
