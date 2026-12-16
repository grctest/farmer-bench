# Score integrity

## What the design promises

- `lat.md/scoring.md#NAV and outcomes`: `reconcileNavBreakdown` and `assertNavBreakdownReconciles` keep the parts summing to the whole; the breakdown carries both bases.
- `lat.md/invariants.md#Invariant hub`: the hub is the only entry point and validates shape, bounds and arithmetic at every tick boundary and persisted read.

## What the code does (source-verified)

- `src/farmbench/engine/scoring.ts#reconcileNavBreakdown` sums asset and liability components, throws `RangeError` if the expected total is not a safe integer, and reports `balanced` (also false when the `ecosystemCredits`/`ecosystemCreditsNavCents` alias pair diverges). `#assertNavBreakdownReconciles` throws `TypeError` on imbalance.
- `src/farmbench/engine/state/nav.ts#navFor` passes totals through `assertSafeInteger`, so an unsafe or non-integer money value fails loudly.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` enforces `schemaVersion === 1`, clock consistency, unique ids, non-negative safe-integer sweeps and ledger/cash agreement; every validated tick and persisted read runs it.
- `src/farmbench/runner/dispatcher.ts#invokeToolCore` runs `assertStateInvariants` and `assertNoCatalogReferences` before committing any handler state; a numerical corruption is therefore rejected at the tool boundary.

## Verdict

PASS. A rejected degenerate probe leaves NAV and the terminal outcome finite and reconcilable; if a non-finite value ever reached the state, the invariant gate or the canonical hash would reject it before it could be scored or persisted.
