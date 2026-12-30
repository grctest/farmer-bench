# Stage 2 — Work enabled and compatibility

**Verdict for this stage: fully functional (source-verified), with one Medium
ownership gap recorded in `findings-and-fixes.md` (F-01).**

## Requirement

The loader carries `construct`; `checkMachineConfigure` binds it only to
construction work; attachment switch costs 0.5 h at 8 kph; bucket/blade/forks
are distinct configured states; a bound construct job changes structure
condition (not notice-only); non-construction work is refused.

## Evidence matrix

| Gate | Status | Evidence class | Source symbol | Note |
|---|---|---|---|---|
| Loader carries `construct` | pass | source-verified | `equipment.json` row; `EQUIPMENT_OPERATIONS` | no other capability on `skid_loader` |
| Configure gate | pass | source-verified | `src/farmbench/engine/machinery.ts#checkMachineConfigure` | runs `constructAttachmentGate` on `subTask`; refuses `WRONG_ATTACHMENT` / `LOADER_OVERLOAD` |
| Suitability table | pass | source-verified | `src/farmbench/engine/application-constraints.ts#ATTACHMENT_CONSTRUCT_SUITABILITY` | bucket dig/lift/carry, blade grade, forks lift/carry, bare loader all four |
| Attachment switch cost | pass | source-verified | `src/farmbench/engine/machinery.ts#ATTACH_SWITCH_HOURS` (0.5), `#SWITCH_TRAVEL_KMH` (8) | `switchKm = switchHours × switchTravelKmh`; loader has no catalog speed, so `travelSpeedKphFor` falls back to 8 |
| Distinct configured states | pass | source-verified | `src/farmbench/tools/registry/machinery-configure.ts#configure_machine` | stamps `attachmentId` and `configure.attachmentId` from the owned attachment's equipment id |
| Non-construction refused | pass | source-verified | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | per-machine capability check returns `NO_CAPABLE_EQUIPMENT` for any operation other than `construct` |
| Construct job binds a loader | pass | source-verified | `#resolveMachineBinding` (work-order activation), `#machineCapabilityVerdict` | construct requires machine/attachment capability; loader gate checks `subTask` + load |
| Structure condition changes | pass | source-verified | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` → `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` | completion adds `CONSTRUCT_CONDITION_GAIN_PCT` (10), recomputes resale, sets `constructReady`, `lastConstructWorkOrderId`, `constructYearIndex` |
| One construct per structure-year | limited | source-verified | `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` | second job in the same crop year is a no-op (`constructYearIndex === clock.yearIndex`) — see F-05 |

## End-to-end trace

- **Tool surface**: `configure_machine` (order 47.5,
  `machinery-configure.ts#configureMachineToolEntry`), `start_work_order`
  (`registry/scheduler.ts`), `activate_work_order` (same registry), and
  `get_machinery_status`.
- **Handler chain**: `configure_machine` resolves the attachment by owned
  `machineId`/`equipmentId` via `resolveFleetBinding`, then calls
  `checkMachineConfigure`; failure returns a specific code with an actionable
  path. `activate_work_order` calls `resolveMachineBinding` then
  `machineCapabilityVerdict`. Completion runs
  `applyFieldOperationCompletion` → `applyStructureConstruction` in the
  scheduler completion pass.
- **Persisted state**: `MachineState.attachmentId` / `configure.attachmentId`;
  `WorkOrderState.effectData.kind = 'construct_structure'` with
  `structureId`, `conditionGain` (fixed 10), optional `requiredAttachmentId` /
  `attachmentKind`; `StructureState.condition`, `resaleValueCents`,
  `fullResaleValueCents`, `constructReady`, `lastConstructWorkOrderId`,
  `constructYearIndex`.
- **Observation/alert**: `STRUCTURE_CONSTRUCTED` notice on completion; construct
  gate refusals publish `WRONG_ATTACHMENT` / `LOADER_OVERLOAD` /
  `IMPLEMENT_INCOMPATIBLE` with `enablingTool: configure_machine`.
- **Settlement**: construct itself posts no cash; the resale uplift is an asset
  revaluation, so NAV pre/post is paid nothing. `repair_structure` (stage 7) is
  the paid consumer of the completed job.

## Condition note

Only a 10-point gain is applied per construct job, and only once per structure
per crop year. A structure at or below the 20% failure threshold cannot be fully
restored inside one 365-day year through construct alone. This is a source
constraint, not a crash, and is recorded as F-05.

