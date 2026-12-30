# Stage 4 — Construction work enabled

Question: does a `construct` work order bound to `skid_loader_forks` actually
change structure condition (`CONSTRUCT_CONDITION_GAIN_PCT = 10`, idempotent on
`lastConstructWorkOrderId`) rather than only publishing a notice, and is a
non-construction job refused?

## Verdict gate

**Partially functional** (source-verified): the condition write is live, but the
gain is flat and the per-structure yearly cap makes repeats silently no-op.

## Evidence matrix

| Gate | Fact | Source symbol | Evidence |
|---|---|---|---|
| Exposed — start | `start_work_order` (domain `scheduler`, action `start`, phase `M/A/E`); generated closed schema admits `operation`, `structureId`/`structure_id`, `assetId`, `requiredAttachmentId`, `attachmentKind`, `fieldId`, `machineId`, `operatorId` | `src/farmbench/tools/registry/scheduler.ts` (`name: 'start_work_order'`) | source-verified |
| Operation check | `construct` is in `WORK_ORDER_OPERATIONS` | `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` | source-verified |
| Construct target gate | `createOperationWorkOrder` requires `structureId` or `assetId` for `construct`, else `VALIDATION_ERROR`; unknown targets → `UNKNOWN_STRUCTURE` / `UNKNOWN_ASSET` | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` | source-verified |
| Gain authority | `conditionGain` forced to `CONSTRUCT_CONDITION_GAIN_PCT = 10` for both structure and asset effects (caller `conditionGain` ignored and echoed) | `src/farmbench/engine/infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT`; `registry-work-orders.ts#createOperationWorkOrder` | source-verified |
| Attachment scoping | `requiredAttachmentId` and `attachmentKind` are captured onto `effectData` from the booking args; the activation gate compares the effective binding id/kind and refuses a mismatch with `IMPLEMENT_INCOMPATIBLE` + `enablingTool: configure_machine` / `buy_machine` | `registry-work-orders.ts#createOperationWorkOrder`; `machine-capability.ts#machineCapabilityVerdict` | source-verified |
| Capability gate | Bound machine/attachment must carry `construct`; an incapable bound unit (e.g. tractor) → `NO_CAPABLE_EQUIPMENT` with `enablingTool: configure_machine`; a non-construct operation (e.g. `till`) bound to the loader/forks → `NO_CAPABLE_EQUIPMENT`. | `machine-capability.ts#machineCapabilityVerdict` | source-verified |
| Activation | `activate_work_order` (domain `scheduler`, action `activate`, phase `M/A/E`) binds machine + operator through `activateOperationWorkOrder` and `machineCapabilityVerdict` | `registry/scheduler.ts`; `registry-work-order-activation.ts` | source-verified |
| Scheduler completion | Work order advances via scheduler tick; on `status === 'complete'` `applyFieldOperationCompletion` runs; for `operation === 'construct'` and `effectData.kind === 'construct_structure'` it calls `applyStructureConstruction` | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | source-verified |
| Condition write | `applyStructureConstruction` adds `conditionGain` (clamped 0..100 to 100), recomputes `resaleValueCents` from `fullResaleValueCents` basis, stamps `lastConstructWorkOrderId`, `constructYearIndex`, `lastConstructMachineId`, `constructReady` | `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` | source-verified |
| Idempotency | Guards on `lastConstructWorkOrderId === workOrderId`, **and** `constructYearIndex === clock.yearIndex`, **and** `condition >= 100`, **and** `gain <= 0`; any match returns `applied: false` and leaves state unchanged | `infrastructure-assets.ts#applyStructureConstruction` | source-verified |
| Asset path | `construct_infrastructure` (from `assetId`) is not applied by `applyFieldOperationCompletion`; `repair_infrastructure` with a completed construct `work_order_id` calls `applyInfrastructureConstruction` (+10, same idempotency flags) | `crop-operations.ts#applyFieldOperationCompletion`; `registry/infrastructure.ts` (`repair_infrastructure`); `infrastructure-assets.ts#applyInfrastructureConstruction` | source-verified |
| Persisted state | Structure fields `condition`, `resaleValueCents`, `fullResaleValueCents`, `lastConstructWorkOrderId`, `constructYearIndex`, `constructDay`, `lastConstructMachineId`, `constructReady` | `src/farmbench/engine/state/types.ts` (`StructureState`); `infrastructure-assets.ts` | source-verified |
| Invariants | `assertStateInvariants` runs on post-invoke state in the dispatcher; structure condition/resale finite and non-negative; work order machine references exist | `src/farmbench/runner/dispatcher.ts` (line ~1660); `invariants.ts` | source-verified |
| Observation | Structure view publishes condition and resale; construction completion does not publish a notice by itself (work order completion is visible in scheduler telemetry) | `observe-views.ts#projectInfrastructureView`; `infrastructure-assets.ts#applyStructureConstruction` | source-verified |

## Complete trace

- **Public tools**: `start_work_order` → `activate_work_order` (M/A/E);
  optional `repair_infrastructure` for `assetId` targets.
- **Registration / availability**: `scheduler.ts` tool entries; phase `M/A/E`;
  no availability predicate.
- **Handler**: `createOperationWorkOrder` builds `effectData` and appends a
  proposed order; `activateOperationWorkOrder` binds machine + operator and
  calls `machineCapabilityVerdict`; scheduler advances and completes it.
- **Engine mutation**: `applyStructureConstruction` writes structure condition
  and resale; `applyInfrastructureConstruction` for infrastructure assets.
- **Scheduler / Night caller**: `createSchedulerSystem` advance hook →
  `applyFieldOperationCompletion`.
- **Persisted state / invariants**: stamped work-order id + year; condition and
  resale baselines; no double apply for the same work-order id.
- **Observation / alert**: structure condition/resale readouts; no completion
  notice on silent no-op (see `F-SLF-05`).
- **Ledger / NAV**: no cash post on structure construction; NAV structures
  bucket rises with `resaleValueCents` (stage 8).
- **Evidence class**: source-verified.

## Gaps recorded

- **`F-SLF-01` (Critical)** — the condition gain is a flat
  `CONSTRUCT_CONDITION_GAIN_PCT = 10` independent of hours worked, attachment
  width/rating, or job scope; `applyStructureConstruction` does not price by
  work performed.
- **`F-SLF-05` (Medium)** — `applyStructureConstruction` additionally refuses a
  second application in the same crop year via `constructYearIndex`, and
  `applyFieldOperationCompletion` discards the `applied: false` result. A second
  completed construct order on the same structure in the same year leaves
  condition unchanged with no rejection code or notice.
- **`F-SLF-02` (High)** — `subTask` and `actualLoadT` are not captured on the
  work order, so the loader suitability and overload gates in
  `machineCapabilityVerdict` never run for a real construct order.
- A construct order requires a field: `createOperationWorkOrder` defaults
  `fieldId` to the first trafficable field (or field 0) and applies that
  field's trafficability/work window to a yard construction job.
