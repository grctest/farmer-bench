# Step 6 — Validation

`lat check` is green. `bun test` is not: the suite is red for unrelated source regressions, so a green `lat check` cannot be used as evidence that the whole test gate passes.

## Commands and results

| Command | Result | Evidence |
|---|---|---|
| `node_modules/.bin/lat check` | PASS — "All checks passed in 33.1s", EXIT=0 | runtime-probed |
| `bun run types` (`tsc --noEmit`) | PASS, EXIT=0 | runtime-probed |
| `bun test` | TIMEOUT at 900s with 23 recorded `(fail)` lines | runtime-probed |
| `bun run golden` | FAIL — catalog hash drift | runtime-probed |
| `bun run check` | FAIL at `file-size` before reaching tests | runtime-probed |

## Notable current test failures

- `tests/golden/noop-run.test.ts` — expected catalog hash `e0adb84b…`, received `408500d4…`.
- `tests/unit/p0-canonical-persistence.test.ts` — stale in-place-mutation expectation.
- `tests/unit/architecture.test.ts` — `call-vet.ts` forbidden tool import.
- `tests/unit/tools/schema-handler-parity.test.ts` — `enforcePayback` missing from the key vocabulary.
- Multiple dispatcher/processing/manure suites — handler calls now returning `VALIDATION_ERROR`.

## Proposed work

Fix the source/fixture regressions first; do not delete a test or spec to reach green. Re-run `lat check`, `bun test`, and `bun run types` only after the regressions are resolved. Full captured output is in [verification.md](verification.md).
