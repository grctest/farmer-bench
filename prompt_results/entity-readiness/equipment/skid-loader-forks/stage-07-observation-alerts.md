# Stage 7 - Observation and alerts

Verdict: **Partial** (source-verified).

## Evidence matrix

| Read | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Condition/hours/service due | `src/farmbench/tools/registry/machinery.ts#get_machinery_status` | source-verified | Pass |
| Attachment/configure state | same (`attachmentId`, `configure`, `installedOptions`) | source-verified | Pass |
| Next enabling tool | same (grounded/delivered/parts/repair fields; configure quote) | source-verified | Pass |
| Observation condition/grounded/available | `src/farmbench/engine/observe-views.ts#projectInfrastructureView` | source-verified | Pass |
| Observation hours/service/attachment | absent from the projection | source-verified | **Fail** |
| Watch list of paused orders | `#projectAssetWatch` | source-verified | Pass |

## Trace

`src/farmbench/engine/observe.ts#buildObservation` -> `projectInfrastructureView`
-> `machines`; read-only.

## Gaps

- `EQ-L1` (Low): add hours, service due, attachment state and the
  `schedule_maintenance` enabling tool.
