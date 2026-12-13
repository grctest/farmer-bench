# Stage 4 — Lag and visit cost

`advisedLagDays` and `advisedVisitCostCents` change a read's timing and price only through subscriptions that actually cover the resolved source id, and neither discloses hidden truth.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Fee waiver | `advisedVisitCostCents` returns 0 when any active subscription covers `sourceId`, else the source's cost (`info-subscriptions.ts:176-186`) | source-verified |
| Waiver applied | `get_advice` uses it for the affordability check and the ledger (`info-advice.ts:445-495`, `626-645`) | source-verified |
| Lag reduction | `advisedLagDays` takes the **largest** reduction among covering subscriptions and floors at 0 (`info-subscriptions.ts:194-208`) | source-verified |
| Lag applied | `get_advice` passes it to delivery timing and staleness (`info-advice.ts:538-545`, `579-596`, `744-752`) | source-verified |
| No truth disclosure | the result publishes the observation ± band and `decisionUsable:false` for the same-day read; hidden truth is not returned (`info-advice.ts:730-800`; `adviceObservation` `info-network.ts:445`) | source-verified |
| Covered sources | `market_news`→analyst fee 50,000¢, lag 1→0; `agronomy_service`→consultant fee 15,000¢, lag 1→0; `weather_premium`→weather fee 2,000¢, lag already 0; `advisory_desk`→lender/dealer fees already 0, lag already 0 | source-verified |

## Trace

- Public action: `get_advice {sourceId, topic}`.
- Handler: `info-advice.ts:270-800`.
- Engine mutation: advice read recorded; pending signal staged with `lagDays` and `dueAt`.
- Scheduler/Night: signal delivery at `dueAt`.
- Persisted state/invariants: `adviceReads` (bounded 16), `pendingAdviceRequests`, `deliveredSignals`.
- Observation: `lagDays`, `publishedLagDays`, `dueAt`, `expiresAt`, `signalExpiry`.
- Ledger/NAV: visit cost (waived when covered).
- Evidence: source-verified.

## Findings

None. Both effects are source-scoped; the largest-reduction rule is deterministic and documented.

## Verdict

**Fully functional.**
