# Stage 7 - Observation and alerts

Verdict: **Partial** (source-verified). The detailed machinery tool discloses
everything the stage asks for; the compact observation omits hours, service due
and attachment state.

## Evidence matrix

| Read | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Condition, hours, service due | `src/farmbench/tools/registry/machinery.ts#get_machinery_status` | source-verified | Pass |
| Attachment/configure state | same: `attachmentId`, `configure`, `installedOptions` | source-verified | Pass |
| Next enabling tool | same: grounded/delivered/parts/repair fields; configure returns `preWorkQuote` | source-verified | Pass |
| Observation condition/grounded/available | `src/farmbench/engine/observe-views.ts#projectInfrastructureView` | source-verified | Pass |
| Observation hours/service due/attachment | absent from the projected fields | source-verified | **Fail** |
| Paused-order watch list | `#projectAssetWatch` | source-verified | Pass |

## Trace

`src/farmbench/engine/observe.ts#buildObservation` -> `projectInfrastructureView`
-> `machines`. Read-only projection from persisted state; no writes.

## Gaps

- `EQ-L1` (Low): add `engineHours`, `hoursUntilService`, `serviceDue`,
  `attachmentId` and a `schedule_maintenance` enabling tool when overdue.
