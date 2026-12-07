# Stage 13 — Profit, invariants and repeatability

**Question:** Can a fixed-seed 365-day run reconcile purchase/lease, diesel, attach/travel, service, breakdowns, parts, lay-up and resale against the stone/bruise damage actually booked, and does a second season persist?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | **Not verifiable** | not re-probed |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Tick drives orders/Night | `tick.ts:87` | source-verified | Pass |
| Ledger posts once | `ledger.ts:147` | source-verified | Pass |
| Invariants on post-invoke state | `state/invariants.ts:117` | source-verified | Pass |
| Score includes assets | `scoring.ts:1028` | source-verified | Pass |
| Stone/bruise benefit booked | `crop-quality.ts:854`; `stoneBruiseRiskPct` `soil-grading.ts:383` | source-verified | Partial |
| Profitability | — | **not re-probed** | Unproven |

## Reconciliation sketch (source-derived)

- Capital 1,500,000¢ / 787,500¢ used / 33,750¢ lease-month.
- Operating: tractor diesel, service (2% + 12,000¢), repairs, 8,500¢ lay-up.
- Benefit: lower stone load → lower potato bruise overlay/dockage at harvest; trample penalty when working a young stand.
- No P&L is asserted; catalog economics are `estimate`/`low`.

## Specifics and gaps

- Technical path source-verified; economic result not established.
