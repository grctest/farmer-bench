# Step 5 — Validation

All commands read-only; outputs under `/tmp/opencode/evidence/`. Evidence: **[RT]**.

| Command | Result |
|---|---|
| `bun test tests/unit/parallel-determinism.test.ts` | 2 pass / 0 fail, 14 expects (`test-parallel-determinism.txt`) |
| `bun test tests/unit/parallel-rollup-cache.test.ts` | 6 pass / 0 fail, 25 expects (`test-parallel-rollup-cache.txt`) |
| `bun run bench:tick` | PASS — checksum 33.8787 unchanged (`bench-tick.txt`) |
| `node_modules/.bin/lat check` | PASS — `All checks passed in 40.8s` (`lat-check.txt`) |
| `bun run file-size` | FAIL — four grown source files (`file-size.txt`) |
| `bun run cycles` | FAIL — engine import cycle (`cycles.txt`) |
| `bun run check` | Not completed (chain stops at `file-size`) |

Repeated-seed diffs for the concurrency case are covered by the determinism suite; no hash drift reproduced. No file was changed to force a gate green.
