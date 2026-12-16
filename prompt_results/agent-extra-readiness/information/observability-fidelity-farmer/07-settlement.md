# Stage 7 — Settlement

Question: do cash, NAV and outcomes match across fidelity levels for the same seed and actions?

## What works

- Cash and NAV are fields of committed `FarmState` (`finance.cashCents`, `computeNav`) and are never inputs to the projection; the projection only shapes what the model reads.
- Because the round trip is fidelity-independent (Stage 6), the same action sequence produces the same ledger and state at every level, hence the same score.
- The `missing` level deliberately leaves `navCents` and sibling totals as reported while dropping records (`observability.ts` lines 256–274), so the published total still matches settlement.

## What is broken or missing

- The only way a level could change settlement is if the agent chooses different actions from a different view - that is the intended behavioural effect, not a state leak. No defect.

## Evidence

- Source-verified: `observability.ts`; `dispatcher.ts` ordering.
