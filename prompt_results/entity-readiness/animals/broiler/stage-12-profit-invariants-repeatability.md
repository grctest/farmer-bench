# Stage 12 — Profit, invariants and repeatability (broiler)

Intent: reconcile a 365-day broiler year with value appearing only at sale; repeat batch; guard paths.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Ledger/NAV/score | source-verified | `ledger.ts#postLedgerEntry:141`, `scoring.ts#scoreFarmRun:968`, `tick.ts#runTick:80`. |
| Observation/invariants | source-verified | `observe.ts#buildObservation:2280`, `state/invariants.ts#assertStateInvariants:104`. |
| Fixed-seed 365-day run | not re-probed | none executed. |

## Technical verdict
Partially functional — settlement primitives live and state-derived.
## Economic verdict
Not verifiable from source alone; no profitability claim.

## Fixes / regressions
Add seeded two-cycle broiler run; assert no daily NAV gain, sale-only cash, guard out-of-range batch / wrong-phase ration / HPAI / withdrawal sale.

**Regression:** +: reconciliation balances; −: growing batch NAV flat until sale.
