# Stage 4 — Nightly life and deadlines (forward contract)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Delivery settlement | `#settleDueForwardContracts` runs in the Night/evening path, consuming lots against open contracts | Pass |
| Deferred payment | Evening pass pays `receivableCents` on `paymentYearIndex/paymentDay`; status `pending_payment` → `settled` | Pass |
| Deadline disclosure | Delivery and payment dates are state-backed deadlines in `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (cross-year absolute ordinals) | Pass |
| Missed delivery | Shortfall is priced (buyback at spot + penalty adder) and the contract becomes `defaulted`; non-destructive | Pass |
| Moisture excuses | Lots above the contract `maxMoisturePct` count as excused, not shortfall | Pass |

Trace: `settleDueForwardContracts`, `namedDeadlines`. No finding at this stage (the lien orphan is FWD-A).
