# Stage 12 - Profit, invariants and repeatability

## Stage question

Can a fixed-seed 365-day class-9 year be reconciled through acquisition, fuel, losses, damage, maintenance, repair, lay-up and disposal into graded bushels, receivables and NAV; do hours, condition and the calibration clock persist; and do invariants and scoring include the asset?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | All tools present. |
| Reachable | Pass | source-verified | With the T2 certificate and an early order. |
| Executed | Pass | source-verified | Wiring traced. |
| Effective | Pass | source-verified | Each leg changes persisted state. |
| Observable & recoverable | Pass | source-verified | Notices and status. |
| Settled & durable | Pass | source-verified | Invariants at dispatch/tick; scoring prices machinery. |
| Repeatable & economical | **Not verifiable** | none | No fixed-seed run. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Invariants include machine | `state/invariants-foundation.ts:330-345` | source-verified | Wired |
| Dispatch-boundary invariants | `runner/dispatcher.ts:1520` | source-verified | Wired |
| Scoring NAV | `src/farmbench/engine/scoring.ts:574-577` | source-verified | Wired |
| Calibration clock persists | `calibrationDays['combine']` | source-verified | Wired |
| Profitability | requires a run | none | Unproven |

## Full trace

- Cash out: purchase/lease, fuel, maintenance, repair, lay-up. Cash in: graded bushels plus disposal. NAV: machine resale + inventory + receivables.
- Each leg has a source-verified writer (stage 1-10).
- Invariants and scoring run at boundaries.

## Source-verified specifics

- The 35-day lead means the class-9 must be ordered before harvest; a late order is refused, not silently lost.

## Gaps

- Economic viability is **not established**; a fixed-seed run with an authorised provider is required.
- The grain-tank desync (C9-F01) can distort a multi-season reconciliation.
