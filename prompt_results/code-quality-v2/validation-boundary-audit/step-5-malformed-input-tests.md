# Step 5 — Exercise malformed inputs

The existing malformed-input tests pass in isolation; the new closed schema introduces one known missing-key case and several fixture mismatches.

## Evidence

- **runtime-probed:** `bun test tests/unit/tools/tool-arg-keys.test.ts` → 7 pass, 0 fail.
- **runtime-probed:** `bun test tests/unit/tools/schema-handler-parity.test.ts` → 8 pass, 1 fail (`enforcePayback` missing from the global key vocabulary).
- **runtime-probed:** `bun run catalog` EXIT=0; `bun test tests/unit/core/errors.test.ts` → 4 pass, 0 fail.
- **runtime-probed:** the full `bun test` run (900 s cutoff) recorded 23 failures, including many `Expected: "OK" / Received: "VALIDATION_ERROR"` mismatches in dispatcher/processing/manure suites.

## Proposed work

Add a fixed-seed assertion that `buy_wildlife_control` accepts `enforcePayback: true` after the vocabulary fix. Keep tests for missing fields, wrong types, aliases, oversized batches and corrupt persisted JSON; do not delete a failing test to reach green. See [boundary-acceptance-rejection-matrix.md](boundary-acceptance-rejection-matrix.md).
