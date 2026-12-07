# Stage 2 — Obligation source

Trace `upcomingObligationItems` to see which obligations it returns inside its window.

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `upcomingObligationItems` exported (obligations-night.ts:62) |
| Reachable | Pass | called by finance tool (finance.ts:993, 1053), farm-plan (farm-plan.ts:187), namedDeadlines (observe-alerts.ts:717), cashFlow (observe-views.ts:3593) |
| Executed | Not re-probed | — |
| Effective | Pass | returns horizon-filtered items sorted by due ordinal (obligations-night.ts:69-258) |
| Observable/recoverable | Pass | items carry id/kind/label/dueDay/amount/overdue |
| Settled/durable | n/a | read-only |
| Repeatable/economical | Pass | pure |

- Tool/schema: `horizonDays` clamped to 1..365 (obligations-night.ts:66).
- Kinds included: payroll, payable scheduled kinds (`contractor_booking`, `lease_payment`, `coop_capital_call`, crop-share), recorded obligations, term loans, crop/non-crop premiums, lease rent (days 1 and 215), property-tax installments, mandatory-payment failures.
- Window: default 30 days (obligations-night.ts:64); callers pass 60 (named deadlines), 14 (cashFlow), 30 (nextDue), or the requested horizon.
- Observation/alert: items feed `get_upcoming_obligations`, `Observation.cashFlow`, and named lease-rent deadlines.
- Source symbol: `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`.
- Evidence class: source-verified.

Note: the default is 30, not 3; the 3-day window is applied later only to the `deadlines` slice (see stage 3/5).
