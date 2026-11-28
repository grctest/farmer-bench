# Step 6 — Validation

Catalog and argument-key suites are green; the parity suite, aggregate check and full test run are red.

## Commands and results

| Command | Result | Evidence |
|---|---|---|
| `bun run catalog` | PASS, EXIT=0 | runtime-probed |
| `bun test tests/unit/tools/tool-arg-keys.test.ts` | 7 pass, 0 fail | runtime-probed |
| `bun test tests/unit/tools/schema-handler-parity.test.ts` | 8 pass, 1 fail (`enforcePayback`) | runtime-probed |
| `bun test tests/unit/core/errors.test.ts` | 4 pass, 0 fail | runtime-probed |
| `bun run check` | FAIL at `file-size` | runtime-probed |
| `bun test` | TIMEOUT at 900 s, 23 failures | runtime-probed |
| `node_modules/.bin/lat check` | PASS, EXIT=0 | runtime-probed |

## Proposed validation order

1. Add `enforcePayback` to `ALL_TOOL_ARG_KEYS`; re-run the parity suite.
2. Reconcile the remaining `VALIDATION_ERROR` fixture mismatches without loosening a schema.
3. Re-run `bun run catalog`, `bun test`, `bun run check`, and `lat check`.

Do not loosen a schema or accept a previously rejected value to make a test pass; do not change physics, calibrated values or golden fixtures.
