# Gate 1 — Triggerable and reachable

All rows below are **source-verified** unless marked otherwise. No runtime probe was executed.

## Public surfaces

| Surface | Tool / action | Schema | Availability predicate | Handler |
|---|---|---|---|---|
| Apply spray | `spray_field` → `createSprayWorkOrder` | `fieldId`, `productId`, `rateLPerAcre`, optional setup `nozzleId/pressurePsi/boomHeightM/waterVolumeLPerAc/tankMixIds/expiredStockOverride`, `machineId`, `implementId`, `operatorId`, `uncleanOverride`, `growthStageAtApplication`, optional ticket fields, zone scope | phase `M/A/E`; catalogue `equipment`/`products`; requires product in inventory (else `QUEUED` + `order_input`), field exists | `src/farmbench/tools/field-work.ts` invocation → `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` |
| Activate spray | `activate_work_order` | `id`, `machineId`, `operatorId`, optional `modelName`/`reiAcknowledgedBy`/`supervisorOverride` | phase `M/A/E`; order not already active/queued/reserved | `src/farmbench/tools/registry-work-order-activation.ts` |
| Hygiene | `manage_sprayer` action `register|clean|rinsate|notify|inventory|residue_test|status` | action enum, `machineId`, `fieldId`, `apiaryId`, `productId`, `quantityL`, `shelfLifeDays`, `legal` | `M/A/E`; engine returns `NOT_FOUND` + `enablingTool:'manage_sprayer register'` when unregistered | `src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries` |
| Calibrate | `calibrate_equipment` | `machineId`, `kind` ∈ `CALIBRATION_KINDS`, optional `workerId` | `M/A/E`; `calibrationKindsForMachine` returns `['sprayer','tyres']` for kind `sprayer`; refuses laid-up or freezing day | `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` |
| Configure / attach | `configure_machine` | `machineId`, `attachmentId`/`headerId`, factory option ids, `operation`, `implementWeightKg` | `M/A/E`; refuses grounded/out-of-service/lain-up/undelivered/overdue machines | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` |
| Repair | `repair_machine` | `machineId`, `conditionGain`, `vendor` (`dealer|yard`), `workerId`, `express` | `M/A/E`; refuses if repair already pending | `src/farmbench/tools/registry/machinery-repair.ts` (`repairToolEntry`) |
| Preventive service | `schedule_maintenance` | `machineId` | phase `E`; only when `machineServiceOverdue` or odometer ≥ 500 km (else `SERVICE_NOT_DUE`) | `src/farmbench/tools/registry/machinery.ts` (`schedule_maintenance`) |
| Winter lay-up | `lay_up_machine` | `machineId`, `structureId`, optional `dry_run` | `M/A/E`; needs covered shed, free bay, cash ≥ `MACHINE_LAY_UP_COST_CENTS`; strips `sprayerLayUp` stamp and drains boom residue | `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` |
| Winter unlay | `unlay_machine` / `uncover_machine` | `machineId` | `M/A/E`; refuses when not laid up | `src/farmbench/tools/registry/machinery-logistics.ts` |
| Fuel | `refuel` / `order_fuel` | `machineId`, `litres` | `M/A/E`; grade gate in `fuelLotExitGate` | `src/farmbench/tools/registry/machinery.ts` |
| Custom spray | `hire_contractor` (service `spray`) | `service`, `fieldId`, `acres`, `productId`, `rateLPerAcre` | `M/A/E`; `PPE_REQUIRED` when no `applicator_respirator`; requires certified contractor operator | `src/farmbench/tools/registry/machinery/hire-contractor.ts` |

## Reachability of the two assets

- **Self-propelled (`sprayer_self_propelled`)** — not in the opening fleet; reachable only by `buy_machine` (T3 gate `machineTierAllowedFor` requires `operatorQualifiedTiers` or an employed `equipment_training` worker; 35-day lead time via `equipmentLeadTimeDays`) or `lease_machine`. Once owned it is a single machine carrying both `spray` and `transport_machine`; its 400 L tank + 12 L/h burn means `refuel` is required before winter run (see `defaultFuelCapacityL('sprayer')` and catalog `fuel_capacity_l: 400`). Verified by source + committed artifact.
- **Pull-type (`sprayer_pull_60ft`)** — present in the opening fleet at condition 60, resale 800000c, `machineId === equipmentId`, `mount: tractor`, `required_power_hp: 75`. A `spray` order must bind a power unit whose `power_hp ≥ 75` (opening tractors: `utility_tractor_75`, `row_crop_tractor_150`, `row_crop_tractor_300` in catalog) and carry the sprayer as attachment/implement (`machineCapabilityVerdict` `boundEquip` + `attachment` capability branch). Verified by source + committed artifact.

## Reachable consequence triggers (both assets)

- **Omission**: `calibrate_equipment` never called → `calibrationOverdue('sprayer', undefined, now) === true` from day 1.
- **Delay**: `spray_field` booking is phase-gated; `WORK_WINDOW_CLOSED` when `assessWorkWindow` finds lightning/untrafficable, and orders pause with `paused_weather` and resume via the scheduler (`scheduler/index.ts`).
- **Wrong setup**: out-of-bounds setup refused at creation with `SPRAYER_SETUP_OUT_OF_BOUNDS`; in-bounds but poor setup reduces `sprayerCoverageFactor` (0.4–1.0 floor).
- **Unclean changeover**: `spray_field` with `uncleanOverride` set; otherwise `changeoverReason` returns `UNCLEANED_CHANGEOVER`.
- **Weather / buffer / REI / PHI**: `sprayLegalContextWithBuffer` derives state reality (nearest neighbour distance, pending harvest due day, REI remaining ticks, plant-back elapsed days) and takes precedence over caller hints; blocking reasons are `PHI`, `REI`, `PLANT_BACK`, `BUFFER`, `CROP_UNLABELED` (plus strict-mode additions).
- **Breakdown / spill / fire**: `createMachinerySystem` Night pass rolls breakdown, `recordMachineSpill`, fire ignition (`rollMachineFireIgnition` — module-private, invoked at line 315 of the same file), and cold exposure.
- **Winter freeze**: `machineWinterisationDue`; `lay_up_machine` sets `laidUp`/`layUpYearIndex` and `sprayerLayUp`; unlaid units take `sprayerWaterFreezeRisk` in the Night cold-exposure pass and machine-capability `COLD_START_REFUSED` gate.

## Gaps at this gate

- No tool resolves a recorded boom spill (`recordBoomSpill`/`containBoomSpill`/`boomSpillContained` have no caller in `src/` — F-03).
- `sprayResidueRefusal` is exported but has no live caller (F-01).

## Regression scenarios exercised at this gate

- **N1 / N2 / N3 / N4** (see `findings-and-fixes.md`): reachable from `spray_field`, `activate_work_order`, `manage_sprayer`, `calibrate_equipment`, `lay_up_machine`.
- **N5** (breakdown) reachable only via the Night pass (not a direct tool call): breakdown is seeded, so it is reachable in replay but not deterministic from the public tool alone.
- **N6** (freeze) reachable: leave unlaid through a freezing night → `machineColdExposureLossPct` > 0 and `MACHINE_COLD_EXPOSURE` notice; lay-up avoids it via `layUpCoverActive`.
- **N9** (resistance/spread) reachable: `resistanceStampAfterPass`/`crossFieldResistanceUplift` run on weed completions (`crop-operations.ts#weedResistanceForOrder`) — spray-specific resistance lives in `fieldMoaResistance` (read-only gate).

## Outcome

**Partially met.** All public tool paths exist and are phase-gated; the two dead seams (boom spill, residue refusal) mean two advertised consequence triggers are unreachable from any public tool.
