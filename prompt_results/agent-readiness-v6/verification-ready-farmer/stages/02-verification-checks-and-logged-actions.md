# Stages 4-5 - Verification checks and logged actions

Goal: all eight check kinds run against a real prior order with machine/operator prerequisites, findings price downstream effects, and log integrity binds agent evidence to work-order truth.

## Evidence matrix

| Gate | Public tool / symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Exposed | `verify_field` | source-verified | scheduler.ts:604-643; `M/A/E`; eight kinds via `VERIFY_CHECK_KINDS` |
| Reachable | prior order | source-verified | an explicit work-order id is required; unknown → `UNKNOWN_WORK_ORDER`, not complete → `WORK_ORDER_NOT_COMPLETE` (scheduler.ts:646-667) |
| Reachable | zone validation | source-verified | `ZONE_NOT_FOUND` when the zone is unknown for the prior order's field (scheduler.ts:668-684) |
| Reachable | machine/operator | source-verified | machine required except standalone checks; out-of-service refused; `NO_OPERATOR` for an empty or unknown operator (scheduler.ts:725-764) |
| Executed | eight kinds | source-verified | [[src/farmbench/engine/verification.ts#VERIFY_CHECK_OPERATIONS]] drives [[src/farmbench/engine/verification.ts#evaluateVerificationCheck]] |
| Effective | finding-specific effects | source-verified | `recordVerificationOutcome` persists outcomes; re-running the same check returns the recorded outcome with `duplicate: true` (scheduler.ts:707-724) |
| Effective | logged-action binding | source-verified | `verificationEvidenceForState` returns `loggedWorkOrderIds`; the check requires the referenced work order to have a bound row (verification.ts:305-315) |
| Effective | caller labels rejected | source-verified | with state, `claimedRecorded` is disabled; manual rows without `workOrderId` cannot satisfy the check |
| Durable | bounded retention | source-verified | `MAX_OPERATIONS_LOG_ENTRIES` (120) caps the log; auto entries carry the work-order id and are deduplicated |

## Trace

`verify_field` → prior-order lookup → zone/machine/operator validation → `evaluateVerificationCheck` with `state` and `workOrderId` → `verificationEvidenceForState` (logged actions, bound work-order ids, effect data, worker skill, audit readings) → reasons/rework → `recordVerificationOutcome` → priced follow-up orders/notices. `file_log_entry` → [[src/farmbench/engine/operations-log.ts#fileOperationsLog]] → validates the order and matching action, then binds `workOrderId`; [[src/farmbench/engine/operations-log.ts#autoLoggedEntries]] derives machine rows from completed recordable orders.

## Gaps

None material. The 120-entry cap can evict an old bound row, after which an old order's check reports a missing record; the disclosed recovery is re-filing the row.
