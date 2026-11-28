# Step 6 — Validation

The async-specific gate is green; aggregate and test gates are red for other reasons.

## Commands and results

| Command | Result | Evidence |
|---|---|---|
| `bun run floating-promises` | PASS — `No floating promises found`, EXIT=0 | runtime-probed |
| `bun test tests/unit/providers/session-day-loop.test.ts` | 5 pass, 0 fail | runtime-probed |
| `bun run check` | FAIL at `file-size` | runtime-probed |
| `bun run cycles` | FAIL — 71-module SCC | runtime-probed |
| `bun test` | TIMEOUT at 900 s, 23 failures | runtime-probed |
| `node_modules/.bin/lat check` | PASS, EXIT=0 | runtime-probed |

## Proposed validation order

1. Remove or thread the two dead `void` calls (S1).
2. Normalize the eight provider message conversions (S2).
3. Re-run `bun run floating-promises`, `bun run check`, `bun test`, determinism tests, and `lat check`.

Do not add `void` suppressions or change commit order/retry semantics to silence a warning.
