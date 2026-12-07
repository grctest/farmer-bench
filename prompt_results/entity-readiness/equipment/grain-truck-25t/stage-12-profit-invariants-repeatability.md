# Stage 12 - Profit, invariants and repeatability

## Stage question

Can a fixed-seed 365-day truck year be reconciled through purchase/lease, distance fuel, maintenance, repair, lay-up and disposal into freight, receivables and NAV; do hours, km, condition and the 500 km clock persist; and do invariants and scoring include the asset?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | All tools present. |
| Reachable | Pass | source-verified | Opening state supports hauling. |
| Executed | Pass | source-verified | Wiring traced. |
| Effective | Partial | source-verified | Distance fuel under-charges the return leg. |
| Observable & recoverable | Pass | source-verified | Notices and status. |
| Settled & durable | Pass | source-verified | Invariants at dispatch/tick; scoring prices machinery. |
| Repeatable & economical | **Not verifiable** | none | No fixed-seed run. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Invariants include machine | `state/invariants-foundation.ts:330-345` | source-verified | Wired |
| Dispatch-boundary invariants | `runner/dispatcher.ts:1520` | source-verified | Wired |
| Scoring NAV | `src/farmbench/engine/scoring.ts:574-577` | source-verified | Wired |
| 500 km clock persists | `machine.odometerKm`; `applyMachineOdometer` | source-verified | Wired |
| Profitability | requires a run | none | Unproven |

## Full trace

- Cash out: purchase/lease, fuel, maintenance, repair, lay-up. Cash in: freight on hauled bushels plus disposal. NAV: truck resale + receivables.
- Each leg has a source-verified writer.

## Source-verified specifics

- The 500 km service clock and engine hours persist across seasons.

## Gaps

- Economic viability is **not established**.
- The distance-fuel gap (T25-F01) biases any profit estimate in the truck's favour.
