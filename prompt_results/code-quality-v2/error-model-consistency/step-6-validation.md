# Step 6 — Validation

Targeted error tests are green; aggregate and full-suite gates are red for other reasons.

## Commands and results

| Command | Result | Evidence |
|---|---|---|
| `bun test tests/unit/core/errors.test.ts` | 4 pass, 0 fail | runtime-probed |
| `bun run types` | PASS, EXIT=0 | runtime-probed |
| `bun run check` | FAIL at `file-size` | runtime-probed |
| `bun test` | TIMEOUT at 900 s, 23 failures recorded | runtime-probed |
| `node_modules/.bin/lat check` | PASS, EXIT=0 | runtime-probed |

## Proposed validation order

1. Normalize the 36 inline conversions (E1) and add the non-`Error` pinning case.
2. Decide whether to add a dedicated rollback code (E2) with operator sign-off.
3. Re-run `bun run types`, `bun run check`, error-model unit tests and `lat check`.

Do not relax error-model tests or agent-visible status mapping to reach green.
