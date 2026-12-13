# Findings and fixes - skid loader blade

Fresh source audit. Ids are this run's. Severity per the prompt rubric.

## EQ-C1 - Critical - Construct condition gain is not priced by work performed

- Evidence: `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`
  accepts any `acres` in `(0, field.acres]`;
  `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction`
  grants the full `#CONSTRUCT_CONDITION_GAIN_PCT` (10) without reading acres,
  hours or materials; `src/farmbench/tools/registry/structures.ts#sell_structure`
  cashes the condition-scaled resale.
- Fix: scale the gain by completed work (acres/hours) or charge proportional
  materials in `createOperationWorkOrder`; keep NAV and the sale quote on one
  basis.
- Regression (positive): a full-field construct with a delivered loader raises
  barn condition by 10 and posts the matching cost.
- Regression (negative): a 0.1-acre construct cannot raise condition by 10 or
  net a positive construct-then-sell cash gain.

## EQ-H1 - High - Blade suitability/overload/operator gate unreachable

- Evidence: `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`
  runs the loader gate only for `constructEffect?.subTask !== undefined`
  (line 440); `src/farmbench/engine/scheduler/work-orders.ts:365` declares
  `subTask` with no writer, and `actualLoadT` (line 652) is never passed by a
  `createWorkOrder` caller.
- Fix: stamp validated `subTask`/`actualLoadT` from `start_work_order` into the
  construct effect in `src/farmbench/tools/registry-work-orders.ts`.
- Regression (positive): `subTask: 'grade'` with the blade records
  `loaderDiagnostics`.
- Regression (negative): `subTask: 'dig'` with the blade is refused
  `WRONG_ATTACHMENT`.

## EQ-H2 - High - Construct capability checked against the whole catalog

- Evidence: `machineCapabilityVerdict` builds `fleetCaps` from every catalog machine
  (lines ~365-375), so any bound machine passes `construct`.
- Fix: require the bound machine/attachment capabilities to include the operation.
- Regression (positive): loader + blade binds.
- Regression (negative): bare utility tractor refused `NO_CAPABLE_EQUIPMENT`.

## EQ-M1 - Medium - Unowned attachment label satisfies configuration/scoping

- Evidence: `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`
  stamps the id without ownership; `machineCapabilityVerdict` matches
  `requiredAttachmentId` against the label with no fleet record. Explicit
  `attachmentId` at activation is ownership-checked
  (`src/farmbench/tools/registry-work-order-activation.ts#resolveMachineBinding`).
- Fix: require an owned record or mark the stamp preview-only.
- Regression (positive): owned blade configures.
- Regression (negative): unowned blade + scoped order refused with `buy_machine`.

## EQ-M2 - Medium - Loader attachments receive a phantom 70 L tank

- Evidence: `src/farmbench/tools/registry/machinery.ts#loaderFuelStamp` +
  `src/farmbench/engine/machinery.ts#defaultFuelCapacityL('loader') = 70`,
  though the catalog row is `fuel_capacity_l: null`; fuel is drawn only for the
  power unit in `src/farmbench/engine/machinery-system.ts#createMachinerySystem`.
- Fix: stamp a tank only from a positive catalog capacity.
- Regression (positive): loader refuels and starts in winter.
- Regression (negative): blade `refuel` refused and no fuel-based cold-start risk.

## EQ-L1 - Low - Observation omits hours, service due and attachment state

- Evidence: `src/farmbench/engine/observe-views.ts#projectInfrastructureView`
  projects no `engineHours`, `hoursUntilService`, `serviceDue`, `attachmentId`
  or `configure`; `get_machinery_status` does.
- Fix: add those fields plus `enablingTool: 'schedule_maintenance'` when overdue.
- Regression (positive): overdue blade shows `serviceDue: true` with the tool.
- Regression (negative): serviced blade shows none.
