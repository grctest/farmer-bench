# Stage 8 — Profit and repeatability

**Verdict: partially functional (technical); economic viability not established.**

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Cost stack reconciles | pass | `flowerEnterpriseBudget` (`flower-enterprise.ts:793`) aggregates labour, cooler, packing and cull loss with posting provenance; rows sum to the posted total | source-verified |
| Revenue reconciles | pass | ledger-settled bunch revenue per crop; observation equals the sum of stacks (`flowerEnterpriseObservation`, 927) | source-verified |
| Spoilage once | pass | expiry notice per lot id; cull disposal priced at 25c/bunch | source-verified |
| Second cycle | pass | annual stand and cut counter reset; next year replants with the same catalog plan | source-verified |
| Year boundary | pass | cut counter and history are year-keyed; florist settlement key is year:crop:day | source-verified |
| NAV | partial | flower value in shared inventory and growing-crop buckets; no flower-specific NAV line (FF-1) | source-verified |
| 365-day terminal state | not probed | no authorized run | not re-probed |
| Economic viability | not established | no fixed-seed run; catalog prices are estimate/low confidence | not verifiable |

## Trace

- Engine: `flowerEnterpriseBudget` (793), `flowerEnterpriseObservation` (927), `advanceFlowerEnterpriseNight` (980), `disposeFlowerLot` (680), `scoreFarmRun`, `detailedNavSync` (`state/nav.ts`).
- Invariants: `assertStateInvariants`, `assertHistoryAndGradedLots` (`invariants-extra.ts`).
- Ledger/NAV: budget lines carry ledger posting ids or labour keys; NAV through shared buckets.

## Notes

The enterprise loop is technically complete and internally reconciled. The open economic gap is that flower value has no dedicated NAV bucket and all flower prices are provisional estimate/low magnitudes, so no profitability claim is possible without a fixed-seed run.
