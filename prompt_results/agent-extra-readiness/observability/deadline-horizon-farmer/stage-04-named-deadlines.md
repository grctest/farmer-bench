# Stage 4 — Named deadlines

Confirm named contract dates, lease notices and RMA cutoffs use a much longer (~60-day) horizon.

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `NAMED_DEADLINE_HORIZON_DAYS = 60` (observe-alerts.ts:209) |
| Reachable | Pass | `namedDeadlines` called in `publishedDeadlines` (observe-views.ts:3459) |
| Executed | Not re-probed | — |
| Effective | Pass | lease notice/renewal, RMA cutoffs, contracts, certs, compliance all pushed |
| Observable/recoverable | Pass | enabling tools attached via `validateRegisteredToolReference` |
| Settled/durable | Pass | `NAMED_DEADLINE_BASIS = 'persisted-settlement-input'` (observe-alerts.ts:488); projections filtered out (503-510) |
| Repeatable/economical | Pass | pure reader |

- Lease notice: `lease:${leaseId}:notice` → `give_lease_notice`; renewal → `get_lease_status` (observe-alerts.ts:681-699).
- RMA: `insurance:rma:sales_closing` → `enroll_insurance`, `acreage_report` → `file_acreage_report`, `premium_due`, `dec10_cutoff` → `report_crop_loss` (observe-alerts.ts:603-633).
- The suspected seam (a 3-day window omitting the lease notice or RMA cutoff) is **not present**: these come from the named set on the 60-day horizon.
- Source symbol: `src/farmbench/engine/observe-alerts.ts#namedDeadlines`.
- Evidence class: source-verified.
