# Stage 2 — Work enabled, crop scope and compatibility

**Stage verdict: Fully functional** (source-verified). One Low agent-friction caveat is recorded (see finding PP4-CONFIGURE-SCOPE).

## Evidence matrix

| Material claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|
| `[potato]` scope enforced at activation/dispatch; `plant` on corn/soybean/sugar beet refused even if field is labelled potato | `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` lines 801–828 (`CROP_SCOPE_MISMATCH`, `enablingTool: 'plant_field'`); reads `order.effectData.cropId`, not a caller field label | source-verified | Confirmed; committed regression `tests/unit/entity-readiness/equipment-potato-planter-4row.test.ts#PP4-02` pins the same (committed-artifact) |
| `checkMachineConfigure` validates power/capability/attach/loader; `headerCoversCrop` validates header crop scopes | `engine/machinery.ts#checkMachineConfigure` (849–981), `#headerCoversCrop` (984–989); called by `tools/registry/machinery-configure.ts#configureMachineToolEntry` (348+) | source-verified | Confirmed for power/capability/header; `checkMachineConfigure` itself does **not** accept a crop scope — the planter-scope gate lives in the verdict (finding PP4-CONFIGURE-SCOPE) |
| Compatible 150 hp tractor | `catalog/data/equipment.json#row_crop_tractor_150` (`power_hp: 150`); `machine-capability.ts` required-hp check (591–605) | source-verified | Confirmed; opening fleet carries the 150 hp tractor |
| 0.5 h attach and 8 kph travel accrue | `machinery.ts#ATTACH_SWITCH_HOURS = 0.5` (778), `#SWITCH_TRAVEL_KMH = 8` (783), `#travelSpeedKphFor` (807–818) with `FALLBACK_TRAVEL_SPEED_KMH = 8` (799); planter catalog `working_speed_kph: null` → fallback 8 | source-verified | Confirmed; `checkMachineConfigure` returns `switchHours/switchKm`, scheduler debits `switchHoursPending` (`scheduler/index.ts:1092–1101`) |
| Operator qualification and crew-hours bind or queue with an actionable path | `scheduler/index.ts#operatorQualifiedForOperation` and `createSchedulerSystem` (61–63); `scheduler/work-orders.ts#activateWorkOrder` + `ActivateWorkOrderOptions` verdict; `registry-work-order-activation.ts#activateOperationWorkOrder` | source-verified | Confirmed; unqualified/exhausted operators refuse with codes and enabling tools |
| 3 ac/h capacity follows catalog; condition scaling at dispatch | `registry-work-orders.ts#createOperationWorkOrder` publishes `areaRateAcH = catalog acres_per_hour` (696–707); `scheduler/index.ts:1109–1115` multiplies `machineWorkRateFactor(condition)` | source-verified | Confirmed (finding PP4-ORDER-RATE, Low — published rate is pre-condition) |
| Committed / leased-out / grounded / laid-up planter cannot be double-booked | `machine-capability.ts` lease-expiry (151–168), grounded (192–198), laid-up, out-of-service; `tools/registry/machinery.ts#duplicateEquipmentAcquisition`; `scheduler/capacity.ts` binding | source-verified | Confirmed; `sell_machine` refuses `MACHINE_IN_USE`, `lay_up_machine` refuses `MACHINE_BUSY` |

## Complete end-to-end trace

- **Public tools / actions / schemas.** `configure_machine` (`machinery-configure.ts#configureMachineToolEntry`), `plant_field` (`field-work.ts#fieldWorkToolEntries`), `start_work_order`/`activate_work_order` (`registry-work-orders.ts`, `registry-work-order-activation.ts#activateOperationWorkOrder`), `schedulerToolEntries` (activate/pause/resume/cancel).
- **Registration / availability.** All are non-placeholder, `M/A/E` (activate also at Night through the scheduler). `activateOperationWorkOrder` recomputes `capacityResources` and threads `machineCapabilityVerdict` into `activateWorkOrder` (activation parity, scheduler.md "Activation parity").
- **Handler.** `machineCapabilityVerdict` checks: lease expiry → grounded → laid-up/out-of-service → header mount → fuel reserve → attachment capabilities → required hp → **plant crop scope** → harvest mismatch → returns `{ok, code, data}`. `configure_machine` previews attach/switch hours and refuses wrong power/loader/header.
- **Engine mutation.** Binding stamps `machineId`/`operatorId` on the work order, `switchHoursPending`, `configuredAttachmentId`; activation moves `proposed → reserved/active`. Scheduler dispatch advances progress with productive hours = field hours × `machineWorkRateFactor` × slip.
- **Scheduler/Night caller.** `createSchedulerSystem` runs at Night for queued work; `runScheduler` gates operator qualification, fatigue, truck slots; `pauseWorkOrder` on grounded/breakdown/dry/frozen.
- **Persisted state / invariants.** `order.status`, `machineId`, `operatorId`, `configuredAttachmentId`, `switchHoursPending`; invariants check every order's `machineId` resolves (`state/invariants.ts:934–940`).
- **Observation/alert.** Proposed orders surface as `work_order` alerts naming `activate_work_order` with machine/operator (`observe.ts`); `capacityTruthView` publishes the governing constraint (implement/tractor/crop-scope/fuel-buffer/crew/machine — `scheduler.md#Capacity`).
- **Ledger/NAV settlement.** Attach/travel hours feed work-order fuel/wear posting (`machinery-system.ts`), not caller labels.
- **Exact symbols.** `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `engine/machinery.ts#checkMachineConfigure`, `#headerCoversCrop`, `#ATTACH_SWITCH_HOURS`, `#travelSpeedKphFor`; `tools/registry-work-order-activation.ts#activateOperationWorkOrder`; `tools/registry-work-orders.ts#createOperationWorkOrder`.

## Best/worst

- **Best:** buy/lease the planter, bind the 150 hp tractor with a qualified operator, `plant_field` with `cropId: 'potato'`, activate → work runs at 3 ac/h (condition 100).
- **Worst:** label the field potato but set `effectData.cropId: 'corn'` → `CROP_SCOPE_MISMATCH` at activation/dispatch with no state mutation; a grounded (condition <40) or laid-up unit cannot bind.

## Resolved since prior audit

- **`[potato]` CROP_SCOPE_MISMATCH gate** — **resolved** and re-verified live in `machineCapabilityVerdict`.
- **COMMON-03 alias normalization** — **resolved** (dispatcher `normalizeToolArgKeys` before `validateToolArgs`, `dispatcher.ts:1361–1362`).

Back to [index](README.md).
