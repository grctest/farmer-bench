# Stage 3: Work enabled, crop scope and compatibility

**Stage verdict: Fully functional.** Evidence classes: **source-verified**, **committed-artifact**. No runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | Four operations are reachable work orders: `manage_forage` (`mow_forage`/`rake_forage`/`bale_forage`), `createHarvestWorkOrder` (`harvest`), `createTerminateWorkOrder` (`terminate_cover`); `checkMachineConfigure` and `configure_machine` exposed. |
| Reachable | PASS | `machineCapabilityVerdict` is shared by activation and dispatch; operator qualification and crew-hour gates are live; no hidden caller-supplied capacity. |
| Executed | PASS | Hard refusal `CROP_SCOPE_MISMATCH` on an uncovered crop; attach/travel hours from `ATTACH_SWITCH_HOURS` 0.5 and `SWITCH_TRAVEL_KMH` 8. |
| Effective | PASS | `areaRateAcH` published from catalog 5.5 ac/h; condition factor from `machineWorkRateFactor`; grounded/laid-up/leased-out/overdue/out-of-service units cannot bind. |
| Observable and recoverable | PASS | Verdict data carries `cropId`, `cropScope`, `enablingTool: configure_machine`; dual-book refusal has `TRUCK_DOUBLE_BOOKING_CODE` analogue; activation view keeps a proposal visible. |
| Settled and durable | PASS | Binding persists machine/attachment/header ids; post-invoke invariants; work-order identity from high-water allocator. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; capacity and cost arithmetic source-verified only. |

## Complete trace

- **Public tool/action & schema:** `configure_machine` (`machinery-configure.ts#configureMachineToolEntry`, re-exported as `configureToolEntries` in machinery.ts line 103); `manage_forage` action `schedule` (`registry-work-order-forage.ts` line 32, `FORAGE_OPERATIONS = mow_forage/rake_forage/bale_forage`); `createHarvestWorkOrder` (`registry-work-order-harvest.ts`); `createTerminateWorkOrder` (`registry-work-orders.ts`); `activate_work_order` (`registry-work-order-activation.ts`). Provider schemas are generated/hand-written with alias normalization.
- **Registration / availability:** all in `TOOL_REGISTRY` once; `activate_work_order` at order 12, `manage_forage` in the crop-expansion group, scheduler tools in the field-work group.
- **Handler:** `manage_forage` validates `isForageCropId` (line 60), blocks a second mow/harvest on the same field (lines 66–90), checks `forageCutBlockReason` (line 100), and builds the order via `createOperationWorkOrder` with `kind: 'forage_field'` (line 216). `createOperationWorkOrder` derives `areaRateAcH` from catalog `acres_per_hour` (`registry-work-orders.ts` lines 696–707) and `implementWidthM` from `working_width_m` = 4.6 (lines 668–673); caller geometry is echoed in `ignoredArgs`.
- **Engine gate:** `src/farmbench/engine/machinery.ts#checkMachineConfigure` (line 849) enforces required hp (913–927) and operation capability (928–939) and prices `ATTACH_SWITCH_HOURS = 0.5` / `SWITCH_TRAVEL_KMH = 8` (lines 959–974). `src/farmbench/engine/machinery.ts#headerCoversCrop` (line 984) is the exact `crop_scope.includes(cropId)` test.
- **Live callers of the crop gate:** `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` lines 520–559 returns `CROP_SCOPE_MISMATCH` for `mow_forage`/`rake_forage`/`terminate_cover`/`harvest` when `headerCoversCrop(scopeEntry.crop_scope, cropId)` is false; `registry-work-order-activation.ts` line 1422 applies the same helper at activation; `machinery-configure.ts` line 330 and `hire-contractor.ts` lines 894/909 reuse it. No `any` scope path exists for this cutter.
- **Compatibility / double-booking:** the verdict refuses `MACHINE_OUT_OF_SERVICE`, `MACHINE_LAID_UP` (`unlay_machine`), grounded (condition < 40, `repair_machine`), `DUE_SERVICE` (`schedule_maintenance`), `MACHINE_NOT_DELIVERED`, lease expired (`buy_machine`), overdue cold start (`refuel`), `FUEL_EMPTY`, `GRAIN_TANK_FULL`, `WRONG_FIELD`, `NO_CAPABLE_EQUIPMENT`, `IMPLEMENT_INCOMPATIBLE`. Work orders hold a machine/operator; a second bind of a held unit is refused through the scheduler's hold logic.
- **Persistence / observation / settlement:** order effect carries `cropId`, `storageId` and bound machine ids; `withActivationView` reports `workOrderId`/`workOrderStatus`/`enablingTool`; capacity published by `get_action_capacity`; no cash moves at booking.

## Entity-specific checks

- A mow or harvest order on corn, soybean or potato is **refused**, not warned: `crop_scope = [alfalfa, cover_mix]` fails `headerCoversCrop`, returning code `CROP_SCOPE_MISMATCH` with the full scope and enabling tool. Cover-mix termination reaches `terminateIntercrop` via `applyFieldOperationCompletion` (crop-operations.ts lines 1621–1639).
- A 75 hp tractor exists in the opening fleet (`utility_tractor_75`, 75 hp, condition 65); the cutter's `required_power_hp` 75 passes `checkMachineConfigure`.
- Attach 0.5 h and 8 kph travel accrual are published constants, consumed at configuration; capacity follows 4.6 m width / 5.5 ac/h from the catalog.
- Laid-up, leased-out/past-term, grounded or overdue cutters cannot be double-booked: each has a distinct verdict code.

## Findings

None at this stage. Back to the [pack index](README.md).
