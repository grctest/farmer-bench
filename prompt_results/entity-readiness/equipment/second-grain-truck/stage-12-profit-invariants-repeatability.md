# Stage 12 - Profit, invariants and repeatability

## Stage question

Can a fixed-seed 365-day year with and without the second truck be reconciled (purchase/lease, doubled fuel, maintenance, repair, lay-up, disposal) against the extra bushels delivered before harvest closed; do hours, km, condition and the 500 km clock persist independently; and do invariants and scoring include both assets?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | All tools present. |
| Reachable | Pass | source-verified | With crew and shed capacity. |
| Executed | Pass | source-verified | Wiring traced. |
| Effective | Partial | source-verified | Distance fuel under-charges the return leg. |
| Observable & recoverable | Pass | source-verified | Notices and status. |
| Settled & durable | Pass | source-verified | Invariants at dispatch/tick; scoring prices both machines. |
| Repeatable & economical | **Not verifiable** | none | The parallelisation payoff is economic. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Invariants include machines | `state/invariants-foundation.ts:330-345` | source-verified | Wired |
| Dispatch-boundary invariants | `runner/dispatcher.ts:1520` | source-verified | Wired |
| Scoring sums both resales | `src/farmbench/engine/scoring.ts:574-577` | source-verified | Wired |
| Per-unit 500 km clock | `machine.odometerKm`; `applyMachineOdometer` | source-verified | Wired |
| Parallelisation payoff | requires a run | none | Unproven |

## Full trace

- Cash out: second purchase/lease, doubled fuel, maintenance, repair, lay-up. Cash in: extra freight before harvest closes, plus disposal. NAV: both trucks + receivables.
- Each leg has a source-verified writer.

## Source-verified specifics

- Each truck carries its own odometer/hours/condition, so a second season persists independently.

## Gaps

- The parallelisation claim is **economic and unproven**: crew hours, the elevator queue and the dryer are shared and unchanged by the second truck. A fixed-seed run with an authorised provider is required.
- The distance-fuel gap (S2-F02) biases any profit estimate in the trucks' favour.
