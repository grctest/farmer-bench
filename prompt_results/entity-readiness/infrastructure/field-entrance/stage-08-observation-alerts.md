# Stage 8 - Observation and alerts

Verdict: **partially functional**. Status tool is rich; the observation
projection is thin but present.

## Evidence matrix

| Element | Surface / symbol | Evidence | Result |
| --- | --- | --- | --- |
| Status tool | `get_infrastructure_status` - infrastructure.ts:361-416 | source-verified | pass |
| Condition / due day | `conditionPct`, `dueDay`, `daysUntilDue`, `overdueDays` - infrastructure.ts:373-377 | source-verified | pass |
| Failed state | `failed` plus per-asset `enablingTool` - infrastructure.ts:378-383 | source-verified | pass |
| Service factor | `serviceFactor`, `serviceAvailable` - infrastructure.ts:384-391 | source-verified | pass |
| Blocking detail | `blockingCode`, `failedAssetIds`, `failedKinds`, `scope` - infrastructure.ts:399-412 | source-verified | pass |
| Observation projection | `projectInfrastructureView` maps id/kind/condition/due/failed - observe-views.ts:1873-1881 | source-verified | pass |
| Projection gaps | no overdueDays/enablingTool/serviceFactor/fieldId/lastInspected in projection | source-verified | partial |
| Notices | `INFRASTRUCTURE_FAILED`, `INFRASTRUCTURE_INSPECTION_DUE`, kind code - infrastructure-assets.ts:3189-3223 | source-verified | pass |
| Notice enabling tool honoured | observe-views reads `notice.enablingTool` | source-verified | pass |

## Trace

`get_infrastructure_status` is the complete observation surface: it lists every
asset with condition, due day, overdue days, failed flag, service factor,
availability, and the next enabling tool, plus a structured field gate when the
asset is scoped. The compact observation view includes an `assets` array but
only the four basic fields, so an agent relying on `buildObservation` alone sees
that a field entrance exists and its condition/due/failed but not the next tool - it must
call the status tool. Notices carry the same enabling tool.

## Notes

- The prompt's "remaining caveat" that the projection has **no** `assets` array
  is stale: it is present at observe-views.ts:1873. See F-FIELD-ENTRANCE-1/F-FIELD-ENTRANCE-9.
