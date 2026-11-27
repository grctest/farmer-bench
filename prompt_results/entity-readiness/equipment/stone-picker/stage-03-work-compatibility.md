# Stage 3 — Work enabled and compatibility

**Status: Partially functional.** `stone_pick` is a real work order with a real
handler and qualified-operator/capacity gates. However the picker itself is not
required to be bound, the catalog rate is not used, attach time is not charged to
engine hours, and a laid-up machine can still be activated.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| `stone_pick` is a real work order operation | source-verified | `engine/scheduler/work-orders.ts:28` (`WORK_ORDER_OPERATIONS`); `tools/registry-work-orders.ts:197-199`; `tools/registry/scheduler.ts#start_work_order` 272-285 | pass |
| `checkMachineConfigure` admits 75 hp tractor + picker, rejects mismatch | source-verified | `engine/machinery.ts#checkMachineConfigure` 463-524; `ATTACH_SWITCH_HOURS=0.5` (431), `SWITCH_TRAVEL_KMH=8` (436) | pass **when** `attachmentId` supplied |
| Same gate runs at activation | source-verified | `tools/registry-work-order-activation.ts#resolveMachineBinding` 753-884, called at 146 | pass (conditional on arg) |
| Gate is mandatory for `stone_pick` binding | source-verified | `scheduler/machine-capability.ts#machineCapabilityVerdict` 68-220 checks fleet-wide caps, not the bound machine (110-140); `resolveMachineBinding` skips power/cap check when `attachmentId` absent | **fail (SP-02)** |
| 0.5 h attach + 8 kph travel accrue against the order | source-verified | `checkMachineConfigure` returns `switchHours`/`switchKm`; activation adds only `totalDistanceKm`/`remainingDistanceKm` (`registry-work-order-activation.ts:642-654`); configure tool does the same (`machinery-configure.ts:366-390`) | partial — distance only, no engine-hour accrual |
| 3 ac/h derived from width × speed × factor | source-verified | `tools/registry-work-orders.ts:316-326` uses caller `implementWidthM`/`speedKmh` default 6/6, efficiency 0.8; `engine/physics.ts#planOperation` 33-100; `machineWorkRateFactor` applied at `scheduler/index.ts:598-602`; catalog `acres_per_hour` read only by `catalog/economics.ts:139-163` | **fail (SP-01)** |
| Operator qualification / crew hours bind or queue | source-verified | `operatorQualifiedForOperation` `scheduler/index.ts:239-307`; `SPECIALTY_FOR_OPERATION.stone_pick='machine_operator'` at 221; activation capacity/queue at `registry-work-order-activation.ts:571-609`; scheduler auto-dispatch at `scheduler/index.ts:711-839` | pass |
| Already committed / leased out / grounded / laid up cannot be double-booked | source-verified | `MACHINE_BUSY` at activation 591-596; `boundMachineIds` uniqueness at `invariants.ts:842`; grounded gate at activation 118-128 and capability 81-92; **no laidUp gate anywhere** | partial — laid-up machine bookable (SP-04), leased machine has no `leased` marker (SP-03) |

## Full trace

- **Public tool/action + exact schema.** `start_work_order` (`scheduler` domain,
  action `start`, phase `M/A/E`; schema keys `operation`, `fieldId`/`field_id`,
  `acres`, `implementWidthM`, `speedKmh`, `trafficOverride`, `attachmentId`, `zones`).
  `configure_machine` (`machinery` domain, action `configure`; keys `machineId`,
  `attachmentId`, `operation`, `implementWeightKg`, `ballastKg`, `tyrePressureKpa`,
  `options`). `activate_work_order` (action `activate`; keys `id`/`order_id`,
  `machineId`, `operatorId`, `attachmentId`, `trafficOverride`).
- **Registration/availability.** `schedulerToolEntries` spread at `registry.ts:133`;
  `configureMachineToolEntry` included via `machineryToolEntries` (`machinery.ts:679`,
  `machinery-configure.ts:19`). Phase gates `M/A/E`; no domain predicate.
- **Handler.** `start_work_order.invoke` → `createOperationWorkOrder`
  (`registry-work-orders.ts:184-420`): validates field, operation, trafficability
  window (for spray/harvest only), acres, builds `plan` via `planForZoneRequest`
  with caller physics, appends a proposed order. `activate_operation_work_order`
  checks out-of-service/grounded/delivered (113-141), resolves attachment/header
  binding (146), operator gates (150-310), capability verdict (562-570), busy/capacity
  (571-609), then `reserveWorkOrder`/`activateWorkOrder` (611-654).
- **Engine mutation.** order status `proposed → reserved → active`; machine
  `attachmentId`/`configure.attachmentId` stamped when binding changed
  (`registry-work-order-activation.ts:657-679`); `totalDistanceKm`/`remainingDistanceKm`
  increased by `switchKm`. No engine-hour stamp for `switchHours`.
- **Scheduler/Night caller.** `createSchedulerSystem` (`scheduler/index.ts#createSchedulerSystem`)
  runs each tick: derives `fieldHours`, multiplies productive hours by
  `machineWorkRateFactor(machine.condition) × (1-slip) × ownerFactor`
  (`scheduler/index.ts:587-620`), auto-dispatches queued orders with the same
  capability/operator gates (`698-839`), posts fuel/wear costs and applies field
  completion (`1548-1629`). Machinery Night pass applies physical wear
  (`machinery-system.ts:159-260`).
- **Persisted state + invariants.** `WorkOrderState.areaRateAcH`, `totalDistanceKm`,
  `remainingDistanceKm`, `configuredAttachmentId`, status; `MachineState.attachmentId`;
  invariants `assertWorkOrders` (`invariants.ts:443-465`), unique bound machine/operator
  (`invariants.ts:842-843`).
- **Observation/alert.** proposed orders surface as `work_order` alerts naming
  `activate_work_order` (`observe.ts`, documented in `lat.md/tools.md:21-24`);
  `get_work_orders`/`get_work_order_resume` expose status and resume conditions
  (`tools/registry/observe.ts:375`, `tools/registry/scheduler.ts:954`).
- **Ledger/NAV settlement.** attach/travel add distance only; no separate cash posting
  for the 0.5 h switch. Fuel and wear posted on progress (`scheduler/index.ts:1579-1585`,
  `postWorkOrderCosts` at 1212-1254). NAV reads machine resale (`scoring.ts:461`).
- **Exact source symbols.** `scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`, `#createWorkOrder`;
  `tools/registry-work-orders.ts#createOperationWorkOrder`; `tools/registry-work-order-activation.ts#activateOperationWorkOrder`, `#resolveMachineBinding`;
  `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `engine/scheduler/index.ts#operatorQualifiedForOperation`, `#createSchedulerSystem`;
  `engine/machinery.ts#checkMachineConfigure`, `#machineWorkRateFactor`, `#ATTACH_SWITCH_HOURS`, `#SWITCH_TRAVEL_KMH`;
  `engine/physics.ts#planOperation`.
- **Evidence class.** source-verified throughout; no runtime probe.
