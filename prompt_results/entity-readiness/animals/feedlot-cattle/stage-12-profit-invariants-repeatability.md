# Stage 12 — Profit, invariants and repeatability (feedlot)

Intent: reconcile 365-day feedlot period to NAV; repeat pen proving phase/grade/alias memory; guards.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Ledger/NAV/score | source-verified | `ledger.ts#postLedgerEntry:141`, `scoring.ts#scoreFarmRun:968`, `tick.ts#runTick:80`. |
| Observation/invariants | source-verified | `observe.ts#buildObservation:2280`, `invariants.ts#assertStateInvariants:104`. |
| Fixed-seed run | not re-probed | none executed. |

## Technical verdict
Partially functional — settlement primitives live and state-derived.
## Economic verdict
Not verifiable from source alone; no profitability claim.

## Fix / regression
Seeded two-pen run: placement → grain/hay → graded-carcass sale → manure → NAV; guards over-capacity pen, broken phase sequence, grass-only grade hit, withdrawal sale.
