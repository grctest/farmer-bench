# Step 5 — Validation

Commands actually run:

| Command | Exit | Evidence |
|---|---|---|
| `bun run catalog` | 0 | catalog hash `e0adb84bb32dc1f57befb5b8f3fab48050a645abd7e6265e7db1f59852978a02` |
| `bun test tests/unit/crossfixes-codes-schema.test.ts` | 0 | `4 pass, 0 fail` |
| `bun run types` | 0 | `gate-types.log` |
| `bun run check` | 1 | stops at `file-size` (unrelated audit-artifact misclassification + two one-line source growths) |
| `node_modules/.bin/lat check` | 0 | "All checks passed in 38.0s" |

## What this proves

- Valid catalog inputs still pass and the catalog hash is stable.
- Published tool codes/types are mutually consistent (crossfixes suite green).
- TypeScript contracts compile.

## What this does NOT prove

No argument-schema change was applied, so no "valid inputs still pass / malformed inputs still fail" comparison after a consolidation exists. C1/C3 must be validated with new argument-schema tests (unknown-key rejection, alias acceptance, persisted-state missing-field rejection) in the implementation pass. Full `bun test` was terminated by the 600 s harness timeout during `cli.test.ts`; no failure was observed before termination.

No repository file was modified.
