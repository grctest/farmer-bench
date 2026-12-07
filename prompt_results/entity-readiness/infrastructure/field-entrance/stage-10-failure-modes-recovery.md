# Stage 10 - Failure modes and recovery

Verdict: **partially functional**. Most rejections are specific and
non-destructive; the construct path needs a workaround.

## Evidence matrix

| Failure mode | Rejection / recovery | Evidence | Result |
| --- | --- | --- | --- |
| Overdue inspection | `INFRASTRUCTURE_INSPECTION_DUE` notice -> `inspect_infrastructure_asset` - infrastructure-assets.ts:3200-3207 | source-verified | pass |
| Failed asset | `INFRASTRUCTURE_FAILED` -> `repair_infrastructure_asset` - infrastructure-assets.ts:3199-3206 | source-verified | pass |
| Blocked field | `FIELD_BLOCKED_BY_FIELD_ENTRANCE`, ids/kinds/scope - infrastructure-service.ts:333; scheduler/index.ts:899-914 | source-verified | pass |
| No repair needed | `PRECONDITION_FAILED` reason `NO_REPAIR_NEEDED` - infrastructure.ts:326-331 | source-verified | pass |
| Insufficient cash | `INSUFFICIENT_CASH` with requiredCents - infrastructure.ts:333-339 | source-verified | pass |
| Unbound construct order | `PRECONDITION_FAILED` + `enablingTool:start_work_order` - infrastructure.ts:279-293 | source-verified | pass |
| Construct restore exhausted | `PRECONDITION_FAILED` reason `NO_CONSTRUCT_REMAINING` - infrastructure.ts:303-312 | source-verified | pass |
| Construct order blocked | same failed asset pauses the order - scheduler/index.ts:894 | source-verified | **gap** |
| Rejected repair mints | none: no state/cash change on rejection | source-verified | pass |
| Unknown id | `UNKNOWN_ID` - infrastructure.ts:262-264 | source-verified | pass |
| Storm/flood damage | notice + repair path - infrastructure-assets.ts:1356-1358 | source-verified | pass |

## Trace

Every rejection is a specific code with data and no mutation. Recovery exists
for all modes through `repair_infrastructure_asset` (cash) or
`inspect_infrastructure_asset`. The only trap is that a `construct` order on the
failed asset's own field is paused by the block it is meant to fix; passing a
different `fieldId` at order creation, or repairing directly, recovers.

## Notes

- A rejected repair posts no cash and changes no condition (verified by reading
  the early returns). See F-FIELD-ENTRANCE-2 for the construct trap.
