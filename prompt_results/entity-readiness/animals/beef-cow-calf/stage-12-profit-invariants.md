# Stage 12 — Profit, invariants and repeatability (beef cow-calf)

Intent: reconcile 365-day cow-calf year to NAV; repeat cycle proving gestation/replacement/genetics memory; guards.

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
Seeded two-cycle run with breed→calve→wean→cull, replacement rate 0.15 and EPD memory; guards out-of-range herd, early breeding, missed colostrum, dystocia, open-cow cull, withdrawal sale.
