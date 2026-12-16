# Stage 4 - Spend authority

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_workforce action=spend_limit` and `delegate_work_order` registered once. |
| Reachable | pass | Requires an employed worker and a queued order. |
| Executed | pass | `src/farmbench/engine/workforce.ts#setSpendLimit` rejects limits above `MAX_SPEND_AUTHORITY_CENTS` (10,000,000) with `AUTHORITY_EXCEEDED` (resolved CW-01); `#withinSpendAuthority` compares the delegated job cost in cents. |
| Effective | pass | `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` calls `withinSpendAuthority` at activation, so an over-limit delegated order cannot bind.
| Observable / recoverable | pass | `APPROVAL_REQUIRED` is the rejection; the recovery path is the owner performing the work or raising the limit - no approval tool is invented.
| Settled / durable | pass | Limit persists on the seam.
| Repeatable / economical | pass | Limits can be changed between jobs.

## Trace

- Tools: `manage_workforce {action:'spend_limit'}`, `delegate_work_order`.
- Engine: `setSpendLimit`, `withinSpendAuthority`, `MAX_SPEND_AUTHORITY_CENTS`.
- Scheduler consumer: `operatorQualifiedForOperation`.
- Persisted state: worker seam limit.
- Observation/alert: rejection payload.
- Ledger/NAV: none at limit-setting.
- Exact symbols as above.

## Notes

No defect found; cents-vs-hours units are consistent (job cost is cents).
