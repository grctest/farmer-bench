# Stage 5 - Booking, lead time and capacity

Verdict: **Partially functional.** No invented inspector capacity blocks a check, but idempotency is per-day and standalone audits fabricate a capacity bypass.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Same-day repeat is idempotent | `verificationOutcomeFor` (`verification.ts:704-718`); handler `duplicate: true` | source-verified |
| Later-day repeat is a new execution | key includes day (`:694-701`) | source-verified |
| Rework hours are integer | `reworkHours: 1` (`:583-587`) | source-verified |
| Rework bound to the prior work order | record carries `workOrderId` (`:661, :769`) | source-verified |
| No capacity predicate on the tool itself | schema/handler has no slot limit | source-verified |
| Non-standalone checks allocate real capacity | `activateOperationWorkOrder(..., capacityResources)` in the handler | source-verified |
| Standalone checks bypass capacity | `reserveWorkOrder(verify, 'STANDALONE-AUDIT', operatorId)` | source-verified |
| Repeated checks can stack charges | downstream cost per ISSUE record (VER-03) | source-verified |

## Trace

`verify_field` -> allocate verify work order id -> activate (capacity) or standalone complete -> outcome -> record.

## Notes

- The agent must supply a machine and operator for field checks; a missing one is a specific error (`UNKNOWN_ID`, `NO_OPERATOR`), not a silent pass.
