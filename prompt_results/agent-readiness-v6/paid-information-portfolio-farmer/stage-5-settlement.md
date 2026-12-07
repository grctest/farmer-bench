# Stage 5 - Settlement

Information costs and any resulting marketing decision post once and reconcile with NAV; a read-only value-of-information readout that never changes a decision is a finding.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Cost posts once | Pass | `payCash` on purchase (`info-economy.ts:375`, `522`); subscriptions are prepaid 365 days |
| Durable across tick/year | Pass | Records persist; expiry via `infoNotExpired` (`info-subscriptions.ts:123-143`) |
| NAV reconciles | Partial | [[src/farmbench/engine/scoring.ts#computeNav]] prices sensors via `sensorCapitalCents` (`scoring.ts:233-240`); residual is catalog-derived (F110-02) |
| Payoff settles | **Fail** | Fidelity only narrows `get_advice`'s band; no handler prices a sale-timing or input decision from it |
| Value of information | Read-only | `infoValueToolEntries` scores interval coverage (`info-value.ts`), never a decision |

## Trace

- Ledger: purchase and service fees post through `payCash`; no second posting.
- NAV: `sensorResidualCents` at or below cost (`info-sensors.ts:254-266`) so purchase cannot mint NAV.
- Marketing decision link: `contractReviewBlock` and `buyerStandingBlock` gate sales, but neither reads sensor/subscription fidelity or advice confidence.
- Source symbol: [[src/farmbench/engine/scoring.ts#computeNav]]. Evidence class: **source-verified**.

Costs are settled and durable; the information *edge* is not settled into any payoff. See F110-01.
