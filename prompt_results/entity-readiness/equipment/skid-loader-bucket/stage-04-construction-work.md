# Stage 4 - Construction work enabled

Verdict: **Fail** (source-verified). A completed construct order does change
structure condition by the published 10 points, idempotently per order id. But
the attachment-specific loader gate (sub-task suitability, rated-load overload,
operator diagnostics) is unreachable from every public work-order tool, and the
condition gain is not priced by the work actually performed, which makes it an
economically exploitable value mint.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| `construct` order creation exists | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (`construct` requires `structureId` or `assetId`); tool `start_work_order` in `src/farmbench/tools/registry/scheduler.ts` | source-verified | Pass |
| Completion applies structure gain 10 | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` -> `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction`; `#CONSTRUCT_CONDITION_GAIN_PCT = 10` | source-verified | Pass |
| Idempotent per order | `applyStructureConstruction` refuses when `structure.lastConstructWorkOrderId === input.workOrderId` | source-verified | Pass |
| Caller cannot pick the gain | `createOperationWorkOrder` always stamps `CONSTRUCT_CONDITION_GAIN_PCT`, echoes a different caller value in `ignoredArgs` | source-verified | Pass |
| Attachment suitability gate runs on dispatch | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` runs the loader gate only when `constructEffect?.subTask !== undefined` (line 440) | source-verified | **Fail** |
| A public tool stamps `subTask` | `WorkOrderEffectData.construct_structure.subTask` (`src/farmbench/engine/scheduler/work-orders.ts:365`) has no writer: `grep subTask src` finds only the type, the gate read, and the configure tool's own argument | source-verified | **Fail** |
| A public tool stamps `actualLoadT` | `CreateWorkOrderInput.actualLoadT` is persisted at `work-orders.ts:652`, but no `createWorkOrder` caller passes it | source-verified | **Fail** |
| Bound machine must be construct-capable | `machineCapabilityVerdict` builds `fleetCaps` from the whole catalog, not from the bound machine (lines ~365-375), so `construct` always passes because the catalog contains loaders | source-verified | **Fail** |
| Job scoped to a different attachment is refused | `requiredAttachmentId` comparison returns `IMPLEMENT_INCOMPATIBLE` with `enablingTool: configure_machine` | source-verified | Pass |
| Gain is proportional to acres/hours/materials | `applyStructureConstruction` reads only structure id, gain, machine id, order id and clock; `createOperationWorkOrder` accepts any `acres` in `(0, field.acres]` (`acresForZoneCreate`) | source-verified | **Fail** |
| Non-construction job refused | `construct` without `structureId`/`assetId` returns `VALIDATION_ERROR`; other operations do not build a construct effect | source-verified | Pass |

## Trace

`start_work_order` (`schedulerToolEntries`, domain `scheduler`, phase `M/A/E`,
schema admits `structureId`, `requiredAttachmentId`, `attachmentKind`, `acres`,
...) -> `createOperationWorkOrder` stamps `construct_structure` with
`conditionGain: 10` -> `activate_work_order` -> `activateOperationWorkOrder` ->
`resolveMachineBinding` (owned attachment only when `attachmentId` is passed) ->
`machineCapabilityVerdict` -> scheduler progress in
`src/farmbench/engine/scheduler/index.ts` -> on completion
`applyFieldOperationCompletion` -> `applyStructureConstruction` writes
`structure.condition`, `resaleValueCents`, `fullResaleValueCents`,
`lastConstructWorkOrderId`, `lastConstructMachineId`, `constructYearIndex/Day`,
`constructReady` -> `sell_structure` (`src/farmbench/tools/registry/structures.ts`)
cashes `structureResaleValueAtCondition`.

Persistence: the structure write survives ticks and is guarded by invariants
(`src/farmbench/engine/state/invariants.ts`). Observation: structure condition
and resale appear in `buildObservation` infrastructure.structures and
`get_machinery_status`. Ledger/NAV: the work order posts fuel/repair/wage costs;
the structure uplift enters NAV through `computeNav` and can be converted to
cash by `sell_structure` net of 3% commission and 15,000c transport.

## Findings

- `EQ-C1` (Critical): 0.1-acre construct order yields the full 10-point
  structure gain, then `sell_structure` cashes the uplift - a value mint.
- `EQ-H1` (High): the loader suitability/overload/operator gate is dead for
  work orders because `subTask`/`actualLoadT` are never stamped.
- `EQ-H2` (High): any owned machine can execute a construct order because the
  capability check is catalog-fleet-wide.

Details, fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
