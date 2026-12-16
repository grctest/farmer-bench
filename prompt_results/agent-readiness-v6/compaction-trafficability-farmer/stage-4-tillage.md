# Stage 4 - Tillage interaction

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `set_tillage_system`, `start_work_order operation=till`, `activate_work_order` registered. There is no `till_field` tool. |
| Reachable | pass | Requires a till-capable machine/operator. |
| Executed | pass | `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES` and `#tillagePolicyFor` gate the system; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` applies residue retention, erosion and fuel/wear settlement.
| Effective | pass | A no-till field refuses a till order (`tillageSystemForbids`); a till pass relieves compaction and changes residue.
| Observable / recoverable | pass | Refusal names the policy; the order can be cancelled.
| Settled / durable | pass | Residue/compaction persist; costs post once per order.
| Repeatable / economical | pass | Multiple passes per season.

## Trace

- Engine: `TILLAGE_POLICIES`, `tillagePolicyFor`, `applyFieldOperationCompletion`.
- Handler: `createOperationWorkOrder` -> `runScheduler`.
- Persisted state: field residue, compaction, tillage system.
- Ledger/NAV: fuel/wear.
- Exact symbols as above.

## Notes

No defect found.
