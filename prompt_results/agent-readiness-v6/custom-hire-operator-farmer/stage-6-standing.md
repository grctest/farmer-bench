# Stage 6 - Standing

Standing and reputation before/after timely, late, failed and cancelled work, and whether penalties have a durable standing effect. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Sale reputation | A settled custom job adjusts neighbour standing and counterparty reputation from the job outcome; a clean job is favourable, late/failed applies a hit of at least 1 (days late + failure) | `src/farmbench/engine/custom-job-market.ts#customJobStanding`; `src/farmbench/engine/community.ts#adjustNeighbourStanding`; `src/farmbench/engine/reputation.ts#adjustReputation` | source-verified | Pass |
| Custom-work standing hit | `applyCustomWorkStandingHit` is a live finance helper applied when custom work is late/failed | `src/farmbench/engine/finance.ts#applyCustomWorkStandingHit` (`:200`) | source-verified | Pass |
| Sale record | `recordCustomWorkSale` records the sale against the counterparty | `finance.ts#recordCustomWorkSale` (`:246`) | source-verified | Pass |
| Price/terms effect | Reputation price multiplier (0.95..1.05) and terms multiplier (0.9..1.1) are consumed by sale/credit/consultation paths | `reputation.ts#reputationPriceMultiplier`, `#reputationTermsMultiplier`; `market-sale-paths.ts:621`; `credit.ts:779` | source-verified | Pass |
| Future quotes | Custom-job quotes report contractor buyer standing, and booking capacity uses the same score | `custom-job-market.ts:307`; `#customJobFieldEffect` (`:157`) | source-verified | Pass |
| Cancellation | `cancel_contractor_booking` charges the 25% penalty and is surfaced with its consequence in observation | `contractor-capacity.ts#cancellationPenaltyFromCostCents`; `observe-alerts.ts:2686-2701` | source-verified | Pass |
| Regulator | `regulatorStandingView` reports regulator standing separately from financial standing in observation | `reputation.ts#regulatorStandingView` (`:507`); `observe-views.ts:5170` | source-verified | Pass |
| Community/water | `waterSetbackGate` is a neighbour-standing consequence at the community seam | `community.ts#waterSetbackGate` (`:742`) | source-verified | Pass |
| Observability | `get_reputation` and `get_community` expose the post-change graph and standing; observation carries alerts | `community.ts:417,486`; `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Pass |
| Penalty parity | Every priced penalty inspected (late liability, failed-job liability, cancellation penalty) is accompanied by a standing or capacity consequence; no penalty-only path was established | `custom-job-market.ts:416-427`; `contractor-capacity.ts` | source-verified | Pass |

## Notes

- Standing changes are state-backed and read back by the same tools the agent used before the job, so the loop is observable (source-verified).
- A cancelled booking's penalty does not itself adjust reputation in the inspected path; it is a cash penalty with a capacity release. Recorded as an observation, not a finding, because cancellation is an intended exit.
