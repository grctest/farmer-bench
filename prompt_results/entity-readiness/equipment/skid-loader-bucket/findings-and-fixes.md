# Findings and fixes - skid loader bucket

Fresh source audit. Severity: Critical (core-loop blocker, state corruption,
harness crash or money mint), High (advertised capability dead, materially
misleading, economically exploitable or major compliance gap), Medium (partial
mechanic, hidden state or material friction), Low (localized drift).
Finding ids are this run's; no prior report was used to establish status.

## EQ-C1 - Critical - Construct condition gain is not priced by work performed; it is a value mint

- Evidence: `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`
  accepts any `acres` in `(0, field.acres]` via `acresForZoneCreate`
  (`src/farmbench/tools/registry-work-order-zones.ts:213`), while
  `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction`
  grants the full `#CONSTRUCT_CONDITION_GAIN_PCT` (10) for any completed order
  without reading acres, hours, machine or materials.
  `src/farmbench/tools/registry/structures.ts#sell_structure` then cashes
  `#structureSaleGrossCents` = `structureResaleValueAtCondition`.
- Impact: a 0.1-acre construct order raises the opening barn from condition 70
  to 80 and can be repeated to 100; the sale converts ~1,071,428c of derived
  basis uplift for under a few hundred cents of fuel/wear. This is a
  money mint across the bucket's construct loop.
- Fix: in `applyStructureConstruction`, scale the gain by the completed work
  fraction (e.g. `gain * min(1, order.acres / field.acres)` or a persisted
  `completedHours` figure) and require a minimum machine-hours stamp; or charge
  a materials cost proportional to the gain in `createOperationWorkOrder` so
  the uplift is never free. Make `sell_structure` and NAV read the same
  condition basis.
- Regression (positive): a full-field construct order with a delivered loader
  raises barn condition by 10 and posts the matching materials/operating cost.
- Regression (negative): a 0.1-acre construct order cannot raise condition by
  10, and a construct-then-sell sequence does not increase cash beyond the
  posted cost.

## EQ-H1 - High - Loader suitability, overload and operator diagnostics are unreachable from work orders

- Evidence: `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`
  runs the loader gate only when `constructEffect?.subTask !== undefined`
  (line 440). `WorkOrderEffectData.construct_structure.subTask`
  (`src/farmbench/engine/scheduler/work-orders.ts:365`) has no writer in
  `src/`; `CreateWorkOrderInput.actualLoadT` is persisted
  (`work-orders.ts:652`) but no `createWorkOrder` caller supplies it. Only
  `configure_machine` reads a caller `subTask`/`actualLoadT`.
- Impact: a bucket can be dispatched for `grade`, an overloaded lift is never
  refused, and `loaderTipHazardPct`/`loaderOperatorSafetyGate` diagnostics never
  run for a construct order.
- Fix: stamp `subTask` and `actualLoadT` into the construct effect in
  `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` from
  validated `start_work_order` args (reuse `CONSTRUCT_SUB_TASKS`), and pass
  `actualLoadT` into `createWorkOrder`.
- Regression (positive): a construct order with `subTask: 'grade'` bound to
  `skid_loader_blade` activates and records `loaderDiagnostics`.
- Regression (negative): the same order bound to `skid_loader_bucket` is
  refused with `WRONG_ATTACHMENT` and `enablingTool: configure_machine`.

## EQ-H2 - High - Construct capability is checked against the whole catalog, not the bound machine

- Evidence: `machineCapabilityVerdict` builds `fleetCaps` by looping every
  catalog machine (`src/farmbench/engine/scheduler/machine-capability.ts`
  lines ~365-375) and refuses only when the catalog lacks the operation. The
  catalog always contains a loader, so `construct` always passes for any bound
  machine (e.g. a tractor).
- Impact: a machine with no construct capability can complete construct work
  and claim the structure gain; the bucket is not actually required.
- Fix: require `boundEquip?.capabilities` (or the bound attachment's) to
  include `order.operation` before accepting, mirroring the `mountedOperation`
  branch used for till/roll/weed.
- Regression (positive): a loader with the bucket binds and runs a construct
  order.
- Regression (negative): a utility tractor with no construct-capable
  implement is refused with `NO_CAPABLE_EQUIPMENT` and `configure_machine`.

## EQ-M1 - Medium - An unowned attachment label satisfies configuration and construct scoping

- Evidence: `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`
  stamps `attachmentId` from the catalog id without requiring a fleet record
  (lines 139-176, 528-548). `machineCapabilityVerdict` resolves that stamp and
  matches `requiredAttachmentId` even when `attachmentMachine` is undefined
  (lines 374-389, 620-...). `resolveMachineBinding`
  (`src/farmbench/tools/registry-work-order-activation.ts:1249`) does require an
  owned record when `attachmentId` is explicitly passed.
- Impact: an agent can plan and dispatch a bucket-scoped construct order with
  only the base loader, and work-order capacity uses the bucket's 1.8 m width,
  without buying or leasing the attachment.
- Fix: in `configureMachineToolEntry`, only accept an attachment id that
  resolves to an owned fleet record (or mark a yard-preview stamp that
  `machineCapabilityVerdict`'s `requiredAttachmentId` branch ignores).
- Regression (positive): owning the bucket then configuring it keeps working.
- Regression (negative): configuring an unowned bucket followed by a
  `requiredAttachmentId: skid_loader_bucket` order is refused with
  `IMPLEMENT_INCOMPATIBLE` and `enablingTool: buy_machine`.

## EQ-M2 - Medium - Loader attachments receive a phantom 70 L fuel tank

- Evidence: `src/farmbench/tools/registry/machinery.ts#loaderFuelStamp` stamps
  every `kind: loader` record with `defaultFuelCapacityL('loader')` = 70 L and
  `winterDiesel: false` (`src/farmbench/engine/machinery.ts#defaultFuelCapacityL`),
  although the catalog row has `fuel_capacity_l: null`.
  `src/farmbench/engine/machinery-system.ts#createMachinerySystem` draws fuel
  only when the record is the power unit, but computes cold-start risk for any
  record with a tank.
- Impact: an unpowered bucket can report cold-start risk and be refuelled; its
  winter state is hidden, pseudo-engine state.
- Fix: stamp a tank only when `equipment.fuel_capacity_l` is a positive number
  (loader attachments then stay non-regime), or tag implement records
  explicitly as non-fuel-regime.
- Regression (positive): the base loader still starts in winter after refuel.
- Regression (negative): `refuel` on the bucket is refused (`NO_FUEL_TANK`)
  and the bucket never reports `coldStartRiskPct` from a fuel start.

## EQ-L1 - Low - Observation omits hours, service due and attachment state

- Evidence: `src/farmbench/engine/observe-views.ts#projectInfrastructureView`
  projects `machineId`, cold risk, laid-up, freezing, mud hours, condition,
  grounded, available, lay-up structure, ready tick and `enablingTool` - but not
  `engineHours`, `hoursUntilService`, `attachmentId` or `configure`. Service due
  sets no enabling tool. `get_machinery_status` does publish all of them.
- Impact: an agent reading only the observation misses service/attachment
  prerequisites and the `schedule_maintenance` next step.
- Fix: add those fields and `enablingTool: 'schedule_maintenance'` when
  `machineServiceOverdue(machine)`.
- Regression (positive): an overdue bucket shows `serviceDue: true` with
  `schedule_maintenance` in the observation.
- Regression (negative): a serviced bucket shows `serviceDue: false` and no
  enabling tool.
