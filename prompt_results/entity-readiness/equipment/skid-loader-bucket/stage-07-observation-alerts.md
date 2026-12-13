# Stage 7 - Observation and alerts

Verdict: **Partial** (source-verified). `get_machinery_status` discloses the
bucket's condition, hours, service due, attachment/configure state, prices and
cold risk with next enabling tools. The compact `buildObservation`
infrastructure block discloses condition/grounded/available/laid-up but omits
engine hours, service due and attachment state, so an agent reading only the
observation cannot see that the bucket is due for service or which attachment is
configured.

## Evidence matrix

| Read | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Condition, hours, hours until service, odometer | `src/farmbench/tools/registry/machinery.ts#get_machinery_status` per-machine projection | source-verified | Pass |
| Attachment and configure state | same projection: `attachmentId`, `headerId`, `configure`, `installedOptions` | source-verified | Pass |
| Service/repair status and next tool | same projection: `maintenanceScheduled`, `partsStatus`, `repairTimeDays`, `repairVendor`, `repairResumeWorkOrderIds`, `grounded`, `delivered`, `readyTick` | source-verified | Pass |
| Configure result discloses switch time and quote | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` returns `attachChanged`, `switchHours`, `switchKm`, `preWorkQuote`, `plannedOnly`/`affectedOrderId` | source-verified | Pass |
| Observation shows condition/grounded/available | `src/farmbench/engine/observe-views.ts#projectInfrastructureView` -> `infrastructure.machines` | source-verified | Pass |
| Observation shows engine hours | not present in the projected machine fields (`machineId`, cold risk, laidUp, freezing, mud hours, condition, grounded, available, lay-up structure, ready tick, enabling tool) | source-verified | **Fail** |
| Observation shows service due | not present; `enablingTool` is only set for out-of-service/grounded (`repair_machine`) | source-verified | **Fail** |
| Observation shows attachment state | not present | source-verified | **Fail** |
| Asset watch list names paused orders and tools | `src/farmbench/engine/observe-views.ts#projectAssetWatch` over persisted pause records | source-verified | Pass |

## Trace

`buildObservation` (`src/farmbench/engine/observe.ts`) -> `projectInfrastructureView`
(`observe-views.ts`) -> `machines` array. The projection is read-only and derives
`grounded`/`available` from persisted condition, `outOfService` and lay-up year.
There is no alert for "service due" in this block; the work-order pause path
publishes `pausedReason` when an order stops.

## Gaps

- `EQ-L1` (Low): add `engineHours`, `hoursUntilService`, `serviceDue` and
  `attachmentId`/`configuredOptions` to `projectInfrastructureView`, and set
  `enablingTool: 'schedule_maintenance'` when service is due (see
  [findings-and-fixes.md](findings-and-fixes.md)).
