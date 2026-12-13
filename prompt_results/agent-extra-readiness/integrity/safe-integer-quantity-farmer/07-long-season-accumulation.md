# Stage 7 - Long-season accumulation

Does a fixed-seed year of accumulated conversions avoid fractional or unsafe values?

## Source-level reasoning (runtime not re-probed)

- The design keeps most accumulation safe: ledger totals use `assertSafeInteger` on every update (`ledger.ts:198-199`), NAV uses `assertSafeInteger`, money splits use `bigint` intermediates with half-even rounding (`lat.md/core-primitives.md#Money and rounding`), and canonical hashing rejects non-finite numbers and unsafe integers before a run can be archived.
- Inventory quantity is the accumulation risk. `consumeInventoryQuantity` and `consumeFertilizerInventory` subtract unrounded amounts, so a long sequence of fractional applications either (a) trips the hub at the next validated boundary, failing the work order / tool call, or (b) if it occurs inside a tick system, fails the whole attempt at Night close. Neither silently accumulates - the hub prevents that - but both are user-visible failures of legal operations (`S-01`, `S-02`).
- Unsafe (beyond 2^53) values are guarded at ledger and NAV folds; other counters are not all guarded (`S-04`), so an unsafe value outside the sweep could persist.

## What is missing

- No 365-day run was executed (overnight rules). The decisive probe would apply fertilizer at fractional rates and grade lb lots over a season with `--seed 1`, then read `assertStateInvariants` at each tick: expected observation is a rejected call on the first fractional remainder, not a drifting lot.

## Verdict

Source-level: accumulation cannot silently break the scanned invariant, but the writers produce values the invariant must reject.
