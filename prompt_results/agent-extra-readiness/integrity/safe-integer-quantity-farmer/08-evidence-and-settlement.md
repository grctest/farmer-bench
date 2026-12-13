# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year show invariants holding, or are fractional-kg lots and t/cwt conversions recorded breaking it?

## Source-level evidence (runtime not re-probed)

- Fractional quantities **are** produced by reachable code, then rejected by the hub: `process_harvest_lot` stores `keptUnits` from `kgToLotUnit` unrounded (`postharvest.ts:539-584,604`), and fertilizer application stores an unrounded remainder (`crop-operations.ts:557,833-838`).
- The rejection is fail-fast, not silent: `assertNonNegative` scans inventory quantity (`invariants.ts:1459-1462`), the dispatcher returns `VALIDATION_ERROR` with `reason: INVARIANT_VIOLATION` and does not commit (`dispatcher.ts:1540-1554`).
- Money accumulation is guarded in the ledger and NAV folds, so the "unsafe" half of the lens is enforced where it matters most.
- Canonical serialization rejects non-finite numbers and unsafe integers before hashing (`lat.md/core-primitives.md#Random draws and canonical hashing`), so a broken value cannot be archived as evidence.

## What is missing for a fully evidenced claim

- No `--seed 1` season was run, so the exact frequency of the fractional failures is unmeasured. The decisive probe: buy an lb-unit lot, install a post-harvest line, call `process_harvest_lot`, and assert the envelope (expected: `rejected`, `VALIDATION_ERROR`, `INVARIANT_VIOLATION` - a defect, since the action is legal); then apply fertilizer at a fractional rate and assert the same.
- No test currently pins integer output for `kgToLotUnit` across mass units (the one test asserts a coincidentally exact float, `tests/unit/v6-crop-physics.test.ts:198-203`).

## Verdict

Fractional quantities are source-verified as produced and rejected; the invariant is live but the writers are broken. Runtime not re-probed (environment restriction, not a source finding).
