# Stage 4: Spend authority

## Verdict

**Partially functional.** WithinSpendAuthority compares delegated cash cost (cents) to a per-worker cent limit at both delegation and scheduler activation; there is no public approval tool.

## Public surface and trace

- **Public tool / action:** manage_workforce action=spend_limit; delegate_work_order (M/A/E)
- **Exact schema / aliases:** limitCents non-negative finite; order acres/acceptedCost mapped to delegatedJobCostCents.
- **Registration & availability predicate:** workforceToolEntries (registry/workforce.ts:204); delegationToolEntries (registry/delegation.ts).
- **Handler:** setSpendLimit (workforce.ts:825), delegateWorkOrder (delegation.ts:590) with APPROVAL_REQUIRED at :626-627.
- **Engine mutation:** Writes spendLimitCents seam; no order mutation on rejection.
- **Scheduler / Night caller:** scheduler/index.ts:361-370 re-checks authority before activation.
- **Persisted state & invariants:** workerSeams.spendLimitCents; workOrders.
- **Observation / alert:** APPROVAL_REQUIRED code; no approval tool published.
- **Ledger / NAV settlement:** No cash until work settles.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Two tools (source-verified). |
| Reachable | Foreman authority check at :622-624 (source-verified). |
| Executed | Rejection before order mutation (source-verified). |
| Effective | Units are cents, not hours/acres (source-verified). |
| Observable | Specific code, recovery via owner delegation (source-verified). |
| Settled | No premature cash (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| withinSpendAuthority compares delegatedJobCostCents <= limitCents | source-verified | workforce.ts:917-928 |
| APPROVAL_REQUIRED returned by delegateWorkOrder | source-verified | delegation.ts:625-627 |
| Scheduler activation re-check | source-verified | scheduler/index.ts:361-370 |

## Notes

No additional stage-specific notes.
