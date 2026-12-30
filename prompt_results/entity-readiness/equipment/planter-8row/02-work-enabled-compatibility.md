# Stage 2 — Work enabled and compatibility

**Stage verdict: Fully functional** (source-verified).

A `plant` work order binds a tractor (power unit) plus the planter as the
tractor-mounted implement, requires an operator and seed, enforces the 75 hp
floor, charges 0.5 h attachment-switch time, and cannot be worked by a bare
implement or a bare tractor.

## Evidence matrix

| Check | Source symbol | Evidence | Result |
|---|---|---|---|
| `plant` operation capability on the planter | `equipment.json` `capabilities: ["plant"]` | source-verified | Pass |
| 75 hp floor enforced | `machinery.ts#checkMachineConfigure` (line 894) | source-verified | Pass |
| specific underpowered rejection code | `IMPLEMENT_INCOMPATIBLE` with hp reason | source-verified | Pass |
| activation also enforces hp | `scheduler/machine-capability.ts#machineCapabilityVerdict` (line 835) | source-verified | Pass |
| planter cannot self-power (`mount: tractor`, `required_power_hp`) | `machineCapabilityVerdict` (line 640) | source-verified | Pass |
| implement must carry `plant` capability | `machineCapabilityVerdict` (line 928) | source-verified | Pass |
| attach/switch time 0.5 h charged | `machinery.ts#ATTACH_SWITCH_HOURS`; `checkMachineConfigure`; `configure_machine` handler; activation binding `switchHoursPending` | source-verified | Pass |
| `machineryToolEntries` exposes configure/buy/lease/work-order flow | `registry/machinery.ts` (configure, buy, lease), `registry-work-orders.ts` | source-verified | Pass |
| no second `plant` registration (tools) | single `plant_field` tool; placeholder excluded | source-verified | Pass |
| seed required for plant | `requireSeedInventoryForPlantOrder` (`cropId`, `seedUnits`; `INSUFFICIENT_INVENTORY`) | source-verified | Pass |
| operator required at activation | `scheduler/index.ts` operator selection + `activation` `OPERATOR_BUSY` gates | source-verified | Pass |
| single-capability attachment may be configured pre-order | `configure_machine` description + handler | source-verified | Pass |

## Complete trace

- **Public tools / schemas:** `configure_machine` (attach implement / options),
  `plant_field` (registry-work-order-planting → `createOperationWorkOrder`),
  `start_work_order` / `activate_work_order` (bind machine + operator),
  `get_machinery_status`.
- **Registration / availability:** `configure_machine` is
  `configureMachineToolEntry` in `machineryToolEntries`; `plant_field` is
  registered in the field-work registry; both phase-gated `M/A/E`.
- **Handler:** `plant_field` → `createPlantingWorkOrder` (or zoned variant) →
  `createOperationWorkOrder` builds the order, sets `plan.areaRateAcH` from the
  planter catalog row, resolves `configuredAttachmentId` only at activation
  (`registry-work-order-activation.ts#resolveMachineBinding`: explicit
  `attachmentId` or the tractor's stamped attachment with `mount: tractor` and
  matching capability). `maybeActivateCropWorkOrder` activates or queues.
- **Engine mutation:** order created (`status` active/queued, `acres`, `plan`,
  `effectData.kind='plant_crop'`, seed settlement fields). Activation stamps
  `configuredAttachmentId` and `powerUnitId` on the order and the machine's
  `attachmentId`, and adds `switchHoursPending` + `switchKm` (0.5 h × 8 kph
  default). `checkMachineConfigure` rejects underpowered/mismatched attachments
  before any stamp.
- **Scheduler / Night:** `machineCapabilityVerdict` re-validates each tick
  (grounded, out-of-service, laid up, not delivered, service overdue, fuel,
  implement capability, 75 hp). `advanceWorkOrder` consumes
  `switchHoursPending` first.
- **Persisted state:** `workOrders[].configuredAttachmentId`,
  `powerUnitId`, `switchHoursPending`, `totalDistanceKm`,
  `remainingDistanceKm`; `machinery.machines[].attachmentId`,
  `configure.attachmentId`, `configure.installedOptions`,
  `configure.implementWeightKg`.
- **Observation / alert:** `get_work_order_resume` / `get_machinery_status`
  expose the binding; `IMPLEMENT_INCOMPATIBLE` (and `MACHINE_*` codes) emitted
  as effects.
- **Ledger / NAV:** no cash for attachment; option purchase price folds into the
  purchase cost/lease payment; 0.5 h operator time is charged through the work
  order.
- **Invariants:** `assertStateInvariants` validates configured attachment ids
  (`invariants-foundation.ts` bounded ids).

## Findings

- F-10 (Low): the activation hp-mismatch `IMPLEMENT_INCOMPATIBLE` payload has
  no `enablingTool` (the configure-machine path does carry the remedy).
